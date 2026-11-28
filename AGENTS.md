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
| **Database & Vector Store** | **PostgreSQL + pgvector** via **Drizzle ORM** (`packages/db`) | Relational metadata + `chunks` embeddings with HNSW cosine index. |
| **AI & RAG Engine** | **Pure TypeScript** (`packages/ai`) | No Python backend. Parsing, chunking, embeddings, retrieval, Zod-validated summaries. |

---

## 3. Monorepo Workspace Architecture

```text
folio-rag/
├── apps/
│   └── web/                  # Next.js App Router
│       ├── app/              # Routes, layouts, API Route Handlers (NO src/ directory)
│       └── components/       # Feature components (domain-aware), alias @/components
├── packages/
│   ├── ui/                   # Shared shadcn/ui primitives (Base UI + Nova) & Tailwind v4 globals
│   ├── db/                   # Drizzle schema, PostgreSQL + pgvector client, migrations (Phase 2)
│   ├── ai/                   # Parsers, chunker, embeddings, vector search, Zod schemas (Phase 3)
│   ├── eslint-config/        # Shared ESLint config
│   └── typescript-config/    # Shared tsconfig presets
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
- **Dependencies belong to the package that imports them** — no phantom dependencies across workspaces.
- **Database driver:** `postgres` (postgres.js), not `Bun.sql` — Next.js server code runs on Node, where `Bun.sql` does not exist.
- **Line endings:** LF everywhere, enforced by `.gitattributes`.

---

## 5. Current Status & Progress

- [x] **Architecture & scope defined:** Multi-format chapter summarization + scoped cited RAG + Retrieval Inspector.
- [x] **Monorepo scaffolded:** `bunx shadcn@latest init -t next --monorepo` (Base UI + Nova) in `~/Desktop/FullStack/folio-rag`.
- [x] **Build caching verified:** consecutive `bunx turbo run build` runs hit the local cache.
- [x] **Phase 1 — Shared UI primitives:** button, card, input, textarea, badge, separator, tabs, scroll-area added to `packages/ui`. Imports, typecheck, build, and cache (FULL TURBO) verified. Project README written; `.gitattributes` added.
- [ ] **Next Up:** Phase 2 — create `packages/db` (Drizzle ORM + PostgreSQL + pgvector).

---

## 6. Implementation Roadmap

### Phase 1 — Shared UI Primitives & App Shell ✅

- Core shadcn/ui primitives added via `bunx shadcn@latest add ... -c apps/web`.
- Workspace imports from `@workspace/ui/components/...` verified; `bunx turbo run build` passes and caches.

### Phase 2 — Database & Vector Layer (`packages/db`)

- Create `packages/db` as workspace package `@workspace/db` with Drizzle ORM + PostgreSQL + pgvector (driver: postgres.js).
- Normalized schemas:
  - `books` (id, title, author, format [`pdf` | `epub`], total_pages / total_chapters, created_at)
  - `chapters` (id, book_id, chapter_number, title, raw_text, summary_json)
  - `chunks` (id, book_id, chapter_id, chunk_index, page_number, content, token_count, `embedding vector(1536)` with HNSW cosine index)
- Note: the vector dimension (1536) must match the chosen embedding model.
- Add `db:generate` / `db:migrate` / `db:push` / `db:studio` scripts and wire into `turbo.json`.

### Phase 3 — Ingestion & Chapter Summarization Engine (`packages/ai`)

- Create `packages/ai` (`@workspace/ai`), isolated from Next.js.
- **Parsers:** extract chapter boundaries and page metadata from `.pdf` and `.epub`.
- **Structure-aware chunker:** overlapping semantic chunks preserving chapter/page metadata and token counts.
- **Chapter summarizer:** structured JSON per chapter (`overview`, `keyTakeaways`, `coreConcepts`) validated with Zod.
- **Embeddings:** batch-embed chunks and persist vectors via `packages/db`.

### Phase 4 — Next.js API & Workbench UI (`apps/web`)

- **Backend (`apps/web/app/api/...`):**
  - Upload & ingestion endpoint (file validation → parsing → chunking → embedding → summary generation).
  - Scoped RAG query endpoint (embed query → cosine top-k search filtered by `bookId` / `chapterId` → stream grounded answer with citation markers + return raw chunks and scores).
- **Frontend workbench:**
  - Library & upload view for managing ingested books.
  - Reader/study workspace: chapter summaries, scoped Q&A with clickable citations, and the Retrieval Inspector panel (similarity scores, matched chunks).

### Phase 5 — Turborepo CI/CD Pipeline

- `.github/workflows/ci.yml` running `bun install --frozen-lockfile` and `bunx turbo run lint typecheck build`, demonstrating build caching in CI.