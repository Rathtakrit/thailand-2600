"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const ModelViewerElement = dynamic(() => import("./ModelViewerElement"), { ssr: false });

/**
 * A 3D model visitors can rotate. The viewer (Google's model-viewer) is large, so it is only
 * downloaded when a model comes near the screen, and only in the browser.
 * Gallery previews sit idle until hovered or focused so resting cards consume no GPU loop.
 */
export default function ModelView({ src, alt, hint, loading, preview, autoLoad = true }: { src: string; alt: string; hint?: string; loading: string; preview?: boolean; autoLoad?: boolean }) {
  const placeholder = useRef<HTMLElement>(null);
  const [viewerEl, setViewerEl] = useState<HTMLElement | null>(null);
  const [requested, setRequested] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);

  const load = useCallback(() => setRequested(true), []);
  const handleMount = useCallback(() => setReady(true), []);

  useEffect(() => {
    const node = placeholder.current;
    if (!node || requested) return;
    const observer = !autoLoad || typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) load();
        }, { rootMargin: "40px" });
    observer?.observe(node);
    return () => observer?.disconnect();
  }, [autoLoad, load, requested]);

  useEffect(() => {
    if (!preview) return;
    const card = (viewerEl ?? placeholder.current)?.closest("a");
    if (!card) return;
    const enter = () => {
      load();
      setActive(true);
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      setCanAnimate(!motion.matches && !document.hidden);
    };
    const leave = () => setActive(false);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    card.addEventListener("focusin", enter);
    card.addEventListener("focusout", leave);
    return () => {
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
      card.removeEventListener("focusin", enter);
      card.removeEventListener("focusout", leave);
    };
  }, [load, preview, viewerEl]);

  useEffect(() => {
    if (!preview || !active) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCanAnimate(!motion.matches && !document.hidden);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active, preview]);

  const rotate = Boolean(preview && active && canAnimate);

  // Gallery card: rests still until hovered or focused, so resting cards use zero idle GPU frames.
  if (preview) {
    return (
      <>
        {requested ? <ModelViewerElement preview viewerRef={setViewerEl} src={src} alt={alt} rotate={rotate} onMount={handleMount} /> : null}
        {ready ? null : (
          <span className="shotmodel" ref={placeholder} onPointerEnter={load} onPointerDown={load} role={requested ? "status" : undefined}>
            {requested || autoLoad ? loading : "3D"}
          </span>
        )}
      </>
    );
  }

  return (
    <figure className="model">
      {requested ? <ModelViewerElement src={src} alt={alt} onMount={handleMount} /> : null}
      {ready ? null : (
        <button type="button" className="modelbox muted small" ref={(node) => { placeholder.current = node; }} onFocus={load} onClick={load} aria-busy={requested}>{loading}</button>
      )}
      <figcaption className="muted small">{hint}</figcaption>
    </figure>
  );
}
