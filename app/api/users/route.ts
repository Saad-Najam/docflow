import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { errorResponse, getSessionUserId, userSelect } from '@/lib/api'

// GET /api/users?q=text - look up other users by name/email (for sharing)
export async function GET(req: NextRequest) {
  const userId = await getSessionUserId()
  if (!userId) return errorResponse('Unauthorized', 401)

  const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 100)

  const users = await prisma.user.findMany({
    where: {
      id: { not: userId },
      OR: [{ email: { contains: q } }, { name: { contains: q } }],
    },
    select: userSelect,
    take: 10,
  })
  return NextResponse.json(users)
}
