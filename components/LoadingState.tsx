import { CATS, CRITERIA, dict, REGIONS, type Lang } from "@/lib/content";

type LoadingSection = "home" | "about" | "new" | "problems" | "problem" | "solutions" | "gallery" | "moderate" | "signin";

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

function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <section className="intro loading-intro" aria-hidden="true">
        <svg className="loading-room" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g className="loading-shape"><rect x="190" y="120" width="260" height="160" rx="8" /></g>
        </svg>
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
    </div>
  );
}

function AboutSkeleton() {
  return (
    <div className="pav" aria-busy="true">
      <div className="garden-loading">
        <div className="loading-shape" aria-hidden="true" />
      </div>
      <div className="wrap page about loading-about">
        <header className="abouthead">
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

function NewSkeleton() {
  return (
    <div className="wrap page" aria-busy="true">
      <div className="form problem-form loading-form">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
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

function ProblemsSkeleton() {
  return (
    <>
      <div className="toolbar loading-toolbar">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
          <span className="loading-shape loading-count" aria-hidden="true" />
        </div>
        <div className="list-menus" aria-hidden="true">
          <span className="loading-shape" /><span className="loading-shape" /><span className="loading-shape" />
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

function SolutionsSkeleton() {
  return (
    <div className="problem-solutions loading-solutions" aria-busy="true">
      <div className="solutions-heading loading-heading">
        <span className="loading-shape loading-title" aria-hidden="true" />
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

function ProblemSkeleton() {
  return (
    <>
      <div className="back loading-heading">
        <span className="loading-shape loading-tag" aria-hidden="true" />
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

function GallerySkeleton() {
  return (
    <>
      <div className="pagehead loading-gallery">
        <div className="loading-heading">
          <span className="loading-shape loading-title" aria-hidden="true" />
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

function ModerateSkeleton() {
  return (
    <div className="wrap page" aria-busy="true">
      <div className="pagehead" aria-hidden="true">
        <span className="loading-shape loading-moderate-heading" />
        <span className="loading-shape loading-excerpt" />
      </div>
      <div className="loading-moderate-list" aria-hidden="true">
        {[0, 1].map((i) => (
          <article className="sol" key={i}>
            <div className="loading-moderate-copy">
              <span className="loading-shape loading-title" />
              <span className="loading-shape loading-moderate-meta" />
            </div>
            <div className="loading-shape loading-picture" />
            <div className="loading-moderate-actions">
              <span className="loading-shape loading-action" />
              <span className="loading-shape loading-action" />
            </div>
          </article>
        ))}
      </div>
      <section className="loading-moderate-feedback" aria-hidden="true">
        <span className="loading-shape loading-moderate-heading" />
        <div className="sol"><span className="loading-shape loading-title" /><Lines count={2} /></div>
      </section>
    </div>
  );
}

function SignInSkeleton() {
  return (
    <div className="signin" aria-busy="true">
      <div className="wrap signin-layout">
        <div className="signin-stage" aria-hidden="true">
          <div className="signin-ticket loading-signin-ticket">
            <div className="signin-ticket-body">
              <span className="loading-shape loading-signin-ticket-title" />
              <div className="signin-ticket-route"><span className="loading-shape loading-signin-route" /><span className="loading-shape loading-signin-arrow" /><span className="loading-shape loading-signin-route" /></div>
              <div className="signin-ticket-fields"><span className="loading-shape loading-signin-field" /><span className="loading-shape loading-signin-field" /><span className="loading-shape loading-signin-field" /></div>
            </div>
            <div className="signin-ticket-stub"><div className="loading-shape loading-signin-stub-title" /><span /></div>
          </div>
        </div>
        <div className="signin-panel" aria-hidden="true">
          <span className="loading-shape loading-signin-heading" />
          <span className="loading-shape loading-signin-lede" />
          <span className="loading-shape loading-signin-provider" />
          <span className="loading-shape loading-signin-provider" />
          <div className="signin-notes"><span className="loading-shape loading-signin-note" /><span className="loading-shape loading-signin-note" /></div>
        </div>
      </div>
    </div>
  );
}

function Skeleton({ section }: { section: LoadingSection }) {
  if (section === "home") return <HomeSkeleton />;
  if (section === "about") return <AboutSkeleton />;
  if (section === "new") return <NewSkeleton />;
  if (section === "solutions") return <SolutionsSkeleton />;
  if (section === "problems") return <div className="wrap" aria-busy="true"><ProblemsSkeleton /></div>;
  if (section === "moderate") return <ModerateSkeleton />;
  if (section === "signin") return <SignInSkeleton />;
  return (
    <div className="wrap page" aria-busy="true">
      {section === "problem" ? <ProblemSkeleton /> : <GallerySkeleton />}
    </div>
  );
}

export default function LoadingState({ section, lang }: { section: LoadingSection; lang?: Lang }) {
  return (
    <>
      <span className="sr-only" role="status" lang={lang}>
        <span lang="en">Loading</span><span lang="th">กำลังโหลด</span>
      </span>
      <Skeleton section={section} />
    </>
  );
}
