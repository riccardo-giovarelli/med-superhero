import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

/** Creates a PostgreSQL connection pool from `DATABASE_URL`, failing fast if missing. */
function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured in environment variables.");
  }

  return new Pool({
    connectionString,
  });
}

/** Shared PostgreSQL connection pool (cached on `globalThis` during dev HMR to avoid exhausting connections). */
export const pool = globalForDb.pgPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

/** Typed Drizzle ORM client bound to the project schema. */
export const db = drizzle(pool, { schema });
export type Database = typeof db;
