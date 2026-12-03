import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Room from "@/components/Room";
import Skyline from "@/components/Skyline";
import ThaiMap from "@/components/ThaiMap";
import { CRITERIA, dict, type Lang } from "@/lib/content";
import { homeStats } from "@/lib/queries";
import { getLang } from "@/lib/session";

const thaiDigits = (n: number) => String(n).replace(/\d/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[Number(d)]);

export default async function Home() {
  await connection();
  const lang = await getLang();
  const t = dict(lang);
  const beYear = new Date().getFullYear() + 543;

  return (
    <>
      <section className="intro">
        <Room year={beYear} label={t.roomAlt} tvLabel={t.tvLabel} />
        <p className="introhook">{t.introHook.replace("{year}", String(beYear))}</p>
      </section>
      <Suspense fallback={null}>
        <Overview lang={lang} beYear={beYear} />
      </Suspense>
    </>
  );
}

async function Overview({ lang, beYear }: { lang: Lang; beYear: number }) {
  const stats = await homeStats();
  const t = dict(lang);
  return (
    <>
      <div className="hero" id="problems">
        <div className="wrap heroin">
          <div>
            <p className="eyebrow">{lang === "th" ? `พ.ศ. ${thaiDigits(beYear)} → ${thaiDigits(2600)}` : `B.E. ${beYear} → 2600 · พ.ศ. ${thaiDigits(2600)}`}</p>
            <h1>{t.h1}</h1>
            <p className="lede">{t.lede}</p>
            <blockquote className="quote">{t.quote}</blockquote>
            <div className="heroact">
              <Link className="btn primary" href="/problems">{t.browse}</Link>
              <Link className="btn ghost" href="/new">{t.propose}</Link>
              <a className="btn ghost" href="#how">{t.howBtn}</a>
            </div>
            <dl className="stats">
              <div><dd>{Math.max(0, 2600 - beYear)}</dd><dt>{t.stYears}</dt></div>
              <div><dd>{stats.problems}</dd><dt>{t.stProblems}</dt></div>
              <div><dd>{stats.solutions}</dd><dt>{t.stPitches}</dt></div>
            </dl>
          </div>
          <ThaiMap counts={stats.byRegion} lang={lang} />
        </div>
        <Skyline />
      </div>

      <div className="wrap how" id="how">
        <div>
          <h2>{t.howTitle}</h2>
          <ol className="steps">
            <li><b>{t.s1t}</b><br />{t.s1}</li>
            <li><b>{t.s2t}</b><br />{t.s2}</li>
            <li><b>{t.s3t}</b><br />{t.s3}</li>
          </ol>
        </div>
        <div>
          <h2>{t.critTitle}</h2>
          <ul className="crit">
            {CRITERIA.map((c) => (
              <li key={c.en}><b>{lang === "th" ? c.th : c.en}</b><span className="muted">{lang === "th" ? c.dth : c.den}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
