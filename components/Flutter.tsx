"use client";

import { useEffect, useRef } from "react";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number; colour: string };
type Fly = { x: number; y: number; ox: number; oy: number; phase: number; colour: string; size: number };

const GLITTER = ["#f7c948", "#ff9cc0", "#9fe0cb", "#ffffff", "#ffd9e6"];
const MIN_FRAME_MS = 26;
const DIRTY_PAD = 28;

/**
 * Butterflies that follow the pointer and a trail of glitter behind it.
 * Drawn on one see-through layer over the page; it never blocks clicks.
 * Switched off for visitors who ask their device for less motion.
 */
export default function Flutter() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0, h = 0, frame = 0, last = 0, lastActivity = 0;
    const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let settled = !hasFinePointer;
    const dirty = { minX: 0, minY: 0, maxX: 0, maxY: 0, has: false, full: true };
    const target = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.35 };
    const sparks: Spark[] = [];
    const flies: Fly[] = [
      { x: target.x, y: target.y, ox: -46, oy: -34, phase: 0, colour: "#ff8fb8", size: 13 },
      { x: target.x, y: target.y, ox: 52, oy: -18, phase: 2, colour: "#8fd9c2", size: 10 },
      { x: target.x, y: target.y, ox: 8, oy: 48, phase: 4, colour: "#ffd166", size: 8 },
    ];

    const wake = () => {
      settled = false;
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty.full = true;
      if (!settled) {
        wake();
      } else if (hasFinePointer) {
        ctx.clearRect(0, 0, w, h);
        dirty.full = false;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        ctx.globalAlpha = 1;
        for (const f of flies) {
          butterfly(f, 0, 0);
          if (f.x < minX) minX = f.x;
          if (f.y < minY) minY = f.y;
          if (f.x > maxX) maxX = f.x;
          if (f.y > maxY) maxY = f.y;
        }
        dirty.has = minX <= maxX;
        if (dirty.has) {
          dirty.minX = minX;
          dirty.minY = minY;
          dirty.maxX = maxX;
          dirty.maxY = maxY;
        }
      }
    };
    const move = (e: PointerEvent) => {
      const far = Math.hypot(e.clientX - target.x, e.clientY - target.y);
      target.x = e.clientX;
      target.y = e.clientY;
      lastActivity = performance.now();
      for (let i = 0; i < Math.min(2, 1 + far / 24) && sparks.length < 60; i++) {
        sparks.push({
          x: target.x + (Math.random() - 0.5) * 16, y: target.y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 0.8, vy: 0.2 + Math.random() * 0.9,
          life: 1, size: 2 + Math.random() * 4, colour: GLITTER[Math.floor(Math.random() * GLITTER.length)],
        });
      }
      wake();
    };

    const star = (s: Spark) => {
      const r = s.size * (0.5 + s.life * 0.5);
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - r);
      ctx.quadraticCurveTo(s.x, s.y, s.x + r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + r);
      ctx.quadraticCurveTo(s.x, s.y, s.x - r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - r);
      ctx.fill();
    };
    const butterfly = (f: Fly, t: number, dx: number) => {
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.012 + f.phase));
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(Math.max(-0.5, Math.min(0.5, dx * 0.04)));
      ctx.globalAlpha = 0.95;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * flap, 1);
        ctx.fillStyle = f.colour;
        ctx.beginPath();
        ctx.ellipse(f.size * 0.6, -f.size * 0.35, f.size * 0.7, f.size * 0.55, -0.5, 0, Math.PI * 2);
        ctx.ellipse(f.size * 0.45, f.size * 0.4, f.size * 0.45, f.size * 0.4, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.beginPath();
        ctx.arc(f.size * 0.7, -f.size * 0.4, f.size * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#5b2940";
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size * 0.12, f.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (t: number) => {
      frame = 0;
      if (document.hidden) return;
      if (lastActivity === 0) lastActivity = t;
      if (last && t - last < MIN_FRAME_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = last ? Math.min(50, t - last) / 16.7 : 1;
      last = t;
      if (dirty.full) {
        ctx.clearRect(0, 0, w, h);
        dirty.full = false;
      } else if (dirty.has) {
        const x0 = Math.max(0, Math.floor(dirty.minX - DIRTY_PAD));
        const y0 = Math.max(0, Math.floor(dirty.minY - DIRTY_PAD));
        const x1 = Math.min(w, Math.ceil(dirty.maxX + DIRTY_PAD));
        const y1 = Math.min(h, Math.ceil(dirty.maxY + DIRTY_PAD));
        if (x1 > x0 && y1 > y0) ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
      }

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const track = (x: number, y: number) => {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      };

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= 0.016 * dt;
        if (s.life <= 0) sparks.splice(i, 1);
        else {
          star(s);
          track(s.x, s.y);
        }
      }

      const idleMs = t - lastActivity;
      const resting = sparks.length === 0 && idleMs > 2500;
      const wobbleScale = resting ? Math.max(0, 1 - (idleMs - 2500) / 500) : 1;
      let maxRestDist = 0;

      ctx.globalAlpha = 1;
      for (const f of flies) {
        const wobbleX = Math.sin(t * 0.0013 + f.phase) * 18 * wobbleScale;
        const wobbleY = Math.cos(t * 0.0017 + f.phase) * 14 * wobbleScale;
        const restX = target.x + f.ox, restY = target.y + f.oy;
        const dx = (restX + wobbleX - f.x) * 0.045 * dt;
        f.x += dx;
        f.y += (restY + wobbleY - f.y) * 0.045 * dt;
        if (resting && wobbleScale === 0) {
          const dist = Math.hypot(restX - f.x, restY - f.y);
          if (dist > maxRestDist) maxRestDist = dist;
          if (dist < 1.5) {
            f.x = restX;
            f.y = restY;
          }
        }
        butterfly(f, t, dx);
        track(f.x, f.y);
      }
      dirty.has = minX <= maxX;
      if (dirty.has) {
        dirty.minX = minX;
        dirty.minY = minY;
        dirty.maxX = maxX;
        dirty.maxY = maxY;
      }
      if (resting && wobbleScale === 0 && maxRestDist < 1.5) {
        last = 0;
        settled = true;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      } else if (!settled && !frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    if (hasFinePointer && !document.hidden) wake();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="flutter" aria-hidden="true" />;
}
