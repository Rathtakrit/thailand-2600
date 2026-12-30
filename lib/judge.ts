import { and, eq, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { aiEnabled, judgePitch } from "./ai";
import { CATS, label, REGIONS } from "./content";
import { getDb, schema } from "./db";
import { withPersonLock } from "./db/lock";

const { solutions, problems, aiCalls, translations } = schema;

const LIMITS = {
  judge: Number(process.env.JUDGE_DAILY_LIMIT) || 5,
  translate: Number(process.env.TRANSLATE_DAILY_LIMIT) || 30,
};

/** Atomically records one AI call for this person unless they are over today's limit. */
export async function takeAiTurn(userId: string, kind: keyof typeof LIMITS): Promise<boolean> {
  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const res = await withPersonLock(db, `ai:${kind}:${userId}`, (tx) => tx.execute<{ id: string }>(sql`
    with recent as (
      select count(*)::int as n from ${aiCalls}
      where ${aiCalls.userId} = ${userId} and ${aiCalls.kind} = ${kind} and ${aiCalls.createdAt} > ${since}
    )
    insert into ${aiCalls} (id, user_id, kind)
    select ${crypto.randomUUID()}, ${userId}, ${kind}
    from recent where n < ${LIMITS[kind]}
    returning id
  `));
  return res.rows.length > 0;
}

/** Deletes AI rate-limit logs older than 7 days in bounded batches. */
export async function pruneOldAiCalls(): Promise<void> {
  const db = await getDb();
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  await db.execute(sql`
    delete from ${aiCalls}
    where id in (
      select id from ${aiCalls} where ${aiCalls.createdAt} < ${cutoff} limit 500
    )
  `);
}

/** Runs the AI judge on one solution and stores the verdict. Never throws: failures are recorded on the row. */
export async function runJudge(solutionId: string): Promise<void> {
  const db = await getDb();
  let problemId: string | undefined;
  try {
    if (!aiEnabled()) throw new Error("AI judge is not configured");
    const [row] = await db
      .select({ problemId: solutions.problemId, title: solutions.title, body: solutions.body, pTitle: problems.title, pBody: problems.body, cat: problems.cat, region: problems.region })
      .from(solutions)
      .innerJoin(problems, eq(problems.id, solutions.problemId))
      .where(eq(solutions.id, solutionId));
    if (!row) return;
    problemId = row.problemId;
    const result = await judgePitch({
      problemTitle: row.pTitle, problemBody: row.pBody, topic: label(CATS, row.cat, "en"), region: label(REGIONS, row.region, "en"),
      pitchTitle: row.title, pitchBody: row.body,
    });
    if (result.status === "refused") {
      await db.update(solutions).set({ aiStatus: "refused", aiAt: new Date() }).where(eq(solutions.id, solutionId));
      revalidateTag(`problem:${problemId}`, { expire: 0 });
    } else {
      await db.update(solutions).set({ aiStatus: "done", ai: result.verdict, aiAt: new Date() }).where(eq(solutions.id, solutionId));
      // A translation made before the verdict must include it next time.
      await db.delete(translations).where(and(eq(translations.kind, "solution"), eq(translations.refId, solutionId)));
      revalidateTag(`problem:${problemId}`, { expire: 0 });
      revalidateTag("top-pitches", { expire: 0 });
      revalidateTag("visuals", { expire: 0 });
    }
  } catch (err) {
    console.error("AI judge failed for", solutionId, err);
    await db.update(solutions).set({ aiStatus: "failed", aiAt: new Date() }).where(eq(solutions.id, solutionId)).catch(() => {});
    if (problemId) revalidateTag(`problem:${problemId}`, { expire: 0 });
  }
}
