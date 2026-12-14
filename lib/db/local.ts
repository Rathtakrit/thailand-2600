import { mkdirSync } from "node:fs";
import path from "node:path";
import { count } from "drizzle-orm";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { DB } from "./index";
import * as schema from "./schema";
import { EXAMPLE_FILES, EXAMPLE_PROBLEMS, EXAMPLE_SOLUTIONS, EXAMPLE_USER } from "./seed";

const g = globalThis as unknown as { __th2600db?: Promise<DB> };

async function open(): Promise<DB> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = path.join(process.cwd(), ".data");
  mkdirSync(dir, { recursive: true });
  const db = drizzlePglite(new PGlite(path.join(dir, "pglite")), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const [{ n }] = await db.select({ n: count() }).from(schema.problems);
  if (n === 0) {
    await db.insert(schema.users).values(EXAMPLE_USER);
    await db.insert(schema.problems).values(EXAMPLE_PROBLEMS.map((p) => ({ ...p, authorId: EXAMPLE_USER.id })));
    await db.insert(schema.files).values(EXAMPLE_FILES.map(({ id, size }) => ({ id, size, ownerId: EXAMPLE_USER.id, kind: "model", contentType: "model/gltf-binary" })));
    await db.insert(schema.solutions).values(EXAMPLE_SOLUTIONS.map(({ verdict, ...s }) => ({ ...s, authorId: EXAMPLE_USER.id, aiStatus: "done", ai: verdict })));
  }
  return db;
}

/** Embedded local Postgres in ./.data; migrates and seeds itself. Cached on globalThis. */
export function openLocalDb(): Promise<DB> {
  return (g.__th2600db ??= open());
}
