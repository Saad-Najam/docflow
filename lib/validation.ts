/**
 * Input validation shared by the API routes. Every function returns a result
 * object instead of throwing so routes can map failures to 400 responses.
 */
export const MAX_TITLE_LENGTH = 200
export const MAX_CONTENT_BYTES = 2 * 1024 * 1024 // 2 MB of serialized editor JSON
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB, matches the UI copy
export const ALLOWED_UPLOAD_EXTENSIONS = ['.txt', '.md', '.docx'] as const

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export function validateTitle(input: unknown): Result<string> {
  if (typeof input !== 'string' || !input.trim()) {
    return { ok: false, error: 'Title cannot be empty' }
  }
  const title = input.trim()
  if (title.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer` }
  }
  return { ok: true, value: title }
}

/** Content is stored as a serialized ProseMirror/TipTap JSON document. */
export function validateContent(input: unknown): Result<string> {
  if (typeof input !== 'string') {
    return { ok: false, error: 'Content must be a JSON string' }
  }
  if (Buffer.byteLength(input, 'utf8') > MAX_CONTENT_BYTES) {
    return { ok: false, error: 'Document is too large (2 MB limit)' }
  }
  try {
    const parsed = JSON.parse(input)
    if (!parsed || typeof parsed !== 'object' || parsed.type !== 'doc') {
      return { ok: false, error: 'Content is not a valid document' }
    }
  } catch {
    return { ok: false, error: 'Content is not valid JSON' }
  }
  return { ok: true, value: input }
}

export function validateSharePermission(input: unknown): Result<'view' | 'edit'> {
  if (input === 'view' || input === 'edit') return { ok: true, value: input }
  return { ok: false, error: 'Invalid permission. Use "view" or "edit"' }
}

export function normalizeEmail(input: unknown): Result<string> {
  if (typeof input !== 'string') return { ok: false, error: 'Email is required' }
  const email = input.trim().toLowerCase()
  if (!email) return { ok: false, error: 'Email is required' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address' }
  }
  return { ok: true, value: email }
}

export function getExtension(filename: string): string {
  const i = filename.lastIndexOf('.')
  return i === -1 ? '' : filename.slice(i).toLowerCase()
}

export function validateUpload(filename: string, size: number): Result<string> {
  const ext = getExtension(filename)
  if (!(ALLOWED_UPLOAD_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      ok: false,
      error: `Unsupported file type. Supported formats: ${ALLOWED_UPLOAD_EXTENSIONS.join(', ')}`,
    }
  }
  if (size === 0) return { ok: false, error: 'The file is empty' }
  if (size > MAX_UPLOAD_BYTES) return { ok: false, error: 'File is too large (10 MB limit)' }
  return { ok: true, value: ext }
}
