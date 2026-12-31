import { and, count, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { CritKey, Lang } from "./content";
import { getDb, schema } from "./db";
import type { ProblemFilters } from "./problem-filters";
import { AI_WEIGHT, finalScore, type ReviewSums, type Scores, type Verdict } from "./scoring";

const { problems, solutions, comments, likes, votes, users, reviews, translations, reports } = schema;

// Cached in R2 behind Cloudflare's regional cache; Server Actions call updateTag + refresh() to invalidate right away.
const CACHE_REVALIDATE = 3600;
const PROBLEM_LIST_LIMIT = 200;
const SAFE_ID = /^[a-z0-9_-]{1,64}$/i;
const seenCount = sql<number>`(select count(*)::int from votes v where v.problem_id = "problems"."id")`;
const problemExcerpt = sql<string>`case when length(${problems.body}) > 220 then left(${problems.body}, 220) || '…' else ${problems.body} end`;

const clampedJsonScore = (col: ReturnType<typeof sql>, key: CritKey) =>
  sql`least(10, greatest(0, coalesce((nullif(${col}->${sql.raw(`'${key}'`)}, 'null'::jsonb))::int, 5)))`;

const clampedJsonTotal = (col: ReturnType<typeof sql>) =>
  sql`(${clampedJsonScore(col, "impact")} + ${clampedJsonScore(col, "feasible")} + ${clampedJsonScore(col, "equity")} + ${clampedJsonScore(col, "sustain")} + ${clampedJsonScore(col, "evidence")} + ${clampedJsonScore(col, "hope")})`;

/** The Buddhist Era year in Thailand; the server itself runs on UTC. */
export const currentBeYear = () => Number(new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "Asia/Bangkok" }).format()) + 543;

const listProblemsSql = unstable_cache(
  async (regions: string[], cat: string, sort: string) => {
    const db = await getDb();
    const filtered = regions.length > 0 || !!cat;
    const where = and(regions.length ? inArray(problems.region, regions) : undefined, cat ? eq(problems.cat, cat) : undefined);

    if (!filtered) {
      const voteTotals = db
        .select({ problemId: votes.problemId, total: count().as("vote_count") })
        .from(votes)
        .groupBy(votes.problemId)
        .as("vote_totals");
      const solutionTotals = db
        .select({ problemId: solutions.problemId, total: count().as("solution_count") })
        .from(solutions)
        .groupBy(solutions.problemId)
        .as("solution_totals");
      const seen = sql<number>`coalesce(${voteTotals.total}, 0)::int`;
      const sols = sql<number>`coalesce(${solutionTotals.total}, 0)::int`;
      const order = sort === "seen" ? desc(seen) : sort === "sol" ? desc(sols) : desc(problems.createdAt);
      return db
        .select({
          id: problems.id, title: problems.title, body: problemExcerpt, cat: problems.cat,
          region: problems.region, example: problems.example, createdAt: problems.createdAt,
          seen, sols, total: sql<number>`count(*) over ()::int`,
        })
        .from(problems)
        .leftJoin(voteTotals, eq(problems.id, voteTotals.problemId))
        .leftJoin(solutionTotals, eq(problems.id, solutionTotals.problemId))
        .orderBy(order, desc(problems.createdAt))
        .limit(PROBLEM_LIST_LIMIT);
    }

    const matched = db.$with("matched").as(
      db.select({
        id: problems.id, title: problems.title, body: problemExcerpt.as("body"), cat: problems.cat,
        region: problems.region, example: problems.example, createdAt: problems.createdAt,
      }).from(problems).where(where),
    );
    const matchedIds = db.select({ id: matched.id }).from(matched);
    const voteTotals = db
      .select({ problemId: votes.problemId, total: count().as("vote_count") })
      .from(votes)
      .where(inArray(votes.problemId, matchedIds))
      .groupBy(votes.problemId)
      .as("vote_totals");
    const solutionTotals = db
      .select({ problemId: solutions.problemId, total: count().as("solution_count") })
      .from(solutions)
      .where(inArray(solutions.problemId, matchedIds))
      .groupBy(solutions.problemId)
      .as("solution_totals");
    const seen = sql<number>`coalesce(${voteTotals.total}, 0)::int`;
    const sols = sql<number>`coalesce(${solutionTotals.total}, 0)::int`;
    const order = sort === "seen" ? desc(seen) : sort === "sol" ? desc(sols) : desc(matched.createdAt);
    return db
      .with(matched)
      .select({
        id: matched.id, title: matched.title, body: matched.body, cat: matched.cat,
        region: matched.region, example: matched.example, createdAt: matched.createdAt,
        seen, sols, total: sql<number>`count(*) over ()::int`,
      })
      .from(matched)
      .leftJoin(voteTotals, eq(matched.id, voteTotals.problemId))
      .leftJoin(solutionTotals, eq(matched.id, solutionTotals.problemId))
      .orderBy(order, desc(matched.createdAt))
      .limit(PROBLEM_LIST_LIMIT);
  },
  ["list-problems"],
  { tags: ["problems"], revalidate: CACHE_REVALIDATE },
);

export async function listProblems({ regions, cat, sort }: ProblemFilters) {
  if (regions.length || cat || sort !== "new") {
    const { problems: problemTotal } = await homeStats();
    if (problemTotal > PROBLEM_LIST_LIMIT) {
      return listProblemsSql(regions, cat, sort);
    }
  }
  const all = await listProblemsSql([], "", "new");
  if ((all[0]?.total ?? 0) > PROBLEM_LIST_LIMIT) {
    return regions.length || cat || sort !== "new" ? listProblemsSql(regions, cat, sort) : all;
  }
  let rows = regions.length || cat
    ? all.filter((p) => (!regions.length || regions.includes(p.region)) && (!cat || p.cat === cat))
    : all;
  if (sort === "seen" || sort === "sol") {
    const ts = new Map(rows.map((p) => [p.id, p.createdAt instanceof Date ? p.createdAt.getTime() : Date.parse(String(p.createdAt))]));
    const key = sort === "seen" ? "seen" : "sols";
    rows = [...rows].sort((a, b) => b[key] - a[key] || (ts.get(b.id) ?? 0) - (ts.get(a.id) ?? 0));
  }
  const total = rows.length;
  return rows.map((p) => (p.total === total ? p : { ...p, total }));
}

export const homeStats = unstable_cache(
  async () => {
    const db = await getDb();
    const byRegion = await db
      .select({
        region: problems.region,
        n: count(),
        solutions: sql<number>`(select count(*)::int from solutions)`,
      })
      .from(problems)
      .groupBy(problems.region);
    return {
      problems: byRegion.reduce((total, r) => total + r.n, 0),
      solutions: byRegion[0]?.solutions ?? 0,
      byRegion: Object.fromEntries(byRegion.map((r) => [r.region, r.n])) as Record<string, number>,
    };
  },
  ["home-stats"],
  { tags: ["home-stats"], revalidate: CACHE_REVALIDATE },
);

const topPitchesCached = unstable_cache(
  async (limit: number) => {
    const db = await getDb();
    const aiCol = sql`rc.ai_scores`;
    const revCol = sql`r.scores`;
    const res = await db.execute<{
      id: string;
      title: string;
      problemId: string;
      problemTitle: string;
      cat: string;
      total: number;
    }>(sql`
      with recent as (
        select s.id, s.title, s.problem_id, s.created_at,
          nullif(s.ai->'scores', 'null'::jsonb) as ai_scores
        from ${solutions} s
        where nullif(s.ai->'scores', 'null'::jsonb) is not null
           or exists (select 1 from ${reviews} r where r.solution_id = s.id)
        order by s.created_at desc, s.id asc
        limit 300
      ),
      rev as (
        select
          r.solution_id,
          count(*)::int as people,
          sum(${clampedJsonTotal(revCol)})::int as rev_sum
        from ${reviews} r
        where r.solution_id in (select id from recent)
        group by r.solution_id
      ),
      top as (
        select
          rc.id,
          rc.title,
          rc.problem_id,
          rc.created_at,
          (
            (
              case when rc.ai_scores is not null then ${AI_WEIGHT} * ${clampedJsonTotal(aiCol)} else 0 end
              + coalesce(rv.rev_sum, 0)
            )::double precision
            / ((case when rc.ai_scores is not null then ${AI_WEIGHT} else 0 end) + coalesce(rv.people, 0))
          ) as total
        from recent rc
        left join rev rv on rv.solution_id = rc.id
        where rc.ai_scores is not null or coalesce(rv.people, 0) > 0
        order by total desc, rc.created_at desc, rc.id asc
        limit ${limit}
      )
      select
        t.id,
        t.title,
        p.id as "problemId",
        p.title as "problemTitle",
        p.cat,
        t.total
      from top t
      inner join ${problems} p on p.id = t.problem_id
      order by t.total desc, t.created_at desc, t.id asc
    `);
    return res.rows.map((r) => ({ ...r, total: Number(r.total) }));
  },
  ["top-pitches"],
  { tags: ["top-pitches"], revalidate: CACHE_REVALIDATE },
);

export function topPitches(limit = 3) {
  return topPitchesCached(limit);
}

/** Every problem's id and date for the sitemap, newest first. One sitemap file holds at most 50,000 addresses. */
export const listProblemDates = unstable_cache(
  async () => {
    const db = await getDb();
    return db.select({ id: problems.id, createdAt: problems.createdAt }).from(problems).orderBy(desc(problems.createdAt)).limit(40_000);
  },
  ["problem-dates"],
  { tags: ["problems"], revalidate: CACHE_REVALIDATE },
);

/** Thrown inside a cached read when the problem does not exist, because an error is never saved in the cache. */
class MissingProblem extends Error {}

const orIfMissing = <T,>(read: Promise<T>, fallback: T) =>
  read.catch((err) => {
    if (err instanceof MissingProblem) return fallback;
    throw err;
  });

/** Shared by a problem's page and its search and link-preview text, so one request reads it once. */
export const getPublicProblemHeader = cache(async (id: string, lang: Lang) => {
  if (!SAFE_ID.test(id)) return null;
  const res = await orIfMissing(unstable_cache(
    async () => {
      const db = await getDb();
      const [row] = await db
        .select({
          id: problems.id, title: problems.title, body: problems.body, cat: problems.cat, region: problems.region,
          example: problems.example, authorId: problems.authorId, createdAt: problems.createdAt,
          authorName: users.name, seen: seenCount, translation: translations.data,
        })
        .from(problems)
        .leftJoin(users, eq(users.id, problems.authorId))
        .leftJoin(translations, and(eq(translations.kind, "problem"), eq(translations.refId, problems.id), eq(translations.lang, lang)))
        .where(eq(problems.id, id));
      if (!row) throw new MissingProblem();
      const { translation, ...problem } = row;
      return { problem, translation: translation ?? undefined };
    },
    ["problem-header", id, lang],
    { tags: [`problem:${id}`], revalidate: CACHE_REVALIDATE },
  )(), null);
  if (!res) return null;
  return { ...res, problem: { ...res.problem, createdAt: new Date(res.problem.createdAt) } };
});

/** Per-user vote, like, report, and review state for one problem in a single SQL roundtrip. */
export const getUserProblemState = cache(async (problemId: string, userId: string | null) => {
  if (!userId || !SAFE_ID.test(problemId)) {
    return {
      seenByMe: false,
      liked: new Set<string>(),
      reported: new Set<string>(),
      myReviews: new Map<string, Scores>(),
    };
  }
  const db = await getDb();
  const res = await db.execute<{
    voted: boolean;
    liked: string[];
    reported: string[];
    reviews: { solutionId: string; scores: Scores }[];
  }>(sql`
    with sol_ids as (
      select ${solutions.id} as id from ${solutions} where ${solutions.problemId} = ${problemId}
    )
    select
      exists(select 1 from ${votes} where ${votes.problemId} = ${problemId} and ${votes.userId} = ${userId}) as voted,
      coalesce((select jsonb_agg(${likes.solutionId}) from ${likes} where ${likes.userId} = ${userId} and ${likes.solutionId} in (select id from sol_ids)), '[]'::jsonb) as liked,
      coalesce((select jsonb_agg(${reports.solutionId}) from ${reports} where ${reports.reporterId} = ${userId} and ${reports.solutionId} in (select id from sol_ids)), '[]'::jsonb) as reported,
      coalesce((select jsonb_agg(jsonb_build_object('solutionId', ${reviews.solutionId}, 'scores', ${reviews.scores})) from ${reviews} where ${reviews.userId} = ${userId} and ${reviews.solutionId} in (select id from sol_ids)), '[]'::jsonb) as reviews
  `);
  const row = res.rows[0];
  return {
    seenByMe: Boolean(row?.voted),
    liked: new Set(row?.liked ?? []),
    reported: new Set(row?.reported ?? []),
    myReviews: new Map((row?.reviews ?? []).map((r) => [r.solutionId, r.scores])),
  };
});

type CachedSolutionRow = {
  id: string;
  title: string;
  body: string;
  authorId: string | null;
  createdAt: string;
  authorName: string | null;
  likes: number;
  aiStatus: string;
  ai: Verdict | null;
  aiAt: string | null;
  imageId: string | null;
  modelId: string | null;
  translation: Record<string, string> | null;
  reviewSums: ReviewSums | null;
};

type CachedCommentRow = {
  id: string;
  solutionId: string;
  body: string;
  authorId: string | null;
  createdAt: string;
  authorName: string | null;
  translation: Record<string, string> | null;
};

function getPublicProblemSolutions(id: string, lang: Lang) {
  const none = {
    sols: [] as Omit<CachedSolutionRow, "translation" | "reviewSums">[],
    comments: [] as Omit<CachedCommentRow, "translation">[],
    reviewSums: {} as Record<string, ReviewSums>,
    tr: {} as Record<string, Record<string, string>>,
  };
  if (!SAFE_ID.test(id)) return Promise.resolve(none);
  return orIfMissing(unstable_cache(
    async () => {
      const db = await getDb();
      const revCol = sql`r.scores`;
      const res = await db.execute<{ found: boolean; sols: CachedSolutionRow[]; comments: CachedCommentRow[] }>(sql`
        with sol_base as (
          select
            s.id, s.title, s.body, s.author_id as "authorId", s.created_at as "createdAt",
            u.name as "authorName", s.ai_status as "aiStatus", s.ai, s.ai_at as "aiAt",
            s.image_id as "imageId", s.model_id as "modelId", t.data as translation
          from ${solutions} s
          left join ${users} u on u.id = s.author_id
          left join ${translations} t on t.kind = 'solution' and t.ref_id = s.id and t.lang = ${lang}
          where s.problem_id = ${id}
        ),
        like_totals as (
          select l.solution_id, count(*)::int as total
          from ${likes} l
          where l.solution_id in (select id from sol_base)
          group by l.solution_id
        ),
        rev_sums as (
          select
            r.solution_id,
            count(*)::int as people,
            sum(${clampedJsonScore(revCol, "impact")})::int as impact,
            sum(${clampedJsonScore(revCol, "feasible")})::int as feasible,
            sum(${clampedJsonScore(revCol, "equity")})::int as equity,
            sum(${clampedJsonScore(revCol, "sustain")})::int as sustain,
            sum(${clampedJsonScore(revCol, "evidence")})::int as evidence,
            sum(${clampedJsonScore(revCol, "hope")})::int as hope
          from ${reviews} r
          where r.solution_id in (select id from sol_base)
          group by r.solution_id
        ),
        sol_rows as (
          select
            sb.*,
            coalesce(lt.total, 0)::int as likes,
            case when rs.people is not null then jsonb_build_object(
              'people', rs.people,
              'impact', rs.impact, 'feasible', rs.feasible, 'equity', rs.equity,
              'sustain', rs.sustain, 'evidence', rs.evidence, 'hope', rs.hope
            ) else null end as "reviewSums"
          from sol_base sb
          left join like_totals lt on lt.solution_id = sb.id
          left join rev_sums rs on rs.solution_id = sb.id
        ),
        cmt_rows as (
          select
            c.id, c.solution_id as "solutionId", c.body, c.author_id as "authorId",
            c.created_at as "createdAt", u.name as "authorName", t.data as translation
          from ${comments} c
          left join ${users} u on u.id = c.author_id
          left join ${translations} t on t.kind = 'comment' and t.ref_id = c.id and t.lang = ${lang}
          where c.solution_id in (select id from sol_base)
        )
        select
          exists(select 1 from ${problems} where ${problems.id} = ${id}) as found,
          coalesce((select jsonb_agg(to_jsonb(sr) order by sr.likes desc, sr."createdAt" asc) from sol_rows sr), '[]'::jsonb) as sols,
          coalesce((select jsonb_agg(to_jsonb(cr) order by cr."createdAt" asc) from cmt_rows cr), '[]'::jsonb) as comments
      `);

      const row = res.rows[0];
      if (!row?.found) throw new MissingProblem();
      const solRows = row?.sols ?? [];
      const cmtRows = row?.comments ?? [];
      const reviewSums: Record<string, ReviewSums> = {};
      const tr: Record<string, Record<string, string>> = {};
      const sols = solRows.map(({ translation, reviewSums: sums, ...s }) => {
        if (translation) tr[`solution:${s.id}`] = translation;
        if (sums) reviewSums[s.id] = sums;
        return s;
      });
      const cmts = cmtRows.map(({ translation, ...c }) => {
        if (translation) tr[`comment:${c.id}`] = translation;
        return c;
      });
      return { sols, comments: cmts, reviewSums, tr };
    },
    ["problem-solutions", id, lang],
    { tags: [`problem:${id}`], revalidate: CACHE_REVALIDATE },
  )(), none);
}

export async function getProblemSolutions(id: string, userId: string | null, lang: Lang) {
  const [pub, mine] = await Promise.all([
    getPublicProblemSolutions(id, lang),
    getUserProblemState(id, userId),
  ]);

  const now = Date.now();
  const sols = pub.sols.map((s) => {
    const createdAt = new Date(s.createdAt);
    const aiAt = s.aiAt ? new Date(s.aiAt) : null;
    // A lost verdict becomes retryable after three minutes.
    const expired = s.aiStatus === "pending" && now - (aiAt ?? createdAt).getTime() > 3 * 60 * 1000;
    return { ...s, createdAt, aiAt, status: expired ? "failed" : s.aiStatus };
  });

  return {
    sols,
    comments: pub.comments.map((c) => ({ ...c, createdAt: new Date(c.createdAt) })),
    liked: mine.liked,
    reviewSums: new Map(Object.entries(pub.reviewSums)),
    myReviews: mine.myReviews,
    tr: new Map(Object.entries(pub.tr)),
    reported: mine.reported,
  };
}

/** Every solution that has a picture, drawing or 3D model, newest first, with its score and likes. */
export const listVisuals = unstable_cache(
  async () => {
    const db = await getDb();
    const gallery = db.$with("gallery").as(db
      .select({ id: solutions.id })
      .from(solutions)
      .where(or(isNotNull(solutions.imageId), isNotNull(solutions.modelId)))
      .orderBy(desc(solutions.createdAt))
      .limit(120));
    const galleryIds = db.select({ id: gallery.id }).from(gallery);
    const likeTotals = db
      .select({ solutionId: likes.solutionId, total: count().as("total") })
      .from(likes)
      .where(inArray(likes.solutionId, galleryIds))
      .groupBy(likes.solutionId)
      .as("like_totals");
    const reviewScores = db
      .select({ solutionId: reviews.solutionId, scores: sql<Scores[]>`jsonb_agg(${reviews.scores})`.as("scores") })
      .from(reviews)
      .where(inArray(reviews.solutionId, galleryIds))
      .groupBy(reviews.solutionId)
      .as("review_scores");
    const rows = await db.with(gallery)
      .select({
        id: solutions.id, title: solutions.title, problemId: solutions.problemId, problemTitle: problems.title,
        imageId: solutions.imageId, modelId: solutions.modelId,
        aiScores: sql<Scores | null>`nullif(${solutions.ai}->'scores', 'null'::jsonb)`,
        likes: sql<number>`coalesce(${likeTotals.total}, 0)::int`,
        scores: reviewScores.scores,
      })
      .from(gallery)
      .innerJoin(solutions, eq(solutions.id, gallery.id))
      .innerJoin(problems, eq(problems.id, solutions.problemId))
      .leftJoin(likeTotals, eq(likeTotals.solutionId, solutions.id))
      .leftJoin(reviewScores, eq(reviewScores.solutionId, solutions.id))
      .orderBy(desc(solutions.createdAt));
    return rows.map(({ aiScores, scores, ...row }) => ({ ...row, final: finalScore(aiScores, scores ?? []) }));
  },
  ["visuals"],
  { tags: ["visuals"], revalidate: CACHE_REVALIDATE },
);

/** Solutions whose picture or 3D model has been reported, most-reported first. For moderators. */
export async function listReported() {
  const db = await getDb();
  const n = sql<number>`count(*)::int`;
  return db
    .select({ id: solutions.id, title: solutions.title, problemId: solutions.problemId, imageId: solutions.imageId, modelId: solutions.modelId, authorName: users.name, reports: n })
    .from(reports)
    .innerJoin(solutions, eq(solutions.id, reports.solutionId))
    .leftJoin(users, eq(users.id, solutions.authorId))
    .groupBy(solutions.id, users.name)
    .orderBy(desc(n))
    .limit(100);
}

export async function listFeedback() {
  const { feedback } = schema;
  return (await getDb())
    .select({ id: feedback.id, body: feedback.body, authorName: users.name, createdAt: feedback.createdAt })
    .from(feedback)
    .leftJoin(users, eq(users.id, feedback.authorId))
    .orderBy(desc(feedback.createdAt))
    .limit(50);
}
