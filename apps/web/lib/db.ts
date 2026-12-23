import { createDb, type FolioDb } from "@workspace/db"

// Reuse one client, so hot reloads don't keep opening new connections
const globalForDb = globalThis as unknown as { folioDb?: FolioDb }

export function getDb(): FolioDb {
  globalForDb.folioDb ??= createDb()
  return globalForDb.folioDb
}