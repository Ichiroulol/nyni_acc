import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type DbClient = NeonHttpDatabase<typeof schema>;

declare global {
  var __propsearchDb: DbClient | undefined;
}

/**
 * Lazily creates and caches the Drizzle Neon Postgres client.
 * Returns null when DATABASE_URL is unset or when running under Vitest,
 * allowing callers to fall back to the local/in-memory repository.
 */
export function getDb(): DbClient | null {
  if (process.env.VITEST === "true") {
    return null;
  }
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    return null;
  }
  if (!globalThis.__propsearchDb) {
    const sql = neon(databaseUrl);
    globalThis.__propsearchDb = drizzle(sql, { schema });
  }
  return globalThis.__propsearchDb;
}
