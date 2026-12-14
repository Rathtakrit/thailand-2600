import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import { softTagFilter, withFilter } from "@opennextjs/cloudflare/overrides/tag-cache/tag-cache-filter";
import r2TagCache from "./lib/r2-tag-cache";

// Stores cached data in R2 behind Cloudflare's local Cache API (fast reads per data centre).
// Disables background R2 re-fetches on every Cache API hit so warm reads stay cheap; r2TagCache
// still checks explicit app tags in R2 so writes invalidate immediately across regions, while
// skipping Next.js internal _N_T_ path tags (the app invalidates by tag, never revalidatePath).
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, {
    mode: "long-lived",
    shouldLazilyUpdateOnCacheHit: false,
  }),
  tagCache: withFilter({ tagCache: r2TagCache, filterFn: softTagFilter }),
});
