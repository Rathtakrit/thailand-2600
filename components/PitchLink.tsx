"use client";

import type { ReactNode } from "react";

export default function PitchLink({ children }: { children: ReactNode }) {
  return (
    <a
      className="btn primary"
      href="#pitch"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const pitch = document.querySelector<HTMLDetailsElement>("#pitch");
        if (pitch) {
          pitch.open = true;
          pitch.querySelector("summary")?.focus({ preventScroll: true });
        }
      }}
    >
      {children}
    </a>
  );
}
