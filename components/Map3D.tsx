"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAP, RKEY } from "@/lib/content";
import { PROVINCES } from "@/lib/provinces";

const Map3DCanvas = dynamic(() => import("./Map3DCanvas"), { ssr: false });

type Props = {
  /** Problems named per region key. */
  counts: Record<string, number>;
  thai: boolean;
  /** Region key to its display name and to the link that filters the list to it. */
  regionNames: Record<string, string>;
  hrefs: Record<string, string>;
  labels: { hint: string; show: string; aria: string };
};

/**
 * Thailand as 77 six-sided tiles you can turn by dragging. Tiles are coloured by region and stand taller
 * where problems have been named.
 * Tapping a tile shows the province's name and a link to its region.
 * The browser loads the 3D code when the map enters the viewport.
 */
export default function Map3D({ counts, thai, regionNames, hrefs, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [load3d, setLoad3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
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

  const prov = picked === null ? null : PROVINCES[picked];
  return (
    <div className="map3dwrap">
      <div className="map3d" ref={box} role={ready ? "img" : undefined} aria-label={ready ? labels.aria : undefined}>
        {load3d ? <Map3DCanvas counts={counts} picked={picked} onPick={setPicked} onReady={handleReady} /> : null}
        {ready ? null : (
          <svg className="map" viewBox="0 0 172 304" role="img" aria-label={thai ? "แผนที่ประเทศไทยตามภูมิภาค" : "Thailand by region"}>
            {MAP.flatMap((row, y) =>
              [...row].map((ch, x) => {
                const r = RKEY[ch];
                if (!r) return null;
                const n = counts[r] ?? 0;
                return (
                  <a key={`${x}-${y}`} href={hrefs[r]} tabIndex={-1}>
                    <circle className={`dot${n ? " has" : ""}`} cx={x * 12 + 8} cy={y * 12 + 8} r={ch === "B" ? 5 : 4.2} opacity={n ? Math.min(1, 0.45 + n * 0.14) : 1}>
                      <title>{`${regionNames[r]}: ${n}`}</title>
                    </circle>
                  </a>
                );
              }),
            )}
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
