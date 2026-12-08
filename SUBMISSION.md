# SUBMISSION.md

**Candidate:** Syed Saad Najam  
**Assignment:** Ajaia LLC — AI-Native Full Stack Developer Assignment

## What is included

| Deliverable | Location | Status |
|---|---|---|
| Source code | this repository | ✅ |
| Setup / run instructions | [README.md](README.md) | ✅ |
| Architecture note | [ARCHITECTURE.md](ARCHITECTURE.md) | ✅ |
| AI workflow note | [AI_WORKFLOW.md](AI_WORKFLOW.md) | ✅ |
| Automated tests | [`__tests__/`](__tests__) — 4 files, 44 tests (`npm test`) | ✅ |
| Screenshots | [`docs/screenshots/`](docs/screenshots) | ✅ |
| This manifest | SUBMISSION.md | ✅ |
| Live product URL | see below | ⏳ pending — fill in after deploying (steps in README → *Deploy*) |
| Walkthrough video URL | `WALKTHROUGH.txt` + below | ⏳ pending — record and paste link |

## Live deployment

**URL:** _TODO — paste Vercel URL_

Deployed on Vercel with a hosted Turso (libSQL) database so data persists. If the URL is unavailable, the app runs locally in four commands (README → *Run locally*).

## Test accounts (password for all: `ajaia123`)

| Account | Email | Purpose |
|---|---|---|
| Alice Johnson | alice@ajaia.com | owns "Q3 Product Roadmap" and "Engineering Standards"; shares the roadmap |
| Bob Smith | bob@ajaia.com | **can edit** the roadmap (appears under *Shared with me*); owns "Meeting Notes - July" |
| Carol Davis | carol@ajaia.com | **can view** the roadmap (read-only) |

Suggested 2-minute review path: sign in as Alice → open the roadmap, bold/underline/heading some text → rename it → **Upload File** (a `.md` or `.docx`) → **Share** with a level → sign in as Bob (edit) and Carol (read-only).

## What works end to end

- Create, rename, edit (bold, italic, underline, strike, H1–H3, bullet/numbered lists, alignment, quote, code, colour), autosave, reopen — formatting persisted as structured JSON.
- Upload `.txt` / `.md` / `.docx` → new editable document, structure preserved; unsupported types and >10 MB rejected (stated in the UI and README).
- Sharing: owner, grant view/edit by email, change level, revoke; *My documents* vs *Shared with me* with badges; server-enforced permissions (viewer write → 403, non-member → 404).
- Persistence in SQLite (local) / Turso (deployed).
- Validation + error handling with user-visible messages; 44 automated tests; type-check, lint and production build all pass.

## What is incomplete / deprioritized

| Item | Status | Why |
|---|---|---|
| Real-time co-editing / presence | not built | optional stretch; saves are whole-document last-write-wins if two people edit simultaneously |
| User registration, password reset | not built | seeded accounts are enough to demonstrate sharing |
| Export (PDF/Markdown), comments, version history | not built | optional stretch |
| Hosted deployment + walkthrough video | **pending** (links above) | require the candidate's own accounts / recording |

## Next 2–4 hours

1. Version history (snapshot on save, restore).
2. Yjs real-time collaboration with presence.
3. Markdown/PDF export.
4. Registration and invite-by-email.
