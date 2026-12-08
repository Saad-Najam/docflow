# AjaiaDoc — lightweight collaborative document editor

A small full-stack document editor built for the Ajaia AI-Native Full Stack Developer assignment:
create / rename / edit rich-text documents, import files, share with other users (view or edit),
and persist everything.

**Live demo:** https://docflow-kohl.vercel.app (accounts in [SUBMISSION.md](SUBMISSION.md)) · **Stack:** Next.js 14 (App Router) · TypeScript · TipTap · Prisma · SQLite/libSQL · NextAuth

| Doc | What it covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | what I prioritized, design decisions, tradeoffs |
| [AI_WORKFLOW.md](AI_WORKFLOW.md) | how AI tools were used, what was changed/rejected, how it was verified |
| [SUBMISSION.md](SUBMISSION.md) | exact contents of the submission, test accounts, status |

## Features

- **Editor** — bold, italic, underline, strikethrough, H1–H3, bullet & numbered lists, alignment, blockquote, inline code, text colour, undo/redo, clear formatting.
- **Auto-save** — debounced (1.5 s) with a visible Saving / Saved / Unsaved indicator; pending edits are flushed if you close the tab.
- **Rename** — click the title in the editor header.
- **File upload → editable document** — `.txt`, `.md`, `.docx` (max 10 MB). Structure is preserved: markdown headings/lists/quotes/bold/italic and Word headings/lists/bold/italic map onto the editor's formatting. Other file types are rejected with a clear message (also shown in the upload dialog).
- **Sharing** — owner shares by email as **Can view** or **Can edit**, changes the level, or revokes access. Dashboard has *My documents* and *Shared with me* tabs with badges; view-only users get a read-only editor with no toolbar.
- **Auth** — credentials login with seeded demo accounts (no registration, by design — see ARCHITECTURE.md).
- **Persistence** — documents, formatting (stored as ProseMirror JSON) and shares survive refresh and restarts.

## Run locally

Requires Node.js 18+ (developed on Node 24) and npm.

```bash
git clone https://github.com/Saad-Najam/docflow.git
cd docflow
npm install
cp .env.example .env      # defaults work as-is for local dev
npm run db:setup          # creates ./dev.db, applies the schema, seeds demo data
npm run dev               # http://localhost:3000
```

`npm run db:setup` is idempotent; `npm run db:reset` wipes and re-seeds.

### Demo accounts (password `ajaia123`)

| User | Email | Role on "Q3 Product Roadmap" |
|---|---|---|
| Alice Johnson | alice@ajaia.com | owner |
| Bob Smith | bob@ajaia.com | can edit |
| Carol Davis | carol@ajaia.com | can view |

**Sharing walkthrough:** sign in as Alice → open *Q3 Product Roadmap* → **Share** (try adding Bob/Carol or changing a level) → sign out → sign in as Bob (*Shared with me* → editable) → sign in as Carol (read-only, "View only" badge).

## Tests

```bash
npm test          # 44 tests, ~15 s
npm run typecheck
npm run lint
```

- `permissions`, `validation`, `import` — unit tests of the real modules the API routes use.
- `api.integration` — runs the real route handlers against a temporary SQLite database (only the session lookup is faked) and checks the full sharing path: owner / editor / viewer / stranger, `404` for non-members, `403` for read-only writes, revoke, cascade delete, input validation, and markdown/unsupported-file uploads.

## Deploy (Vercel + Turso, both free)

SQLite files can't persist on Vercel's serverless filesystem, so production uses a hosted **Turso** (libSQL) database. It is the same SQLite dialect and the same code path as local dev (`lib/prisma.ts`); only the URL changes.

1. Create a free database at [turso.tech](https://turso.tech) (dashboard or CLI) and a database auth token.
2. Create the schema and demo data in it, from your machine:
   ```bash
   DATABASE_URL="libsql://<db>.turso.io" DATABASE_AUTH_TOKEN="<token>" npm run db:setup
   ```
   (PowerShell: `$env:DATABASE_URL="..."; $env:DATABASE_AUTH_TOKEN="..."; npm run db:setup`)
3. Import the GitHub repo in Vercel and set environment variables:
   `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `NEXTAUTH_SECRET` (e.g. `openssl rand -base64 32`).
4. Deploy. `postinstall` runs `prisma generate`; no other build config is needed.

## Project layout

```
app/api/…            REST routes: documents, documents/[id], documents/[id]/share, upload, users, auth
app/{login,dashboard,documents/[id]}   pages
components/          editor (TipTap + toolbar), ShareModal, UploadModal
lib/permissions.ts   owner/edit/view rules (pure)
lib/validation.ts    title/content/email/upload validation (pure)
lib/import.ts        .txt/.md → editor JSON;  lib/importDocx.ts  .docx → editor JSON
lib/api.ts           shared route helpers (session, access check)
lib/prisma.ts        Prisma client on the libSQL adapter
scripts/db-setup.ts  schema bootstrap + seed (local file or Turso)
prisma/              schema, migration, seed data
__tests__/           unit + integration tests
docs/screenshots/    UI screenshots
```

## Known limitations

See [SUBMISSION.md](SUBMISSION.md#what-is-incomplete--deprioritized): no real-time co-editing (concurrent saves are last-write-wins), no registration, no export/version history.
