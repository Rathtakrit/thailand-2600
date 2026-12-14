import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import { softTagFilter, withFilter } from "@opennextjs/cloudflare/overrides/tag-cache/tag-cache-filter";
import r2TagCache from "./lib/r2-tag-cache";

// Stores cached data in R2 behind Cloudflare's local Cache API (fast reads per data centre),
// while checking explicit app tags in R2 so writes show up right away and skipping Next.js
// internal _N_T_ path tags (the app invalidates by tag, never by revalidatePath).
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  tagCache: withFilter({ tagCache: r2TagCache, filterFn: softTagFilter }),
});
