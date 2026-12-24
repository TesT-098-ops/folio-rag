<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# folio-rag — Project Blueprint, Architecture & Engineering Rules

## 1. Project Overview & Goal

**Project Name:** `folio-rag`
**Core Concept:** A full-stack **Multi-Format Book & Knowledge Synthesis Workbench** built entirely in TypeScript. It merges structured **ePub & PDF chapter summarization** with **Retrieval-Augmented Generation (RAG)** and an interactive **Retrieval Inspector** — going beyond a basic "upload PDF and chat" wrapper.

### Key Capabilities

1. **Chapter-Aware Ingestion (PDF & ePub):** Parses uploaded books into structured chapters, sections, and page numbers rather than flat, unindexed text.
2. **Hierarchical Chapter Summarization:** Generates structured per-chapter takeaways, key concepts, and term glossaries (schema-validated with Zod), persisted in PostgreSQL.
3. **Scoped Cited Q&A (RAG):** Users query across a whole book, a specific chapter, or multiple books. Vector similarity search retrieves top-k chunks; the LLM answers with inline chapter/page citations.
4. **Retrieval Inspector Mode:** Exposes RAG mechanics in the UI — retrieved chunks, cosine similarity scores, token counts, and chunk boundaries — so retrieval quality can be inspected and tuned.

---

## 2. Tech Stack & Tooling Standards

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Runtime & Package Manager** | **Bun** 1.4.x (`bun install`, `bun run`, `bunx`) + **Node.js 26 LTS** | Always use Bun commands. Do **not** use `npm`, `pnpm`, or `npx`. Next.js server code runs on Node 26; keep `@types/node` at `^26` in every workspace. |
| **Monorepo Build Engine** | **Turborepo** (`turbo.json`) | Tasks: `build`, `lint`, `format`, `typecheck`, `dev`. Local caching verified (FULL TURBO). |
| **Frontend & Backend** | **Next.js 16** App Router (`apps/web`) | React UI, Server Actions, streaming Route Handlers. |
| **UI Component System** | **shadcn/ui CLI v4** (`packages/ui`) | Style `base-nova`: **Base UI** (`@base-ui/react` 1.x) + **Nova** preset on **Tailwind CSS v4**. |
| **Validation** | **Zod 4** | Note: Zod 4 API differs from v3 — do not write v3-style code. |
| **Database & Vector Store** | **PostgreSQL + pgvector** on **Neon** via **Drizzle ORM** (`packages/db`) | Relational metadata + `chunks` embeddings (`vector(1536)`) with HNSW cosine index (`vector_cosine_ops`). |
| **AI & RAG Engine** | **Pure TypeScript** (`packages/ai`) | No Python backend. Parsing, chunking, embeddings, retrieval, Zod-validated summaries. |
| **AI Models** | **Google Gemini API** (free tier) via `@ai-sdk/google` | Embeddings: `gemini-embedding-2`. Summaries and answers: `gemini-3.5-flash-lite`. |

---

## 3. Monorepo Workspace Architecture

```text
folio-rag/
├── apps/
│   └── web/                  # Next.js App Router
│       ├── app/              # Routes, layouts, API Route Handlers (NO src/ directory)
│       │   ├── page.tsx                  # Library & upload
│       │   ├── books/[bookId]/page.tsx   # Study workspace (Summaries / Ask tabs)
│       │   └── api/
│       │       ├── books/route.ts                          # POST: upload & ingest a PDF
│       │       ├── search/route.ts                         # POST: top-k chunks with scores
│       │       ├── ask/route.ts                            # POST: streamed cited answer
│       │       ├── chapters/[chapterId]/summary/route.ts   # POST: get or create a summary
│       │       └── health/route.ts                         # Dev smoke test
│       ├── components/       # upload-form, chapter-summary-card, ask-panel, retrieval-inspector
│       └── lib/              # ingest.ts (ingestion pipeline), db.ts (shared getDb)
├── packages/
│   ├── ui/                   # Shared shadcn/ui primitives (Base UI + Nova) & Tailwind v4 globals
│   ├── db/                   # Drizzle schema, Neon PostgreSQL + pgvector client, drizzle.config.ts
│   │   └── src/
│   │       ├── schema.ts     # books, chapters, chunks tables & HNSW index
│   │       ├── client.ts     # postgres.js client factory (prepare: false)
│   │       ├── queries.ts    # Read queries (listBooks, getBookWithChapters)
│   │       └── index.ts      # Package barrel exports
│   ├── ai/
│   │   └── src/
│   │       ├── parsers.ts          # PDF parsing & chapter detection
│   │       ├── chunker.ts          # Page-aware overlapping chunks & token estimates
│   │       ├── embeddings.ts       # Gemini embeddings
│   │       ├── retriever.ts        # Scoped vector search
│   │       ├── summarizer.ts       # Gemini structured chapter summaries
│   │       ├── chapter-summary.ts  # Load, generate & save a chapter summary
│   │       ├── answer.ts           # Streamed, cited answer from retrieved chunks
│   │       ├── schemas.ts          # Zod schemas & shared types
│   │       └── index.ts            # Package barrel exports
│   ├── eslint-config/        # Shared ESLint config
│   └── typescript-config/    # Shared tsconfig presets
├── .env                      # Local secrets (gitignored) — real Neon DATABASE_URL
├── .env.example              # Committed template with placeholder env vars
├── turbo.json                # Turborepo task graph and caching rules
├── package.json              # Root Bun workspaces & scripts
├── AGENTS.md                 # This file (imported by CLAUDE.md)
└── CLAUDE.md                 # Contains only `@AGENTS.md`
```

---

## 4. Engineering, Coding & Collaboration Rules

Any AI assistant or coding agent working on this repository must follow these rules:

1. **Step-by-step execution with deep explanations.** Move incrementally — never dump an entire multi-package codebase in one response. In every step, explain what happens under the hood, why architectural decisions are made, and how to verify the step before moving on.
2. **Latest CLI & Bun-first commands.** Use up-to-date CLI syntax compatible with Bun (`bunx shadcn@latest ...`, `bunx turbo ...`, `bun add ...`). Add UI components from the repo root with `bunx shadcn@latest add <component> -c apps/web` so files install into `packages/ui/src/components/`.
3. **Check Next.js docs first.** Next.js 16 has breaking changes. Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (see the Next.js block at the top of this file).
4. **Appropriate semantic UI selection.** Choose primitives based on UX ergonomics and data shape — do not force components (tables, accordions, etc.) unless they genuinely fit.
5. **Clean, strongly-typed code.** Strict TypeScript with explicit types/interfaces. Zod validation at every boundary (API routes, file uploads, LLM structured outputs).
6. **Decoupled domain logic.** Keep `packages/ai` and `packages/db` free of Next.js imports so they stay independently testable and cacheable by Turborepo.
7. **Mandatory documentation hygiene.** Keep `README.md`, TSDoc comments on core functions (chunkers, similarity queries, parsers), `.env.example`, and this file updated as every feature is added.

### Project Conventions (learned during setup)

- **Two component layers:** generic primitives live in `packages/ui/src/components/` (no domain knowledge); feature components (e.g. `ChapterSummaryCard`, `RetrievalInspector`) live in `apps/web/components/`.
- **Base UI, not Radix:** use the `render` prop for composition — never `asChild`. Example: `<Button render={<a href="/library" />}>Library</Button>`.
- **`cn()` comes from the `cn` package** (`import { cn } from "cn"`), declared in both `packages/ui` and `apps/web`.
- **Workspace packages export raw `.ts`/`.tsx`** (no build step); Next.js compiles them via `transpilePackages`.
- **TSConfig override in `packages/db` and `packages/ai`:** both extend `@workspace/typescript-config/base.json` but set `module: "ESNext"` and `moduleResolution: "Bundler"`.
- **Relative imports:** `packages/db` and `packages/ai` use extensionless imports (Bundler resolution).
- **Embeddings:** Google `gemini-embedding-2` at 1536 dimensions (`GOOGLE_GENERATIVE_AI_API_KEY`), with task prefixes for documents and queries. Changing the model means re-embedding all chunks.
- **Chapter detection:** top-level PDF bookmarks first; a strict whole-line heading match is the fallback for PDFs without them.
- **Chunking:** each page is split on its own, so `page_number` is exact. Chunks break at a sentence, line or space (max 1,800 characters, about 240 overlap). Changing the chunker means re-ingesting books.
- **Summaries:** generated once, then read from `chapters.summary_json`. Clear that column to regenerate. Chapter text is capped at 60,000 characters.
- **Database access in `apps/web`:** always use `getDb()` from `@/lib/db`.
- **Answer stream (`/api/ask`):** newline-delimited JSON: `sources`, then `text` pieces, then `done` or `error`.
- **Citations:** `[n]` refers to `sources[n-1]`; the model can also group them, as in `[1, 2]`.
- **NUL characters:** strip them from every extracted text field, including per-page text, before saving.
- **Page files:** Next.js pages must be named exactly `page.tsx`.
- **Free-tier testing:** test with a small PDF (e.g. one chapter, 14 chunks), not a whole book (about 382 chunks).
- **Dependencies belong to the package that imports them** — no phantom dependencies across workspaces.
- **Database driver & Neon pooling:** `postgres` (postgres.js), not `Bun.sql` — Next.js server code runs on Node, where `Bun.sql` does not exist. Use `prepare: false` in `postgres(...)` for compatibility with pooled Neon connections.
- **Running Drizzle scripts with Bun:** `bun run` does not accept `--cwd` in this Bun version. Run from inside `packages/db` with `bun --env-file=../../.env run db:push` (or use `--filter @workspace/db` with env vars loaded).
- **Env files:** keep real credentials in root `.env` (gitignored) and placeholders only in `.env.example`.
- **Line endings:** LF everywhere, enforced by `.gitattributes`.

---

## 5. Current Status & Progress

- [x] **Architecture & scope defined:** Multi-format chapter summarization + scoped cited RAG + Retrieval Inspector.
- [x] **Monorepo scaffolded:** `bunx shadcn@latest init -t next --monorepo` (Base UI + Nova) in `~/Desktop/FullStack/folio-rag`.
- [x] **Build caching verified:** consecutive `bunx turbo run build` runs hit the local cache.
- [x] **Phase 1 — Shared UI primitives:** button, card, input, textarea, badge, separator, tabs, scroll-area added to `packages/ui`. Imports, typecheck, build, and cache (FULL TURBO) verified. Project README written; `.gitattributes` added.
- [x] **Phase 2 — Database & vector layer (`packages/db`):** Drizzle ORM + `postgres.js`, `pgvector` on Neon, `books` / `chapters` / `chunks` tables with HNSW cosine index, schema pushed.
- [x] **Phase 3 — Ingestion & summarization engine (`packages/ai`):** PDF parser, chunker, token estimation, embeddings, retrieval, Zod schemas, and chapter summarizer exported.
  - [ ] ePub parser still pending (only `parsePdfBook` is exported).
  - [x] Chapter detection fixed: dry run on the 244-page test book found 22 chapters.
  - [x] Chunking fixed: page-aware, no mid-word cuts (382 chunks on the test book).
  - [x] Summarizer moved to Gemini.
- [x] **Phase 4 — Next.js API & Workbench UI:** 4.1–4.6 work.
  - [x] Verified end to end with the one-chapter PDF: upload (1 chapter, 14 chunks), summary, search, cited answer (including declining an off-topic question), library page, summaries tab, ask tab with citations and Retrieval Inspector.
- [x] **Phase 5 — GitHub Actions CI:** lint, typecheck and build.
- [x] **UI:** galaxy and starfield background with pause control.
- [x] **Phase 6 — Deployment (Vercel):** password gate and upload limit added; live site not yet verified.
- [ ] **Later (optional):** delete books, ePub parser, larger uploads.

### Known Issues

- Chunks do not continue across page boundaries.
- Uploading the same file again creates a duplicate book.
- Access is one shared password (`APP_PASSWORD`, checked in `apps/web/proxy.ts`), with no rate limit.
- Uploads are limited to 4 MB (Vercel request body limit).
- Filtered HNSW searches may return fewer results than requested once the database is large.

---

## 6. Implementation Roadmap

### Phase 1 — Shared UI Primitives & App Shell ✅

- Core shadcn/ui primitives added via `bunx shadcn@latest add ... -c apps/web`.
- Workspace imports from `@workspace/ui/components/...` verified; `bunx turbo run build` passes and caches.

### Phase 2 — Database & Vector Layer (`packages/db`) ✅

- Created `@workspace/db` workspace package with Drizzle ORM + PostgreSQL (`pgvector` on Neon) using `postgres.js`.
- Normalized schemas pushed to Neon:
  - `books` (id, title, author, format [`pdf` | `epub`], total_pages / total_chapters, created_at)
  - `chapters` (id, book_id, chapter_number, title, raw_text, summary_json)
  - `chunks` (id, book_id, chapter_id, chunk_index, page_number, content, token_count, `embedding vector(1536)` with HNSW cosine index)
- The vector dimension (1536) must match the embedding model.
- Scripts: `typecheck`, `db:generate`, `db:migrate`, `db:push`, `db:studio`.

### Phase 3 — Ingestion & Chapter Summarization Engine (`packages/ai`) ✅ (ePub pending)

- `@workspace/ai`, isolated from Next.js.
- **Parsers:** PDF done; ePub pending.
- **Structure-aware chunker:** page-aware overlapping chunks preserving chapter/page metadata and token counts.
- **Chapter summarizer:** structured JSON per chapter (`overview`, `keyTakeaways`, `coreConcepts`) validated with Zod 4.
- **Embeddings:** 1536 dimensions; persisted during ingestion (4.2).

### Phase 4 — Next.js API & Workbench UI (`apps/web`) ✅

- [x] **4.1** Upload endpoint (`POST /api/books`): file validation.
- [x] **4.2** Ingestion: parse → chunk → embed → persist.
- [x] **4.3** Chapter detection fix, summary generation and storage (`POST /api/chapters/[chapterId]/summary`).
- [x] **4.4** Scoped RAG: `POST /api/search` and `POST /api/ask`, filtered by `bookIds` / `chapterId`.
- [x] **4.5** Library & upload UI (`/`).
- [x] **4.6** Study workspace: summaries, Q&A with clickable citations, Retrieval Inspector (3, 6 or 10 chunks).

### Phase 5 — Turborepo CI/CD Pipeline

- `.github/workflows/ci.yml` running `bun install --frozen-lockfile` and `bunx turbo run lint typecheck build`, demonstrating build caching in CI.