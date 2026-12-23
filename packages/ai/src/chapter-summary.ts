import { eq } from "drizzle-orm";
import { chapters, type FolioDb } from "@workspace/db";
import type { ChapterSummaryOutput } from "./schemas";
import { summarizeChapter } from "./summarizer";

/**
 * Returns a chapter's stored summary, generating and saving it on first request.
 * Returns null if the chapter does not exist.
 */
export async function getOrCreateChapterSummary(
  db: FolioDb,
  chapterId: string
): Promise<ChapterSummaryOutput | null> {
  const [chapter] = await db
    .select()
    .from(chapters)
    .where(eq(chapters.id, chapterId))
    .limit(1);

  if (!chapter) return null;
  // Reuse the saved summary so repeat requests cost no quota
  if (chapter.summaryJson) return chapter.summaryJson;

  const summary = await summarizeChapter({
    chapterNumber: chapter.chapterNumber,
    title: chapter.title,
    rawText: chapter.rawText,
    startPage: null,
    endPage: null,
  });

  await db
    .update(chapters)
    .set({ summaryJson: summary })
    .where(eq(chapters.id, chapterId));

  return summary;
}