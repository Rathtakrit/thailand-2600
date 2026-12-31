import type { Metadata } from "next";
import Link from "next/link";
import ModelView from "@/components/ModelView";
import { dict } from "@/lib/content";
import { fileUrl } from "@/lib/files";
import { listVisuals } from "@/lib/queries";
import { getLang } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.visHead, description: t.visLede };
}

export default async function Visuals() {
  const lang = await getLang();
  const items = await listVisuals();
  const t = dict(lang);
  let modelCount = 0;
  let imageCount = 0;
  return (
    <div className="wrap page">
      <div className="pagehead">
        <h1>{t.visHead}</h1>
        <p className="muted">{t.visLede}</p>
      </div>
      {items.length === 0 ? (
        <div className="empty gallery-empty">
          <svg aria-hidden="true" width="64" height="64" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="9" width="38" height="30" rx="5" />
            <circle cx="17" cy="19" r="3" />
            <path d="m6 34 9-8 6 5 10-10 11 11" />
          </svg>
          <p className="muted">{t.visEmpty}</p>
          <Link className="btn primary" href="/problems">{t.visPitch}</Link>
        </div>
      ) : (
        <div className="gallery">
          {items.map((s) => (
            <Link key={s.id} className="shot" href={`/p/${s.problemId}#s-${s.id}`} prefetch={false}>
              {s.imageId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(s.imageId)} alt={`${t.picAlt} ${s.title}`} loading={++imageCount <= 4 ? "eager" : "lazy"} decoding="async" />
              ) : (
                <ModelView preview autoLoad={++modelCount <= 4} src={fileUrl(s.modelId!)} alt={`${t.modelAlt} ${s.title}`} loading={t.modelLoading} />
              )}
              <div className="shot-body">
                <h2>{s.title}</h2>
                <p className="small muted">{t.forProblem}: {s.problemTitle}</p>
                <div className="shot-meta small">
                  {s.final ? (
                    <span className="score-ring num" style={{ backgroundImage: `conic-gradient(var(--primary) ${s.final.total / 60 * 100}%, var(--line) 0)` }}>
                      <span>{s.final.total.toFixed(1)}<span className="sr-only"> {t.outOf}</span></span>
                    </span>
                  ) : <span className="muted">{t.notJudged}</span>}
                  <span><span className="num">{s.likes}</span> {t.likesWord}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
