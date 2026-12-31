import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { addComment, askJudge, removePost, reportVisual, saveReview, toggleLike, toggleVote, translate } from "@/app/actions";
import AutoRefresh from "@/components/AutoRefresh";
import ModelView from "@/components/ModelView";
import PitchDrawer from "@/components/PitchDrawer";
import type { PitchLabels } from "@/components/PitchForm";
import PitchLink from "@/components/PitchLink";
import TopicIcon from "@/components/TopicIcon";
import ScrollToHash from "@/components/ScrollToHash";
import Radar from "@/components/Radar";
import SubmitButton from "@/components/SubmitButton";
import { aiEnabled } from "@/lib/ai";
import { CATS, CRITERIA, label, REGIONS, type Dict } from "@/lib/content";
import { isForeign } from "@/lib/domain";
import { fileUrl } from "@/lib/files";
import { getProblemSolutions, getPublicProblemHeader, getUserProblemState } from "@/lib/queries";
import LoadingState from "@/components/LoadingState";
import { finalScoreFromSums } from "@/lib/scoring";
import { fmtDate, getContext } from "@/lib/session";

function Icon({ path }: { path: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}

function Back({ t }: { t: Dict }) {
  return <Link className="back" href="/problems"><Icon path="M15 6l-6 6 6 6" />{t.tabProblems}</Link>;
}

function VoteForm({ problemId, seenByMe, label: text }: { problemId: string; seenByMe: boolean; label: string }) {
  return (
    <form action={toggleVote}>
      <input type="hidden" name="problemId" value={problemId} />
      <button className={`btn${seenByMe ? " on" : ""}`} type="submit" aria-pressed={seenByMe}><Icon path="M2 12C6 5 18 5 22 12C18 19 6 19 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />{text}</button>
    </form>
  );
}

async function LiveVoteForm({ problemId, userState, label: text }: { problemId: string; userState: ReturnType<typeof getUserProblemState>; label: string }) {
  const { seenByMe } = await userState;
  return <VoteForm problemId={problemId} seenByMe={seenByMe} label={text} />;
}

function solutionUrl(problemId: string, original: boolean, newest: boolean) {
  const query = new URLSearchParams();
  if (original) query.set("orig", "1");
  if (newest) query.set("sort", "new");
  return `/p/${problemId}${query.size ? `?${query}` : ""}`;
}

/** Shown to the author, and to moderators, who confirm first because the post is someone else's. */
function Remove({ kind, rid, authorId, context }: { kind: "problem" | "solution" | "comment"; rid: string; authorId: string | null; context: Awaited<ReturnType<typeof getContext>> }) {
  const { t, userId, moderator } = context;
  const mine = !!userId && authorId === userId;
  if (!mine && !moderator) return null;
  const form = (
    <form action={removePost} className="inline">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={rid} />
      <button className="link small" type="submit">{mine ? t.remove : t.modRemoveYes}</button>
    </form>
  );
  return mine ? form : <details className="mod-remove"><summary className="link small">{t.modRemovePost}</summary>{form}</details>;
}

/** Translate button, or the show original / show translation toggle once a translation exists. */
function TrControl({ kind, id, problemId, foreign, translated, showOrig, newest, canAsk, t }: { kind: string; id: string; problemId: string; foreign: boolean; translated: boolean; showOrig: boolean; newest: boolean; canAsk: boolean; t: Dict }) {
  if (!foreign) return null;
  if (translated) return <Link className="link small" scroll={false} prefetch={false} href={solutionUrl(problemId, !showOrig, newest)}>{showOrig ? t.showTr : t.showOrig}</Link>;
  if (!canAsk) return null;
  return (
    <form action={translate} className="inline">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="problemId" value={problemId} />
      <button className="link small" type="submit">{t.trTo}</button>
    </form>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const [{ id }, { lang, t }] = await Promise.all([params, getContext()]);
  const data = await getPublicProblemHeader(id, lang);
  if (!data) return { title: t.notFound, robots: { index: false } };
  const { title, body } = data.problem;
  const flat = body.replace(/\s+/g, " ").trim();
  const description = flat.length > 160 ? `${flat.slice(0, 159)}…` : flat;
  return { title, description, openGraph: { type: "article", siteName: "Thailand 2600", url: "./", title, description } };
}

export default async function ProblemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp, context] = await Promise.all([params, searchParams, getContext()]);
  const { lang, t, userId } = context;
  const header = getPublicProblemHeader(id, lang);
  const userState = getUserProblemState(id, userId);
  const solutions = getProblemSolutions(id, userId, lang);
  // A missing problem skips the solutions section. Observe early failures while the header loads.
  void userState.catch(() => {});
  void solutions.catch(() => {});
  const data = await header;

  if (!data) {
    return (
      <div className="wrap page">
        <Back t={t} />
        <p>{t.notFound}</p>
      </div>
    );
  }
  const { problem: p, translation } = data;
  const showOrig = sp.orig === "1";
  const newest = sp.sort === "new";
  const ai = aiEnabled();
  const signIn = `/signin?next=${encodeURIComponent(solutionUrl(p.id, showOrig, newest))}`;
  const pTr = showOrig ? undefined : translation;

  return (
    <div className="wrap page problem-page">
      <Back t={t} />
      {sp.limit === "1" ? <p className="notice">{t.limitHit}</p> : null}
      <div className="problem-layout">
        <article className="phead">
          <div className={`problem-topic topic-${p.cat}`}>
            <TopicIcon cat={p.cat} />
            <span>{label(CATS, p.cat, lang)} · {label(REGIONS, p.region, lang)}</span>
            {p.example && <span className="problem-example">{t.example}</span>}
          </div>
          <h1>{pTr?.title ?? p.title}</h1>
          <p className="prose">{pTr?.body ?? p.body}</p>
          <div className="muted small">
            {t.by} {p.authorName ?? t.someone} · {fmtDate(p.createdAt, lang)}{" "}
            <TrControl kind="problem" id={p.id} problemId={p.id} foreign={isForeign(p.title + p.body, lang)} translated={!!translation} showOrig={showOrig} newest={newest} canAsk={ai && !!userId} t={t} />
          </div>
        </article>
        <aside className="problem-side">
          <dl className="problem-stats">
            <div><dt>{t.mSeen}</dt><dd className="num">{p.seen}</dd></div>
            <div><dt>{t.mSol}</dt><dd className="num"><Suspense fallback="–"><SolutionCount data={solutions} /></Suspense></dd></div>
          </dl>
          {userId ? (
            <Suspense fallback={<VoteForm problemId={p.id} seenByMe={false} label={t.seeToo} />}>
              <LiveVoteForm problemId={p.id} userState={userState} label={t.seeToo} />
            </Suspense>
          ) : (
            <VoteForm problemId={p.id} seenByMe={false} label={t.seeToo} />
          )}
          <PitchButton signIn={userId ? undefined : signIn} t={t} />
          {!userId && <p className="muted small">{t.pitchSignIn}</p>}
          <Remove kind="problem" rid={p.id} authorId={p.authorId} context={context} />
        </aside>
      </div>

      <Suspense fallback={<LoadingState section="solutions" lang={lang} />}>
        <Solutions problemId={p.id} context={context} ai={ai} showOrig={showOrig} newest={newest} signIn={signIn} data={solutions} />
      </Suspense>
    </div>
  );
}

async function SolutionCount({ data }: { data: ReturnType<typeof getProblemSolutions> }) {
  return (await data).sols.length;
}

function PitchButton({ signIn, t }: { signIn?: string; t: Dict }) {
  return signIn ? <Link className="btn primary" href={signIn} prefetch={false}>{t.pitchBtn}</Link> : <PitchLink>{t.pitchBtn}</PitchLink>;
}

async function Solutions({ problemId, context, ai, showOrig, newest, signIn, data }: {
  problemId: string;
  context: Awaited<ReturnType<typeof getContext>>;
  ai: boolean;
  showOrig: boolean;
  newest: boolean;
  signIn: string;
  data: ReturnType<typeof getProblemSolutions>;
}) {
  const { lang, t, userId } = context;
  const { sols, comments, liked, reviewSums, myReviews, tr, reported } = await data;
  const canAsk = ai && !!userId;
  const pick = (kind: string, rid: string) => (showOrig ? undefined : tr.get(`${kind}:${rid}`));
  const ranked = sols
    .map((s) => ({ s, status: s.status, final: finalScoreFromSums(s.ai?.scores, reviewSums.get(s.id)) }))
    .sort((a, b) => (b.final?.total ?? -1) - (a.final?.total ?? -1) || b.s.likes - a.s.likes);
  const ordered = ranked.map((entry, index) => ({ ...entry, rank: index + 1 }));
  if (newest) ordered.sort((a, b) => b.s.createdAt.getTime() - a.s.createdAt.getTime());
  const anyPending = ranked.some((r) => r.status === "pending");
  const commentsBySolution = new Map<string, typeof comments>();
  for (const c of comments) {
    const list = commentsBySolution.get(c.solutionId);
    if (list) list.push(c);
    else commentsBySolution.set(c.solutionId, [c]);
  }

  return (
    <>
      {anyPending ? <AutoRefresh /> : null}
      <ScrollToHash key={problemId} />
      <section className="problem-solutions" aria-labelledby="solutions-title">
        <div className="solutions-heading">
          <h2 id="solutions-title">{t.solsT} <span className="num muted">{sols.length}</span></h2>
          {sols.length > 1 && <div className="solution-sort" role="group" aria-label={t.sortLabel}>
            {[false, true].map((isNew) => <Link key={String(isNew)} className="btn" scroll={false} prefetch={false} aria-current={newest === isNew ? "true" : undefined} href={solutionUrl(problemId, showOrig, isNew)}>{isNew ? t.solsNew : t.solsTop}</Link>)}
          </div>}
        </div>
        {sols.length === 0 && <div className="solutions-empty">
          <svg width="96" height="72" viewBox="0 0 120 90" aria-hidden="true">
            <circle cx="60" cy="38" r="26" fill="var(--glow)" />
            <path d="M50 64H70V72H50Z" fill="var(--edge)" />
            <path d="M52 77H68" stroke="var(--edge)" strokeWidth="4" strokeLinecap="round" />
            <path d="M60 4V1 M30 14L26 10 M90 14L94 10 M20 38H14 M100 38H106" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <h3>{t.noSols}</h3>
          <p className="muted">{t.firstPitch}</p>
          <PitchButton signIn={userId ? undefined : signIn} t={t} />
        </div>}
        {ordered.map(({ s, status, final, rank }, index) => {
          const cs = commentsBySolution.get(s.id) ?? [];
          const isLiked = liked.has(s.id);
          const sTr = pick("solution", s.id);
          const mine = myReviews.get(s.id);
          const isAuthor = !!userId && s.authorId === userId;
          const statusText = status === "pending" ? t.judging : status === "failed" ? t.judgeFailed : status === "refused" ? t.judgeRefused : ai ? t.notJudged : t.judgeOff;
          const basis = !final ? "" : final.hasAi ? (final.people ? `${t.aiPlus} ${final.people}` : t.aiOnly) : `${t.peopleOnly} ${final.people}`;
          return (
            <article className="sol" key={s.id} id={`s-${s.id}`}>
              <div className="solmain">
                <div>
                  <p className="solrank num">#{rank}</p>
                  <h3>{sTr?.title ?? s.title}</h3>
                  <div className="muted small">
                    {s.authorName ?? t.someone} · {fmtDate(s.createdAt, lang)}{" "}
                    <TrControl kind="solution" id={s.id} problemId={problemId} foreign={isForeign(s.title + s.body, lang)} translated={tr.has(`solution:${s.id}`)} showOrig={showOrig} newest={newest} canAsk={canAsk} t={t} />
                  </div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.imageId ? <img className="vis" src={fileUrl(s.imageId)} alt={`${t.picAlt} ${s.title}`} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : undefined} decoding="async" /> : null}
                {s.modelId ? <ModelView src={fileUrl(s.modelId)} alt={`${t.modelAlt} ${s.title}`} hint={t.modelRotate} loading={t.modelLoading} /> : null}
                <p className="prose">{sTr?.body ?? s.body}</p>
              </div>

              <div className="judge">
                <div className="solside">
                  {final && <Radar final={final.by} ai={s.ai?.scores ?? null} lang={lang} />}
                  {final ? (
                    <>
                      <div className="total">{final.total.toFixed(1)} <small>{t.outOf}</small></div>
                      <div className="muted small">{basis}</div>
                    </>
                  ) : null}
                  {status !== "done" ? <div className={`muted small${status === "pending" ? " pulse" : ""}`}>{statusText}</div> : null}
                  {isAuthor && ai && (status === "none" || status === "failed") ? (
                    <form action={askJudge}>
                      <input type="hidden" name="solutionId" value={s.id} />
                      <SubmitButton className="btn">{t.askAi}</SubmitButton>
                    </form>
                  ) : null}
                </div>
                {final && (
                  <div className="judge-detail">
                    <div className="crows">
                      {CRITERIA.map((c) => <div className="crow" key={c.k}>
                        <span className="muted">{c[lang]}</span>
                        <strong className="num">{final.by[c.k].toFixed(1)}</strong>
                        <span className="bar" aria-hidden="true"><i style={{ width: `${final.by[c.k] * 10}%` }} /></span>
                      </div>)}
                    </div>
                    {s.ai && <details className="score-notes">
                      <summary>{t.whyScores}</summary>
                      <ul>
                        {CRITERIA.map((c) => {
                          const note = sTr?.[`n_${c.k}`] ?? s.ai?.notes[c.k];
                          return <li key={c.k}><strong>{c[lang]}</strong> · {t.ai} {s.ai?.scores[c.k]}{note ? ` · ${note}` : ""}</li>;
                        })}
                      </ul>
                    </details>}
                  </div>
                )}
              </div>

              {s.ai && <dl className="verdict">
                {(["objection", "improve", "vision"] as const).map((key) => s.ai?.[key] && (
                  <div className={`verdict-${key}`} key={key}><dt>{t[key]}</dt><dd>{sTr?.[key] ?? s.ai[key]}</dd></div>
                ))}
              </dl>}

              <div className="solution-actions">
                <form action={toggleLike}>
                  <input type="hidden" name="solutionId" value={s.id} />
                  <button className={`btn like-btn${isLiked ? " on" : ""}`} type="submit" aria-pressed={isLiked}>
                    <Icon path="M12 20C5 15 3 12 3 9a4.5 4.5 0 0 1 9-2.5A4.5 4.5 0 0 1 21 9c0 3-2 6-9 11Z" />
                    <span className="sr-only">{t.like}</span><span className="num">{s.likes}</span>
                  </button>
                </form>
                <details className="comments">
                  <summary className="btn"><Icon path="M4 5h16v10H9l-4 4v-4H4Z" />{t.comments} · <span className="num">{cs.length}</span></summary>
                  <div className="cmts">
                    {cs.map((c) => (
                      <div className="cmt" key={c.id}>
                        <div className="small muted">
                          {c.authorName ?? t.someone} · {fmtDate(c.createdAt, lang)}{" "}
                          <TrControl kind="comment" id={c.id} problemId={problemId} foreign={isForeign(c.body, lang)} translated={tr.has(`comment:${c.id}`)} showOrig={showOrig} newest={newest} canAsk={canAsk} t={t} />{" "}
                          <Remove kind="comment" rid={c.id} authorId={c.authorId} context={context} />
                        </div>
                        <p>{pick("comment", c.id)?.body ?? c.body}</p>
                      </div>
                    ))}
                    {userId ? (
                      <form className="cform" action={addComment}>
                        <input type="hidden" name="solutionId" value={s.id} />
                        <input type="text" name="body" maxLength={600} required aria-label={t.cPh} placeholder={t.cPh} />
                        <SubmitButton className="btn">{t.cSend}</SubmitButton>
                      </form>
                    ) : <Link className="link small" href={signIn} prefetch={false}>{t.commentSignIn}</Link>}
                  </div>
                </details>
                {userId ? (
                  <details className="review">
                    <summary className="btn"><Icon path="M4 18v-4 M9 18V9 M14 18v-6 M19 18V6" />{mine ? t.adjusted : t.adjust}</summary>
                    <form className="form" action={saveReview} key={JSON.stringify(mine ?? s.ai?.scores ?? null)}>
                      <input type="hidden" name="solutionId" value={s.id} />
                      <p className="muted small">{t.drHint}</p>
                      <div className="scoregrid">
                        {CRITERIA.map((c) => (
                          <label key={c.k} htmlFor={`score-${s.id}-${c.k}`}>
                            <span>{lang === "th" ? c.th : c.en}</span>
                            <select id={`score-${s.id}-${c.k}`} name={c.k} defaultValue={String(mine?.[c.k] ?? s.ai?.scores[c.k] ?? 5)}>
                              {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                            </select>
                          </label>
                        ))}
                      </div>
                      <div><SubmitButton className="btn primary">{t.saveScores}</SubmitButton></div>
                    </form>
                  </details>
                ) : null}
                {userId && !isAuthor && (s.imageId || s.modelId) ? (
                  reported.has(s.id) ? (
                    <span className="muted small">{t.reported}</span>
                  ) : (
                    <form action={reportVisual} className="inline">
                      <input type="hidden" name="solutionId" value={s.id} />
                      <button className="link small" type="submit">{t.report}</button>
                    </form>
                  )
                ) : null}
                <Remove kind="solution" rid={s.id} authorId={s.authorId} context={context} />
              </div>
            </article>
          );
        })}
      </section>

      {userId ? (
        <PitchDrawer
          problemId={problemId}
          summary={t.pitchBtn}
          defaultOpen={sols.length === 0}
          t={pickPitchLabels(t)}
        />
      ) : null}
    </>
  );
}

const PITCH_LABEL_KEYS: (keyof PitchLabels)[] = [
  "dsName", "dsBody", "dsSubmit", "dsSteps", "dsIdea", "dsShow", "dsSend", "dsOptional",
  "dsTitlePh", "dsBodyPh", "dsWhat", "dsWho", "dsWhy", "dsJudge",
  "picHint", "picChoose", "picChange", "picRemove", "picUploading",
  "picErrType", "picErrBig", "picErrLimit", "picErrFail",
  "drawBtn", "drawOn", "drawTile", "drawLoading", "drawHint",
  "drawUndo", "drawClear", "drawDone", "drawCancel", "drawColour", "drawShade", "drawSize",
  "modelHint", "modelChoose", "modelChange", "modelRemove",
  "modelErrType", "modelErrBig", "modelRotate", "modelLoading",
];

function pickPitchLabels(t: Dict): PitchLabels {
  const out = {} as PitchLabels;
  for (const key of PITCH_LABEL_KEYS) out[key] = t[key];
  return out;
}
