import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { z } from "zod"

import { AskPanel } from "@/components/ask-panel"
import { ChapterSummaryCard } from "@/components/chapter-summary-card"
import { getDb } from "@/lib/db"
import { getBookWithChapters } from "@workspace/db"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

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
      <Tabs defaultValue="summaries">
        <TabsList>
          <TabsTrigger value="summaries">Summaries</TabsTrigger>
          <TabsTrigger value="ask">Ask</TabsTrigger>
        </TabsList>
        {/* keepMounted stops each tab losing its state when you switch */}
        <TabsContent value="summaries" keepMounted className="flex flex-col gap-4">
          {book.chapters.map((chapter) => (
            <ChapterSummaryCard
              key={chapter.id}
              chapterId={chapter.id}
              chapterNumber={chapter.chapterNumber}
              title={chapter.title}
              initialSummary={chapter.summary}
            />
          ))}
        </TabsContent>
        <TabsContent value="ask" keepMounted>
          <AskPanel bookId={book.id} />
        </TabsContent>
      </Tabs>
    </main>
  )
}