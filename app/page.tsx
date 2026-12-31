import Link from "next/link";
import Room from "@/components/Room";
import TvJump from "@/components/TvJump";
import Skyline from "@/components/Skyline";
import ThaiMap from "@/components/ThaiMap";
import TopicIcon from "@/components/TopicIcon";
import { CRITERIA, dict } from "@/lib/content";
import { currentBeYear, homeStats, topPitches } from "@/lib/queries";
import { getLang } from "@/lib/session";
import { SITE_URL } from "@/lib/site";

const thaiDigits = (n: number) => String(n).replace(/\d/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[Number(d)]);

// Keep Thai compounds together where browsers split them into shorter words.
function thaiQuestion(text: string) {
  return text.split(/(แค่ไหน|หน่วยงาน|รายได้น้อย|ผู้สูงอายุ|มองข้าม|ความเป็นไปได้|ใหม่ ๆ|งบประมาณ|ประเทศไทย|ประโยชน์|ตัวอย่าง|โครงการนำร่อง)/).map(
    (part, i) => i % 2 ? <span key={i}>{part}</span> : part
  );
}

// Tells Google which name to show above the address in search results.
const SITE_NAME = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "Thailand 2600", alternateName: ["ประเทศไทย 2600", "thailand2600.com"], url: `${SITE_URL}/` });

export default async function Home() {
  const [lang, stats, pitches] = await Promise.all([getLang(), homeStats(), topPitches()]);
  const beYear = currentBeYear();
  const t = dict(lang);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_NAME }} />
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
              <Link className="btn ghost" href="/new" prefetch={false}><span aria-hidden="true">+ </span>{t.propose}</Link>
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

      {pitches.length > 0 && (
        <section className="wrap top-pitches" aria-labelledby="top-pitches-heading">
          <div className="top-pitches-head">
            <h2 id="top-pitches-heading">{t.topPitchesTitle}</h2>
            <Link href="/problems" prefetch={false}>{t.topPitchesAll}</Link>
          </div>
          <div className="pitch-strip">
            {pitches.map((s, i) => (
              <Link key={s.id} className="top-pitch" href={`/p/${s.problemId}#s-${s.id}`} prefetch={false}>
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
      )}

      <section className="wrap how" id="how" aria-labelledby="how-heading">
        <ol className="steps" role="list">
          {[
            [t.s1t, "city", "M12 3 L22 20 H2 Z M12 10 V14 M12 17 V17.5"],
            [t.s2t, "env", "M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 C9 14.5 9 15 9 16 H15 C15 15 15 14.5 16 13.5 A6 6 0 0 0 12 3 Z"],
            [t.s3t, "econ", "M12 3 V21 M5 7 H19 M5 7 L2 14 A3 3 0 0 0 8 14 Z M19 7 L16 14 A3 3 0 0 0 22 14 Z"],
          ].map(([title, color, path], i) => (
            <li key={title} className={`topic-${color}`}>
              <span className="step-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg></span>
              <div><span className="step-label">{t.howStep.replace("{n}", String(i + 1))}</span><b>{title}</b></div>
            </li>
          ))}
        </ol>
        <div className="how-heading">
          <h2 id="how-heading">{t.howTitle}</h2>
          <p>{t.critTitle}</p>
        </div>
        <ul className="crit" role="list">
          {CRITERIA.map((c, i) => (
            <li key={c.k}>
              <h3><span aria-hidden="true">{i + 1}</span>{lang === "th" ? c.th : c.en}</h3>
              <p className="muted">{lang === "th" ? thaiQuestion(c.dth) : c.den}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
