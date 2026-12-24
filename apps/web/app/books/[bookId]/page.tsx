import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { z } from "zod"

import { ChapterSummaryCard } from "@/components/chapter-summary-card"
import { getDb } from "@/lib/db"
import { getBookWithChapters } from "@workspace/db"

export default async function BookPage({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  await connection()
  const parsed = z.uuid().safeParse((await params).bookId)
  if (!parsed.success) notFound()

  const book = await getBookWithChapters(getDb(), parsed.data)
  if (!book) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-4 p-6">
      <Link href="/" className="text-muted-foreground text-sm underline">
        Back to library
      </Link>
      <h1 className="text-2xl font-semibold break-words">{book.title}</h1>
      {book.chapters.map((chapter) => (
        <ChapterSummaryCard
          key={chapter.id}
          chapterId={chapter.id}
          chapterNumber={chapter.chapterNumber}
          title={chapter.title}
          initialSummary={chapter.summary}
        />
      ))}
    </main>
  )
}