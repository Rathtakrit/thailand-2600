import { and, asc, count, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { Lang } from "./content";
import { getDb, schema } from "./db";
import { finalScore, type Scores } from "./scoring";

const { problems, solutions, comments, likes, votes, users, reviews, translations, reports } = schema;

// Cached in R2 behind Cloudflare's regional cache; Server Actions call updateTag + refresh() to invalidate right away.
const CACHE_REVALIDATE = 3600;
const PROBLEM_LIST_LIMIT = 200;
const seenCount = sql<number>`(select count(*)::int from votes v where v.problem_id = "problems"."id")`;
const problemExcerpt = sql<string>`case when length(${problems.body}) > 220 then left(${problems.body}, 220) || '…' else ${problems.body} end`;

export async function currentBeYear() {
  return new Date().getFullYear() + 543;
}

const listProblemsSql = unstable_cache(
  async (region: string, cat: string, sort: string) => {
    const db = await getDb();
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
    const where = and(region ? eq(problems.region, region) : undefined, cat ? eq(problems.cat, cat) : undefined);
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
      .where(where)
      .orderBy(order, desc(problems.createdAt))
      .limit(PROBLEM_LIST_LIMIT);
  },
  ["list-problems"],
  { tags: ["problems"], revalidate: CACHE_REVALIDATE },
);

export async function listProblems(filter: { region?: string; cat?: string; sort?: string }) {
  const region = filter.region ?? "";
  const cat = filter.cat ?? "";
  const sort = filter.sort ?? "new";
  // Reuse one cached unfiltered list across every region/category/sort click while the whole
  // catalog fits inside the page limit, avoiding 200+ cold per-filter cache keys.
  const all = await listProblemsSql("", "", "new");
  const totalAll = all[0]?.total ?? 0;
  if (totalAll > PROBLEM_LIST_LIMIT && (region || cat || sort !== "new")) {
    return listProblemsSql(region, cat, sort);
  }
  let rows = region || cat
    ? all.filter((p) => (!region || p.region === region) && (!cat || p.cat === cat))
    : all;
  if (sort === "seen") {
    rows = [...rows].sort((a, b) => b.seen - a.seen || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else if (sort === "sol") {
    rows = [...rows].sort((a, b) => b.sols - a.sols || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
    const reviewScores = db
      .select({ solutionId: reviews.solutionId, scores: sql<Scores[]>`jsonb_agg(${reviews.scores})`.as("scores") })
      .from(reviews)
      .groupBy(reviews.solutionId)
      .as("review_scores");
    const aiScores = sql<Scores | null>`nullif(${solutions.ai}->'scores', 'null'::jsonb)`;
    const rows = await db.select({
      id: solutions.id, title: solutions.title, problemId: problems.id, problemTitle: problems.title, cat: problems.cat,
      aiScores, scores: reviewScores.scores,
    })
      .from(solutions)
      .innerJoin(problems, eq(problems.id, solutions.problemId))
      .leftJoin(reviewScores, eq(reviewScores.solutionId, solutions.id))
      .where(or(isNotNull(aiScores), isNotNull(reviewScores.solutionId)))
      .orderBy(desc(solutions.createdAt), asc(solutions.id))
      .limit(300);
    return rows.flatMap(({ aiScores, scores, ...pitch }) => {
      const final = finalScore(aiScores, scores ?? []);
      return final ? [{ ...pitch, total: final.total }] : [];
    }).sort((a, b) => b.total - a.total).slice(0, limit);
  },
  ["top-pitches"],
  { tags: ["top-pitches"], revalidate: CACHE_REVALIDATE },
);

export function topPitches(limit = 3) {
  return topPitchesCached(limit);
}

export async function getPublicProblemHeader(id: string, lang: Lang) {
  const res = await unstable_cache(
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
      if (!row) return null;
      const { translation, ...problem } = row;
      return { problem, translation: translation ?? undefined };
    },
    ["problem-header", id, lang],
    { tags: [`problem:${id}`], revalidate: CACHE_REVALIDATE },
  )();
  if (!res) return null;
  return { ...res, problem: { ...res.problem, createdAt: new Date(res.problem.createdAt) } };
}

/** Per-user vote, like, report, and review state for one problem in a single SQL roundtrip. */
export const getUserProblemState = cache(async (problemId: string, userId: string | null) => {
  if (!userId) {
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
    select
      exists(select 1 from ${votes} where ${votes.problemId} = ${problemId} and ${votes.userId} = ${userId}) as voted,
      coalesce((select jsonb_agg(${likes.solutionId}) from ${likes} inner join ${solutions} on ${solutions.id} = ${likes.solutionId} where ${solutions.problemId} = ${problemId} and ${likes.userId} = ${userId}), '[]'::jsonb) as liked,
      coalesce((select jsonb_agg(${reports.solutionId}) from ${reports} inner join ${solutions} on ${solutions.id} = ${reports.solutionId} where ${solutions.problemId} = ${problemId} and ${reports.reporterId} = ${userId}), '[]'::jsonb) as reported,
      coalesce((select jsonb_agg(jsonb_build_object('solutionId', ${reviews.solutionId}, 'scores', ${reviews.scores})) from ${reviews} inner join ${solutions} on ${solutions.id} = ${reviews.solutionId} where ${solutions.problemId} = ${problemId} and ${reviews.userId} = ${userId}), '[]'::jsonb) as reviews
  `);
  const row = res.rows[0];
  return {
    seenByMe: Boolean(row?.voted),
    liked: new Set(row?.liked ?? []),
    reported: new Set(row?.reported ?? []),
    myReviews: new Map((row?.reviews ?? []).map((r) => [r.solutionId, r.scores])),
  };
});

function getPublicProblemSolutions(id: string, lang: Lang) {
  return unstable_cache(
    async () => {
      const db = await getDb();
      const likeCount = sql<number>`(select count(*)::int from likes l where l.solution_id = "solutions"."id")`;
      const forProblem = eq(solutions.problemId, id);
      // Each collection filters by the same problem, so none has to wait for another query to find its IDs.
      const [solRows, cmts, revs] = await Promise.all([
        db.select({
          id: solutions.id, title: solutions.title, body: solutions.body, authorId: solutions.authorId,
          createdAt: solutions.createdAt, authorName: users.name, likes: likeCount, aiStatus: solutions.aiStatus,
          ai: solutions.ai, aiAt: solutions.aiAt, imageId: solutions.imageId, modelId: solutions.modelId,
          translation: translations.data,
        }).from(solutions)
          .leftJoin(users, eq(users.id, solutions.authorId))
          .leftJoin(translations, and(eq(translations.kind, "solution"), eq(translations.refId, solutions.id), eq(translations.lang, lang)))
          .where(forProblem)
          .orderBy(desc(likeCount), asc(solutions.createdAt)),
        db.select({
          id: comments.id, solutionId: comments.solutionId, body: comments.body, authorId: comments.authorId,
          createdAt: comments.createdAt, authorName: users.name, translation: translations.data,
        }).from(comments)
          .innerJoin(solutions, eq(solutions.id, comments.solutionId))
          .leftJoin(users, eq(users.id, comments.authorId))
          .leftJoin(translations, and(eq(translations.kind, "comment"), eq(translations.refId, comments.id), eq(translations.lang, lang)))
          .where(forProblem)
          .orderBy(asc(comments.createdAt)),
        db.select({ solutionId: reviews.solutionId, scores: reviews.scores })
          .from(reviews)
          .innerJoin(solutions, eq(solutions.id, reviews.solutionId))
          .where(forProblem),
      ]);

      const reviewsBy: Record<string, Scores[]> = {};
      for (const r of revs) {
        (reviewsBy[r.solutionId] ??= []).push(r.scores);
      }
      const tr: Record<string, Record<string, string>> = {};
      const sols = solRows.map(({ translation, ...s }) => {
        if (translation) tr[`solution:${s.id}`] = translation;
        return s;
      });
      for (const c of cmts) {
        if (c.translation) tr[`comment:${c.id}`] = c.translation;
      }
      return { sols, comments: cmts, reviewsBy, tr };
    },
    ["problem-solutions", id, lang],
    { tags: [`problem:${id}`], revalidate: CACHE_REVALIDATE },
  )();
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
    reviewsBy: new Map(Object.entries(pub.reviewsBy)),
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
    // Group independently so two likes and three reviews still count as two likes and three reviews.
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
        imageId: solutions.imageId, modelId: solutions.modelId, ai: solutions.ai,
        likes: sql<number>`coalesce(${likeTotals.total}, 0)::int`, scores: reviewScores.scores,
      })
      .from(gallery)
      .innerJoin(solutions, eq(solutions.id, gallery.id))
      .innerJoin(problems, eq(problems.id, solutions.problemId))
      .leftJoin(likeTotals, eq(likeTotals.solutionId, solutions.id))
      .leftJoin(reviewScores, eq(reviewScores.solutionId, solutions.id))
      .orderBy(desc(solutions.createdAt));
    return rows.map(({ scores, ...row }) => ({ ...row, final: finalScore(row.ai?.scores, scores ?? []) }));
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
