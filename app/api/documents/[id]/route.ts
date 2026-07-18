import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function getDocumentWithAccess(docId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: docId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  })

  if (!document) return { document: null, permission: null }

  if (document.ownerId === userId) {
    return { document, permission: 'owner' }
  }

  const share = document.shares.find((s) => s.userId === userId)
  if (share) {
    return { document, permission: share.permission }
  }

  return { document: null, permission: null }
}

// GET /api/documents/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { document, permission } = await getDocumentWithAccess(params.id, session.user.id)

  if (!document) {
    return NextResponse.json({ error: 'Document not found or access denied' }, { status: 404 })
  }

  return NextResponse.json({ ...document, permission })
}

// PUT /api/documents/[id] - update title or content
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { document, permission } = await getDocumentWithAccess(params.id, session.user.id)

  if (!document) {
    return NextResponse.json({ error: 'Document not found or access denied' }, { status: 404 })
  }

  if (permission === 'view') {
    return NextResponse.json({ error: 'Read-only access' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const { title, content } = body

  const updated = await prisma.document.update({
    where: { id: params.id },
    data: {
      ...(title !== undefined && { title }),
      ...(content !== undefined && { content }),
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  })

  return NextResponse.json({ ...updated, permission })
}

// DELETE /api/documents/[id] - only owner can delete
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const document = await prisma.document.findUnique({
    where: { id: params.id },
  })

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  if (document.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Only the owner can delete this document' }, { status: 403 })
  }

  await prisma.document.delete({ where: { id: params.id } })

  return NextResponse.json({ success: true })
}
