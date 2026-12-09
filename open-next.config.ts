import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import r2TagCache from "./lib/r2-tag-cache";

// Stores the Next.js incremental cache and tag invalidation timestamps in the Cloudflare R2
// bucket (binding NEXT_INC_CACHE_R2_BUCKET in wrangler.jsonc).
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: r2TagCache,
});
