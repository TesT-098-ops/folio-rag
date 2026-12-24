import { z } from "zod"

import { retrieveRelevantChunks, streamCitedAnswer } from "@workspace/ai"
import { createDb, type FolioDb } from "@workspace/db"

const askSchema = z.object({
  query: z.string().trim().min(1, "Query is empty").max(1000),
  bookIds: z.array(z.uuid()).max(10).optional(),
  chapterId: z.uuid().optional(),
  limit: z.int().min(1).max(25).optional(),
})

// Created once and reused, so each request doesn't open a new connection pool
let db: FolioDb | undefined

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = askSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: z.flattenError(parsed.error) },
      { status: 400 }
    )
  }

  const { query, bookIds, chapterId, limit } = parsed.data

  try {
    db ??= createDb()
    const sources = await retrieveRelevantChunks(db, query, {
      scope: { bookIds, chapterId },
      limit,
    })
    if (sources.length === 0) {
      return Response.json({ error: "No matching text found" }, { status: 404 })
    }

    const encoder = new TextEncoder()
    // One JSON object per line: the sources first, then the answer in pieces
    async function* lines() {
      const line = (data: object) => encoder.encode(`${JSON.stringify(data)}\n`)
      yield line({ type: "sources", sources })
      try {
        for await (const text of streamCitedAnswer(query, sources)) {
          yield line({ type: "text", text })
        }
        yield line({ type: "done" })
      } catch (error) {
        console.error("Answer failed:", error)
        yield line({ type: "error", error: "Answer generation failed" })
      }
    }

    const iterator = lines()
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const { value, done } = await iterator.next()
        if (done) controller.close()
        else controller.enqueue(value)
      },
      async cancel() {
        await iterator.return()
      },
    })

    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
    })
  } catch (error) {
    console.error("Ask failed:", error)
    return Response.json(
      { error: "Request failed. Check the server terminal." },
      { status: 500 }
    )
  }
}