import { TransactionRollbackError } from "drizzle-orm"

import db, { pool } from "./drizzle"

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Runs a test against the real database, then undoes everything it did. */
export async function rolledBack(run: (tx: Tx) => Promise<void>) {
  await db
    .transaction(async (tx) => {
      await run(tx)
      tx.rollback()
    })
    .catch((error) => {
      if (!(error instanceof TransactionRollbackError)) throw error
    })
}

export { db, pool }
