/**
 * Access-control rules for documents. Pure functions (no DB access) so they can
 * be shared by every API route and unit-tested directly.
 */
export type SharePermission = 'view' | 'edit'
export type Permission = 'owner' | SharePermission

export interface ShareLike {
  userId: string
  permission: string
}

/** Resolve what a user may do with a document, or null if they have no access. */
export function resolvePermission(
  ownerId: string,
  userId: string,
  shares: ShareLike[]
): Permission | null {
  if (ownerId === userId) return 'owner'
  const share = shares.find((s) => s.userId === userId)
  if (!share) return null
  return share.permission === 'edit' ? 'edit' : 'view'
}

export const canEdit = (p: Permission | null): boolean => p === 'owner' || p === 'edit'
export const canDelete = (p: Permission | null): boolean => p === 'owner'
export const canShare = (p: Permission | null): boolean => p === 'owner'
