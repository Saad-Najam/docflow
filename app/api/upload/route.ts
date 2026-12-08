import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { errorResponse, getSessionUserId, userSelect } from '@/lib/api'
import { validateTitle, validateUpload } from '@/lib/validation'
import { markdownToDoc, textToDoc } from '@/lib/import'
import { docxToDoc } from '@/lib/importDocx'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// POST /api/upload - import a .txt / .md / .docx file as a new editable document
export async function POST(req: NextRequest) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  let file: File | null = null
  try {
    const formData = await req.formData()
    const entry = formData.get('file')
    file = entry instanceof File ? entry : null
  } catch {
    return errorResponse('Invalid upload request', 400)
  }
  if (!file) return errorResponse('No file provided', 400)

  const check = validateUpload(file.name, file.size)
  if (!check.ok) return errorResponse(check.error, 400)

  const buffer = Buffer.from(await file.arrayBuffer())

  let doc
  try {
    if (check.value === '.docx') doc = await docxToDoc(buffer)
    else if (check.value === '.md') doc = markdownToDoc(buffer.toString('utf-8'))
    else doc = textToDoc(buffer.toString('utf-8'))
  } catch (err) {
    console.error('File parsing error:', err)
    return errorResponse('Could not read that file. Is it a valid .docx?', 422)
  }

  const baseName = file.name.replace(/\.[^.]+$/, '').trim()
  const title = validateTitle(baseName.slice(0, 200) || 'Uploaded Document')

  const document = await prisma.document.create({
    data: {
      title: title.ok ? title.value : 'Uploaded Document',
      content: JSON.stringify(doc),
      ownerId: userId,
    },
    include: { owner: { select: userSelect }, shares: true },
  })

  return NextResponse.json(
    { document, message: `File "${file.name}" imported successfully as a new document` },
    { status: 201 }
  )
}
