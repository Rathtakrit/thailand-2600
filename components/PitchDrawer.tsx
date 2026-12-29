"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { PitchLabels } from "./PitchForm";

const PitchForm = dynamic(() => import("./PitchForm"), { ssr: false });

export default function PitchDrawer({
  problemId,
  summary,
  defaultOpen,
  t,
}: {
  problemId: string;
  summary: string;
  defaultOpen: boolean;
  t: PitchLabels;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [loaded, setLoaded] = useState(defaultOpen);

  useEffect(() => {
    if (window.location.hash === "#pitch" && detailsRef.current) {
      detailsRef.current.open = true;
    }
  }, []);

  return (
    <details
      ref={detailsRef}
      id="pitch"
      className="pitch"
      open={open}
      onToggle={(event) => {
        const isOpen = event.currentTarget.open;
        setOpen(isOpen);
        if (isOpen) setLoaded(true);
      }}
    >
      <summary>{summary}</summary>
      {loaded ? <PitchForm problemId={problemId} t={t} /> : null}
    </details>
  );
}
