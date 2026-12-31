import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../lib/db/schema.ts";

// Runs the real upload and translate code against an in-memory database, with a fake bucket, session and AI.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testDb = drizzle(new PGlite(), { schema });
const fake = { db: testDb, lang: "en", userId: "u1", aiCalls: 0 };
(globalThis as { __guards?: typeof fake }).__guards = fake;

process.env.STORAGE = "r2";
process.env.UPLOAD_DAILY_LIMIT = "2";
const stored = new Set<string>();
let puts = 0;
let onPut = async () => {};
(globalThis as { [key: symbol]: unknown })[Symbol.for("__cloudflare-context__")] = {
  env: {
    UPLOADS: {
      put: async (key: string) => { puts++; stored.add(key); await onPut(); },
      delete: async (key: string) => { stored.delete(key); },
    },
  },
};

const js = (code: string) => `data:text/javascript,${encodeURIComponent(code)}`;
const schemaUrl = pathToFileURL(path.join(root, "lib/db/schema.ts")).href;
const dbStub = js(`export const getDb=async()=>globalThis.__guards.db;export * as schema from ${JSON.stringify(schemaUrl)};`);
const aiStub = js(`export const aiEnabled=()=>true;export const judgePitch=async()=>null;
  export const translateFields=async(f)=>{globalThis.__guards.aiCalls++;return f;};`);
const stubs: Record<string, string> = {
  "next/cache": js("export const refresh=()=>{},updateTag=()=>{},revalidateTag=()=>{},unstable_cache=(fn)=>fn;"),
  "next/headers": js("export const cookies=async()=>({get:()=>({value:globalThis.__guards.lang})});"),
  "next/navigation": js("export const redirect=(url)=>{throw new Error('redirect '+url);};"),
  "next/server": js("export const after=()=>{};"),
  "@/auth": js("export const auth=async()=>({user:{id:globalThis.__guards.userId}});export const signIn=()=>{},signOut=()=>{};"),
  "@/lib/db": dbStub, "./db": dbStub,
  "@/lib/ai": aiStub, "./ai": aiStub,
};

type ResolveHook = (
  specifier: string,
  context: { parentURL?: string },
  nextResolve: (specifier: string, context: { parentURL?: string }) => { url: string },
) => { url: string; shortCircuit?: boolean };
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { resolve: ResolveHook }) => void };

registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL?.startsWith("file:") ? fileURLToPath(context.parentURL) : "";
    if (parent.startsWith(root + path.sep) && !parent.includes("node_modules")) {
      if (stubs[specifier]) return { url: stubs[specifier], shortCircuit: true };
      const base = specifier.startsWith("@/") ? path.join(root, specifier.slice(2))
        : specifier.startsWith(".") ? path.resolve(path.dirname(parent), specifier) : null;
      if (base && existsSync(`${base}.ts`)) return { url: pathToFileURL(`${base}.ts`).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { saveUpload } = await import("../lib/files.ts");
const { saveReview, translate } = await import("../app/actions.ts");

test.before(async () => {
  await migrate(testDb, { migrationsFolder: path.join(root, "drizzle") });
  await testDb.insert(schema.users).values(["u1", "u2", "u3"].map((id) => ({ id, provider: "dev", providerAccountId: id, name: id })));
  await testDb.insert(schema.problems).values([
    { id: "pen", title: "Bangkok bus lane", body: "Buses wait in traffic during rush hour.", cat: "city", region: "bkk", authorId: "u2" },
    { id: "pth", title: "รถเมล์ติด", body: "รถเมล์ติดอยู่ในการจราจรทุกเช้า", cat: "city", region: "bkk", authorId: "u2" },
  ]);
});

const glb = new Uint8Array(readFileSync(path.join(root, "public/samples/farm.glb")));

test("saveUpload stops at the daily limit without writing to storage", async () => {
  assert.ok("id" in await saveUpload("u2", glb));
  assert.ok("id" in await saveUpload("u2", glb));
  assert.equal(puts, 2);
  assert.deepEqual(await saveUpload("u2", glb), { error: "limit" });
  assert.equal(puts, 2);
});

test("saveUpload still refuses and cleans up when the limit fills during the write", async () => {
  const before = stored.size;
  onPut = async () => {
    await testDb.insert(schema.files).values(["x", "y"].map((c) => ({ id: c.repeat(32), ownerId: "u3", kind: "image", contentType: "image/png", size: 1 })));
  };
  assert.deepEqual(await saveUpload("u3", glb), { error: "limit" });
  assert.equal(stored.size, before);
});

test("translate refuses a post's own language and still translates into the other one", async () => {
  const ask = async (id: string, lang: string) => {
    fake.lang = lang;
    const form = new FormData();
    form.set("kind", "problem");
    form.set("id", id);
    form.set("problemId", id);
    await translate(form);
  };
  const saved = async () => (await testDb.select().from(schema.translations)).map((r) => `${r.refId}:${r.lang}`).sort();

  await ask("pen", "en");
  await ask("pth", "th");
  assert.deepEqual(await saved(), []);
  assert.equal(fake.aiCalls, 0);

  await ask("pen", "th");
  await ask("pth", "en");
  assert.deepEqual(await saved(), ["pen:th", "pth:en"]);
});

test("people can score other people's pitches but not their own", async () => {
  await testDb.insert(schema.solutions).values({ id: "sol1", problemId: "pen", title: "Paint a bus lane", body: "Paint it and enforce it.", authorId: "u1" });
  const score = async (userId: string) => {
    fake.userId = userId;
    const form = new FormData();
    form.set("solutionId", "sol1");
    for (const k of ["impact", "feasible", "equity", "sustain", "evidence", "hope"]) form.set(k, "10");
    await saveReview(form);
  };
  await score("u1");
  assert.deepEqual(await testDb.select().from(schema.reviews), []);
  await score("u2");
  assert.deepEqual((await testDb.select().from(schema.reviews)).map((r) => r.userId), ["u2"]);
});
