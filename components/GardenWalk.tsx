"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { aboutText } from "@/lib/about";
import { CRITERIA, type Lang } from "@/lib/content";

// Mural coordinates, from the foot of the path to the sala steps.
const spots = [
  [621, 752, 34], [582, 687, 32], [559, 621, 30],
  [552, 554, 28], [599, 486, 26], [686, 426, 24],
] as const;
const all = (1 << spots.length) - 1;
const motionQuery = "(prefers-reduced-motion: reduce)";

export default function GardenWalk({ lang, children }: { lang: Lang; children: ReactNode }) {
  const a = aboutText(lang);
  const section = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const [lit, setLit] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [shining, setShining] = useState(false);
  const step = spots.filter((_, i) => lit & (1 << i)).length;
  const active = open === null ? null : CRITERIA[open];
  const progress = step / spots.length;
  const scale = 1 + .68 * progress;
  const nearest = spots.find((_, i) => !(lit & (1 << i)))?.[1] ?? 0;
  const held = focused ?? hovered;
  const heldY = held === null ? 0 : spots[held][1];
  // Keep the next unlit word and the word being explored in the frame.
  const centerY = Math.max(400 - 61 * progress, Math.max(nearest, heldY) - 365 / scale);
  const camera = {
    "--zoom": scale,
    "--pan-x": `${-102 * progress * scale / 12}%`,
    "--pan-phone": `${-59 * progress * scale / 12}%`,
    "--pan-y": `${(400 - centerY) * scale / 8}%`,
  } as CSSProperties;

  function light(index: number) {
    setLit((previous) => previous | (1 << index));
  }

  function close() {
    if (open !== null) {
      words.current[open]?.focus({ preventScroll: true });
      setFocused(open);
    }
    setOpen(null);
  }

  useEffect(() => {
    const root = section.current;
    const frame = scene.current;
    if (!root || !frame) return;
    const motion = window.matchMedia(motionQuery);
    let raf = 0;
    function update() {
      raf = 0;
      if (!root || !frame || motion.matches) return;
      const { top, height } = root.getBoundingClientRect();
      const travel = height - frame.offsetHeight;
      if (travel <= 0 || top >= 0) return;
      // Leave space for the invitation to arrive before the sticky scene scrolls away.
      const count = Math.min(spots.length, Math.floor((-top / travel) * 7.5));
      if (count) setLit((previous) => previous | ((1 << count) - 1));
    }
    function schedule() {
      if (!raf) raf = window.requestAnimationFrame(update);
    }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      window.cancelAnimationFrame(raf);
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

  return (
    <section ref={section} className="garden-walk" aria-label={a.gardenLabel}
      onKeyDown={(event) => { if (event.key === "Escape" && open !== null) close(); }}>
      <div ref={scene} className="garden-scene" data-complete={lit === all} data-shining={shining}>
        <div className="garden-world" style={camera}>
          {children}
          {spots.map(([x, y, size], i) => {
            const c = CRITERIA[i];
            return (
              <button key={c.k} ref={(node) => { words.current[i] = node; }} type="button" className="garden-word"
                style={{ left: `${x / 12}%`, top: `${y / 8}%`, "--word-size": size } as CSSProperties}
                data-lit={Boolean(lit & (1 << i))} aria-expanded={open === i} aria-controls={open === i ? "garden-explanation" : undefined}
                onPointerMove={(event) => {
                  if (event.pointerType !== "mouse") return;
                  setHovered(i);
                  light(i);
                }}
                onPointerLeave={() => setHovered((previous) => previous === i ? null : previous)}
                onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setFocused(i); light(i); }}
                onBlur={() => setFocused(null)} onClick={() => { light(i); setOpen(open === i ? null : i); }}>
                <span>{c[lang]}</span>
              </button>
            );
          })}
        </div>
        <p className="garden-hint">{a.gardenHint}</p>
        <div className="garden-invitation">
          <button type="button" className="garden-more" aria-disabled={shining || undefined} onClick={visitAbout}>
            <span aria-hidden="true">✦</span> {a.gardenMore} <span aria-hidden="true">↓</span>
          </button>
          <svg className="garden-petals" aria-hidden="true" width="1" height="1" focusable="false">
            {Array.from({ length: 10 }, (_, i) => <use key={i} href={i % 2 ? "#garden-mali" : "#garden-lanthom"} width={16 + i % 4 * 3} height={16 + i % 4 * 3}
              style={{ "--offset": `${(i - 4.5) * 33}px`, "--delay": `${i * 65}ms`, "--drift": `${i % 2 ? 30 : -30}px` } as CSSProperties} />)}
          </svg>
        </div>
        {active && <div ref={panel} tabIndex={-1} className="garden-card" id="garden-explanation" role="region" aria-labelledby="garden-criterion">
          <h2 id="garden-criterion">{active[lang]}</h2>
          <button type="button" className="garden-close" aria-label={a.gardenClose} onClick={close}>×</button>
          <p><strong>{lang === "th" ? active.dth : active.den}</strong></p>
          <p>{a.pillars[active.k]}</p>
        </div>}
        {shining && <svg className="garden-sparkles" aria-hidden="true" width="1" height="1" focusable="false">
          {Array.from({ length: 16 }, (_, i) => <use key={i} href="#garden-star" width={8 + i % 4 * 4} height={8 + i % 4 * 4}
            style={{ "--offset": `${(i * 89 % 79) - 39}vw`, "--rise": `${-14 - i * 19 % 62}vh`, "--delay": `${i * 23}ms` } as CSSProperties} />)}
        </svg>}
      </div>
    </section>
  );
}
