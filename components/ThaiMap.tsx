import Link from "next/link";
import { dict, label, MAP, REGIONS, RKEY, type Lang } from "@/lib/content";
import Map3D from "./Map3D";

const regionHref = (region: string) => `/problems?region=${region}`;

/**
 * The map on the home page: a 3D block map of the provinces, with a list of regions beside it.
 * The flat dot map is what shows while the 3D map loads, and what stays on devices that cannot draw 3D.
 * The region list is the way in for keyboards and screen readers.
 */
export default function ThaiMap({ counts, lang }: { counts: Record<string, number>; lang: Lang }) {
  const t = dict(lang);
  return (
    <div className="mapbox">
      <Map3D
        counts={counts}
        thai={lang === "th"}
        regionNames={Object.fromEntries(REGIONS.map(([key]) => [key, label(REGIONS, key, lang)]))}
        hrefs={Object.fromEntries(REGIONS.map(([key]) => [key, regionHref(key)]))}
        labels={{ hint: t.mapHint, show: t.mapShow, aria: t.mapAria }}
      >
        <svg className="map" viewBox="0 0 172 304" role="img" aria-label={lang === "th" ? "แผนที่ประเทศไทยตามภูมิภาค" : "Thailand by region"}>
          {MAP.flatMap((row, y) =>
            [...row].map((ch, x) => {
              const r = RKEY[ch];
              if (!r) return null;
              const n = counts[r] ?? 0;
              return (
                <a key={`${x}-${y}`} href={regionHref(r)} tabIndex={-1}>
                  <circle className={`dot${n ? " has" : ""}`} cx={x * 12 + 8} cy={y * 12 + 8} r={ch === "B" ? 5 : 4.2} opacity={n ? Math.min(1, 0.45 + n * 0.14) : 1}>
                    <title>{`${label(REGIONS, r, lang)}: ${n}`}</title>
                  </circle>
                </a>
              );
            }),
          )}
        </svg>
      </Map3D>
      <div className="chips">
        {REGIONS.map(([key]) => (
          <Link key={key} className="chip" href={regionHref(key)}>
            <span>{label(REGIONS, key, lang)}</span>
            <span className="num">{counts[key] ?? 0}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
