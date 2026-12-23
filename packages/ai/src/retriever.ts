import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import { chunks, chapters, type FolioDb } from "@workspace/db";
import { embedQuery } from "./embeddings";

export interface RetrievalScope {
  bookIds?: string[];
  chapterId?: string;
}

export interface RetrievedChunk {
  chunkId: string;
  bookId: string;
  chapterId: string;
  chapterTitle: string;
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
  tokenCount: number;
  similarity: number;
}

export interface RetrieveChunksOptions {
  scope?: RetrievalScope;
  limit?: number;
  minSimilarity?: number;
}

function toVectorLiteral(embedding: number[]): string {
  // Validate finite numbers so pgvector literal casting stays safe.
  const values = embedding.map((n) => {
    if (!Number.isFinite(n)) {
      throw new Error("Embedding contains non-finite value.");
    }
    return n;
  });
  return `[${values.join(",")}]`;
}

/**
 * Embeds a user query and runs a scoped cosine-similarity search against
 * Neon's `chunks` table using the `<=>` operator (HNSW `vector_cosine_ops`).
 */
export async function retrieveRelevantChunks(
  db: FolioDb,
  query: string,
  options: RetrieveChunksOptions = {}
): Promise<RetrievedChunk[]> {
  const limit = Math.min(Math.max(options.limit ?? 6, 1), 25);
  const queryEmbedding = await embedQuery(query);
  const vectorLiteral = toVectorLiteral(queryEmbedding);

  const distanceExpr = sql<number>`(${chunks.embedding} <=> ${vectorLiteral}::vector)`;

  const filters: SQL[] = [];
  if (options.scope?.bookIds && options.scope.bookIds.length > 0) {
    filters.push(inArray(chunks.bookId, options.scope.bookIds));
  }
  if (options.scope?.chapterId) {
    filters.push(eq(chunks.chapterId, options.scope.chapterId));
  }

  const rows = await db
    .select({
      chunkId: chunks.id,
      bookId: chunks.bookId,
      chapterId: chunks.chapterId,
      chapterTitle: chapters.title,
      chunkIndex: chunks.chunkIndex,
      pageNumber: chunks.pageNumber,
      content: chunks.content,
      tokenCount: chunks.tokenCount,
      distance: distanceExpr,
    })
    .from(chunks)
    .innerJoin(chapters, eq(chunks.chapterId, chapters.id))
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(distanceExpr)
    .limit(limit);

  const normalized: RetrievedChunk[] = rows.map((row) => ({
    chunkId: row.chunkId,
    bookId: row.bookId,
    chapterId: row.chapterId,
    chapterTitle: row.chapterTitle,
    chunkIndex: row.chunkIndex,
    pageNumber: row.pageNumber,
    content: row.content,
    tokenCount: row.tokenCount,
    similarity: 1 - Number(row.distance),
  }));

  if (options.minSimilarity === undefined) {
    return normalized;
  }

  return normalized.filter((row) => row.similarity >= options.minSimilarity!);
}