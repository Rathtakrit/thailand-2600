import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../lib/db/schema.ts";
import { finalScore, finalScoreFromSums, type Scores } from "../lib/scoring.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pglite = new PGlite();
const testDb = drizzle(pglite, { schema });
(globalThis as { __th2600db?: Promise<unknown> }).__th2600db = Promise.resolve(testDb);
const dbStubUrl = `data:text/javascript,export function getDb(){return globalThis.__th2600db;}export * as schema from ${JSON.stringify(pathToFileURL(path.join(root, "lib/db/schema.ts")).href)};`;
const cacheStubUrl = `data:text/javascript,export const unstable_cache=(fn)=>fn;`;

type ResolveHook = (
  specifier: string,
  context: { parentURL?: string },
  nextResolve: (specifier: string, context: { parentURL?: string }) => { url: string },
) => { url: string; shortCircuit?: boolean };
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { resolve: ResolveHook }) => void };

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/cache") return { url: cacheStubUrl, shortCircuit: true };
    if (specifier === "./db" && context.parentURL?.includes("/lib/")) return { url: dbStubUrl, shortCircuit: true };
    if (specifier.startsWith(".") && !/\.(?:ts|js|mjs|cjs|json)$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      const candidate = path.resolve(path.dirname(fileURLToPath(context.parentURL)), `${specifier}.ts`);
      if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const queries = await import("../lib/queries.ts");

test.before(async () => {
  await migrate(testDb, { migrationsFolder: path.join(root, "drizzle") });
  const t0 = Date.now() - 100_000;
  await testDb.insert(schema.users).values([
    { id: "u1", provider: "dev", providerAccountId: "a1", name: "Nok" },
    { id: "u2", provider: "dev", providerAccountId: "a2", name: "Som" },
  ]);
  await testDb.insert(schema.files).values([
    { id: "a".repeat(32), ownerId: "u1", kind: "image", contentType: "image/png", size: 1234 },
  ]);
  await testDb.insert(schema.problems).values([
    { id: "p1", title: "North smoke problem", body: "Smoke every dry season across the northern valley.", cat: "env", region: "north", authorId: "u1", createdAt: new Date(t0) },
    { id: "p2", title: "Bangkok bus lane", body: "Buses wait in general traffic lanes during rush hour.", cat: "city", region: "bkk", authorId: "u2", createdAt: new Date(t0 + 1000) },
  ]);
  const aiScores: Scores = { impact: 9, feasible: 7, equity: 8, sustain: 6, evidence: 7, hope: 8 };
  const r1: Scores = { impact: 5, feasible: 9, equity: 6, sustain: 8, evidence: 5, hope: 10 };
  const r2: Scores = { impact: 10, feasible: 4, equity: 8, sustain: 7, evidence: 9, hope: 6 };
  await testDb.insert(schema.solutions).values([
    {
      id: "s1", problemId: "p1", title: "Zero-burn co-op", body: "Collect agricultural waste for biomass pellets.", authorId: "u1",
      imageId: "a".repeat(32), aiStatus: "done",
      ai: { scores: aiScores, notes: { impact: "", feasible: "", equity: "", sustain: "", evidence: "", hope: "" }, objection: "o", improve: "i", vision: "v", model: "m" },
      createdAt: new Date(t0 + 2000),
    },
    {
      id: "s2", problemId: "p2", title: "Dedicated bus corridors", body: "Paint and enforce bus-only lanes on main avenues.", authorId: "u2",
      aiStatus: "none", ai: null, createdAt: new Date(t0 + 3000),
    },
  ]);
  await testDb.insert(schema.reviews).values([
    { userId: "u1", solutionId: "s1", scores: r1 },
    { userId: "u2", solutionId: "s1", scores: r2 },
    { userId: "u1", solutionId: "s2", scores: { impact: 10, feasible: 10, equity: 10, sustain: 10, evidence: 10, hope: 10 } },
  ]);
  await testDb.insert(schema.votes).values([{ userId: "u1", problemId: "p1" }, { userId: "u2", problemId: "p1" }]);
  await testDb.insert(schema.likes).values([{ userId: "u2", solutionId: "s1" }]);
  await testDb.insert(schema.comments).values([
    { id: "c1", solutionId: "s1", body: "Great local approach", authorId: "u2", createdAt: new Date(t0 + 4000) },
  ]);
});

test.after(async () => {
  await pglite.close();
});

test("topPitches ranks AI + people and people-only pitches identically to finalScore", async () => {
  const top = await queries.topPitches(3);
  assert.equal(top.length, 2);
  assert.equal(top[0].id, "s2");
  assert.equal(top[0].total, 60);
  const expectedS1 = finalScore(
    { impact: 9, feasible: 7, equity: 8, sustain: 6, evidence: 7, hope: 8 },
    [
      { impact: 5, feasible: 9, equity: 6, sustain: 8, evidence: 5, hope: 10 },
      { impact: 10, feasible: 4, equity: 8, sustain: 7, evidence: 9, hope: 6 },
    ],
  )!;
  assert.equal(top[1].id, "s1");
  assert.ok(Math.abs(top[1].total - expectedS1.total) < 1e-9);
});

test("getProblemSolutions reviewSums matches finalScore and bundles comments and likes in one roundtrip", async () => {
  const res = await queries.getProblemSolutions("p1", "u2", "en");
  assert.equal(res.sols.length, 1);
  assert.equal(res.sols[0].likes, 1);
  assert.equal(res.comments.length, 1);
  assert.equal(res.liked.has("s1"), true);
  const fromSums = finalScoreFromSums(res.sols[0].ai?.scores, res.reviewSums.get("s1"));
  const expected = finalScore(res.sols[0].ai?.scores, [
    { impact: 5, feasible: 9, equity: 6, sustain: 8, evidence: 5, hope: 10 },
    { impact: 10, feasible: 4, equity: 8, sustain: 7, evidence: 9, hope: 6 },
  ]);
  assert.deepEqual(fromSums, expected);
});

test("listProblems filters and sorts accurately and rejects invalid problem IDs", async () => {
  const bySeen = await queries.listProblems({ regions: [], cat: "", sort: "seen" });
  assert.equal(bySeen[0].id, "p1");
  assert.equal(bySeen[0].seen, 2);
  const filtered = await queries.listProblems({ regions: ["bkk"], cat: "city", sort: "sol" });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, "p2");
  assert.equal(await queries.getPublicProblemHeader("../bad/id", "en"), null);
});

test("listVisuals computes final score without loading full AI notes", async () => {
  const visuals = await queries.listVisuals();
  assert.equal(visuals.length, 1);
  assert.equal(visuals[0].id, "s1");
  assert.equal(visuals[0].likes, 1);
  assert.ok(visuals[0].final && visuals[0].final.people === 2 && visuals[0].final.hasAi);
});
