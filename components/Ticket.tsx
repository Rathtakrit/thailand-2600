"use client";

import { useRef, type PointerEvent } from "react";
import type { Dict } from "@/lib/content";

const destination = 2600;

export default function Ticket({ year, labels }: { year: number; labels: Dict["siTicket"] }) {
  const box = useRef<DOMRect | null>(null);
  const canTilt = useRef(false);

  function enter(event: PointerEvent<HTMLDivElement>) {
    canTilt.current =
      event.pointerType !== "touch" &&
      window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover)").matches;
    box.current = canTilt.current ? event.currentTarget.getBoundingClientRect() : null;
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (!canTilt.current) return;
    const rect = box.current ?? (box.current = event.currentTarget.getBoundingClientRect());
    if (!rect.width || !rect.height) return;
    const { currentTarget: stage, clientX, clientY } = event;
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    stage.style.setProperty("--ticket-rx", `${(0.5 - y) * 24}deg`);
    stage.style.setProperty("--ticket-ry", `${(x - 0.5) * 30}deg`);
    stage.style.setProperty("--ticket-light", `${x * 100}% ${y * 100}%`);
  }

  function rest({ currentTarget: stage }: PointerEvent<HTMLDivElement>) {
    box.current = null;
    stage.style.removeProperty("--ticket-rx");
    stage.style.removeProperty("--ticket-ry");
    stage.style.removeProperty("--ticket-light");
  }

  return (
    <div className="signin-stage" aria-hidden="true" onPointerEnter={enter} onPointerMove={tilt} onPointerLeave={rest}>
      <div className="signin-ticket">
        <div className="signin-ticket-body">
          <span className="signin-ticket-title">{labels.title}</span>
          <div className="signin-ticket-route">
            <div>{labels.from}<strong>{year}</strong></div>
            <svg viewBox="0 0 64 30" aria-hidden="true">
              <path d="M2 15H61M50 5l11 10-11 10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>{labels.to}<strong>{destination}</strong></div>
          </div>
          <div className="signin-ticket-fields">
            <div>{labels.passenger}<strong>{labels.you}</strong></div>
            <div>{labels.seat}<strong>{labels.any}</strong></div>
            <div>{labels.yearsLeft}<strong>{destination - year}</strong></div>
          </div>
        </div>
        <div className="signin-ticket-stub"><strong>{destination}</strong><span /></div>
      </div>
    </div>
  );
}
