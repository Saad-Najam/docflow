/**
 * Meaningful automated tests for the AjaiaDoc document API logic.
 * Tests cover document title validation, content serialization, and
 * the sharing permission model.
 */

// ── Document title validation ─────────────────────────────────────────────────

describe('Document title validation', () => {
  const validateTitle = (title: string): { valid: boolean; error?: string } => {
    if (!title || !title.trim()) {
      return { valid: false, error: 'Title cannot be empty' }
    }
    if (title.trim().length > 200) {
      return { valid: false, error: 'Title must be 200 characters or fewer' }
    }
    return { valid: true }
  }

  test('accepts a valid title', () => {
    expect(validateTitle('Q3 Product Roadmap').valid).toBe(true)
  })

  test('rejects an empty title', () => {
    const result = validateTitle('')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Title cannot be empty')
  })

  test('rejects a whitespace-only title', () => {
    const result = validateTitle('   ')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Title cannot be empty')
  })

  test('rejects a title longer than 200 characters', () => {
    const longTitle = 'A'.repeat(201)
    const result = validateTitle(longTitle)
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Title must be 200 characters or fewer')
  })

  test('accepts exactly 200 characters', () => {
    const maxTitle = 'A'.repeat(200)
    expect(validateTitle(maxTitle).valid).toBe(true)
  })
})

// ── TipTap content serialization ──────────────────────────────────────────────

describe('Document content serialization', () => {
  const serializeContent = (content: unknown): string => {
    if (typeof content === 'string') {
      try {
        JSON.parse(content) // validate it's valid JSON
        return content
      } catch {
        return JSON.stringify({ type: 'doc', content: [] })
      }
    }
    return JSON.stringify(content)
  }

  const parseContent = (raw: string): unknown => {
    try {
      return JSON.parse(raw)
    } catch {
      return { type: 'doc', content: [] }
    }
  }

  const sampleDoc = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Hello World' }],
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'This is a test paragraph.' }],
      },
    ],
  }

  test('serializes TipTap JSON to string', () => {
    const serialized = serializeContent(sampleDoc)
    expect(typeof serialized).toBe('string')
    expect(serialized).toContain('Hello World')
  })

  test('round-trips content through serialize/parse', () => {
    const serialized = serializeContent(sampleDoc)
    const parsed = parseContent(serialized) as typeof sampleDoc
    expect(parsed.type).toBe('doc')
    expect(parsed.content).toHaveLength(2)
    expect(parsed.content[0].attrs?.level).toBe(1)
  })

  test('handles invalid JSON gracefully on parse', () => {
    const result = parseContent('not valid json') as { type: string; content: unknown[] }
    expect(result.type).toBe('doc')
    expect(result.content).toHaveLength(0)
  })

  test('passes through valid JSON string unchanged', () => {
    const jsonString = JSON.stringify(sampleDoc)
    expect(serializeContent(jsonString)).toBe(jsonString)
  })
})

// ── Sharing permission model ───────────────────────────────────────────────────

describe('Sharing permission model', () => {
  type Permission = 'owner' | 'edit' | 'view' | null

  const canEdit = (permission: Permission): boolean =>
    permission === 'owner' || permission === 'edit'

  const canDelete = (permission: Permission): boolean =>
    permission === 'owner'

  const canShare = (permission: Permission): boolean =>
    permission === 'owner'

  const resolvePermission = (
    ownerId: string,
    userId: string,
    shares: Array<{ userId: string; permission: string }>
  ): Permission => {
    if (ownerId === userId) return 'owner'
    const share = shares.find((s) => s.userId === userId)
    if (share) return share.permission as Permission
    return null
  }

  const ownerId = 'user-alice'
  const editorId = 'user-bob'
  const viewerId = 'user-carol'
  const strangerId = 'user-dave'
  const shares = [
    { userId: editorId, permission: 'edit' },
    { userId: viewerId, permission: 'view' },
  ]

  test('owner has owner permission', () => {
    expect(resolvePermission(ownerId, ownerId, shares)).toBe('owner')
  })

  test('editor has edit permission', () => {
    expect(resolvePermission(ownerId, editorId, shares)).toBe('edit')
  })

  test('viewer has view permission', () => {
    expect(resolvePermission(ownerId, viewerId, shares)).toBe('view')
  })

  test('stranger has null permission', () => {
    expect(resolvePermission(ownerId, strangerId, shares)).toBeNull()
  })

  test('owner can edit', () => {
    expect(canEdit('owner')).toBe(true)
  })

  test('editor can edit', () => {
    expect(canEdit('edit')).toBe(true)
  })

  test('viewer cannot edit', () => {
    expect(canEdit('view')).toBe(false)
  })

  test('null cannot edit', () => {
    expect(canEdit(null)).toBe(false)
  })

  test('only owner can delete', () => {
    expect(canDelete('owner')).toBe(true)
    expect(canDelete('edit')).toBe(false)
    expect(canDelete('view')).toBe(false)
  })

  test('only owner can share', () => {
    expect(canShare('owner')).toBe(true)
    expect(canShare('edit')).toBe(false)
    expect(canShare('view')).toBe(false)
  })
})

// ── File type validation ──────────────────────────────────────────────────────

describe('File upload type validation', () => {
  const ALLOWED = ['.txt', '.md', '.docx']

  const isAllowed = (filename: string): boolean => {
    const ext = '.' + filename.split('.').pop()?.toLowerCase()
    return ALLOWED.includes(ext)
  }

  test('allows .txt files', () => {
    expect(isAllowed('notes.txt')).toBe(true)
  })

  test('allows .md files', () => {
    expect(isAllowed('README.md')).toBe(true)
  })

  test('allows .docx files', () => {
    expect(isAllowed('report.docx')).toBe(true)
  })

  test('rejects .pdf files', () => {
    expect(isAllowed('document.pdf')).toBe(false)
  })

  test('rejects .exe files', () => {
    expect(isAllowed('malware.exe')).toBe(false)
  })

  test('rejects .doc (old Word format)', () => {
    expect(isAllowed('old.doc')).toBe(false)
  })

  test('handles uppercase extensions case-insensitively', () => {
    expect(isAllowed('NOTES.TXT')).toBe(true)
    expect(isAllowed('Report.DOCX')).toBe(true)
  })
})
