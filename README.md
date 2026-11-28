# folio-rag

A full-stack **book & knowledge synthesis workbench** built entirely in TypeScript.
Upload PDF or ePub books, get structured per-chapter summaries, ask cited questions
scoped to a book or chapter (RAG), and inspect exactly which chunks were retrieved and why.

> **Status:** early development. Phase 1 (shared UI primitives) is complete. See [Roadmap](#roadmap).

## Tech stack

| Layer | Technology |
| --- | --- |
| Runtime & package manager | Bun |
| Monorepo build | Turborepo |
| App (frontend + backend) | Next.js App Router (`apps/web`) |
| UI | shadcn/ui (Base UI + Nova preset), Tailwind CSS v4 (`packages/ui`) |
| Database | PostgreSQL + pgvector via Drizzle ORM (`packages/db`, planned) |
| AI / RAG | Pure TypeScript (`packages/ai`, planned) |

## Repository structure

```text
folio-rag/
├── apps/
│   └── web/                 # Next.js app: pages, Server Actions, API routes (app/)
├── packages/
│   ├── ui/                  # Shared shadcn/ui primitives + Tailwind globals
│   ├── eslint-config/       # Shared ESLint config
│   ├── typescript-config/   # Shared tsconfig presets
│   ├── db/                  # (planned) Drizzle schema + pgvector client
│   └── ai/                  # (planned) parsers, chunker, embeddings, summarizer
└── turbo.json               # Turborepo task graph + caching
```

## Getting started

**Prerequisites:** Bun 1.4+ (developed on 1.4.5).

```bash
bun install
bun run dev        # http://localhost:3000
```

## Common tasks

```bash
bunx turbo run build       # build all packages (cached)
bunx turbo run typecheck   # tsc --noEmit across the workspace
bunx turbo run lint
bunx turbo run format
```

Run any task twice: the second run should report `FULL TURBO` (served from cache).

## Adding UI components

Run from the **repo root**. Files install into `packages/ui/src/components/`:

```bash
bunx shadcn@latest add <component> -c apps/web
```

Import them in the app:

```tsx
import { Button } from "@workspace/ui/components/button"
```

> **Base UI note:** components use the `render` prop instead of Radix's `asChild`,
> e.g. `<Button render={<a href="/library" />}>Library</Button>`.

## Environment variables

None yet. A `.env.example` will be added in Phase 2 (database).

## Roadmap

- [x] **Phase 1:** Shared UI primitives & app shell
- [ ] **Phase 2:** Database & vector layer (`packages/db`)
- [ ] **Phase 3:** Ingestion & chapter summarization engine (`packages/ai`)
- [ ] **Phase 4:** API routes & workbench UI (`apps/web`)
- [ ] **Phase 5:** Turborepo CI/CD pipeline (GitHub Actions)