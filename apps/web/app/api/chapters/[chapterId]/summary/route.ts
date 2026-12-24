import { z } from "zod"

import { getOrCreateChapterSummary } from "@workspace/ai"
import { getDb } from "@/lib/db"

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ chapterId: string }> }
) {
  const parsed = z.uuid().safeParse((await params).chapterId)
  if (!parsed.success) {
    return Response.json({ error: "Invalid chapter id" }, { status: 400 })
  }

  try {
    const summary = await getOrCreateChapterSummary(getDb(), parsed.data)

    if (!summary) {
      return Response.json({ error: "Chapter not found" }, { status: 404 })
    }
    return Response.json(summary)
  } catch (error) {
    console.error("Summarization failed:", error)
    return Response.json(
      { error: "Summarization failed. Check the server terminal." },
      { status: 500 }
    )
  }
}
