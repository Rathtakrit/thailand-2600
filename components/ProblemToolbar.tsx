"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { CATS, label, REGIONS, RKEY, type Lang } from "@/lib/domain";
import { problemsHref, toggleRegion, type ProblemFilters } from "@/lib/problem-filters";

export type ToolbarLabels = {
  fCat: string;
  sortLabel: string;
  allCats: string;
  sortNew: string;
  sortSeen: string;
  sortSol: string;
  listAll: string;
  listIn: string;
  regions: string;
  clearRegions: string;
};

const miniMap = [
  ".NN....",
  "NNN.II.",
  ".WNIIII",
  "WCCIII.",
  ".WCCEE.",
  ".WBE...",
  ".S.....",
  "SS.....",
  ".SS....",
  ".SSS...",
  "...S...",
];

const regionShapes = Object.entries(RKEY).map(([letter, key]) => {
  const path = miniMap.flatMap((row, y) => [...row].map((cell, x) => {
    if (cell !== letter) return "";
    const left = x * 10 + (y % 2) * 5;
    return `M${left} ${y * 9 - 6}l5 3v6l-5 3-5-3v-6z`;
  })).join("");
  return { key, path };
});

export default function ProblemToolbar({ filters, lang, count, labels: t }: { filters: ProblemFilters; lang: Lang; count: number; labels: ToolbarLabels }) {
  const router = useRouter();
  const [regions, setRegions] = useOptimistic(filters.regions);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBar = useRef<HTMLDivElement>(null);
  const { cat, sort } = filters;
  const singleRegion = filters.regions.length === 1 ? filters.regions[0] : null;
  const menus = [
    { param: "cat", name: t.fCat, selected: cat, options: [["", t.allCats], ...CATS.map(([k]) => [k, label(CATS, k, lang)])] },
    { param: "sort", name: t.sortLabel, selected: sort, options: [["new", t.sortNew], ["seen", t.sortSeen], ["sol", t.sortSol]] },
  ] as const;

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenus = (event: Event) => {
      const open = menuBar.current?.querySelector("details[open]");
      if (open && !open.contains(event.target as Node)) open.removeAttribute("open");
    };
    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("focusin", closeMenus);
    return () => {
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("focusin", closeMenus);
    };
  }, [menuOpen]);

  const syncOpen = () => setMenuOpen(Boolean(menuBar.current?.querySelector("details[open]")));

  function toggle(key: string) {
    const next = toggleRegion(regions, key);
    startTransition(() => {
      setRegions(next);
      router.push(problemsHref({ regions: next, cat, sort }), { scroll: false });
    });
  }

  return (
    <div className="toolbar">
      <svg className="region-map" viewBox="-6 -7 77 104" aria-hidden="true">
        {regionShapes.map(({ key, path }) => (
          <path key={key} d={path} fill={`var(--rg-${key})`} data-selected={regions.includes(key)} onClick={() => toggle(key)}>
            <title>{label(REGIONS, key, lang)}</title>
          </path>
        ))}
      </svg>
      <h1 aria-live="polite">
        {singleRegion && singleRegion !== "all" ? `${t.listIn} ${label(REGIONS, singleRegion, lang)}` : t.listAll}{" "}
        <span className="num">{count}</span>
      </h1>
      <div className="list-menus" ref={menuBar} onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        const open = event.currentTarget.querySelector("details[open]");
        open?.removeAttribute("open");
        open?.querySelector("summary")?.focus();
      }}>
        {menus.map(({ param, name, selected, options }) => {
          const current = options.find(([key]) => key === selected)?.[1];
          return (
            <details key={`${param}/${selected}`} name="problem-filters" onToggle={syncOpen}>
              <summary className="btn">
                <span className="sr-only">{name}: </span><span className="menu-value">{current}</span> <span aria-hidden="true">▾</span>
              </summary>
              <ul>
                {options.map(([key, text]) => (
                  <li key={key}>
                    <Link href={problemsHref({ regions, cat, sort, [param]: key })} prefetch={false} aria-current={key === selected ? "true" : undefined}>{text}</Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
        <details name="problem-filters" className="region-menu" onToggle={syncOpen}>
          <summary className="btn">
            {t.regions}
            {regions.length > 0 && <span className="num">{regions.length}</span>}
            <span aria-hidden="true">▾</span>
          </summary>
          <ul>
            {REGIONS.map(([key]) => (
              <li key={key}>
                <label>
                  <input type="checkbox" checked={regions.includes(key)} onChange={() => toggle(key)} />
                  {label(REGIONS, key, lang)}
                  {key !== "all" && <span className="region-tile" style={{ backgroundColor: `var(--rg-${key})` }} />}
                </label>
              </li>
            ))}
            <li>
              <button type="button" aria-disabled={!regions.length} onClick={() => { if (regions.length) toggle(""); }}>
                {t.clearRegions}
              </button>
            </li>
          </ul>
        </details>
      </div>
    </div>
  );
}
