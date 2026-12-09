import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Room from "@/components/Room";
import TvJump from "@/components/TvJump";
import Skyline from "@/components/Skyline";
import ThaiMap from "@/components/ThaiMap";
import TopicIcon from "@/components/TopicIcon";
import { CRITERIA, dict } from "@/lib/content";
import { homeStats, topPitches } from "@/lib/queries";
import { getLang } from "@/lib/session";

const thaiDigits = (n: number) => String(n).replace(/\d/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[Number(d)]);

export default async function Home() {
  await connection();
  const stats = homeStats();
  const pitches = topPitches();
  const lang = await getLang();
  const t = dict(lang);
  const beYear = new Date().getFullYear() + 543;

  return (
    <>
      <section className="intro">
        <Room year={beYear} label={t.roomAlt} tvLabel={t.tvLabel} />
        <p className="introhook">{t.introHook.replace("{year}", String(beYear))}</p>
        <TvJump />
      </section>

      <div className="hero" id="problems">
        <div className="wrap heroin">
          <div>
            <p className="eyebrow">{lang === "th" ? `พ.ศ. ${thaiDigits(beYear)} → ${thaiDigits(2600)}` : `B.E. ${beYear} → 2600 · พ.ศ. ${thaiDigits(2600)}`}</p>
            <h1>{t.h1}</h1>
            <p className="lede">{t.lede}</p>
            <blockquote className="quote">{t.quote}</blockquote>
            <div className="heroact">
              <Link className="btn primary" href="/problems">{t.browse}</Link>
              <Link className="btn ghost" href="/new"><span aria-hidden="true">+ </span>{t.propose}</Link>
            </div>
            <Suspense fallback={null}>
              {stats.then(({ problems, solutions }) => (
                <dl className="stats">
                  <div><dd>{Math.max(0, 2600 - beYear)}</dd><dt>{t.stYears}</dt></div>
                  <div><dd>{problems}</dd><dt>{t.stProblems}</dt></div>
                  <div><dd>{solutions}</dd><dt>{t.stPitches}</dt></div>
                </dl>
              ))}
            </Suspense>
          </div>
          <Suspense fallback={null}>
            {stats.then(({ byRegion }) => <ThaiMap counts={byRegion} lang={lang} />)}
          </Suspense>
        </div>
        <Skyline />
      </div>

      <Suspense fallback={null}>
        {pitches.then((items) => items.length > 0 && (
          <section className="wrap top-pitches" aria-labelledby="top-pitches-heading">
            <div className="top-pitches-head">
              <h2 id="top-pitches-heading">{t.topPitchesTitle}</h2>
              <Link href="/problems">{t.topPitchesAll}</Link>
            </div>
            <div className="pitch-strip">
              {items.map((s, i) => (
                <Link key={s.id} className="top-pitch" href={`/p/${s.problemId}#s-${s.id}`}>
                  <div className="top-pitch-meta">
                    <b className="small">#{i + 1}</b>
                    <span className="score-ring num" style={{ backgroundImage: `conic-gradient(var(--primary) ${s.total / 60 * 100}%, var(--line) 0)` }}>
                      <span>{s.total.toFixed(1)}<span className="sr-only"> {t.outOf}</span></span>
                    </span>
                  </div>
                  <h3>{s.title}</h3>
                  <p className="small muted"><TopicIcon cat={s.cat} size={22} /> <span>{t.forProblem}: {s.problemTitle}</span></p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </Suspense>

      <section className="wrap how" id="how" aria-labelledby="how-heading">
        <h2 id="how-heading">{t.howTitle}</h2>
        <ol className="steps" role="list">
          {[
            [t.s1t, "city", "M12 3 L22 20 H2 Z M12 10 V14 M12 17 V17.5"],
            [t.s2t, "env", "M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 C9 14.5 9 15 9 16 H15 C15 15 15 14.5 16 13.5 A6 6 0 0 0 12 3 Z"],
            [t.s3t, "econ", "M12 3 V21 M5 7 H19 M5 7 L2 14 A3 3 0 0 0 8 14 Z M19 7 L16 14 A3 3 0 0 0 22 14 Z"],
          ].map(([title, color, path], i) => (
            <li key={title} className={`topic-${color}`}>
              <span className="step-icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg></span>
              <div><span className="step-label">{t.howStep.replace("{n}", String(i + 1))}</span><b>{title}</b></div>
            </li>
          ))}
        </ol>
        <div className="how-criteria">
          <h3>{t.critTitle}</h3>
          <div className="crit">
            {CRITERIA.map((c) => (
              <details key={c.en}>
                <summary>{lang === "th" ? c.th : c.en}</summary>
                <p className="muted">{lang === "th" ? c.dth : c.den}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
