"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RKEY } from "@/lib/domain";
import type { Province } from "@/lib/provinces";

const Map3DCanvas = dynamic(() => import("./Map3DCanvas"), { ssr: false });

const MAP = [
  "...N..........", "..NNN.........", ".NNNNN........", ".NNNNNN..I....", ".NNNNNN.III...", "..NNNNNIIIII..",
  "..NNNNIIIIIII.", "..WNNCIIIIIII.", "..WCCCIIIIIII.", "..WCCCCIIIII..", "..WWCCCEE.....", "..WWCBCEE.....",
  "..WW..EEE.....", "..WW...EE.....", "..WS..........", "..SS..........", "..SS..........", ".SS...........",
  ".SS...........", ".SSS..........", "SSSS..........", "S.SSS.........", "..SSSS........", "...SSS........", "....SS........",
];

const DOT_PATHS = Object.entries(RKEY).map(([letter, region]) => {
  const rad = letter === "B" ? 5 : 4.2;
  const subpaths: string[] = [];
  MAP.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== letter) continue;
      const cx = x * 12 + 8;
      const cy = y * 12 + 8;
      subpaths.push(`M${cx - rad} ${cy}a${rad} ${rad} 0 1 0 ${rad * 2} 0a${rad} ${rad} 0 1 0 ${-rad * 2} 0`);
    }
  });
  return { region, d: subpaths.join("") };
});

type Props = {
  counts: Record<string, number>;
  thai: boolean;
  regionNames: Record<string, string>;
  hrefs: Record<string, string>;
  labels: { hint: string; show: string; aria: string };
};

export default function Map3D({ counts, thai, regionNames, hrefs, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [load3d, setLoad3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<{ index: number; province: Province } | null>(null);
  const handleReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const host = box.current;
    if (!host || load3d) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = setTimeout(() => setLoad3d(true), 0);
      return () => clearTimeout(id);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setLoad3d(true);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [load3d]);

  const prov = picked?.province ?? null;
  return (
    <div className="map3dwrap">
      <div className="map3d" ref={box} role={ready ? "img" : undefined} aria-label={ready ? labels.aria : undefined}>
        {load3d ? <Map3DCanvas counts={counts} picked={picked?.index ?? null} onPick={setPicked} onReady={handleReady} /> : null}
        {ready ? null : (
          <svg className="map" viewBox="0 0 172 304" role="img" aria-label={thai ? "แผนที่ประเทศไทยตามภูมิภาค" : "Thailand by region"}>
            {DOT_PATHS.map(({ region, d }) => {
              const n = counts[region] ?? 0;
              return (
                <a key={region} href={hrefs[region]} tabIndex={-1}>
                  <path className={`dot${n ? " has" : ""}`} d={d} opacity={n ? Math.min(1, 0.45 + n * 0.14) : 1}>
                    <title>{`${regionNames[region]}: ${n}`}</title>
                  </path>
                </a>
              );
            })}
          </svg>
        )}
      </div>
      <p className="mapnote small" aria-live="polite">
        {prov ? (
          <>
            <b>{thai ? prov.th : prov.en}</b> · {regionNames[prov.region]} · <Link href={hrefs[prov.region]} prefetch={false}>{labels.show} {regionNames[prov.region]}</Link>
          </>
        ) : (
          <span className="muted">{labels.hint}</span>
        )}
      </p>
    </div>
  );
}
