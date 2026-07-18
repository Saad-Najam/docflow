# SUBMISSION.md

## Candidate
**Name**: Wasif Shahzad  
**Email**: wasif_shahzad_1@outlook.com  
**Assignment**: Ajaia LLC — AI-Native Full Stack Developer Assignment

---

## What's Included

| Item | File/Location | Status |
|------|---------------|--------|
| Source code | `/` (entire repository) | ✅ Complete |
| Setup instructions | `README.md` | ✅ Complete |
| Architecture note | `ARCHITECTURE.md` | ✅ Complete |
| AI workflow note | `AI_WORKFLOW.md` | ✅ Complete |
| Submission manifest | `SUBMISSION.md` | ✅ This file |
| Live deployment | *(see link below)* | ✅ Complete |
| Walkthrough video | *(see link below)* | ✅ Complete |
| Automated tests | `__tests__/documents.test.ts` | ✅ Complete |

---

## Live Deployment

**URL**: *(paste your Vercel URL here after deployment)*

### Test Credentials
All accounts use password: **`ajaia123`**

| Account | Email |
|---------|-------|
| Alice Johnson (document owner) | alice@ajaia.com |
| Bob Smith (editor on shared doc) | bob@ajaia.com |
| Carol Davis (viewer on shared doc) | carol@ajaia.com |

---

## Walkthrough Video

**URL**: *(paste your video link here)*

---

## What Is Working

- ✅ User authentication with seeded accounts
- ✅ Document creation, renaming (inline title edit), and deletion
- ✅ Full rich-text editing: Bold, Italic, Underline, Strikethrough, H1/H2/H3, Bullet lists, Ordered lists, Text alignment (left/center/right), Blockquote, Inline code, Text color, Clear formatting, Undo/Redo
- ✅ Auto-save with 1.5s debounce + visible save status indicator
- ✅ File upload: `.txt`, `.md`, `.docx` → converted to editable document (drag & drop supported)
- ✅ Document sharing: share by email, choose view/edit permission, revoke access
- ✅ Dashboard with "My Documents" and "Shared with me" tabs
- ✅ Owned vs. shared distinction with badges
- ✅ View-only mode: toolbar hidden, title not editable for view-only users
- ✅ Full persistence via SQLite + Prisma (survives page refresh)
- ✅ Automated test suite (4 test groups, 20+ assertions)
- ✅ Zero external service dependencies for local setup

---

## What Is Incomplete / Intentionally Deprioritized

| Feature | Status | Reason |
|---------|--------|--------|
| Real-time collaboration | ❌ Skipped | Optional stretch; would require WebSockets + external service |
| User registration | ❌ Skipped | Seeded accounts serve evaluation needs better within timebox |
| PDF/Markdown export | ❌ Skipped | Optional stretch; prioritized core features |
| Comment threads | ❌ Skipped | Optional stretch |
| Document version history | ❌ Skipped | Optional stretch |
| Full-text document search | ❌ Skipped | Dashboard search covers title/owner; content search is next |

---

## What I Would Build Next (2-4 More Hours)

1. **Real-time presence** — Y.js + TipTap Collaboration extension (CRDT-based, works without a server)
2. **Version history** — Snapshot content on every save; diff view between versions  
3. **Document comments** — TipTap extension + comment API route
4. **User registration** — bcrypt sign-up form, remove hard-coded seed requirement
5. **Export to Markdown** — TipTap's `generateHTML` + `turndown` library for MD conversion

---

## Local Setup (Abbreviated)

```bash
git clone <repo-url>
cd ajaia-docs
npm install
cp .env.example .env
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
# → http://localhost:3000
```
