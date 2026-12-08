import {
  MAX_CONTENT_BYTES,
  normalizeEmail,
  validateContent,
  validateSharePermission,
  validateTitle,
  validateUpload,
} from '@/lib/validation'

describe('validateTitle', () => {
  test('trims and accepts a normal title', () => {
    expect(validateTitle('  Roadmap ')).toEqual({ ok: true, value: 'Roadmap' })
  })
  test.each(['', '   ', undefined, 42, null])('rejects %p', (v) => {
    expect(validateTitle(v).ok).toBe(false)
  })
  test('200 chars ok, 201 rejected', () => {
    expect(validateTitle('a'.repeat(200)).ok).toBe(true)
    expect(validateTitle('a'.repeat(201)).ok).toBe(false)
  })
})

describe('validateContent', () => {
  test('accepts a serialized doc', () => {
    expect(validateContent(JSON.stringify({ type: 'doc', content: [] })).ok).toBe(true)
  })
  test('rejects non-strings, bad JSON, and non-doc JSON', () => {
    expect(validateContent({ type: 'doc' }).ok).toBe(false)
    expect(validateContent('not json').ok).toBe(false)
    expect(validateContent('{}').ok).toBe(false)
    expect(validateContent('null').ok).toBe(false)
  })
  test('rejects oversized documents', () => {
    const big = JSON.stringify({ type: 'doc', pad: 'x'.repeat(MAX_CONTENT_BYTES) })
    expect(validateContent(big).ok).toBe(false)
  })
})

describe('share input', () => {
  test('permission must be view or edit', () => {
    expect(validateSharePermission('edit').ok).toBe(true)
    expect(validateSharePermission('view').ok).toBe(true)
    expect(validateSharePermission('owner').ok).toBe(false)
    expect(validateSharePermission(undefined).ok).toBe(false)
  })
  test('email is trimmed, lower-cased and format-checked', () => {
    expect(normalizeEmail('  Bob@Ajaia.COM ')).toEqual({ ok: true, value: 'bob@ajaia.com' })
    expect(normalizeEmail('nope').ok).toBe(false)
    expect(normalizeEmail('').ok).toBe(false)
    expect(normalizeEmail(5).ok).toBe(false)
  })
})

describe('validateUpload', () => {
  test.each(['a.txt', 'a.md', 'a.docx', 'REPORT.DOCX'])('accepts %s', (name) => {
    expect(validateUpload(name, 10).ok).toBe(true)
  })
  test.each(['a.pdf', 'a.exe', 'a.doc', 'noext'])('rejects %s', (name) => {
    expect(validateUpload(name, 10).ok).toBe(false)
  })
  test('rejects empty and oversized files', () => {
    expect(validateUpload('a.txt', 0).ok).toBe(false)
    expect(validateUpload('a.txt', 11 * 1024 * 1024).ok).toBe(false)
  })
})
