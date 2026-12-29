"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import GardenMural, { LANTERNS } from "./GardenMural";

export type GardenCriterion = { k: string; name: string; desc: string; pillar: string };
export type GardenLabels = {
  label: string;
  hint: string;
  hintTouch: string;
  more: string;
  back: string;
  close: string;
};

// Spots on GardenMural's path (x, y and letter size in its 1600 × 900 frame), from the near end to the town hall.
const spots = [[819, 780, 30], [836, 668, 24], [838, 597, 19.2], [822, 551, 15.4], [792, 522, 12.3], [797, 503, 9.8]] as const;
// Camera for each step: how far it zooms toward the town hall, and how low on screen its base sits.
const zoom = [1, 1.35, 1.75, 2.25, 2.85, 3.5, 4.2];
const aim = [490 / 900, .56, .58, .61, .65, .7, .8];
const motionQuery = "(prefers-reduced-motion: reduce)";

export default function GardenWalk({ labels, criteria }: { labels: GardenLabels; criteria: GardenCriterion[] }) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [shining, setShining] = useState(false);
  const [paused, setPaused] = useState(false);
  const active = open === null ? null : criteria[open];
  const camera = {
    "--s": zoom[step],
    "--tx": .5 - zoom[step] / 2,
    "--ty": aim[step] - zoom[step] * 490 / 900,
  } as CSSProperties;

  function walk(index: number) {
    setStep((current) => current === index ? index + 1 : current);
  }

  // Back to the far view: the words dim again and focus waits at the top of the garden.
  function walkBack() {
    setOpen(null);
    setStep(0);
    section.current?.focus({ preventScroll: true });
  }

  function close() {
    const words = section.current?.querySelectorAll<HTMLButtonElement>(`[data-word="${open}"]`) ?? [];
    Array.from(words).find((word) => word.offsetParent !== null)?.focus({ preventScroll: true });
    setOpen(null);
  }

  useEffect(() => {
    // Visitors who ask for less motion get the whole path lit at once.
    const motion = window.matchMedia(motionQuery);
    const settle = () => { if (motion.matches) setStep(spots.length); };
    settle();
    motion.addEventListener("change", settle);

    let inView = true;
    const syncPause = () => setPaused(!inView || document.hidden);
    const node = section.current;
    const observer = node && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          syncPause();
        })
      : null;
    if (node) observer?.observe(node);
    document.addEventListener("visibilitychange", syncPause);
    syncPause();

    return () => {
      motion.removeEventListener("change", settle);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPause);
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (open !== null) panel.current?.focus({ preventScroll: true });
  }, [open]);

  function visitAbout() {
    if (timer.current !== undefined) return;
    setOpen(null);
    const reduced = window.matchMedia(motionQuery).matches;
    function arrive() {
      timer.current = undefined;
      const header = document.getElementById("about-thailand");
      header?.focus({ preventScroll: true });
      header?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
      setShining(false);
    }
    if (reduced) arrive();
    else {
      setShining(true);
      timer.current = window.setTimeout(arrive, 850);
    }
  }

  function toggle(index: number) {
    setOpen(open === index ? null : index);
  }

  return (
    <section ref={section} className="garden-walk" aria-label={labels.label} tabIndex={-1}
      onKeyDown={(event) => { if (event.key === "Escape" && open !== null) close(); }}>
      <div className="garden-scene" data-complete={step === spots.length} data-shining={shining} data-paused={paused || undefined}>
        <div className="garden-world" style={camera}>
          <GardenMural />
          <div className="garden-lanterns" aria-hidden="true">
            {LANTERNS.map(([x, y, s, color], i) => (
              <span
                key={i}
                className="garden-lantern"
                style={{
                  left: `${x / 16}%`,
                  top: `${y / 9}%`,
                  "--lsize": `${(s / 1600) * 100}cqw`,
                  "--lcolor": color,
                  "--drift": `${i % 2 ? 1.2 : -1.3}cqw`,
                  "--duration": `${12 + (i % 5) * 2}s`,
                  "--delay": `${-i * 3}s`,
                } as CSSProperties}
              />
            ))}
          </div>
          {spots.map(([x, y, size], i) => {
            const c = criteria[i];
            const state = i < step ? "lit" : i === step ? "next" : "far";
            return (
              <button key={c.k} type="button" className="garden-word" data-word={i} data-state={state}
                style={{ left: `${x / 16}%`, top: `${y / 9}%`, "--size": size } as CSSProperties}
                tabIndex={state === "far" ? -1 : undefined} aria-disabled={state === "far" || undefined}
                aria-expanded={open === i} aria-controls={open === i ? "garden-explanation" : undefined}
                onPointerMove={(event) => {
                  // Only a real pointer movement walks, not the path sliding under a resting pointer.
                  if (event.pointerType !== "touch" && (event.movementX || event.movementY)) walk(i);
                }}
                onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) walk(i); }}
                onClick={() => {
                  if (state === "far") return;
                  walk(i);
                  toggle(i);
                }}>
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
        <p className="garden-hint">
          <span className="garden-hint-pointer">{labels.hint}</span>
          <span className="garden-hint-touch">{labels.hintTouch}</span>
        </p>
        <ul className="garden-list" role="list">
          {criteria.map((c, i) => (
            <li key={c.k} style={{ "--n": i } as CSSProperties}>
              <button type="button" className="garden-chip" data-word={i} aria-expanded={open === i}
                aria-controls={open === i ? "garden-explanation" : undefined} onClick={() => toggle(i)}>
                <span>{c.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="garden-invitation">
          <button type="button" className="garden-more" aria-disabled={shining || undefined} onClick={visitAbout}>
            <span aria-hidden="true">✦</span> {labels.more} <span aria-hidden="true">↓</span>
          </button>
          <button type="button" className="garden-back" onClick={walkBack}>
            <span aria-hidden="true">↩</span> {labels.back}
          </button>
          <svg className="garden-petals" aria-hidden="true" width="1" height="1" focusable="false">
            {Array.from({ length: 10 }, (_, i) => <use key={i} href={i % 2 ? "#garden-mali" : "#garden-lanthom"} width={16 + i % 4 * 3} height={16 + i % 4 * 3}
              style={{ "--offset": `${(i - 4.5) * 33}px`, "--delay": `${i * 65}ms`, "--drift": `${i % 2 ? 30 : -30}px` } as CSSProperties} />)}
          </svg>
        </div>
        {active && <div ref={panel} tabIndex={-1} className="garden-card" id="garden-explanation" role="region" aria-labelledby="garden-criterion">
          <h2 id="garden-criterion">{active.name}</h2>
          <button type="button" className="garden-close" aria-label={labels.close} onClick={close}>×</button>
          <p><strong>{active.desc}</strong></p>
          <p>{active.pillar}</p>
        </div>}
        {shining && <svg className="garden-sparkles" aria-hidden="true" width="1" height="1" focusable="false">
          {Array.from({ length: 16 }, (_, i) => <use key={i} href="#garden-star" width={8 + i % 4 * 4} height={8 + i % 4 * 4}
            style={{ "--offset": `${(i * 89 % 79) - 39}vw`, "--rise": `${-14 - i * 19 % 62}vh`, "--delay": `${i * 23}ms` } as CSSProperties} />)}
        </svg>}
      </div>
    </section>
  );
}
