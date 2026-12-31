import type { Metadata } from "next";
import { dict } from "@/lib/content";
import Link from "next/link";
import { moderateVisual } from "@/app/actions";
import ModelView from "@/components/ModelView";
import { fileUrl } from "@/lib/files";
import { isModerator } from "@/lib/moderation";
import { listFeedback, listReported } from "@/lib/queries";
import { fmtDate, getContext, getLang } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.modHead, robots: { index: false } };
}

export default async function Moderate() {
  const { lang, t, userId } = await getContext();
  if (!isModerator(userId)) {
    return (
      <div className="wrap page">
        <div className="pagehead">
          <h1>{t.modHead}</h1>
          <p className="muted">{t.modNot}</p>
          {userId ? <p className="small">{t.modYourId} <code>{userId}</code>. {t.modHow}</p> : <p className="small"><Link href="/signin?next=%2Fmoderate">{t.signIn}</Link></p>}
        </div>
      </div>
    );
  }
  const [items, messages] = await Promise.all([listReported(), listFeedback()]);
  const Act = ({ id, what, text, primary }: { id: string; what: string; text: string; primary?: boolean }) => (
    <form action={moderateVisual}>
      <input type="hidden" name="solutionId" value={id} />
      <input type="hidden" name="what" value={what} />
      <button className={primary ? "btn primary" : "btn"} type="submit">{text}</button>
    </form>
  );
  return (
    <div className="wrap page">
      <div className="pagehead">
        <h1>{t.modHead}</h1>
        <p className="muted">{t.modLede}</p>
      </div>
      {items.length === 0 ? <div className="empty"><p className="muted">{t.modEmpty}</p></div> : null}
      {items.map((s) => (
        <article className="sol" key={s.id} style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
          <div>
            <h2 style={{ fontSize: "1.15rem" }}><Link href={`/p/${s.problemId}#s-${s.id}`}>{s.title}</Link></h2>
            <p className="muted small">{s.authorName ?? t.someone} · <span className="num">{s.reports}</span> {s.reports === 1 ? t.modReport : t.modReports}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.imageId ? <img className="vis" src={fileUrl(s.imageId)} alt={`${t.picAlt} ${s.title}`} loading="lazy" decoding="async" /> : null}
          {s.modelId ? <ModelView src={fileUrl(s.modelId)} alt={`${t.modelAlt} ${s.title}`} hint={t.modelRotate} loading={t.modelLoading} /> : null}
          <div className="acts" style={{ marginTop: 0 }}>
            {s.imageId ? <Act id={s.id} what="image" text={t.modRemovePic} primary /> : null}
            {s.modelId ? <Act id={s.id} what="model" text={t.modRemoveModel} primary /> : null}
            <Act id={s.id} what="keep" text={t.modKeep} />
          </div>
        </article>
      ))}
      <section aria-labelledby="mod-feedback" style={{ display: "grid", gap: 12, marginTop: 32 }}>
        <h2 id="mod-feedback">{t.modFeedback}</h2>
        {messages.length === 0 && <div className="empty"><p className="muted">{t.modFeedbackEmpty}</p></div>}
        {messages.map(({ id, body, authorName, createdAt }) => (
          <article className="sol" key={id}>
            <p className="muted small" style={{ overflowWrap: "anywhere" }}>
              {authorName ?? t.someone} · <time dateTime={createdAt.toISOString()}>{fmtDate(createdAt, lang)}</time>
            </p>
            <p className="prose">{body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
