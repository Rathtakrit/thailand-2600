"use client";

import { useEffect } from "react";

/**
 * Makes a click on the TV zoom into the screen before moving down to the problems.
 * Without this (or with reduced motion) the TV is still a plain link that jumps there.
 */
export default function TvJump() {
  useEffect(() => {
    const room = document.querySelector<SVGElement>(".intro .room");
    const target = document.getElementById("problems");
    if (!room) return;
    const intro = room.closest(".intro") ?? room;

    let inView = true;
    const syncPause = () => room.classList.toggle("paused", !inView || document.hidden);
    const observer = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          syncPause();
        })
      : null;
    observer?.observe(intro);
    document.addEventListener("visibilitychange", syncPause);
    syncPause();

    let timer = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const go = (e: Event) => {
      if (reduced || !target || !(e.target as Element).closest(".rm-tvlink")) return;
      e.preventDefault();
      room.classList.add("zoom");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        target.scrollIntoView({ behavior: "instant", block: "start" });
        room.classList.remove("zoom");
      }, 750);
    };
    if (!reduced && target) intro.addEventListener("click", go);

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPause);
      window.clearTimeout(timer);
      intro.removeEventListener("click", go);
    };
  }, []);
  return null;
}
