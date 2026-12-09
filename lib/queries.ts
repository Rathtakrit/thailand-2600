import { and, asc, count, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { Lang } from "./content";
import { getDb, schema } from "./db";
import { finalScore, type Scores } from "./scoring";

const { problems, solutions, comments, likes, votes, users, reviews, translations, reports } = schema;

const seenCount = sql<number>`(select count(*)::int from votes v where v.problem_id = "problems"."id")`;

export async function listProblems(filter: { region?: string; cat?: string; sort?: string }) {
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
  const where = and(filter.region ? eq(problems.region, filter.region) : undefined, filter.cat ? eq(problems.cat, filter.cat) : undefined);
  const order = filter.sort === "seen" ? desc(seen) : filter.sort === "sol" ? desc(sols) : desc(problems.createdAt);
  return db
    .select({ id: problems.id, title: problems.title, body: problems.body, cat: problems.cat, region: problems.region, example: problems.example, seen, sols, total: sql<number>`count(*) over ()::int` })
    .from(problems)
    .leftJoin(voteTotals, eq(problems.id, voteTotals.problemId))
    .leftJoin(solutionTotals, eq(problems.id, solutionTotals.problemId))
    .where(where)
    .orderBy(order, desc(problems.createdAt))
    .limit(200);
}

export async function homeStats() {
  const db = await getDb();
  const [[s], byRegion] = await Promise.all([
    db.select({ n: count() }).from(solutions),
    db.select({ region: problems.region, n: count() }).from(problems).groupBy(problems.region),
  ]);
  return { problems: byRegion.reduce((total, r) => total + r.n, 0), solutions: s.n, byRegion: Object.fromEntries(byRegion.map((r) => [r.region, r.n])) as Record<string, number> };
}

export async function topPitches(limit = 3) {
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
}

export async function getProblemHeader(id: string, userId: string | null, lang: Lang) {
  const db = await getDb();
  const [row] = await db
    .select({
      id: problems.id, title: problems.title, body: problems.body, cat: problems.cat, region: problems.region,
      example: problems.example, authorId: problems.authorId, createdAt: problems.createdAt,
      authorName: users.name, seen: seenCount, voter: votes.userId, translation: translations.data,
    })
    .from(problems)
    .leftJoin(users, eq(users.id, problems.authorId))
    .leftJoin(votes, userId ? and(eq(votes.problemId, problems.id), eq(votes.userId, userId)) : sql`false`)
    .leftJoin(translations, and(eq(translations.kind, "problem"), eq(translations.refId, problems.id), eq(translations.lang, lang)))
    .where(eq(problems.id, id));
  if (!row) return null;
  const { voter, translation, ...problem } = row;
  return { problem, seenByMe: voter !== null, translation: translation ?? undefined };
}

export async function getProblemSolutions(id: string, userId: string | null, lang: Lang) {
  const db = await getDb();
  const likeCount = sql<number>`(select count(*)::int from likes l where l.solution_id = "solutions"."id")`;
  const forProblem = eq(solutions.problemId, id);
  // Each collection filters by the same problem, so none has to wait for another query to find its IDs.
  const [solRows, cmts, revs] = await Promise.all([
    db.select({
      id: solutions.id, title: solutions.title, body: solutions.body, authorId: solutions.authorId,
      createdAt: solutions.createdAt, authorName: users.name, likes: likeCount, aiStatus: solutions.aiStatus,
      ai: solutions.ai, aiAt: solutions.aiAt, imageId: solutions.imageId, modelId: solutions.modelId,
      likedBy: likes.userId, reportedBy: reports.reporterId, translation: translations.data,
    }).from(solutions)
      .leftJoin(users, eq(users.id, solutions.authorId))
      .leftJoin(likes, userId ? and(eq(likes.solutionId, solutions.id), eq(likes.userId, userId)) : sql`false`)
      .leftJoin(reports, userId ? and(eq(reports.solutionId, solutions.id), eq(reports.reporterId, userId)) : sql`false`)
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
    db.select({ solutionId: reviews.solutionId, userId: reviews.userId, scores: reviews.scores })
      .from(reviews)
      .innerJoin(solutions, eq(solutions.id, reviews.solutionId))
      .where(forProblem),
  ]);

  const reviewsBy = new Map<string, Scores[]>();
  const myReviews = new Map<string, Scores>();
  for (const r of revs) {
    const group = reviewsBy.get(r.solutionId);
    if (group) group.push(r.scores);
    else reviewsBy.set(r.solutionId, [r.scores]);
    if (r.userId === userId) myReviews.set(r.solutionId, r.scores);
  }

  const liked = new Set<string>();
  const reported = new Set<string>();
  const tr = new Map<string, Record<string, string>>();
  const now = Date.now();
  const sols = solRows.map(({ likedBy, reportedBy, translation, ...s }) => {
    if (likedBy !== null) liked.add(s.id);
    if (reportedBy !== null) reported.add(s.id);
    if (translation) tr.set(`solution:${s.id}`, translation);
    // A lost verdict becomes retryable after three minutes.
    const expired = now - (s.aiAt ?? s.createdAt).getTime() > 3 * 60 * 1000;
    return { ...s, status: s.aiStatus === "pending" && expired ? "failed" : s.aiStatus };
  });
  for (const c of cmts) {
    if (c.translation) tr.set(`comment:${c.id}`, c.translation);
  }
  return { sols, comments: cmts, liked, reviewsBy, myReviews, tr, reported };
}

/** Every solution that has a picture, drawing or 3D model, newest first, with its score and likes. */
export async function listVisuals() {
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
}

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
