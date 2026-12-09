# Faster site: caching, Smart Placement, and database indexes

Picked by the owner on 9 December 2026 (Option B + fastest `/visuals` loading).

| Change | What | Why |
|---|---|---|
| Public data cache | `"use cache: remote"` on `homeStats`, `topPitches`, `listProblems`, `listVisuals`, and the public parts of `getProblemHeader` and `getProblemSolutions` (`lib/queries.ts`). | Stores public results in the existing R2 cache (`NEXT_INC_CACHE_R2_BUCKET`) instead of querying Postgres on every visit. |
| Immediate cache clearing | `lib/r2-tag-cache.ts` wired into `open-next.config.ts`, cleared via `updateTag` in `app/actions.ts` and `revalidateTag` in `lib/judge.ts`. | Reuses the existing R2 bucket with no new Durable Object or KV bindings so both previews and the live site reflect new posts, votes, likes, comments, reviews, and AI verdicts right away. |
| Smart Placement | `"placement": { "mode": "smart" }` in `wrangler.jsonc`. | Runs the Worker closer to the Tokyo database on uncached reads and form actions. |
| Lighter queries & About | `listProblems` trims problem descriptions to 220-char excerpts in SQL; `app/p/[id]/page.tsx` groups comments once; `app/about/page.tsx` streams its feedback box behind `Suspense` instead of waiting on `auth()` for the whole page. | Smaller HTML payloads and faster first paint on About. |
| Database indexes | Ten indexes on `problems`, `solutions`, `comments`, `likes`, `votes`, and `reviews` (`lib/db/schema.ts`, `drizzle/0007_abnormal_azazel.sql`). | Avoids full-table scans on counts, joins, and sorted lists. Needs `npm run db:migrate` run against the shared hosted database. |
| Media & 3D limits | `GET /files/[id]` sets `Cache-Control: public, max-age=3600`; `/visuals` auto-loads only the first 4 3D models and loads later ones on hover, focus, or tap (`components/ModelView.tsx`, `app/visuals/page.tsx`). | Lets Cloudflare CDN cache uploaded media for an hour and prevents many 3D models from saturating WebGL contexts on one page. |
