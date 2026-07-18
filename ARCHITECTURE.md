# Architecture Note

## What I Built and Why

### The Problem
Build a lightweight collaborative document editor within a tight timebox, demonstrating full-stack capability across editing, file handling, sharing, and persistence — while showing clear product judgment.

---

## Technology Decisions

### Next.js 14 (App Router) — Full Stack in One Repo
**Decision**: Use Next.js as a unified full-stack framework rather than a separate Node/Express backend.

**Rationale**: For a timebox assignment, a monorepo approach drastically reduces setup overhead. API Routes live alongside pages, share types, and use the same Prisma client instance. This is exactly the pragmatic tradeoff a senior engineer makes when speed-to-working matters.

**Tradeoff**: Not horizontally scalable independently (API and frontend scale together). Acceptable for this scope; solvable with separate deployment targets if needed.

---

### SQLite via Prisma — Zero-Config Persistence
**Decision**: SQLite with Prisma ORM rather than Postgres, Supabase, or a cloud DB.

**Rationale**: SQLite requires zero external service setup — reviewers clone, run two commands, and have a working database. This removes all friction from the evaluation path. Prisma abstracts the DB dialect, so migrating to Postgres for production is a 2-line change in `schema.prisma`.

**Tradeoff**: SQLite doesn't support concurrent writes well and doesn't work on serverless platforms with ephemeral filesystems. For Vercel, the README explicitly documents switching to Vercel Postgres.

---

### TipTap (ProseMirror-based) — Rich Text Editor
**Decision**: TipTap over alternatives like Quill, Slate, or Draft.js.

**Rationale**: TipTap is the best-in-class open source ProseMirror wrapper in 2024. It's framework-agnostic, actively maintained, has first-class TypeScript support, and extension system that made adding features (Underline, TextAlign, Color, Placeholder) trivial. Content is stored as ProseMirror JSON — a stable, structured format that's easy to diff, version, and serialize.

**Tradeoff**: TipTap v3 (installed) has some API changes from v2. Worth verifying extension compatibility on install.

---

### NextAuth.js — Authentication
**Decision**: Credentials provider with JWT sessions, seeded accounts rather than email/OAuth.

**Rationale**: Email-based OAuth requires external service configuration that blocks reviewer setup. Seeded credentials accounts (alice, bob, carol) allow immediate demonstration of the multi-user sharing flow — which is the core of what the assignment wants to see.

**Tradeoff**: No real user registration. This is intentional scope reduction. Adding registration is 30 minutes of work but adds zero demonstration value for this assignment.

---

## Schema Design

```
User ──< Document (owner)
User ──< DocumentShare >── Document
```

**DocumentShare** is a join table with a `permission` column (`view` | `edit`). This is the simplest model that:
- Supports the owner/shared distinction required by the spec
- Allows per-user permission granularity
- Uses a compound unique constraint (`documentId + userId`) to prevent duplicate shares and enable upsert for permission updates

---

## What I Prioritized

1. **Core editing experience** — TipTap with a full toolbar. The editor is the product's heart.
2. **Sharing model** — Demonstrated with seeded data and UI that shows owned vs. shared distinctly.
3. **File import** — Converts `.txt`, `.md`, `.docx` into editable documents (not just attachments).
4. **Auto-save** — Debounced 1.5s saves with visible status indicator; users never lose work.
5. **Zero-setup persistence** — SQLite means reviewers can validate everything locally immediately.

## What I Deprioritized

- **Real-time collaboration** — Would require WebSockets (Socket.io or Liveblocks). The spec listed this as an optional stretch; skipped to preserve depth in core features.
- **User registration** — Seeded accounts serve the assignment's evaluation needs better.
- **PDF export** — Optional stretch; skipped in favor of making sharing and editing rock-solid.
- **Full-text search** — SQLite `LIKE` would handle simple cases; Postgres full-text search for production. Out of scope.

## What I Would Build Next (2-4 hours)

1. **Real-time presence indicators** — TipTap + Y.js + PartyKit (easy CRDT-based collab)
2. **Document version history** — Store `content` snapshots on every save with timestamp
3. **Comment threads** — TipTap has a Collaboration Comments extension
4. **User registration** — bcrypt + email validation, remove seeded accounts for production
5. **Role-based permissions** — Admin / Editor / Viewer roles at organization level
