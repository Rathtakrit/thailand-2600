import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoadingState from "@/components/LoadingState";
import ProblemToolbar from "@/components/ProblemToolbar";
import TopicIcon from "@/components/TopicIcon";
import { CATS, dict, label, REGIONS } from "@/lib/content";
import { problemFilters } from "@/lib/problem-filters";
import { listProblems } from "@/lib/queries";
import { getLang } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = dict(await getLang());
  return { title: t.tabProblems, description: t.lede };
}

export default function Problems({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<LoadingState section="problems" />}>
      <ProblemsList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProblemsList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = problemFilters(await searchParams);
  const filtered = filters.regions.length > 0 || !!filters.cat;
  const [lang, rows] = await Promise.all([getLang(), listProblems(filters)]);
  const t = dict(lang);
  const toolbarLabels = {
    fCat: t.fCat, sortLabel: t.sortLabel, allCats: t.allCats,
    sortNew: t.sortNew, sortSeen: t.sortSeen, sortSol: t.sortSol,
    listAll: t.listAll, listIn: t.listIn, regions: t.regions, clearRegions: t.clearRegions,
  };

  return (
    <div className="wrap">
      <ProblemToolbar filters={filters} lang={lang} count={rows[0]?.total ?? 0} labels={toolbarLabels} />
      {rows.length ? (
        <div className="rows">
          {rows.map((p) => (
            <Link key={p.id} className={`row topic-${p.cat}`} href={`/p/${p.id}`} prefetch={false}>
              <TopicIcon cat={p.cat} size={56} />
              <div className="row-copy">
                <span className="tag">{label(CATS, p.cat, lang)} · {label(REGIONS, p.region, lang)}</span>
                <h2>{p.title}</h2>
                <p className="excerpt">{p.body}</p>
                <div className="meta">
                  <span>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M2 12C7 5 17 5 22 12C17 19 7 19 2 12Z" /><circle cx="12" cy="12" r="3" />
                    </svg>
                    <span aria-hidden="true">{p.seen}</span><span className="sr-only">{p.seen === 1 ? t.mSeenOne : t.mSeenN.replace("{n}", String(p.seen))}</span>
                  </span>
                  <span>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18H15M10 21H14M12 3A6 6 0 0 0 8 13.5Q9 14.5 9 16H15Q15 14.5 16 13.5A6 6 0 0 0 12 3Z" />
                    </svg>
                    {p.sols} {p.sols === 1 ? t.mSolOne : t.mSol}
                  </span>
                  {p.example && <span className="row-example">{t.example}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <svg aria-hidden="true" width="80" height="64" viewBox="0 0 80 64" fill="none" stroke="var(--accent-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path fill="var(--surface)" d="M18 7H56A9 9 0 0 1 65 16V35A9 9 0 0 1 56 44H32L19 54V44H18A9 9 0 0 1 9 35V16A9 9 0 0 1 18 7Z" />
            <path d="M37 33V24M37 28Q24 28 24 18Q37 18 37 28M37 24Q37 14 49 14Q49 24 37 24M57 53H69M63 47V59" />
          </svg>
          <p>{filtered ? t.emptyF : t.noProblems}</p>
          <Link className="btn" href={filtered ? "/problems" : "/new"} prefetch={false}>{filtered ? t.clear : t.propose}</Link>
        </div>
      )}
    </div>
  );
}
