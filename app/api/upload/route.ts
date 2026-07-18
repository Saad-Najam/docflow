import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// POST /api/upload - upload a file and create a document from it
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  const allowedTypes = [
    'text/plain',
    'text/markdown',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]
  const allowedExtensions = ['.txt', '.md', '.docx']
  const ext = path.extname(file.name).toLowerCase()

  if (!allowedExtensions.includes(ext)) {
    return NextResponse.json(
      {
        error: `Unsupported file type. Supported formats: ${allowedExtensions.join(', ')}`,
      },
      { status: 400 }
    )
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  let textContent = ''
  let tiptapContent = ''

  try {
    if (ext === '.txt' || ext === '.md') {
      textContent = buffer.toString('utf-8')
      // Convert plain text to TipTap paragraphs
      const paragraphs = textContent
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => ({
          type: 'paragraph',
          content: [{ type: 'text', text: line }],
        }))

      tiptapContent = JSON.stringify({
        type: 'doc',
        content: paragraphs.length > 0 ? paragraphs : [{ type: 'paragraph' }],
      })
    } else if (ext === '.docx') {
      // Dynamically import mammoth to parse docx
      const mammoth = await import('mammoth')
      const result = await mammoth.extractRawText({ buffer })
      textContent = result.value

      const paragraphs = textContent
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => ({
          type: 'paragraph',
          content: [{ type: 'text', text: line }],
        }))

      tiptapContent = JSON.stringify({
        type: 'doc',
        content: paragraphs.length > 0 ? paragraphs : [{ type: 'paragraph' }],
      })
    }
  } catch (err) {
    console.error('File parsing error:', err)
    return NextResponse.json({ error: 'Failed to parse file content' }, { status: 500 })
  }

  // Save file to disk
  const uploadsDir = path.join(process.cwd(), 'uploads')
  await mkdir(uploadsDir, { recursive: true })
  const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
  await writeFile(path.join(uploadsDir, filename), buffer)

  // Create document from file content
  const title = file.name.replace(/\.[^.]+$/, '') || 'Uploaded Document'
  const document = await prisma.document.create({
    data: {
      title,
      content: tiptapContent,
      ownerId: session.user.id,
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: true,
    },
  })

  return NextResponse.json(
    {
      document,
      message: `File "${file.name}" imported successfully as a new document`,
    },
    { status: 201 }
  )
}
