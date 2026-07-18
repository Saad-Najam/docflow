# AI Workflow Note

## Tools Used

- **Antigravity (Google DeepMind)** — Primary coding assistant used throughout the project
- **Claude Sonnet 4.6** — Model powering Antigravity for code generation and architectural decisions

---

## Where AI Materially Sped Up My Work

### 1. Scaffolding and Boilerplate (~60% time saved)
The most impactful use. Setting up the full Next.js App Router structure with TypeScript, Prisma schema, NextAuth config, and all the API route files would typically take 2-3 hours. With AI assistance generating well-structured, idiomatic code for each file, this was done in ~45 minutes.

Specifically fast:
- Prisma schema with proper relations and cascade deletes
- NextAuth credentials provider + JWT callback chain
- All 5 API routes with proper error handling and session validation

### 2. TipTap Integration (~50% time saved)
TipTap v3 has some documentation gaps. AI helped me immediately get the extension configuration right (particularly `StarterKit.configure` + individual extensions), avoiding the typical 30-60 minutes of reading docs and trial-and-error.

### 3. CSS Design System (~40% time saved)
Generating the complete CSS custom property system (Catppuccin Mocha palette), utility classes (`.btn-primary`, `.card`, `.badge-*`), TipTap editor styles, and animation keyframes in one shot saved significant iteration time.

---

## What AI-Generated Output I Changed or Rejected

### Changed: Auto-save timing
Initial suggestion was a 2-second debounce. I changed it to 1.5 seconds — slightly more responsive without being too aggressive on API calls.

### Changed: File upload implementation
Initial AI suggestion used `multer` middleware, which doesn't work well with Next.js App Router (no Express middleware). I redirected to use the native `Request.formData()` API with `File.arrayBuffer()`, which is the correct App Router pattern.

### Changed: Share modal UX
Initial version had a separate "search users" step before sharing. I simplified to a single email input with direct share — faster, less code, and clearer for the demo scenario.

### Rejected: Real-time collab via Pusher
AI suggested adding Pusher for real-time updates as it's "easy to add." I rejected this because:
1. It requires external service registration (breaks zero-config reviewer setup)
2. The spec listed real-time collaboration as optional stretch
3. Prioritizing depth in core features was the right tradeoff for the timebox

### Rejected: Complex user search autocomplete in share modal
AI suggested building a debounced typeahead. I simplified to a plain email input — the sharing demo works just as well and doesn't require a search API call before the share action.

---

## How I Verified Correctness, UX Quality, and Implementation Reliability

### Correctness
- **Manual flow testing**: Ran through every user flow (create, edit, rename, upload, share, switch accounts, verify shared access) in the browser
- **Database verification**: Used `npx prisma studio` to confirm records were being created/updated correctly
- **API testing**: Verified API responses for error cases (invalid file type, sharing with self, view-only user trying to edit)
- **Automated tests**: 4 test suites covering title validation, content serialization, permission model, and file type validation

### UX Quality
- **Checked all interactive states**: hover, active, disabled, loading, error, empty states
- **Verified permission enforcement**: confirmed toolbar hides for view-only users; "Share" button only appears for owners
- **Tested save status flow**: confirmed Saving → Saved cycle works correctly with debounce
- **Verified file upload feedback**: confirmed correct error message for unsupported file types

### Implementation Reliability
- **Session handling**: verified redirect to /login on unauthenticated access
- **Race conditions**: debounce on auto-save prevents overlapping saves
- **Prisma upsert for shares**: ensures re-sharing a user updates permission rather than creating duplicate
- **Cascade deletes**: verified document deletion removes associated shares

---

## Honest Assessment

AI significantly accelerated the scaffolding phase. The architectural decisions — which tech stack, what to prioritize, how to model sharing, which features to cut — were all my own judgments. AI generated the implementation; I directed the product strategy and verified the output at every step.

The biggest value was not having to context-switch between docs for Next.js API Routes, Prisma relations, NextAuth callbacks, and TipTap extensions simultaneously. Having coherent, idiomatic code generated for each piece meant I could focus on integration and product quality rather than syntax lookup.
