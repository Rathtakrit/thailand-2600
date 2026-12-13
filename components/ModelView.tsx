"use client";

import { createElement, useEffect, useRef, useState } from "react";

/**
 * A 3D model visitors can rotate. The viewer (Google's model-viewer) is large, so it is only
 * downloaded when a model comes near the screen, and only in the browser.
 */

export default function ModelView({ src, alt, hint, loading, preview, autoLoad = true }: { src: string; alt: string; hint?: string; loading: string; preview?: boolean; autoLoad?: boolean }) {
  const placeholder = useRef<HTMLElement>(null);
  const [viewerEl, setViewerEl] = useState<HTMLElement | null>(null);
  const [requested, setRequested] = useState(false);
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const [rotate, setRotate] = useState(false);

  function load() {
    setRequested(true);
  }

  useEffect(() => {
    const node = placeholder.current;
    if (!node || requested) return;
    const link = preview ? node.closest("a") : null;
    link?.addEventListener("focus", load);
    const observer = !autoLoad || typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) load();
        }, { rootMargin: "150px" });
    observer?.observe(node);
    return () => {
      link?.removeEventListener("focus", load);
      observer?.disconnect();
    };
  }, [autoLoad, preview, requested]);

  useEffect(() => {
    if (!requested) return;
    let alive = true;
    import("@google/model-viewer").then(
      () => { if (alive) setState("ready"); },
      () => { if (alive) setState("failed"); },
    );
    return () => { alive = false; };
  }, [requested]);

  useEffect(() => {
    if (!preview || state !== "ready") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = true;
    const update = () => setRotate(!motion.matches && inView && !document.hidden);
    update();
    const observer = viewerEl && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          update();
        })
      : null;
    if (viewerEl) observer?.observe(viewerEl);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [preview, state, viewerEl]);

  // Gallery card: the model turns slowly by itself and cannot be dragged, so a tap opens the pitch.
  if (preview) {
    return state === "ready" ? (
      createElement("model-viewer", { ref: setViewerEl, src, alt, "auto-rotate": rotate ? "" : undefined, "auto-rotate-delay": "0", "camera-orbit": "30deg 65deg auto", "interaction-prompt": "none", loading: "lazy", class: "shotmodel" })
    ) : (
      <span className="shotmodel" ref={placeholder} onPointerEnter={load} onPointerDown={load} role={requested && state === "waiting" ? "status" : undefined}>
        {requested || autoLoad ? loading : "3D"}
      </span>
    );
  }

  return (
    <figure className="model">
      {state === "ready" ? (
        // touch-action "pan-y" keeps the page scrollable with a vertical swipe; a sideways drag rotates the model.
        createElement("model-viewer", { src, alt, "camera-controls": "", "touch-action": "pan-y", "shadow-intensity": "0.6", "interaction-prompt": "none", class: "modelbox" })
      ) : state === "failed" ? (
        <div className="modelbox muted small">{loading}</div>
      ) : (
        <button type="button" className="modelbox muted small" ref={(node) => { placeholder.current = node; }} onFocus={load} onClick={load} aria-busy={requested}>{loading}</button>
      )}
      <figcaption className="muted small">{hint}</figcaption>
    </figure>
  );
}
