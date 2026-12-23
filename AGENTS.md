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

---

## 3. Monorepo Workspace Architecture

```text
folio-rag/
├── apps/
│   └── web/                  # Next.js App Router
│       ├── app/              # Routes, layouts, API Route Handlers (NO src/ directory)
│       │   └── api/health/   # Dev smoke test for workspace imports & env
│       └── components/       # Feature components (domain-aware), alias @/components
├── packages/
│   ├── ui/                   # Shared shadcn/ui primitives (Base UI + Nova) & Tailwind v4 globals
│   ├── db/                   # Drizzle schema, Neon PostgreSQL + pgvector client, drizzle.config.ts
│   │   └── src/
│   │       ├── schema.ts     # books, chapters, chunks tables & HNSW index
│   │       ├── client.ts     # postgres.js client factory (prepare: false)
│   │       └── index.ts      # Package barrel exports
│   ├── ai/                   # Parsers, chunker, embeddings, vector search, Zod schemas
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
  - [x] PDF ingestion verified end to end (1 chapter, 88 chunks).
  - [ ] Summarizer not yet run; it still uses OpenAI and moves to Gemini in 4.3.
- [ ] **Phase 4 — Next.js API & Workbench UI (in progress):** health check, upload validation (4.1) and ingestion (4.2) work.
- [ ] **Next Up:** fix chapter detection, then Step 4.3 — chapter summaries.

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
- **Structure-aware chunker:** overlapping chunks preserving chapter/page metadata and token counts.
- **Chapter summarizer:** structured JSON per chapter (`overview`, `keyTakeaways`, `coreConcepts`) validated with Zod 4.
- **Embeddings:** 1536 dimensions; persistence is wired up in step 4.2.

### Phase 4 — Next.js API & Workbench UI (`apps/web`) 🚧

- [x] **4.1** Upload endpoint (`POST /api/books`): file validation.
- [x] **4.2** Ingestion: parse → chunk → embed → persist.
- [ ] **4.3** Fix chapter detection, then chapter summary generation and storage.
- [ ] **4.4** Scoped RAG query endpoint: top-k search filtered by `bookId` / `chapterId`, streamed cited answer, raw chunks and scores.
- [ ] **4.5** Library & upload UI.
- [ ] **4.6** Study workspace: summaries, Q&A with clickable citations, Retrieval Inspector.

### Phase 5 — Turborepo CI/CD Pipeline

- `.github/workflows/ci.yml` running `bun install --frozen-lockfile` and `bunx turbo run lint typecheck build`, demonstrating build caching in CI.