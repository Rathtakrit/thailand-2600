import type { CSSProperties } from "react";
import { aboutText } from "@/lib/about";
import { CRITERIA, type Lang } from "@/lib/content";
import SalaControls from "./SalaControls";

const sides = CRITERIA.map((_, i) => i * 60);
const unit = (n: number) => `calc(${n} * var(--sala-unit))`;
const hex = (radius: number) => ({
  "--radius": unit(radius),
  "--apothem": unit(radius * Math.sqrt(3) / 2),
} as CSSProperties);
const angle = (n: number) => ({ "--angle": `${n}deg` } as CSSProperties);

function Ring({ kind, radius }: { kind: string; radius: number }) {
  return (
    <div className={`sala-ring ${kind}`} style={hex(radius)}>
      <span className="sala-deck" />
      {sides.map((deg) => <span className="sala-edge" key={deg} style={angle(deg + 30)} />)}
    </div>
  );
}

function Roof({ kind, radius, rise }: { kind: string; radius: number; rise: number }) {
  const depth = radius * Math.sqrt(3) / 2;
  const style = {
    ...hex(radius),
    "--slope": `${Math.atan2(depth, rise)}rad`,
    "--slant": unit(Math.hypot(depth, rise)),
  } as CSSProperties;
  return (
    <div className={`sala-roof ${kind}`} style={style}>
      <span className="sala-deck" />
      {sides.map((deg) => <span className="sala-face" key={deg} style={angle(deg + 30)} />)}
      {sides.map((deg) => <span className="sala-tip" key={deg} style={angle(deg)} />)}
    </div>
  );
}

export default function Pavilion3D({ lang }: { lang: Lang }) {
  const a = aboutText(lang);
  const pillars = CRITERIA.map((c) => ({
    name: c[lang],
    question: lang === "th" ? c.dth : c.den,
    explanation: a.pillars[c.k],
  }));

  return (
    <SalaControls label={a.pavilionLabel} hint={a.pavilionHint} pillars={pillars}>
      <Ring kind="sala-plinth" radius={191} />
      <Ring kind="sala-floor" radius={173} />
      {CRITERIA.map((c, i) => (
        <div className="sala-post" key={c.k} style={angle(sides[i])}>
          <span /><span /><span /><span />
          <button type="button" className="sala-plate" tabIndex={-1} data-pillar={i}>
            <b>{c[lang]}</b>
          </button>
        </div>
      ))}
      <Ring kind="sala-beam" radius={148} />
      <Roof kind="sala-eaves" radius={183} rise={83} />
      <Roof kind="sala-crown" radius={118} rise={90} />
      <span className="sala-finial" />
    </SalaControls>
  );
}
