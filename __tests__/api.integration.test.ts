/**
 * Integration test: runs the real route handlers against a real (temporary)
 * SQLite database. Only the session lookup is faked, so the test covers the
 * actual access-control path: owner / edit / view / stranger.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { NextRequest } from 'next/server'

const dbFile = path.join(os.tmpdir(), `docflow-test-${process.pid}-${Date.now()}.db`)
process.env.DATABASE_URL = `file:${dbFile.replace(/\\/g, '/')}`
delete process.env.DATABASE_AUTH_TOKEN

let currentUser: string | null = null
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(async () => (currentUser ? { user: { id: currentUser } } : null)),
}))
jest.mock('@/lib/auth', () => ({ authOptions: {} }))

/* eslint-disable @typescript-eslint/no-var-requires */
const { createClient } = require('@libsql/client')
const { prisma } = require('@/lib/prisma')
const docs = require('@/app/api/documents/route')
const doc = require('@/app/api/documents/[id]/route')
const share = require('@/app/api/documents/[id]/share/route')
const upload = require('@/app/api/upload/route')

const json = (method: string, url: string, body?: unknown) =>
  new NextRequest(`http://localhost/${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: { id } })
const docJson = (text: string) =>
  JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })

let alice: string, bob: string, carol: string, dave: string

beforeAll(async () => {
  const client = createClient({ url: process.env.DATABASE_URL })
  const dir = path.join(process.cwd(), 'prisma', 'migrations')
  for (const m of fs.readdirSync(dir).filter((d) => !d.includes('.'))) {
    await client.executeMultiple(fs.readFileSync(path.join(dir, m, 'migration.sql'), 'utf8'))
  }
  client.close()
  const mk = (email: string) =>
    prisma.user.create({ data: { email, name: email.split('@')[0], password: 'x' } }).then((u: { id: string }) => u.id)
  ;[alice, bob, carol, dave] = await Promise.all(
    ['alice@t.com', 'bob@t.com', 'carol@t.com', 'dave@t.com'].map(mk)
  )
})

afterAll(async () => {
  await prisma.$disconnect()
  try {
    fs.rmSync(dbFile, { force: true })
  } catch {
    // Windows may still hold the file handle; the OS temp dir is cleaned up later.
  }
})

describe('documents + sharing API', () => {
  let docId: string

  test('requires a session', async () => {
    currentUser = null
    expect((await docs.GET()).status).toBe(401)
  })

  test('owner creates, renames and edits a document; content persists', async () => {
    currentUser = alice
    const created = await docs.POST(json('POST', 'api/documents', { title: 'Plan', content: docJson('v1') }))
    expect(created.status).toBe(201)
    docId = (await created.json()).id

    const renamed = await doc.PUT(json('PUT', '', { title: '  Plan B  ' }), ctx(docId))
    expect((await renamed.json()).title).toBe('Plan B')

    await doc.PUT(json('PUT', '', { content: docJson('v2') }), ctx(docId))
    const reopened = await (await doc.GET(json('GET', ''), ctx(docId))).json()
    expect(reopened.permission).toBe('owner')
    expect(reopened.content).toContain('v2')
  })

  test('rejects invalid titles and content with 400', async () => {
    currentUser = alice
    expect((await doc.PUT(json('PUT', '', { title: '   ' }), ctx(docId))).status).toBe(400)
    expect((await doc.PUT(json('PUT', '', { content: 'garbage' }), ctx(docId))).status).toBe(400)
    expect((await docs.POST(json('POST', 'api/documents', { title: 'x'.repeat(201) }))).status).toBe(400)
  })

  test('strangers cannot see the document (404, not 403)', async () => {
    currentUser = dave
    expect((await doc.GET(json('GET', ''), ctx(docId))).status).toBe(404)
  })

  test('owner shares with edit + view; validation and self-share errors', async () => {
    currentUser = alice
    const post = (body: unknown) => share.POST(json('POST', '', body), ctx(docId))
    expect((await post({ email: 'BOB@t.com', permission: 'edit' })).status).toBe(201) // case-insensitive
    expect((await post({ email: 'carol@t.com', permission: 'view' })).status).toBe(201)
    expect((await post({ email: 'nobody@t.com' })).status).toBe(404)
    expect((await post({ email: 'alice@t.com' })).status).toBe(400)
    expect((await post({ email: 'bob@t.com', permission: 'admin' })).status).toBe(400)
    expect((await post({ email: 'not-an-email' })).status).toBe(400)
  })

  test('shared docs appear under "shared", owned under "owned"', async () => {
    currentUser = bob
    const bobList = await (await docs.GET()).json()
    expect(bobList.owned).toHaveLength(0)
    expect(bobList.shared.map((d: { id: string }) => d.id)).toEqual([docId])
    expect(bobList.shared[0].permission).toBe('edit')

    currentUser = alice
    const aliceList = await (await docs.GET()).json()
    expect(aliceList.owned.map((d: { id: string }) => d.id)).toContain(docId)
  })

  test('editor can edit but not delete or re-share; viewer is read-only', async () => {
    currentUser = bob
    expect((await doc.PUT(json('PUT', '', { content: docJson('bob') }), ctx(docId))).status).toBe(200)
    expect((await doc.DELETE(json('DELETE', ''), ctx(docId))).status).toBe(403)
    expect((await share.POST(json('POST', '', { email: 'dave@t.com' }), ctx(docId))).status).toBe(404)

    currentUser = carol
    expect((await doc.GET(json('GET', ''), ctx(docId))).status).toBe(200)
    expect((await doc.PUT(json('PUT', '', { content: docJson('carol') }), ctx(docId))).status).toBe(403)
  })

  test('revoking access removes it immediately', async () => {
    currentUser = alice
    const del = await share.DELETE(json('DELETE', `?userId=${carol}`), ctx(docId))
    expect(del.status).toBe(200)
    currentUser = carol
    expect((await doc.GET(json('GET', ''), ctx(docId))).status).toBe(404)
  })

  test('upload: markdown becomes a structured, editable document', async () => {
    currentUser = alice
    const fd = new FormData()
    fd.append('file', new File(['# Notes\n\n- a\n- b\n'], 'notes.md', { type: 'text/markdown' }))
    const res = await upload.POST(new NextRequest('http://localhost/api/upload', { method: 'POST', body: fd }))
    expect(res.status).toBe(201)
    const { document } = await res.json()
    expect(document.title).toBe('notes')
    expect(JSON.parse(document.content).content.map((n: { type: string }) => n.type)).toEqual(['heading', 'bulletList'])
  })

  test('upload: unsupported types are rejected with a clear error', async () => {
    currentUser = alice
    const fd = new FormData()
    fd.append('file', new File(['%PDF'], 'x.pdf'))
    const res = await upload.POST(new NextRequest('http://localhost/api/upload', { method: 'POST', body: fd }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/Unsupported file type/)
  })

  test('only the owner can delete; cascade removes shares', async () => {
    currentUser = alice
    expect((await doc.DELETE(json('DELETE', ''), ctx(docId))).status).toBe(200)
    expect(await prisma.documentShare.count({ where: { documentId: docId } })).toBe(0)
  })
})
