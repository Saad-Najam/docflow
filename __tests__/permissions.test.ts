import { canDelete, canEdit, canShare, resolvePermission } from '@/lib/permissions'

describe('resolvePermission', () => {
  const shares = [
    { userId: 'bob', permission: 'edit' },
    { userId: 'carol', permission: 'view' },
  ]

  test('owner always resolves to owner', () => {
    expect(resolvePermission('alice', 'alice', shares)).toBe('owner')
  })
  test('shared users get their granted level', () => {
    expect(resolvePermission('alice', 'bob', shares)).toBe('edit')
    expect(resolvePermission('alice', 'carol', shares)).toBe('view')
  })
  test('strangers get no access', () => {
    expect(resolvePermission('alice', 'dave', shares)).toBeNull()
  })
  test('unknown permission strings degrade to view, never edit', () => {
    expect(resolvePermission('alice', 'eve', [{ userId: 'eve', permission: 'admin' }])).toBe('view')
  })
  test('capability helpers', () => {
    expect([canEdit('owner'), canEdit('edit'), canEdit('view'), canEdit(null)]).toEqual([true, true, false, false])
    expect([canDelete('owner'), canDelete('edit'), canDelete('view')]).toEqual([true, false, false])
    expect([canShare('owner'), canShare('edit'), canShare('view')]).toEqual([true, false, false])
  })
})
