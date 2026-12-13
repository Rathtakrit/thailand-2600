"use server";

import { and, count, eq, gte, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth, signIn, signOut } from "@/auth";
import { aiEnabled, translateFields } from "@/lib/ai";
import { CATS, REGIONS } from "@/lib/content";
import { getDb, schema } from "@/lib/db";
import { deleteUnusedUploads, deleteUploads } from "@/lib/files";
import { runJudge, takeAiTurn } from "@/lib/judge";
import { isModerator, removeVisual } from "@/lib/moderation";
import { safeNext } from "@/lib/next-path";
import { clampScore, CRIT_KEYS, type Scores } from "@/lib/scoring";

const { problems, solutions, comments, likes, votes, reviews, translations, files, reports, feedback } = schema;

async function requireSession(next: string | (() => Promise<string>) = "/") {
  const session = await auth();
  const id = session?.user?.id;
  const query = async () => `next=${encodeURIComponent(safeNext(typeof next === "function" ? await next() : next))}`;
  if (!id) redirect(`/signin?${await query()}`);
  return {
    id,
    staleRedirect: async (): Promise<never> => redirect(`/signin?stale=1&${await query()}`),
  };
}

async function requireUser(next: string | (() => Promise<string>) = "/"): Promise<string> {
  const { id, staleRedirect } = await requireSession(next);
  // A session can outlive its account (deleted user, reset database): send those back to sign in.
  const [row] = await (await getDb()).select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, id));
  if (!row) await staleRedirect();
  return id;
}
const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
const newId = (prefix: string) => prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);

async function actionPath(form: FormData) {
  const problemId = text(form, "problemId", 40);
  if (problemId) return "/p/" + encodeURIComponent(problemId);
  const kind = String(form.get("kind"));
  const id = text(form, "id", 40);
  if (kind === "problem" && id) return "/p/" + encodeURIComponent(id);
  let solutionId = text(form, "solutionId", 40) || (kind === "solution" ? id : "");
  const db = await getDb();
  if (kind === "comment" && id) {
    const [c] = await db.select({ solutionId: comments.solutionId }).from(comments).where(eq(comments.id, id));
    solutionId = c?.solutionId ?? "";
  }
  if (!solutionId) return "/problems";
  const [s] = await db.select({ problemId: solutions.problemId }).from(solutions).where(eq(solutions.id, solutionId));
  return s ? "/p/" + encodeURIComponent(s.problemId) : "/problems";
}

export async function setLang(form: FormData) {
  (await cookies()).set("lang", form.get("lang") === "th" ? "th" : "en", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}

export async function signInWith(form: FormData) {
  const provider = String(form.get("provider"));
  const redirectTo = safeNext(String(form.get("next") ?? "/"));
  if (provider === "dev") await signIn("dev", { name: text(form, "name", 40), redirectTo });
  else if (provider === "line" || provider === "google") await signIn(provider, { redirectTo });
}

export async function signOutNow() {
  await signOut({ redirectTo: "/" });
}

export async function sendFeedback(form: FormData) {
  const authorId = await requireUser("/about");
  const body = text(form, "body", 2000);
  if (body.length < 10) redirect("/about?feedback=short#feedback");
  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ total }] = await db.select({ total: count() }).from(feedback)
    .where(and(eq(feedback.authorId, authorId), gte(feedback.createdAt, since)));
  if (total >= 5) redirect("/about?feedback=limit#feedback");
  await db.insert(feedback).values({ id: newId("f"), body, authorId });
  redirect("/about?feedback=sent#feedback");
}

export async function createProblem(form: FormData) {
  const userId = await requireUser("/new");
  const title = text(form, "title", 160), body = text(form, "body", 3000);
  const cat = text(form, "cat", 20), region = text(form, "region", 20);
  if (title.length < 6 || body.length < 30 || !CATS.some((c) => c[0] === cat) || !REGIONS.some((r) => r[0] === region)) return;
  const id = newId("p");
  await (await getDb()).insert(problems).values({ id, title, body, cat, region, authorId: userId });
  updateTag("problems");
  updateTag("home-stats");
  redirect("/p/" + id);
}

export async function createSolution(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const problemId = text(form, "problemId", 40), title = text(form, "title", 160), body = text(form, "body", 4000);
  if (title.length < 6 || body.length < 60) return;
  const db = await getDb();
  // A picture or 3D model must be one this person uploaded, and of the right kind.
  const ownFile = async (field: string, kind: string) => {
    const wanted = text(form, field, 40);
    if (!wanted) return null;
    const [row] = await db.select({ id: files.id }).from(files).where(and(eq(files.id, wanted), eq(files.ownerId, userId), eq(files.kind, kind)));
    return row?.id ?? null;
  };
  const [[p], imageId, modelId] = await Promise.all([
    db.select({ id: problems.id }).from(problems).where(eq(problems.id, problemId)),
    ownFile("imageId", "image"),
    ownFile("modelId", "model"),
  ]);
  if (!p) return;
  const id = newId("s");
  // The verdict is written after the response is sent; the page shows "reading" until it lands.
  const judgeNow = aiEnabled() && (await takeAiTurn(userId, "judge"));
  await db.insert(solutions).values({ id, problemId, title, body, authorId: userId, imageId, modelId, aiStatus: judgeNow ? "pending" : "none", aiAt: judgeNow ? new Date() : null });
  if (judgeNow) after(() => runJudge(id));
  // Tidy up pictures and models that were uploaded but never posted.
  after(() => deleteUnusedUploads().catch((err) => console.error("Upload clean-up failed", err)));
  updateTag(`problem:${problemId}`);
  updateTag("problems");
  updateTag("home-stats");
  if (imageId || modelId) updateTag("visuals");
  refresh();
}

/** The author can ask for a verdict when a pitch has none (judge was off, failed, or the daily limit was hit). */
export async function askJudge(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const id = text(form, "solutionId", 40);
  const db = await getDb();
  const [s] = await db.select().from(solutions).where(and(eq(solutions.id, id), eq(solutions.authorId, userId)));
  if (!s || s.aiStatus === "done" || !aiEnabled()) return;
  if (s.aiStatus === "pending" && s.aiAt && Date.now() - s.aiAt.getTime() < 3 * 60 * 1000) return;
  if (!(await takeAiTurn(userId, "judge"))) redirect(`/p/${s.problemId}?limit=1`);
  await db.update(solutions).set({ aiStatus: "pending", aiAt: new Date() }).where(eq(solutions.id, id));
  after(() => runJudge(id));
  updateTag(`problem:${s.problemId}`);
  refresh();
}

/** Saves this person's own six scores for a solution (one vote beside the AI judge). */
export async function saveReview(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      (select ${solutions.problemId} from ${solutions} where ${solutions.id} = ${solutionId}) as problem_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  const scores = Object.fromEntries(CRIT_KEYS.map((k) => [k, clampScore(form.get(k))])) as Scores;
  await db.insert(reviews).values({ userId, solutionId, scores }).onConflictDoUpdate({ target: [reviews.userId, reviews.solutionId], set: { scores, createdAt: new Date() } });
  updateTag(`problem:${state.problem_id}`);
  updateTag("top-pitches");
  updateTag("visuals");
  refresh();
}

/** Translates one problem, solution (with its verdict) or comment into the reader's language and saves it for everyone. */
export async function translate(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const kind = String(form.get("kind")), id = text(form, "id", 40), problemId = text(form, "problemId", 40);
  const lang = (await cookies()).get("lang")?.value === "th" ? "th" : "en";
  const db = await getDb();
  const [done] = await db.select({ kind: translations.kind }).from(translations).where(and(eq(translations.kind, kind), eq(translations.refId, id), eq(translations.lang, lang)));
  if (done || !aiEnabled()) return refresh();

  const fields: Record<string, string> = {};
  if (kind === "problem") {
    const [p] = await db.select().from(problems).where(eq(problems.id, id));
    if (p) Object.assign(fields, { title: p.title, body: p.body });
  } else if (kind === "solution") {
    const [s] = await db.select().from(solutions).where(eq(solutions.id, id));
    if (s) {
      Object.assign(fields, { title: s.title, body: s.body });
      if (s.ai) {
        for (const k of ["objection", "improve", "vision"] as const) if (s.ai[k]) fields[k] = s.ai[k];
        for (const k of CRIT_KEYS) if (s.ai.notes[k]) fields["n_" + k] = s.ai.notes[k];
      }
    }
  } else if (kind === "comment") {
    const [c] = await db.select().from(comments).where(eq(comments.id, id));
    if (c) fields.body = c.body;
  }
  if (Object.keys(fields).length === 0) return;
  if (!(await takeAiTurn(userId, "translate"))) redirect(`/p/${problemId}?limit=1`);
  try {
    const data = await translateFields(fields, lang);
    if (data) {
      await db.insert(translations).values({ kind, refId: id, lang, data }).onConflictDoNothing();
      if (problemId) updateTag(`problem:${problemId}`);
    }
  } catch (err) {
    console.error("Translation failed for", kind, id, err);
  }
  refresh();
}

export async function addComment(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40), body = text(form, "body", 600);
  if (!body) return;
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      (select ${solutions.problemId} from ${solutions} where ${solutions.id} = ${solutionId}) as problem_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  await db.insert(comments).values({ id: newId("c"), solutionId, body, authorId: userId });
  updateTag(`problem:${state.problem_id}`);
  refresh();
}

export async function toggleLike(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null; had: boolean }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      (select ${solutions.problemId} from ${solutions} where ${solutions.id} = ${solutionId}) as problem_id,
      exists(select 1 from ${likes} where ${likes.userId} = ${userId} and ${likes.solutionId} = ${solutionId}) as had
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  const mine = and(eq(likes.userId, userId), eq(likes.solutionId, solutionId));
  if (state.had) await db.delete(likes).where(mine);
  else await db.insert(likes).values({ userId, solutionId }).onConflictDoNothing();
  updateTag(`problem:${state.problem_id}`);
  updateTag("visuals");
  refresh();
}

export async function toggleVote(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const problemId = text(form, "problemId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; has_problem: boolean; had: boolean }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      exists(select 1 from ${problems} where ${problems.id} = ${problemId}) as has_problem,
      exists(select 1 from ${votes} where ${votes.userId} = ${userId} and ${votes.problemId} = ${problemId}) as had
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.has_problem) return;
  const mine = and(eq(votes.userId, userId), eq(votes.problemId, problemId));
  if (state.had) await db.delete(votes).where(mine);
  else await db.insert(votes).values({ userId, problemId }).onConflictDoNothing();
  updateTag(`problem:${problemId}`);
  updateTag("problems");
  refresh();
}

/**
 * Authors can remove their own posts. A removed pitch takes its picture and 3D model with it,
 * so nothing a person deleted can still be opened by its address.
 */
export async function removeOwn(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const kind = String(form.get("kind")), id = text(form, "id", 40);
  const db = await getDb();
  if (kind === "problem") {
    const [mine] = await db.select({ id: problems.id }).from(problems).where(and(eq(problems.id, id), eq(problems.authorId, userId)));
    if (!mine) return;
    // Every pitch under the problem goes with it, so collect their files first.
    const attached = await db.select({ imageId: solutions.imageId, modelId: solutions.modelId }).from(solutions).where(eq(solutions.problemId, id));
    await db.delete(problems).where(eq(problems.id, id));
    await deleteUploads(attached.flatMap((s) => [s.imageId, s.modelId]));
    updateTag(`problem:${id}`);
    updateTag("problems");
    updateTag("home-stats");
    updateTag("top-pitches");
    updateTag("visuals");
    redirect("/problems");
  }
  if (kind === "solution") {
    const [mine] = await db.select({ problemId: solutions.problemId, imageId: solutions.imageId, modelId: solutions.modelId }).from(solutions).where(and(eq(solutions.id, id), eq(solutions.authorId, userId)));
    if (!mine) return;
    await db.delete(solutions).where(eq(solutions.id, id));
    await deleteUploads([mine.imageId, mine.modelId]);
    updateTag(`problem:${mine.problemId}`);
    updateTag("problems");
    updateTag("home-stats");
    updateTag("top-pitches");
    if (mine.imageId || mine.modelId) updateTag("visuals");
  }
  if (kind === "comment") {
    const [deleted] = await db.delete(comments).where(and(eq(comments.id, id), eq(comments.authorId, userId))).returning({ solutionId: comments.solutionId });
    if (deleted) {
      const [s] = await db.select({ problemId: solutions.problemId }).from(solutions).where(eq(solutions.id, deleted.solutionId));
      if (s) updateTag(`problem:${s.problemId}`);
    }
  }
  refresh();
}

/** Any signed-in person can report a solution's picture or 3D model, once. */
export async function reportVisual(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const db = await getDb();
  const [s] = await db.select({ imageId: solutions.imageId, modelId: solutions.modelId }).from(solutions).where(eq(solutions.id, solutionId));
  if (!s || (!s.imageId && !s.modelId)) return;
  await db.insert(reports).values({ solutionId, reporterId: userId }).onConflictDoNothing();
  refresh();
}

/** Moderators only: remove a reported picture or model, or keep it and clear its reports. */
export async function moderateVisual(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  if (!isModerator(userId)) return;
  const solutionId = text(form, "solutionId", 40), what = String(form.get("what"));
  if (what === "image" || what === "model") {
    const problemId = await removeVisual(solutionId, what);
    if (problemId) {
      updateTag(`problem:${problemId}`);
      updateTag("visuals");
    }
  } else if (what === "keep") await (await getDb()).delete(reports).where(eq(reports.solutionId, solutionId));
  refresh();
}
