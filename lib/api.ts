import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { resolvePermission } from '@/lib/permissions'

export const EMPTY_DOC = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] })

export const userSelect = { id: true, name: true, email: true } as const

export const errorResponse = (error: string, status: number) =>
  NextResponse.json({ error }, { status })

/** Returns the signed-in user's id, or null when there is no session. */
export async function getSessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions)
  return session?.user?.id ?? null
}

/** Load a document with owner + shares and resolve the caller's permission. */
export async function getDocumentWithAccess(docId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: docId },
    include: {
      owner: { select: userSelect },
      shares: { include: { user: { select: userSelect } } },
    },
  })
  if (!document) return { document: null, permission: null }
  const permission = resolvePermission(document.ownerId, userId, document.shares)
  // Treat "no access" exactly like "does not exist" so ids can't be probed.
  return permission ? { document, permission } : { document: null, permission: null }
}
