import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { EMPTY_DOC, errorResponse, getSessionUserId, userSelect } from '@/lib/api'
import { validateContent, validateTitle } from '@/lib/validation'

const include = {
  owner: { select: userSelect },
  shares: { include: { user: { select: userSelect } } },
}

// GET /api/documents - documents the user owns + documents shared with them
export async function GET() {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: userId },
      include,
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.documentShare.findMany({
      where: { userId },
      include: { document: { include } },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return NextResponse.json({
    owned,
    shared: shared.map((s) => ({ ...s.document, permission: s.permission })),
  })
}

// POST /api/documents - create a new document
export async function POST(req: NextRequest) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const body = await req.json().catch(() => ({}))

  const title = validateTitle(body.title ?? 'Untitled Document')
  if (!title.ok) return errorResponse(title.error, 400)

  const content = validateContent(body.content ?? EMPTY_DOC)
  if (!content.ok) return errorResponse(content.error, 400)

  const document = await prisma.document.create({
    data: { title: title.value, content: content.value, ownerId: userId },
    include,
  })
  return NextResponse.json(document, { status: 201 })
}
