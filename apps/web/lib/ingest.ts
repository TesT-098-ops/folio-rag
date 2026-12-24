import { chunkChapter, embedChunks, parsePdfBook } from "@workspace/ai"
import { books, chapters, chunks } from "@workspace/db"

import { getDb } from "./db"

const INSERT_BATCH = 100

// Postgres text columns reject NUL characters, which some PDFs contain
const clean = (text: string) => text.replaceAll("\u0000", "")

/** Parses, chunks, embeds and saves a PDF. Returns null if it has no text. */
export async function ingestPdf(data: Uint8Array, title: string) {
  const book = await parsePdfBook(data, { title })

  const prepared = book.chapters.map((chapter) => {
    const cleaned = {
      ...chapter,
      title: clean(chapter.title),
      rawText: clean(chapter.rawText),
      // The chunker reads from pages, so these need cleaning too
      pages: chapter.pages?.map((page) => ({
        ...page,
        content: clean(page.content),
      })),
    }
    return { ...cleaned, pieces: chunkChapter(cleaned) }
  })

  const pieces = prepared.flatMap((chapter) => chapter.pieces)
  if (pieces.length === 0) return null

  // Slow network call happens before the transaction opens
  const vectors = await embedChunks(pieces.map((piece) => piece.content))

  // All rows are saved together, or none are
  return getDb().transaction(async (tx) => {
    const [savedBook] = await tx
      .insert(books)
      .values({
        title: book.title,
        author: book.author,
        format: book.format,
        totalPages: book.totalPages,
        totalChapters: prepared.length,
      })
      .returning({ id: books.id })

    let offset = 0
    for (const chapter of prepared) {
      const [savedChapter] = await tx
        .insert(chapters)
        .values({
          bookId: savedBook!.id,
          chapterNumber: chapter.chapterNumber,
          title: chapter.title,
          rawText: chapter.rawText,
        })
        .returning({ id: chapters.id })

      const rows = chapter.pieces.map((piece, i) => ({
        bookId: savedBook!.id,
        chapterId: savedChapter!.id,
        chunkIndex: piece.chunkIndex,
        pageNumber: piece.pageNumber,
        content: piece.content,
        tokenCount: piece.tokenCount,
        embedding: vectors[offset + i]!,
      }))

      for (let i = 0; i < rows.length; i += INSERT_BATCH) {
        await tx.insert(chunks).values(rows.slice(i, i + INSERT_BATCH))
      }
      offset += rows.length
    }

    return { bookId: savedBook!.id, chapters: prepared.length, chunks: pieces.length }
  })
}
