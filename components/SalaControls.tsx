"use client";

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent, type ReactNode } from "react";

type Pillar = { name: string; question: string; explanation: string };
type Press = { id: number; x: number; y: number; plate?: string; start: number | null };

export default function SalaControls({ children, label, hint, pillars }: {
  children: ReactNode;
  label: string;
  hint: string;
  pillars: Pillar[];
}) {
  const stage = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const angle = useRef(-20);
  const press = useRef<Press | null>(null);
  const picked = useRef<number | null>(null);
  const syncIdle = useRef<(() => void) | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  function writeAngle(value: number) {
    angle.current = value;
    turn.current?.style.setProperty("--turn", `${value}deg`);
  }

  function displayedAngle() {
    const model = turn.current;
    if (!model?.hasAttribute("data-aiming")) return angle.current;
    // A drag or a new selection can interrupt a turn before it reaches its target.
    const matrix = new DOMMatrixReadOnly(getComputedStyle(model).transform);
    const degrees = Math.atan2(matrix.m31, matrix.m11) * 180 / Math.PI;
    return degrees + 360 * Math.round((angle.current - degrees) / 360);
  }

  function stopAiming() {
    const current = displayedAngle();
    turn.current?.removeAttribute("data-aiming");
    writeAngle(current % 360);
    return current;
  }

  function pick(index: number | null) {
    const previous = picked.current;
    if (previous !== null) {
      turn.current?.querySelector(`[data-pillar="${previous}"]`)?.removeAttribute("data-active");
    }
    picked.current = index;
    setSelected(index);
    if (index === null) {
      stopAiming();
    } else {
      const current = displayedAngle();
      const delta = -index * 60 - current;
      turn.current?.querySelector(`[data-pillar="${index}"]`)?.setAttribute("data-active", "");
      turn.current?.setAttribute("data-aiming", "");
      writeAngle(current + delta - 360 * Math.round(delta / 360));
    }
    syncIdle.current?.();
  }

  useEffect(() => {
    const viewport = stage.current;
    if (!viewport) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame: number | null = null;
    let last: number | null = null;

    function tick(now: number) {
      if (last !== null) writeAngle((angle.current + (now - last) * 0.012) % 360);
      last = now;
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      if (visible && !document.hidden && !motion.matches && !press.current && picked.current === null) {
        if (frame === null) frame = requestAnimationFrame(tick);
      } else {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = last = null;
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(viewport);
    syncIdle.current = sync;
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      syncIdle.current = null;
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  function startPress(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || press.current) return;
    const plate = (event.target as Element).closest<HTMLButtonElement>("[data-pillar]")?.dataset.pillar;
    if (plate !== undefined) event.preventDefault();
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, plate, start: null };
    event.currentTarget.setPointerCapture(event.pointerId);
    syncIdle.current?.();
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    const dx = event.clientX - held.x;
    if (held.start === null) {
      if (Math.hypot(dx, event.clientY - held.y) <= 6) return;
      held.start = stopAiming();
    }
    writeAngle((held.start + dx * 0.65) % 360);
  }

  function endPress(event: PointerEvent<HTMLDivElement>) {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    if (event.type === "pointerup" && held.start === null && held.plate !== undefined &&
      Math.hypot(event.clientX - held.x, event.clientY - held.y) <= 6) {
      const index = Number(held.plate);
      pick(picked.current === index ? null : index);
    } else {
      syncIdle.current?.();
    }
  }

  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) pick(null);
  });
  const isOpen = selected !== null;
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => closeOnEscape(event);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [isOpen]);

  const pillar = selected === null ? null : pillars[selected];
  return (
    <figure className="sala" aria-labelledby="sala-caption">
      <figcaption className="sr-only" id="sala-caption">{label}</figcaption>
      <div className="sala-stage" ref={stage} aria-hidden="true" onPointerDown={startPress} onPointerMove={drag}
        onPointerUp={endPress} onPointerCancel={endPress} onLostPointerCapture={endPress}>
        <div className="sala-view"><div className="sala-turn" ref={turn}>{children}</div></div>
      </div>
      <div className="sala-pills">
        {pillars.map(({ name }, i) => (
          <button key={i} type="button" aria-pressed={i === selected} onClick={() => pick(i === selected ? null : i)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const next = (i + (event.key === "ArrowLeft" ? -1 : 1) + pillars.length) % pillars.length;
              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
              pick(next);
            }}>{name}</button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {pillar ? (
          <div className="sala-card">
            <p><strong>{pillar.name}</strong></p>
            <p>{pillar.question}</p>
            <p>{pillar.explanation}</p>
          </div>
        ) : <p className="sala-hint">{hint}</p>}
      </div>
    </figure>
  );
}
