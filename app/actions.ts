"use server";

import { and, eq, inArray, or, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth, signIn, signOut } from "@/auth";
import { aiEnabled, translateFields } from "@/lib/ai";
import { CATS, REGIONS } from "@/lib/content";
import { getDb, schema } from "@/lib/db";
import { withPersonLock } from "@/lib/db/lock";
import { deleteUnusedUploads, deleteUploads } from "@/lib/files";
import { pruneOldAiCalls, runJudge, takeAiTurn } from "@/lib/judge";
import { isForeign, toLang } from "@/lib/domain";
import { formText as text } from "@/lib/form-text";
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
  (await cookies()).set("lang", toLang(form.get("lang")), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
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
  const { id: authorId, staleRedirect } = await requireSession("/about");
  const body = text(form, "body", 2000);
  if (body.length < 10) redirect("/about?feedback=short#feedback");
  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const feedbackId = newId("f");
  const [state] = await withPersonLock(db, `feedback:${authorId}`, async (tx) => (await tx.execute<{ has_user: boolean; total: number }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${authorId}),
    recent as (select count(*)::int as total from ${feedback} where ${feedback.authorId} = ${authorId} and ${feedback.createdAt} >= ${since}),
    ins as (
      insert into ${feedback} (id, body, author_id)
      select ${feedbackId}, ${body}, ${authorId}
      where exists (select 1 from u) and (select total from recent) < 5
      returning 1
    )
    select exists(select 1 from u) as has_user, (select total from recent) as total
  `)).rows);
  if (!state?.has_user) await staleRedirect();
  if (state.total >= 5) redirect("/about?feedback=limit#feedback");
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
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const problemId = text(form, "problemId", 40), title = text(form, "title", 160), body = text(form, "body", 4000);
  if (title.length < 6 || body.length < 60) return;
  const wantedImage = text(form, "imageId", 40) || null;
  const wantedModel = text(form, "modelId", 40) || null;
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; has_problem: boolean; image_id: string | null; model_id: string | null }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      exists(select 1 from ${problems} where ${problems.id} = ${problemId}) as has_problem,
      case when ${wantedImage}::text is not null then (select ${files.id} from ${files} where ${files.id} = ${wantedImage} and ${files.ownerId} = ${userId} and ${files.kind} = 'image') else null end as image_id,
      case when ${wantedModel}::text is not null then (select ${files.id} from ${files} where ${files.id} = ${wantedModel} and ${files.ownerId} = ${userId} and ${files.kind} = 'model') else null end as model_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.has_problem) return;
  const imageId = state.image_id;
  const modelId = state.model_id;
  const id = newId("s");
  // The verdict is written after the response is sent; the page shows "reading" until it lands.
  const judgeNow = aiEnabled() && (await takeAiTurn(userId, "judge"));
  await db.insert(solutions).values({ id, problemId, title, body, authorId: userId, imageId, modelId, aiStatus: judgeNow ? "pending" : "none", aiAt: judgeNow ? new Date() : null });
  if (judgeNow) after(() => runJudge(id));
  // Tidy up pictures and models that were uploaded but never posted.
  after(() => Promise.all([
    deleteUnusedUploads().catch((err) => console.error("Upload clean-up failed", err)),
    pruneOldAiCalls().catch((err) => console.error("AI call clean-up failed", err)),
  ]));
  updateTag(`problem:${problemId}`);
  updateTag("problems");
  updateTag("home-stats");
  if (imageId || modelId) updateTag("visuals");
  refresh();
}

/** The author can ask for a verdict when a pitch has none (judge was off, failed, or the daily limit was hit). */
export async function askJudge(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const id = text(form, "solutionId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null; ai_status: string | null; ai_at: string | Date | null }>(sql`
    select
      exists(select 1 from ${schema.users} where ${schema.users.id} = ${userId}) as has_user,
      s.problem_id, s.ai_status, s.ai_at
    from (select 1) _
    left join ${solutions} s on s.id = ${id} and s.author_id = ${userId}
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id || state.ai_status === "done" || !aiEnabled()) return;
  const aiAt = state.ai_at ? new Date(state.ai_at) : null;
  if (state.ai_status === "pending" && aiAt && Date.now() - aiAt.getTime() < 3 * 60 * 1000) return;
  if (!(await takeAiTurn(userId, "judge"))) redirect(`/p/${state.problem_id}?limit=1`);
  await db.update(solutions).set({ aiStatus: "pending", aiAt: new Date() }).where(eq(solutions.id, id));
  after(() => runJudge(id));
  updateTag(`problem:${state.problem_id}`);
  refresh();
}

/** Saves this person's own six scores for someone else's solution (one vote beside the AI judge). */
export async function saveReview(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const scores = Object.fromEntries(CRIT_KEYS.map((k) => [k, clampScore(form.get(k))])) as Scores;
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${userId}),
    s as (
      select ${solutions.problemId} as problem_id from ${solutions}
      where ${solutions.id} = ${solutionId} and ${solutions.authorId} is distinct from ${userId}
    ),
    ins as (
      insert into ${reviews} (user_id, solution_id, scores)
      select ${userId}, ${solutionId}, ${JSON.stringify(scores)}::jsonb
      where exists (select 1 from u) and exists (select 1 from s)
      on conflict (user_id, solution_id) do update set scores = excluded.scores, created_at = now()
      returning 1
    )
    select exists(select 1 from u) as has_user, (select problem_id from s) as problem_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  updateTag(`problem:${state.problem_id}`);
  updateTag("top-pitches");
  updateTag("visuals");
  refresh();
}

/** Translates one problem, solution (with its verdict) or comment into the reader's language and saves it for everyone. */
export async function translate(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const kind = String(form.get("kind")), id = text(form, "id", 40);
  const lang = toLang((await cookies()).get("lang")?.value);
  const db = await getDb();
  const [done] = await db.select({ kind: translations.kind }).from(translations).where(and(eq(translations.kind, kind), eq(translations.refId, id), eq(translations.lang, lang)));
  if (done || !aiEnabled()) return refresh();

  const fields: Record<string, string> = {};
  let problemId = "";
  if (kind === "problem") {
    const [p] = await db.select().from(problems).where(eq(problems.id, id));
    if (p) {
      problemId = p.id;
      Object.assign(fields, { title: p.title, body: p.body });
    }
  } else if (kind === "solution") {
    const [s] = await db.select().from(solutions).where(eq(solutions.id, id));
    if (s) {
      problemId = s.problemId;
      Object.assign(fields, { title: s.title, body: s.body });
      if (s.ai) {
        for (const k of ["objection", "improve", "vision"] as const) if (s.ai[k]) fields[k] = s.ai[k];
        for (const k of CRIT_KEYS) if (s.ai.notes[k]) fields["n_" + k] = s.ai.notes[k];
      }
    }
  } else if (kind === "comment") {
    const [c] = await db.select({ body: comments.body, problemId: solutions.problemId }).from(comments)
      .innerJoin(solutions, eq(solutions.id, comments.solutionId)).where(eq(comments.id, id));
    if (c) {
      problemId = c.problemId;
      fields.body = c.body;
    }
  }
  if (Object.keys(fields).length === 0) return;
  // A "translation" into the post's own language would replace the original with no way back to it.
  if (!isForeign((fields.title ?? "") + fields.body, lang)) return refresh();
  if (!(await takeAiTurn(userId, "translate"))) redirect(`/p/${problemId}?limit=1`);
  try {
    const data = await translateFields(fields, lang);
    if (data) {
      await db.insert(translations).values({ kind, refId: id, lang, data }).onConflictDoNothing();
      updateTag(`problem:${problemId}`);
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
  const commentId = newId("c");
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${userId}),
    s as (select ${solutions.problemId} as problem_id from ${solutions} where ${solutions.id} = ${solutionId}),
    ins as (
      insert into ${comments} (id, solution_id, body, author_id)
      select ${commentId}, ${solutionId}, ${body}, ${userId}
      where exists (select 1 from u) and exists (select 1 from s)
      returning 1
    )
    select exists(select 1 from u) as has_user, (select problem_id from s) as problem_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  updateTag(`problem:${state.problem_id}`);
  refresh();
}

export async function toggleLike(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; problem_id: string | null }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${userId}),
    s as (select ${solutions.problemId} as problem_id from ${solutions} where ${solutions.id} = ${solutionId}),
    del as (
      delete from ${likes}
      where ${likes.userId} = ${userId} and ${likes.solutionId} = ${solutionId}
        and exists (select 1 from u) and exists (select 1 from s)
      returning 1
    ),
    ins as (
      insert into ${likes} (user_id, solution_id)
      select ${userId}, ${solutionId}
      where exists (select 1 from u) and exists (select 1 from s)
        and not exists (select 1 from del)
      on conflict do nothing
      returning 1
    )
    select exists(select 1 from u) as has_user, (select problem_id from s) as problem_id
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.problem_id) return;
  updateTag(`problem:${state.problem_id}`);
  updateTag("visuals");
  refresh();
}

export async function toggleVote(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const problemId = text(form, "problemId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean; has_problem: boolean }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${userId}),
    p as (select 1 from ${problems} where ${problems.id} = ${problemId}),
    del as (
      delete from ${votes}
      where ${votes.userId} = ${userId} and ${votes.problemId} = ${problemId}
        and exists (select 1 from u) and exists (select 1 from p)
      returning 1
    ),
    ins as (
      insert into ${votes} (user_id, problem_id)
      select ${userId}, ${problemId}
      where exists (select 1 from u) and exists (select 1 from p)
        and not exists (select 1 from del)
      on conflict do nothing
      returning 1
    )
    select exists(select 1 from u) as has_user, exists(select 1 from p) as has_problem
  `)).rows;
  if (!state?.has_user) await staleRedirect();
  if (!state.has_problem) return;
  updateTag(`problem:${problemId}`);
  updateTag("problems");
  refresh();
}

/** Saved translations point at posts by id only, so nothing removes them when the post goes. */
async function deleteTranslations(refs: Partial<Record<"problem" | "solution" | "comment", string[]>>) {
  const filters = Object.entries(refs).filter(([, ids]) => ids.length)
    .map(([kind, ids]) => and(eq(translations.kind, kind), inArray(translations.refId, ids)));
  if (filters.length) await (await getDb()).delete(translations).where(or(...filters));
}

/**
 * Authors can remove their own posts, and moderators can remove anyone's. A removed pitch takes its
 * picture and 3D model with it, so nothing that was deleted can still be opened by its address.
 */
export async function removePost(form: FormData) {
  const userId = await requireUser(() => actionPath(form));
  const moderator = isModerator(userId);
  const kind = String(form.get("kind")), id = text(form, "id", 40);
  const db = await getDb();
  if (kind === "problem") {
    const [post] = await db.select({ id: problems.id }).from(problems).where(and(eq(problems.id, id), moderator ? undefined : eq(problems.authorId, userId)));
    if (!post) return;
    // Every pitch and comment under the problem goes with it, so collect their files and translations first.
    const attached = await db.select({ id: solutions.id, imageId: solutions.imageId, modelId: solutions.modelId }).from(solutions).where(eq(solutions.problemId, id));
    const solIds = attached.map((s) => s.id);
    const cmtIds = solIds.length ? (await db.select({ id: comments.id }).from(comments).where(inArray(comments.solutionId, solIds))).map((c) => c.id) : [];
    await db.delete(problems).where(eq(problems.id, id));
    await Promise.all([
      deleteUploads(attached.flatMap((s) => [s.imageId, s.modelId])),
      deleteTranslations({ problem: [id], solution: solIds, comment: cmtIds }),
    ]);
    updateTag(`problem:${id}`);
    updateTag("problems");
    updateTag("home-stats");
    updateTag("top-pitches");
    updateTag("visuals");
    redirect("/problems");
  }
  if (kind === "solution") {
    const [post] = await db.select({ problemId: solutions.problemId, imageId: solutions.imageId, modelId: solutions.modelId }).from(solutions).where(and(eq(solutions.id, id), moderator ? undefined : eq(solutions.authorId, userId)));
    if (!post) return;
    const cmtIds = (await db.select({ id: comments.id }).from(comments).where(eq(comments.solutionId, id))).map((c) => c.id);
    await db.delete(solutions).where(eq(solutions.id, id));
    await Promise.all([
      deleteUploads([post.imageId, post.modelId]),
      deleteTranslations({ solution: [id], comment: cmtIds }),
    ]);
    updateTag(`problem:${post.problemId}`);
    updateTag("problems");
    updateTag("home-stats");
    updateTag("top-pitches");
    if (post.imageId || post.modelId) updateTag("visuals");
  }
  if (kind === "comment") {
    const [deleted] = await db.delete(comments).where(and(eq(comments.id, id), moderator ? undefined : eq(comments.authorId, userId))).returning({ solutionId: comments.solutionId });
    if (deleted) {
      const [[s]] = await Promise.all([
        db.select({ problemId: solutions.problemId }).from(solutions).where(eq(solutions.id, deleted.solutionId)),
        deleteTranslations({ comment: [id] }),
      ]);
      if (s) updateTag(`problem:${s.problemId}`);
    }
  }
  refresh();
}

/** Any signed-in person can report a solution's picture or 3D model, once. */
export async function reportVisual(form: FormData) {
  const { id: userId, staleRedirect } = await requireSession(() => actionPath(form));
  const solutionId = text(form, "solutionId", 40);
  const db = await getDb();
  const [state] = (await db.execute<{ has_user: boolean }>(sql`
    with u as (select 1 from ${schema.users} where ${schema.users.id} = ${userId}),
    s as (select 1 from ${solutions} where ${solutions.id} = ${solutionId} and (${solutions.imageId} is not null or ${solutions.modelId} is not null)),
    ins as (
      insert into ${reports} (solution_id, reporter_id)
      select ${solutionId}, ${userId}
      where exists (select 1 from u) and exists (select 1 from s)
      on conflict do nothing
      returning 1
    )
    select exists(select 1 from u) as has_user
  `)).rows;
  if (!state?.has_user) await staleRedirect();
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
