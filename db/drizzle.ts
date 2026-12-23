import { Pool } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-serverless"

import * as schema from "./schema"

// Neon over WebSocket, not HTTP: bookings need real transactions.
const connectionString = process.env.POSTGRESQL_URL
if (!connectionString && process.env.NODE_ENV !== "test") {
  // Not a throw: `next build` may import this module without a database.
  console.warn("POSTGRESQL_URL is not set. Copy .env.example to .env.local and fill it in.")
}

function createDb() {
  const pool = new Pool({
    connectionString,
    max: Number(process.env.POSTGRES_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
    // Room for Neon to wake up after a quiet spell.
    connectionTimeoutMillis: 10_000,
    // A connection that died quietly fails instead of keeping someone waiting forever.
    query_timeout: 15_000,
  })
  return { pool, db: drizzle(pool, { schema }) }
}

// Reuse one pool across hot reloads in dev.
const globalForDb = globalThis as unknown as { __db?: ReturnType<typeof createDb> }
const { pool, db } = globalForDb.__db ?? createDb()
if (process.env.NODE_ENV !== "production") globalForDb.__db = { pool, db }

export type Database = typeof db
/** The database, or a transaction on it. */
export type DbOrTx = Database | Parameters<Parameters<Database["transaction"]>[0]>[0]
export { pool }
export default db
