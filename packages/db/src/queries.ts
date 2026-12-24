import { asc, desc, eq } from "drizzle-orm";
import type { FolioDb } from "./client";
import { books, chapters } from "./schema";

/** All books, newest first. */
export function listBooks(db: FolioDb) {
  return db.select().from(books).orderBy(desc(books.createdAt));
}

/** One book with its chapters in reading order, or null if it doesn't exist. */
export async function getBookWithChapters(db: FolioDb, bookId: string) {
  const [book] = await db
    .select()
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);
  if (!book) return null;

  // Leaves out raw_text, which is large and not shown on the page
  const bookChapters = await db
    .select({
      id: chapters.id,
      chapterNumber: chapters.chapterNumber,
      title: chapters.title,
      summary: chapters.summaryJson,
    })
    .from(chapters)
    .where(eq(chapters.bookId, bookId))
    .orderBy(asc(chapters.chapterNumber));

  return { ...book, chapters: bookChapters };
}