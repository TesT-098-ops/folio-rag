import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type FolioDb = PostgresJsDatabase<typeof schema>;

/**
 * Creates a Drizzle PostgreSQL client backed by `postgres` (`postgres.js`).
 */
export function createDb(connectionString = process.env.DATABASE_URL): FolioDb {
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize the database client.");
  }

  const client = postgres(connectionString, {
    prepare: false,
  });

  return drizzle(client, { schema });
}