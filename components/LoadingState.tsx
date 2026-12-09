import type { ReactNode } from "react";
import { CRITERIA, dict, REGIONS, type Lang } from "@/lib/content";

const labelKeys = {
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
  if (section === "solutions") return <SolutionsSkeleton status={status} />;
  if (section === "problems") return <div className="wrap"><ProblemsSkeleton status={status} /></div>;
  return (
    <div className="wrap page">
      {section === "problem" ? <ProblemSkeleton status={status} /> : <GallerySkeleton status={status} />}
    </div>
  );
}
