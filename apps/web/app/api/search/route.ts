import { z } from "zod"

import { retrieveRelevantChunks } from "@workspace/ai"
import { createDb, type FolioDb } from "@workspace/db"

const searchSchema = z.object({
  query: z.string().trim().min(1, "Query is empty").max(1000),
  bookIds: z.array(z.uuid()).max(10).optional(),
  chapterId: z.uuid().optional(),
  limit: z.int().min(1).max(25).optional(),
})

// Created once and reused, so each request doesn't open a new connection pool
let db: FolioDb | undefined

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = searchSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: z.flattenError(parsed.error) },
      { status: 400 }
    )
  }

  const { query, bookIds, chapterId, limit } = parsed.data

  try {
    db ??= createDb()
    const results = await retrieveRelevantChunks(db, query, {
      scope: { bookIds, chapterId },
      limit,
    })
    return Response.json({ results })
  } catch (error) {
    console.error("Search failed:", error)
    return Response.json(
      { error: "Search failed. Check the server terminal." },
      { status: 500 }
    )
  }
}