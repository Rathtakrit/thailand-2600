import Link from "next/link";
import { dict, label, REGIONS, type Lang } from "@/lib/content";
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
      />
      <div className="chips">
        {REGIONS.map(([key]) => (
          <Link key={key} className="chip" href={regionHref(key)} prefetch={false}>
            <span>{label(REGIONS, key, lang)}</span>
            <span className="num">{counts[key] ?? 0}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
