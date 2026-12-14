import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Pool } from "pg";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { openLocalDb } from "@/lib/db/local";
import * as schema from "./schema";

export type DB = PgliteDatabase<typeof schema>;

// On Cloudflare (STORAGE=r2 comes from wrangler.jsonc) we connect through Hyperdrive, which keeps
// warm connections to Supabase, so a new connection costs one hop to the nearest data centre instead
// of a full login in Tokyo. `npm run dev` and drizzle-kit use DATABASE_URL directly.
function hostedUrl() {
  if (process.env.STORAGE !== "r2") return process.env.DATABASE_URL;
  const env = getCloudflareContext().env as { HYPERDRIVE?: { connectionString: string } };
  return env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL;
}

// A Cloudflare Worker must not reuse a database connection between requests, so with DATABASE_URL
// set we make a new pool per request: `cache` from react keeps one client for a request and
// nothing is cached on globalThis. Follows the OpenNext Cloudflare database howto
// (opennext.js.org/cloudflare/howtos/db).
const hostedDb = cache(async (): Promise<DB> => {
  const pool = new Pool({ connectionString: hostedUrl(), maxUses: 1 });
  // pg-cloudflare closes the workerd socket after each query (maxUses: 1) while its reader is
  // still listening; handle that teardown noise so EventEmitter does not emit unhandledRejection.
  pool.on("error", (err) => {
    if (!err?.message?.includes("This socket has been closed")) {
      console.error("Postgres pool error:", err);
    }
  });
  return drizzlePg({ client: pool, schema }) as unknown as DB;
});

/**
 * With DATABASE_URL or Cloudflare R2/Hyperdrive set, connects to that Postgres per request (run `npm run db:migrate` first).
 * Without them, opens the embedded Postgres in ./.data so the app runs locally with no setup.
 */
export function getDb(): Promise<DB> {
  if (process.env.DATABASE_URL || process.env.STORAGE === "r2") {
    return hostedDb();
  }
  return openLocalDb();
}

export { schema };
