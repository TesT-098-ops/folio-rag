# folio-rag

Ask your books, and check every answer. Upload a PDF, get chapter summaries, ask questions that are answered with page citations, and inspect which chunks were retrieved.

## Features

- Chapter-aware PDF ingestion (bookmarks first, then headings)
- Structured chapter summaries, validated with Zod
- Cited question answering over one or more books, or a single chapter
- Retrieval Inspector showing matched chunks and similarity scores

## Tech stack

Next.js (App Router), TypeScript, Turborepo, Bun, shadcn/ui with Tailwind CSS, PostgreSQL with pgvector on Neon, Drizzle ORM, and Google Gemini through the AI SDK.

```text
apps/web      Pages and API routes
packages/ai   Parsing, chunking, embeddings, retrieval, summaries, answers
packages/db   Schema and queries
packages/ui   Shared components
```

## Setup

You need Bun 1.4+, Node.js 26, a Neon database and a Google AI Studio API key.

1. Run `bun install`.
2. Copy `.env.example` to `.env` and fill in both values.
3. In the Neon SQL Editor, run `CREATE EXTENSION IF NOT EXISTS vector;`
4. Create the tables: `cd packages/db && bun --env-file=../../.env run db:push && cd ../..`
5. Run `bun run dev` and open http://localhost:3000

## Deploy to Vercel

Import the repository, set the Root Directory to `apps/web`, and add `DATABASE_URL`, `GOOGLE_GENERATIVE_AI_API_KEY` and `APP_PASSWORD` as environment variables. Sign in with any username and that password.

## Checks

```bash
bunx turbo run lint typecheck build
```

GitHub Actions runs the same command on pushes to `main` and on pull requests.

## Limitations

- PDF only, up to 4 MB, and scanned pages are not read.
- Chunks do not continue across pages.
- Uploading a file twice creates two books.
- One shared password, with no user accounts or rate limiting.
