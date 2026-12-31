# Cloudflare hosting and previews

**Decision:** The site runs on Cloudflare Workers through OpenNext, which wraps the real Next.js build. A 2026-11-18 `vinext` check flagged `next-auth` as incompatible with Workers and `cacheComponents` as only partially supported.

- **Domain:** `thailand2600.com`. The older `thailand2600.rathtakrit.com` opens the same site.
- **Builds (Cloudflare Workers Builds):**
  - `main` runs `npx opennextjs-cloudflare build` + `deploy` to update the live site.
  - Other branches ("Branch previews") run `build` + `upload -e preview` to `https://<branch>-thailand-2600.rathtakrit.workers.dev`. Chosen over Cloudflare's `previews` block because `upload` reuses the live Worker's secrets and bindings instead of duplicating them. `env.preview` in [wrangler.jsonc](../wrangler.jsonc) swaps in the preview database, uploads and cache. A branch made before that existed must merge `main` first, or its preview build fails.
- **Access gate:** The live site is public. Cloudflare Access protects only the preview links, with an allow-list of two emails (stored only in the Cloudflare dashboard), a one-time email code, and a 24-hour session.
- **Database:** Supabase Postgres in Tokyo (`ap-northeast-1`), schema in [drizzle/](../drizzle/).
  - On Cloudflare (`STORAGE=r2`), [lib/db/index.ts](../lib/db/index.ts) connects via Hyperdrive (`HYPERDRIVE`, session pooler, caching off, free up to 100,000 queries/day) so connections stay warm near Tokyo and new posts/likes show immediately.
  - `DATABASE_URL` (transaction pooler) is only for `npm run dev` and `npm run db:migrate` on a maker's computer. It is not stored in Cloudflare.
  - Hosted queries create a per-request `pg` Pool (`maxUses: 1`) per [OpenNext's database guide](https://opennext.js.org/cloudflare/howtos/db). Row-level security is on with no policies so Supabase's public Data API cannot read tables (the app connects as owner).
  - Without `DATABASE_URL` or `STORAGE=r2`, local dev uses embedded PGlite in `.data/`.
- **Preview database:** `thailand_preview`, a second database in the same Supabase project (free, no extra account). Previews reach it through the `thailand-2600-preview` Hyperdrive with its own login, which cannot read the live tables. Uploads and cache use the R2 buckets `thailand-2600-uploads-preview` and `thailand-2600-opennext-cache-preview`.
- **Storage, cache, placement & bundle size:**
  - Uploads use R2 bucket `thailand-2600-uploads` (`UPLOADS`); Next.js incremental/tag cache uses R2 bucket `thailand-2600-opennext-cache` (`NEXT_INC_CACHE_R2_BUCKET`).
  - Smart Placement (`"placement": { "mode": "smart" }` in [wrangler.jsonc](../wrangler.jsonc)) runs uncached Worker work near Tokyo.
  - [next.config.ts](../next.config.ts) excludes `@electric-sql/pglite` and aliases `@/lib/db/local` to [lib/db/local-stub.ts](../lib/db/local-stub.ts) on Cloudflare builds to stay well under the 3 MB free-plan compressed Worker limit.
- **Dashboard secrets:** `AUTH_SECRET`, `AI_API_KEY` (DeepSeek), `AUTH_LINE_ID`, `AUTH_LINE_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `MODERATOR_IDS` (shared with branch previews). `/moderate` shows a signed-in person their account id.
  - **Do not edit secrets in the dashboard while a preview is the newest upload.** Saving there publishes the newest upload to everyone, even when it is a preview with the preview database (this happened on 2027-01-01). Change a secret straight after a `main` build, or redeploy `main` right after the change. To undo it: Worker → Deployments → roll back to the last `main` version.
- **Known limits:**
  - All previews share one preview database and upload store, so they can see each other's test posts.
  - The hosted database starts empty (no auto-seed like local PGlite).
  - Google/LINE OAuth callbacks are not configured per preview URL. Each live domain needs `https://<domain>/api/auth/callback/google` and `/line` added in the Google and LINE consoles.
  - Schema changes require `npm run db:migrate` against each database (with owner approval): first with `DATABASE_URL` ending in `/thailand_preview`, then with the live one ending in `/postgres`.
- **Commands:** `npm run cf:build`, `npm run cf:preview` (local Workers runtime), `npm run cf:deploy`.
