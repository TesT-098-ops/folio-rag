import {
    pgTable,
    uuid,
    text,
    integer,
    timestamp,
    jsonb,
    index,
    uniqueIndex,
    vector,
  } from "drizzle-orm/pg-core";
  
  export type BookFormat = "pdf" | "epub";
  
  export interface ChapterSummary {
    overview: string;
    keyTakeaways: string[];
    coreConcepts: Array<{
      term: string;
      definition: string;
    }>;
  }
  
  export const books = pgTable("books", {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    author: text("author"),
    format: text("format").$type<BookFormat>().notNull(),
    totalPages: integer("total_pages"),
    totalChapters: integer("total_chapters").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  });
  
  export const chapters = pgTable(
    "chapters",
    {
      id: uuid("id").defaultRandom().primaryKey(),
      bookId: uuid("book_id")
        .notNull()
        .references(() => books.id, { onDelete: "cascade" }),
      chapterNumber: integer("chapter_number").notNull(),
      title: text("title").notNull(),
      rawText: text("raw_text").notNull(),
      summaryJson: jsonb("summary_json").$type<ChapterSummary>(),
      createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [
      uniqueIndex("chapters_book_chapter_num_idx").on(table.bookId, table.chapterNumber),
      index("chapters_book_id_idx").on(table.bookId),
    ]
  );
  
  export const chunks = pgTable(
    "chunks",
    {
      id: uuid("id").defaultRandom().primaryKey(),
      bookId: uuid("book_id")
        .notNull()
        .references(() => books.id, { onDelete: "cascade" }),
      chapterId: uuid("chapter_id")
        .notNull()
        .references(() => chapters.id, { onDelete: "cascade" }),
      chunkIndex: integer("chunk_index").notNull(),
      pageNumber: integer("page_number"),
      content: text("content").notNull(),
      tokenCount: integer("token_count").notNull(),
      embedding: vector("embedding", { dimensions: 1536 }).notNull(),
      createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [
      uniqueIndex("chunks_chapter_chunk_idx").on(table.chapterId, table.chunkIndex),
      index("chunks_book_id_idx").on(table.bookId),
      index("chunks_chapter_id_idx").on(table.chapterId),
      index("chunks_embedding_hnsw_idx").using(
        "hnsw",
        table.embedding.op("vector_cosine_ops")
      ),
    ]
  );
  
  export type BookRecord = typeof books.$inferSelect;
  export type NewBookRecord = typeof books.$inferInsert;
  export type ChapterRecord = typeof chapters.$inferSelect;
  export type NewChapterRecord = typeof chapters.$inferInsert;
  export type ChunkRecord = typeof chunks.$inferSelect;
  export type NewChunkRecord = typeof chunks.$inferInsert;