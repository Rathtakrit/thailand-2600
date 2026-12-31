import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { sendFeedback } from "@/app/actions";
import Flutter from "@/components/Flutter";
import GardenWalk from "@/components/GardenWalk";
import SubmitButton from "@/components/SubmitButton";
import { aboutText, CONTACTS } from "@/lib/about";
import { dict, CRITERIA, type Lang } from "@/lib/content";
import { getContext, getLang } from "@/lib/session";

const ContactIcon = ({ kind }: { kind: "cake" | "kiwi" }) =>
  kind === "cake" ? (
    <svg className="ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="5" y="16" width="22" height="11" rx="3" fill="#fff6e9" />
      <path d="M5 19 q2.75 3 5.5 0 t5.5 0 t5.5 0 t5.5 0 V17 a3 3 0 0 0 -3 -3 H8 a3 3 0 0 0 -3 3Z" fill="#7cc4ee" />
      <rect x="9" y="9" width="14" height="6" rx="2.5" fill="#a9daf6" />
      <path d="M16 9 V5" stroke="#5b2940" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="16" cy="4" r="2.2" fill="#ff7fa8" />
      <rect x="3" y="26" width="26" height="3" rx="1.5" fill="#ffffff" />
    </svg>
  ) : (
    <svg className="ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="13" fill="#8a5a3a" />
      <circle cx="16" cy="16" r="11.2" fill="#9ccc3c" />
      <circle cx="16" cy="16" r="7.5" fill="#c3e36b" />
      <circle cx="16" cy="16" r="3" fill="#fbf7d8" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
        <ellipse key={d} cx="16" cy="10.4" rx="0.8" ry="1.5" fill="#2b2118" transform={`rotate(${d} 16 16)`} />
      ))}
    </svg>
  );

const steps = [
  "M12 3 22 20H2Z M12 10v4m0 3v.5",
  "M9 18h6m-5 3h4 M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3Z",
  "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0Zm14 0-3 7a3 3 0 0 0 6 0ZM8 21h8",
];
const speech = "M4 5h16v10H9l-4 4v-4H4Z";
const goals = [
  speech,
  "M4 12h14m-5-5 5 5-5 5",
  "M2 12c3-6 17-6 20 0-3 6-17 6-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  "M16 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-4-8v1m0 14v1m-8-8h1m14 0h1M6 4l1 1m11-1-1 1M5 21h14",
];
const worries = [
  "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-4v4l3 2",
  `${speech} M9 10h6`,
  "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm9.5 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  "M12 21S5 14 5 9a7 7 0 0 1 14 0c0 5-7 12-7 12Zm2.5-12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  "m3 17 7-5 3 2 8-7m-5 0h5v5",
  "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c4 4 4 14 0 18-4-4-4-14 0-18Z",
];

function AboutIcon({ path, className }: { path: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

async function FeedbackBox({ searchParams, lang }: { searchParams: Promise<{ feedback?: string | string[] }>; lang: Lang }) {
  const [{ userId }, { feedback }] = await Promise.all([getContext(), searchParams]);
  const a = aboutText(lang);
  const status = feedback === "sent" ? a.feedbackSent : feedback === "short" ? a.feedbackShort : feedback === "limit" ? a.feedbackLimit : null;
  return (
    <details className="fb" id="feedback" open={status !== null}>
      <summary className="btn"><span aria-hidden="true">✉</span> {a.feedback}</summary>
      {status && <p className="small" role="status">{status}</p>}
      {!userId ? (
        <Link className="btn fb-send" href="/signin?next=%2Fabout" prefetch={false}>{a.feedbackSignIn}</Link>
      ) : feedback !== "sent" && (
        <form className="form" action={sendFeedback}>
          <div className="field">
            <label htmlFor="feedback-body">{a.feedbackLabel}</label>
            <textarea id="feedback-body" name="body" required minLength={10} maxLength={2000} rows={4} aria-describedby="feedback-note" />
            <p className="small" id="feedback-note">{a.feedbackNote}</p>
          </div>
          <div><SubmitButton className="btn fb-send">{a.feedbackSend}</SubmitButton></div>
        </form>
      )}
    </details>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.tabAbout, description: t.lede };
}

export default async function About({ searchParams }: { searchParams: Promise<{ feedback?: string | string[] }> }) {
  const lang = await getLang();
  const a = aboutText(lang);
  const gardenLabels = {
    label: a.gardenLabel,
    hint: a.gardenHint,
    hintTouch: a.gardenHintTouch,
    more: a.gardenMore,
    back: a.gardenBack,
    close: a.gardenClose,
  };
  const gardenCriteria = CRITERIA.map((c) => ({
    k: c.k,
    name: c[lang],
    desc: lang === "th" ? c.dth : c.den,
    pillar: a.pillars[c.k],
  }));
  return (
    <div className="pav">
      <Flutter />
      <GardenWalk labels={gardenLabels} criteria={gardenCriteria} />
      <div className="wrap page about">
        <header className="abouthead" id="about-thailand" tabIndex={-1}>
          <p className="eyebrow">{a.eyebrow}</p>
          <h1>{a.title}</h1>
          <p className="aboutlede">{a.lede}</p>
        </header>

        <section className="aboutrow" aria-labelledby="about-how">
          <h2 id="about-how">{a.howHead}</h2>
          <ol className="aboutsteps">
            {a.steps.map(([head, body], i) => (
              <li key={head}>
                <span className="aboutbadge"><AboutIcon path={steps[i]} /></span>
                <span className="num" aria-hidden="true">{i + 1}</span>
                <h3>{head}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="aboutrow" aria-labelledby="about-goals">
          <h2 id="about-goals">{a.goalsHead}</h2>
          <ul className="goals" role="list">
            {a.goals.map((head, i) => (
              <li key={head}>
                <AboutIcon path={goals[i]} />
                <h3>{head}</h3>
              </li>
            ))}
          </ul>
        </section>

        <section className="aboutrow" aria-labelledby="about-stop">
          <div>
            <h2 id="about-stop">{a.stopHead}</h2>
            <p className="stophint">{a.stopLede}</p>
          </div>
          <div className="stops">
            {a.stops.map(([head, body], i) => (
              <details key={head}>
                <summary>
                  <span className="aboutbadge"><AboutIcon path={worries[i]} /></span>
                  <span>{head}</span>
                  <AboutIcon className="stopchev" path="m6 9 6 6 6-6" />
                </summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
          <p className="stopend">{a.stopEnd}</p>
        </section>
      </div>

      <footer className="reach" aria-labelledby="about-contact">
        <svg className="flap" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <polygon points="0,0 100,0 50,20" />
        </svg>
        <span className="seal" aria-hidden="true">2600</span>
        <div className="wrap reachin">
          <div>
            <h2 id="about-contact">{a.contactHead}</h2>
            <p>{a.contactLede}</p>
            <Suspense fallback={<details className="fb" id="feedback"><summary className="btn"><span aria-hidden="true">✉</span> {a.feedback}</summary></details>}>
              <FeedbackBox searchParams={searchParams} lang={lang} />
            </Suspense>
          </div>
          <ul className="people">
            {CONTACTS.map((c) => (
              <li key={c.name}>
                <a className={`btn who ${c.icon}`} href={c.url} rel="noopener noreferrer"><ContactIcon kind={c.icon} />{c.name} {a.contactOn}</a>
                <span className="small">{c.role[lang]}</span>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
