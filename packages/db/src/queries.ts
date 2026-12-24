import { desc } from "drizzle-orm";
import type { FolioDb } from "./client";
import { books } from "./schema";

/** All books, newest first. */
export function listBooks(db: FolioDb) {
  return db.select().from(books).orderBy(desc(books.createdAt));
}