import type { ReactNode } from "react";
import { CATS, CRITERIA, dict, REGIONS, type Lang } from "@/lib/content";

const labelKeys = {
  home: "loadingHome",
  about: "loadingAbout",
  new: "loadingNew",
  problems: "loadingProblems",
  problem: "loadingProblem",
  solutions: "loadingSolutions",
  gallery: "loadingSolutions",
} as const;

function Lines({ count }: { count: number }) {
  return (
    <div className="loading-lines loading-body">
      {Array.from({ length: count }, (_, i) => <span className="loading-shape" key={i} />)}
    </div>
  );
}

function LoadingCopy({ en, th }: { en: string; th: string }) {
  return <span className="loading-copy"><span lang="en">{en}</span><span lang="th">{th}</span></span>;
}

function HomeSkeleton({ status }: { status: ReactNode }) {
  return (
    <>
      <section className="intro loading-intro">
        <svg className="loading-room" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g className="loading-shape"><rect x="190" y="120" width="260" height="160" rx="8" /></g>
        </svg>
        {status}
      </section>
      <div className="hero loading-hero" aria-hidden="true">
        <div className="wrap heroin">
          <div>
            <span className="loading-shape loading-tag" />
            <div className="loading-lines loading-hero-title">
              <span className="loading-shape loading-title" /><span className="loading-shape loading-title" />
            </div>
            <div className="lede"><Lines count={2} /></div>
            <div className="quote loading-quote"><Lines count={2} /></div>
            <div className="heroact">
              <span className="btn loading-shape"><LoadingCopy en={dict("en").browse} th={dict("th").browse} /></span>
              <span className="btn loading-shape">+ <LoadingCopy en={dict("en").propose} th={dict("th").propose} /></span>
            </div>
            <dl className="stats">
              {(["stYears", "stProblems", "stPitches"] as const).map((key) => (
                <div className="loading-shape loading-tile" key={key}>
                  <dd>0</dd><dt><LoadingCopy en={dict("en")[key]} th={dict("th")[key]} /></dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="mapbox loading-map">
            <div className="map3dwrap">
              <div className="map3d loading-shape" />
              <div className="mapnote small" />
            </div>
            <div className="chips">
              {REGIONS.map(([key, en, th]) => (
                <span className="chip loading-shape" key={key}><LoadingCopy en={en} th={th} /><span>0</span></span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function AboutSkeleton({ status }: { status: ReactNode }) {
  return (
    <div className="pav">
      <div className="wrap page about loading-about">
        <header className="abouthead">
          <div className="sala loading-pavilion">
            <div className="loading-shape" aria-hidden="true" />
            <div className="sala-pills" aria-hidden="true">
              {CRITERIA.map(({ k, en, th }) => (
                <span className="loading-shape" key={k}><LoadingCopy en={en} th={th} /></span>
              ))}
            </div>
            {status}
          </div>
          <span className="loading-shape loading-tag" aria-hidden="true" />
          <div className="loading-lines loading-about-title" aria-hidden="true">
            <span className="loading-shape loading-title" /><span className="loading-shape loading-title" />
          </div>
          <div className="aboutlede" aria-hidden="true"><Lines count={2} /></div>
        </header>
        <section className="aboutrow" aria-hidden="true">
          <span className="loading-shape loading-title" />
          <ol className="aboutsteps">
            {[0, 1, 2].map((i) => (
              <li key={i}>
                <span className="aboutbadge loading-shape" />
                <span className="loading-shape loading-tag" />
                <span className="loading-shape loading-title" />
                <Lines count={2} />
              </li>
            ))}
          </ol>
        </section>
        <section className="aboutrow" aria-hidden="true">
          <span className="loading-shape loading-title" />
          <ul className="goals">
            {[0, 1, 2, 3].map((i) => (
              <li key={i}>
                <span className="loading-shape loading-goal-icon" />
                <Lines count={2} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function NewSkeleton({ status }: { status: ReactNode }) {
  return (
    <div className="wrap page">
      <div className="form problem-form loading-form">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
          {status}
        </div>
        <div className="field" aria-hidden="true">
          <span className="loading-shape loading-tag" />
          <span className="loading-shape loading-input" />
        </div>
        <div className="field" aria-hidden="true">
          <span className="loading-shape loading-tag" />
          <span className="loading-shape loading-input loading-textarea" />
        </div>
        <div aria-hidden="true">
          <span className="loading-shape loading-tag" />
          <div className="problem-topics">
            {CATS.map(([key, en, th]) => (
              <div className="loading-shape loading-topic" key={key}>
                <span className="loading-topic-icon" />
                <LoadingCopy en={en} th={th} />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true">
          <span className="loading-shape loading-tag" />
          <div className="problem-regions">
            {REGIONS.map(([key, en, th]) => (
              <span className="btn loading-shape" key={key}><LoadingCopy en={en} th={th} /></span>
            ))}
          </div>
        </div>
        <div aria-hidden="true">
          <span className="btn primary loading-shape"><LoadingCopy en={dict("en").dpSubmit} th={dict("th").dpSubmit} /></span>
        </div>
      </div>
    </div>
  );
}

function ProblemsSkeleton({ status }: { status: ReactNode }) {
  return (
    <>
      <div className="toolbar loading-toolbar">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
          <span className="loading-shape loading-count" aria-hidden="true" />
          {status}
        </div>
        <div className="list-menus" aria-hidden="true">
          <span className="loading-shape" /><span className="loading-shape" />
        </div>
        <div className="list-regions" aria-hidden="true">
          {["", ...REGIONS.map(([key]) => key)].map((key) => <span className="loading-shape" key={key} />)}
        </div>
      </div>
      <div className="rows" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <div className="row" key={i}>
            <span className="topic-icon loading-shape" />
            <div className="row-copy">
              <span className="loading-shape loading-tag" />
              <span className="loading-shape loading-title" />
              <span className="loading-shape loading-excerpt" />
              <div className="meta loading-pills"><span className="loading-shape" /><span className="loading-shape" /></div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function SolutionsSkeleton({ status }: { status?: ReactNode }) {
  return (
    <div className="problem-solutions loading-solutions">
      <div className="solutions-heading loading-heading">
        <span className="loading-shape loading-title" aria-hidden="true" />
        {status}
      </div>
      {[0, 1].map((i) => (
        <div className="sol" aria-hidden="true" key={i}>
          <div className="loading-lines loading-pitch-head">
            <span className="loading-shape loading-rank" />
            <span className="loading-shape loading-title" />
            <span className="loading-shape loading-tag" />
          </div>
          <div className="loading-shape loading-picture" />
          <Lines count={3} />
          <div className="loading-judge">
            <div className="loading-tally">
              <span className="loading-shape loading-radar" />
              <span className="loading-shape loading-count" />
            </div>
            <div className="crows">
              {CRITERIA.map(({ k }) => <span className="loading-shape loading-tile" key={k} />)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProblemSkeleton({ status }: { status: ReactNode }) {
  return (
    <>
      <div className="back loading-heading">
        <span className="loading-shape loading-tag" aria-hidden="true" />
        {status}
      </div>
      <div className="problem-layout" aria-hidden="true">
        <div className="phead loading-phead">
          <span className="loading-shape loading-tag" />
          <div className="loading-lines"><span className="loading-shape loading-title" /><span className="loading-shape loading-title" /></div>
          <Lines count={4} />
          <span className="loading-shape loading-tag" />
        </div>
        <div className="problem-side">
          <div className="problem-stats">
            <span className="loading-shape loading-tile" /><span className="loading-shape loading-tile" />
          </div>
          <span className="loading-shape loading-action" /><span className="loading-shape loading-action" />
        </div>
      </div>
      <SolutionsSkeleton />
    </>
  );
}

function GallerySkeleton({ status }: { status: ReactNode }) {
  return (
    <>
      <div className="pagehead loading-gallery">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
          {status}
        </div>
        <span className="loading-shape loading-excerpt" aria-hidden="true" />
      </div>
      <div className="gallery" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div className="shot" key={i}>
            <div className="loading-shape loading-cover" />
            <div className="shot-body">
              <span className="loading-shape loading-title" />
              <span className="loading-shape loading-excerpt" />
              <div className="shot-meta"><span className="score-ring loading-shape" /></div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function LoadingState({ section, lang }: { section: keyof typeof labelKeys; lang?: Lang }) {
  const key = labelKeys[section];
  const status = (
    <p className="loading-label" role="status" lang={lang}>
      <span lang="en">{dict("en")[key]}</span><span lang="th">{dict("th")[key]}</span>
    </p>
  );
  if (section === "home") return <HomeSkeleton status={status} />;
  if (section === "about") return <AboutSkeleton status={status} />;
  if (section === "new") return <NewSkeleton status={status} />;
  if (section === "solutions") return <SolutionsSkeleton status={status} />;
  if (section === "problems") return <div className="wrap"><ProblemsSkeleton status={status} /></div>;
  return (
    <div className="wrap page">
      {section === "problem" ? <ProblemSkeleton status={status} /> : <GallerySkeleton status={status} />}
    </div>
  );
}
