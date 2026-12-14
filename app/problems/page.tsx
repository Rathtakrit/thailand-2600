import Link from "next/link";
import { Suspense } from "react";
import LoadingState from "@/components/LoadingState";
import TopicIcon from "@/components/TopicIcon";
import { CATS, dict, label, REGIONS } from "@/lib/content";
import { listProblems } from "@/lib/queries";
import { getLang } from "@/lib/session";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function Problems({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<LoadingState section="problems" />}>
      <ProblemsList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProblemsList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const region = REGIONS.find(([key]) => key === first(sp.region))?.[0] ?? "";
  const cat = CATS.find(([key]) => key === first(sp.cat))?.[0] ?? "";
  const sort = ["seen", "sol"].includes(first(sp.sort)) ? first(sp.sort) : "new";
  const filtered = Boolean(region || cat);
  const [lang, rows] = await Promise.all([getLang(), listProblems({ region, cat, sort })]);
  const t = dict(lang);
  const sorts = { new: t.sortNew, seen: t.sortSeen, sol: t.sortSol };
  const href = (param: "region" | "cat" | "sort", value: string) => {
    const query = new URLSearchParams({ region, cat, sort, [param]: value });
    if (!query.get("region")) query.delete("region");
    if (!query.get("cat")) query.delete("cat");
    if (query.get("sort") === "new") query.delete("sort");
    return query.size ? `/problems?${query}` : "/problems";
  };
  const menus = [
    { param: "cat", name: t.fCat, selected: cat, options: [["", t.allCats], ...CATS.map(([k]) => [k, label(CATS, k, lang)])] },
    { param: "sort", name: t.sortLabel, selected: sort, options: Object.entries(sorts) },
  ] as const;

  return (
    <div className="wrap">
      <div className="toolbar">
        <h1>
          {region ? `${t.listIn} ${label(REGIONS, region, lang)}` : t.listAll}{" "}
          <span className="num">{rows[0]?.total ?? 0}</span>
        </h1>
        <div className="list-menus" key={`${region}/${cat}/${sort}`}>
          {menus.map(({ param, name, selected, options }) => {
            const current = options.find(([key]) => key === selected)?.[1];
            return (
              <details key={param} name="problem-filters">
                <summary className="btn">
                  <span className="sr-only">{name}: </span>{current} <span aria-hidden="true">▾</span>
                </summary>
                <ul>
                  {options.map(([key, text]) => (
                    <li key={key}>
                      <Link href={href(param, key)} prefetch={false} aria-current={key === selected ? "true" : undefined}>{text}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
        <nav className="list-regions" aria-label={t.fRegion}>
          {["", ...REGIONS.map(([key]) => key)].map((key) => (
            <Link key={key} className="btn" href={href("region", key)} prefetch={false} aria-current={key === region ? "page" : undefined}>
              {key ? label(REGIONS, key, lang) : t.listAnyRegion}
            </Link>
          ))}
        </nav>
      </div>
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
