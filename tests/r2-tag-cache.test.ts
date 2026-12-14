import test from "node:test";
import assert from "node:assert/strict";
import { R2TagCache } from "../lib/r2-tag-cache.ts";

function fakeR2Bucket() {
  const objects = new Map<string, string>();
  return {
    objects,
    put: async (key: string, value: string) => {
      objects.set(key, value);
    },
    get: async (key: string) => {
      const text = objects.get(key);
      return text !== undefined ? { text: async () => text } : null;
    },
  };
}

const CF_CONTEXT = Symbol.for("__cloudflare-context__");
const g = globalThis as { [key: symbol]: unknown };
const savedContext = g[CF_CONTEXT];

test.afterEach(() => {
  if (savedContext === undefined) delete g[CF_CONTEXT];
  else g[CF_CONTEXT] = savedContext;
});

test("R2TagCache marks entries revalidated after writeTags", async () => {
  const bucket = fakeR2Bucket();
  g[CF_CONTEXT] = { env: { NEXT_INC_CACHE_R2_BUCKET: bucket }, cf: undefined, ctx: {} };
  const cache = new R2TagCache();

  const before = Date.now() - 1000;
  assert.equal(await cache.hasBeenRevalidated(["problems"], before), false);

  await cache.writeTags(["problems"]);
  assert.equal(await cache.hasBeenRevalidated(["problems"], before), true);
  assert.equal(await cache.hasBeenRevalidated(["problems"], Date.now() + 1000), false);
});

test("R2TagCache handles expire timestamps for immediate invalidation", async () => {
  const bucket = fakeR2Bucket();
  g[CF_CONTEXT] = { env: { NEXT_INC_CACHE_R2_BUCKET: bucket }, cf: undefined, ctx: {} };
  const cache = new R2TagCache();

  const created = Date.now() - 5000;
  const expiredAt = Date.now() - 100;
  await cache.writeTags([{ tag: "problem:p1", stale: expiredAt, expire: expiredAt }]);

  assert.equal(await cache.hasBeenRevalidated(["problem:p1"], created), true);
  assert.equal(await cache.hasBeenRevalidated(["problem:p1"], Date.now()), false);
});

test("R2TagCache deduplicates concurrent reads of the same tag within a request", async () => {
  let reads = 0;
  const bucket = {
    put: async () => {},
    get: async () => {
      reads++;
      await new Promise((r) => setTimeout(r, 10));
      return { text: async () => JSON.stringify({ revalidatedAt: 1000, stale: 1000, expire: null }) };
    },
  };
  const maps = new Map<string, Map<unknown, unknown>>();
  const als = {
    getStore: () => ({
      requestCache: {
        getOrCreate: <K, V>(k: string) => {
          let m = maps.get(k);
          if (!m) {
            m = new Map();
            maps.set(k, m);
          }
          return m as Map<K, V>;
        },
      },
    }),
  };
  const globalAny = globalThis as { __openNextAls?: unknown };
  const prevAls = globalAny.__openNextAls;
  globalAny.__openNextAls = als;
  g[CF_CONTEXT] = { env: { NEXT_INC_CACHE_R2_BUCKET: bucket }, cf: undefined, ctx: {} };

  try {
    const cache = new R2TagCache();
    const [a, b] = await Promise.all([
      cache.hasBeenRevalidated(["problem:p1"], 500),
      cache.hasBeenRevalidated(["problem:p1"], 500),
    ]);
    assert.equal(a, true);
    assert.equal(b, true);
    assert.equal(reads, 1);
  } finally {
    if (prevAls === undefined) delete globalAny.__openNextAls;
    else globalAny.__openNextAls = prevAls;
  }
});
