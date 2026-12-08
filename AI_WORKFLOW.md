# AI workflow note

## Tools used

- **Antigravity** (model: Claude Sonnet) — initial scaffold of the app (Next.js structure, Prisma schema, NextAuth, API routes, TipTap editor, UI styling).
- **Claude Code** (Claude Sonnet 5.5) — final audit, bug-fixing, test rewrite, deployment-readiness, documentation and verification pass.

## Where AI materially sped me up

- **Scaffolding (Antigravity):** project layout, Prisma schema with relations/cascades, NextAuth credentials flow, the CRUD/share/upload routes and the CSS design system — hours of boilerplate compressed into a first working draft.
- **Audit + verification (Claude Code):** reading every file, building and running the app, driving it with scripted HTTP and a real browser, and fixing what that surfaced — much faster than finding these by hand.

## What AI-generated output I changed or rejected

Original draft (Antigravity):
- **Changed:** debounce 2 s → 1.5 s for autosave.
- **Changed:** `multer`-style upload suggestion → native `Request.formData()`, the correct App Router pattern.
- **Changed / rejected:** simplified the share modal to a single email field instead of a typeahead.
- **Rejected:** Pusher-based real-time collaboration — requires an external account (breaks zero-config review) and it was optional stretch.

Audit pass (Claude Code) — the first draft *looked* complete but was not. I did not trust it; I ran it, and found:

1. **`next build` failed** (wrong TipTap `TextStyle` import, plus lint errors). The app could not have been deployed.
2. **`npm run db:seed` crashed** — inline JSON in the npm script is mangled by Windows quoting. Replaced with `tsx` and a single `db:setup` command.
3. **The "automated tests" tested copies of the logic defined inside the test file**, not the application — they could never fail. Deleted them; extracted real modules (`lib/permissions`, `lib/validation`, `lib/import`), made the routes use them, and wrote unit tests plus an integration test that runs the real route handlers against a real SQLite DB. Also removed a second, invalid Jest config that stopped Jest from running at all.
4. **Not deployable:** better-sqlite3 + a local `uploads/` write cannot work on Vercel. Moved to the libSQL adapter (same code path locally and on Turso) and dropped the disk write.
5. **Silent data loss:** edits made within the debounce window were dropped when closing the tab → flush on `beforeunload`/unmount.
6. **Viewers stuck on "Saving…"** and every document open fired a spurious save — TipTap's `setEditable` emits an update event. Fixed (`setEditable(x, false)` + guard) and verified 0 PUTs on viewer open.
7. **Share modal email field collapsed to a tiny box**, and the dashboard search icon overlapped its placeholder — found from screenshots, both caused by `.input-field { width:100% }` beating utility classes.
8. **Weak API validation** (no title length, content shape or size limits; case-sensitive share emails; upload type/size not enforced server-side despite the UI promising 10 MB).
9. Import flattened everything to plain paragraphs → now preserves headings, lists, bold/italic for `.md` and `.docx`.
10. Docs had another person's name, listed deployment/video as "complete" when they were not, and claimed the old tests covered the app — all corrected.

## How I verified correctness, UX and reliability

- `npm test` — 44 passing tests (unit + API integration incl. the owner/editor/viewer/stranger matrix, revoke, cascade, validation, uploads).
- `tsc --noEmit` and `next build` (type-check + lint) clean.
- Ran the **production build** and exercised it over real HTTP with NextAuth login: three users' lists, shared-doc visibility, `403` on a viewer write, `401` unauthenticated, `.md`/`.docx` upload (a generated .docx kept its heading and bold), and rejected `.pdf`.
- Drove the UI in headless Chrome: login → open → type → bold/underline → autosave indicator → reload → formatting persisted; zero console errors; viewer is read-only with no saves.
- Looked at screenshots of dashboard, editor, share modal and viewer (`docs/screenshots/`) — which is how bug 7 was caught.

## Honest assessment

AI was fastest at boilerplate and at exhaustive checking, and weakest at telling me when something merely *looked* done — the first draft passed my eyeball check and failed `next build`. Product judgment (what to cut, how sharing should behave, 404 vs 403, import fidelity, deployment path) stayed with me; every AI-written claim in this repo was either run or tested before I kept it.
