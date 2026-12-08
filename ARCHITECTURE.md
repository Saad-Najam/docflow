# Architecture note

## Goal and scope

Ship the strongest *working* slice of a Google-Docs-style editor in the timebox: create/rename/edit/save documents, file import, simple sharing, persistence, deployable. I optimised for **correct access control and a trustworthy editing/saving loop** over breadth, and cut real-time co-editing, registration and export deliberately.

## Stack and why

| Choice | Why | Tradeoff |
|---|---|---|
| **Next.js 14 App Router, one repo** | UI and API routes share types and one deploy; least setup for reviewers. | Frontend/API scale together — fine at this scope. |
| **TipTap (ProseMirror)** | Mature rich-text engine; documents are stored as structured JSON, so formatting is preserved exactly and is easy to validate, diff and version later. | Stored JSON needs validation on write (done). |
| **Prisma + SQLite via the libSQL adapter** | Zero-setup locally (`file:./dev.db`); the *same code path* talks to hosted Turso in production, so Vercel deployment needs no code change. Replaced an earlier better-sqlite3 setup that could not run on Vercel's read-only serverless filesystem. | SQLite single-writer; fine here. A Postgres move is a schema-provider + adapter change. |
| **NextAuth credentials + JWT sessions** | Lets reviewers sign in as three seeded users immediately and see the sharing flow end-to-end, with no external provider. | No registration/password reset (intentional). |

## Data model

```
User ──< Document (owner)
User ──< DocumentShare >── Document      unique(documentId, userId), permission = 'view' | 'edit'
```

One join table gives: a single owner per document, per-user access levels, idempotent re-sharing (upsert changes the level), and cascade deletion of shares with the document.

## Access control

All rules live in `lib/permissions.ts` (`resolvePermission`, `canEdit`, `canDelete`, `canShare`) and are applied server-side by every route through `lib/api.ts#getDocumentWithAccess`:

- A user with **no** access gets **404**, identical to a non-existent id (document ids can't be probed).
- A viewer attempting a write gets **403**; only the owner can share/revoke/delete.
- The UI mirrors this (read-only editor and no toolbar for viewers, Share button for owners) but the UI is never the enforcement point.
- Unknown permission strings degrade to `view`, never `edit`.

## Validation and error handling

`lib/validation.ts` (pure, unit-tested) validates title (non-empty, ≤200), content (must be a JSON string of `type: "doc"`, ≤2 MB), share permission, email (trimmed + lower-cased) and uploads (extension allow-list, non-empty, ≤10 MB). Routes return structured `{ error }` JSON with accurate status codes (400/401/403/404/422); the UI surfaces these as toasts. Because validation and permission logic are shared modules, the tests exercise the same code the routes run — they are not re-implementations.

## File import

`.txt` → paragraphs; `.md` → headings, bullet/numbered lists, blockquotes, bold/italic/code (small purpose-built converter, `lib/import.ts`); `.docx` → mammoth HTML → TipTap JSON through the **same extension set as the editor** (`lib/editorExtensions.ts`), so imported content can only contain nodes the editor can represent. Import creates a new editable document owned by the uploader. The original binary is not stored (nothing needs it, and serverless filesystems are read-only).

## Saving

Edits are debounced (1.5 s) and sent as whole-document `PUT`s. A save is only marked "Saved" if no newer edit happened while it was in flight; pending edits are flushed on tab close/navigation (`keepalive` fetch). Viewers never emit saves. Known limit: whole-document **last-write-wins** if two people edit the same document at once.

## What I prioritized

1. Server-enforced sharing semantics and tests for them (owner/edit/view/stranger, revoke, cascade).
2. A reliable edit → autosave → reopen loop with structure preserved.
3. Import that keeps structure instead of flattening to text.
4. A deployment path that actually persists data for reviewers at zero cost.

## What I deprioritized (and why)

- **Real-time collaboration / presence** — needs CRDT + a websocket host; would have come at the expense of the items above. First thing I'd add (Yjs + TipTap Collaboration).
- **Registration, password reset, org-level roles** — seeded users are enough to demonstrate sharing.
- **Export, comments, version history** — optional stretch; version history is the easiest next step (snapshot on save).
- **Rate limiting, audit log, virus scanning of uploads** — out of scope for a take-home; noted as production gaps.

## Next 2–4 hours

1. Version history (snapshot on save + restore) — low risk, high value.
2. Yjs-based co-editing with presence and remote cursors.
3. Markdown/PDF export.
4. Registration + invitation-by-email for users who don't yet exist.
