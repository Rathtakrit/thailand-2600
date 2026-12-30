import { sql } from "drizzle-orm";
import type { DB } from "./index";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/**
 * Runs one person's limit check and insert alone. Counting and inserting in one statement is not enough:
 * two requests at the same moment each count before the other's row exists.
 */
export function withPersonLock<T>(db: DB, key: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`);
    return fn(tx);
  });
}
