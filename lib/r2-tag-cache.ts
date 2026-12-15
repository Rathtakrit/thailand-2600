import { getCloudflareContext } from "@opennextjs/cloudflare";

type R2Bucket = {
  put(key: string, value: string): Promise<unknown>;
  get(key: string): Promise<{ text(): Promise<string> } | null>;
};

type TagRecord = {
  revalidatedAt: number;
  stale?: number | null;
  expire?: number | null;
};

type TagWrite = string | { tag: string; stale?: number; expire?: number | null };

const BINDING_NAME = "NEXT_INC_CACHE_R2_BUCKET";
const PREFIX_ENV_NAME = "NEXT_INC_CACHE_R2_PREFIX";
const DEFAULT_PREFIX = "incremental-cache";

function parseTagValue(raw: string): TagRecord | null {
  try {
    const parsed = JSON.parse(raw) as number | Partial<TagRecord>;
    if (typeof parsed === "number") return { revalidatedAt: parsed };
    if (parsed && typeof parsed.revalidatedAt === "number") {
      return { revalidatedAt: parsed.revalidatedAt, stale: parsed.stale ?? null, expire: parsed.expire ?? null };
    }
  } catch {
    const num = Number(raw);
    if (Number.isFinite(num)) return { revalidatedAt: num };
  }
  return null;
}

/**
 * Strongly consistent tag cache stored in the existing R2 incremental cache bucket.
 * Ensures updateTag / revalidateTag invalidates unstable_cache entries immediately across Workers
 * without provisioning a separate KV namespace or Durable Object class.
 */
export class R2TagCache {
  readonly mode = "nextMode" as const;
  readonly name = "r2-tag-cache";

  private getBucket(): R2Bucket | undefined {
    try {
      const env = getCloudflareContext().env as Record<string, unknown>;
      const disabled = (globalThis as { openNextConfig?: { dangerous?: { disableTagCache?: boolean } } }).openNextConfig?.dangerous?.disableTagCache;
      if (disabled) return undefined;
      return env[BINDING_NAME] as R2Bucket | undefined;
    } catch {
      return undefined;
    }
  }

  private keyFor(tag: string): string {
    const env = getCloudflareContext().env as Record<string, unknown>;
    const prefix = typeof env[PREFIX_ENV_NAME] === "string" && env[PREFIX_ENV_NAME] ? env[PREFIX_ENV_NAME] : DEFAULT_PREFIX;
    const buildId = process.env.OPEN_NEXT_BUILD_ID ?? "fallback";
    return `${prefix}/${buildId}/tags/${encodeURIComponent(tag)}.json`.replace(/\/+/g, "/");
  }

  private requestItems(): Map<string, Promise<TagRecord | null>> | undefined {
    const als = (globalThis as { __openNextAls?: { getStore(): { requestCache?: { getOrCreate<K, V>(k: string): Map<K, V> } } | undefined } }).__openNextAls;
    return als?.getStore()?.requestCache?.getOrCreate<string, Promise<TagRecord | null>>("r2-nextMode:tagItems");
  }

  private async resolveTags(tags: string[], bucket: R2Bucket): Promise<Map<string, TagRecord | null>> {
    const unique = [...new Set(tags)];
    const reqCache = this.requestItems();

    // Share one in-flight promise per tag within a request so parallel reads (e.g. header + solutions)
    // do not fire duplicate R2 GETs for the same tag.
    const entries = await Promise.all(
      unique.map(async (tag): Promise<[string, TagRecord | null]> => {
        let pending = reqCache?.get(tag);
        if (!pending) {
          pending = bucket.get(this.keyFor(tag))
            .then((obj) => (obj ? obj.text().then(parseTagValue) : null))
            .catch((err) => {
              reqCache?.delete(tag);
              throw err;
            });
          reqCache?.set(tag, pending);
        }
        return [tag, await pending];
      }),
    );
    return new Map(entries);
  }

  async getLastRevalidated(tags: string[]): Promise<number> {
    const bucket = this.getBucket();
    if (!bucket || tags.length === 0) return 0;
    try {
      const records = await this.resolveTags(tags, bucket);
      const times = [...records.values()].filter((r): r is TagRecord => r !== null).map((r) => r.revalidatedAt);
      return times.length > 0 ? Math.max(...times) : 0;
    } catch {
      return 0;
    }
  }

  async hasBeenRevalidated(tags: string[], lastModified?: number): Promise<boolean> {
    const bucket = this.getBucket();
    if (!bucket || tags.length === 0) return false;
    try {
      const now = Date.now();
      const records = await this.resolveTags(tags, bucket);
      return [...records.values()].some((r) => {
        if (!r) return false;
        if (r.expire != null) return r.expire <= now && r.expire > (lastModified ?? 0);
        return r.revalidatedAt > (lastModified ?? now);
      });
    } catch {
      return false;
    }
  }

  async isStale(tags: string[], lastModified?: number): Promise<boolean> {
    const bucket = this.getBucket();
    if (!bucket || tags.length === 0) return false;
    try {
      const now = Date.now();
      const records = await this.resolveTags(tags, bucket);
      return [...records.values()].some((r) => {
        if (!r || r.stale == null) return false;
        const base = lastModified ?? now;
        const inWindow = r.revalidatedAt > base && base <= r.stale;
        return inWindow && (r.expire == null || r.expire > now);
      });
    } catch {
      return false;
    }
  }

  async writeTags(tags: TagWrite[]): Promise<void> {
    const bucket = this.getBucket();
    if (!bucket || tags.length === 0) return;
    const now = Date.now();
    const reqCache = this.requestItems();
    await Promise.all(
      tags.map(async (item) => {
        const tag = typeof item === "string" ? item : item.tag;
        const stale = typeof item === "string" ? now : (item.stale ?? now);
        const expire = typeof item === "string" ? null : (item.expire ?? null);
        const record: TagRecord = { revalidatedAt: stale, stale, expire };
        await bucket.put(this.keyFor(tag), JSON.stringify(record));
        reqCache?.set(tag, Promise.resolve(record));
      }),
    );
  }
}

const r2TagCache = new R2TagCache();
export default r2TagCache;
