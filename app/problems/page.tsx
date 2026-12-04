import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { CATS, dict, label, REGIONS } from "@/lib/content";
import { listProblems } from "@/lib/queries";
import { getLang } from "@/lib/session";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Problems({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const sp = await searchParams;
  const region = REGIONS.find(([key]) => key === first(sp.region))?.[0] ?? "";
  const cat = CATS.find(([key]) => key === first(sp.cat))?.[0] ?? "";
  const sort = ["seen", "sol"].includes(first(sp.sort)) ? first(sp.sort) : "new";
  const filtered = Boolean(region || cat);
  const [lang, rows] = await Promise.all([getLang(), listProblems({ region, cat, sort })]);
  const t = dict(lang);

  return (
    <div className="wrap">
      <div className="toolbar">
        <h1>{region ? `${t.listIn} ${label(REGIONS, region, lang)}` : t.listAll}</h1>
        <Form action="/problems" key={JSON.stringify([region, cat, sort])}>
          <select name="region" defaultValue={region} aria-label={t.fRegion}>
            <option value="">{t.allRegions}</option>
            {REGIONS.map(([k]) => <option key={k} value={k}>{label(REGIONS, k, lang)}</option>)}
          </select>
          <select name="cat" defaultValue={cat} aria-label={t.fCat}>
            <option value="">{t.allCats}</option>
            {CATS.map(([k]) => <option key={k} value={k}>{label(CATS, k, lang)}</option>)}
          </select>
          <select name="sort" defaultValue={sort} aria-label={t.sortLabel}>
            <option value="new">{t.sortNew}</option>
            <option value="seen">{t.sortSeen}</option>
            <option value="sol">{t.sortSol}</option>
          </select>
          <button className="btn" type="submit">{t.apply}</button>
        </Form>
      </div>
      {rows.length ? (
        <div className="rows">
          {rows.map((p) => (
            <Link key={p.id} className="row" href={`/p/${p.id}`}>
              <div>
                <span className="tag">{label(CATS, p.cat, lang)} · {label(REGIONS, p.region, lang)}{p.example ? ` · ${t.example}` : ""}</span>
                <h2>{p.title}</h2>
                <p className="excerpt">{p.body}</p>
              </div>
              <div className="meta">
                <div><b>{p.seen}</b><span>{t.mSeen}</span></div>
                <div><b>{p.sols}</b><span>{t.mSol}</span></div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>{filtered ? t.emptyF : t.noProblems}</p>
          <Link className="btn" href={filtered ? "/problems" : "/new"}>{filtered ? t.clear : t.propose}</Link>
        </div>
      )}
    </div>
  );
}
