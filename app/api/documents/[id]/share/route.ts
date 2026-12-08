import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { normalizeEmail, validateSharePermission } from '@/lib/validation'

// GET /api/documents/[id]/share - list shares for a document
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const document = await prisma.document.findUnique({
    where: { id: params.id },
    include: {
      shares: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  })

  if (!document || document.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
  }

  return NextResponse.json(document.shares)
}

// POST /api/documents/[id]/share - share document with a user
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const document = await prisma.document.findUnique({
    where: { id: params.id },
  })

  if (!document || document.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
  }

  const body = await req.json().catch(() => ({}))

  const email = normalizeEmail(body.email)
  if (!email.ok) return NextResponse.json({ error: email.error }, { status: 400 })

  const perm = validateSharePermission(body.permission ?? 'view')
  if (!perm.ok) return NextResponse.json({ error: perm.error }, { status: 400 })
  const permission = perm.value

  const targetUser = await prisma.user.findUnique({
    where: { email: email.value },
    select: { id: true, name: true, email: true },
  })

  if (!targetUser) {
    return NextResponse.json({ error: 'No user found with that email' }, { status: 404 })
  }

  if (targetUser.id === session.user.id) {
    return NextResponse.json({ error: 'You cannot share a document with yourself' }, { status: 400 })
  }

  const share = await prisma.documentShare.upsert({
    where: {
      documentId_userId: {
        documentId: params.id,
        userId: targetUser.id,
      },
    },
    create: {
      documentId: params.id,
      userId: targetUser.id,
      permission,
    },
    update: { permission },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  })

  return NextResponse.json(share, { status: 201 })
}

// DELETE /api/documents/[id]/share?userId=xxx - revoke access
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const document = await prisma.document.findUnique({
    where: { id: params.id },
  })

  if (!document || document.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
  }

  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId')

  if (!userId) {
    return NextResponse.json({ error: 'userId query param required' }, { status: 400 })
  }

  await prisma.documentShare.deleteMany({
    where: {
      documentId: params.id,
      userId,
    },
  })

  return NextResponse.json({ success: true })
}
