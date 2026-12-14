import type { DB } from "./index";

export function openLocalDb(): Promise<DB> {
  throw new Error("Local PGlite database is disabled in Cloudflare builds; set DATABASE_URL or bind HYPERDRIVE.");
}
