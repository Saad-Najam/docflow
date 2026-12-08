import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { errorResponse, getDocumentWithAccess, getSessionUserId, userSelect } from '@/lib/api'
import { canDelete, canEdit } from '@/lib/permissions'
import { validateContent, validateTitle } from '@/lib/validation'

type Ctx = { params: { id: string } }

// GET /api/documents/[id]
export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const { document, permission } = await getDocumentWithAccess(params.id, userId)
  if (!document) return errorResponse('Document not found or access denied', 404)

  return NextResponse.json({ ...document, permission })
}

// PUT /api/documents/[id] - update title and/or content (owner or edit access)
export async function PUT(req: NextRequest, { params }: Ctx) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const { document, permission } = await getDocumentWithAccess(params.id, userId)
  if (!document) return errorResponse('Document not found or access denied', 404)
  if (!canEdit(permission)) return errorResponse('Read-only access', 403)

  const body = await req.json().catch(() => ({}))
  const data: { title?: string; content?: string } = {}

  if (body.title !== undefined) {
    const title = validateTitle(body.title)
    if (!title.ok) return errorResponse(title.error, 400)
    data.title = title.value
  }
  if (body.content !== undefined) {
    const content = validateContent(body.content)
    if (!content.ok) return errorResponse(content.error, 400)
    data.content = content.value
  }
  if (Object.keys(data).length === 0) return errorResponse('Nothing to update', 400)

  const updated = await prisma.document.update({
    where: { id: params.id },
    data,
    include: {
      owner: { select: userSelect },
      shares: { include: { user: { select: userSelect } } },
    },
  })
  return NextResponse.json({ ...updated, permission })
}

// DELETE /api/documents/[id] - owner only
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const { document, permission } = await getDocumentWithAccess(params.id, userId)
  if (!document) return errorResponse('Document not found', 404)
  if (!canDelete(permission)) return errorResponse('Only the owner can delete this document', 403)

  await prisma.document.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
