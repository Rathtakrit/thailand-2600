"use client";

const GROUND = 166;
const SHOP_H = 30;
const FLOOR_H = 24;

type Unit = { w: number; floors: number; wall: number; shop: boolean; top: "tank" | "laundry" | "none"; sign?: string };
const u = (w: number, floors: number, wall: number, shop: boolean, top: Unit["top"], sign?: string): Unit => ({ w, floors, wall, shop, top, sign });

const STREET: (Unit | "chedi")[] = [
  u(52, 3, 1, true, "tank"), u(48, 4, 3, false, "none"), u(56, 3, 5, true, "laundry", "กาแฟ"), u(50, 2, 2, false, "tank"),
  "chedi",
  u(54, 4, 4, true, "none", "ข้าวแกง"), u(48, 3, 6, false, "laundry"), u(58, 3, 1, true, "tank"), u(50, 4, 2, false, "none"),
  u(52, 2, 3, true, "laundry", "ซักรีด"), u(56, 4, 5, false, "tank"), u(50, 3, 4, true, "none"), u(54, 3, 6, true, "laundry", "ของชำ"),
  u(48, 4, 1, false, "tank"), u(56, 2, 2, true, "none"), u(52, 3, 3, false, "laundry"), u(58, 4, 5, true, "tank", "ก๋วยเตี๋ยว"),
  u(50, 3, 4, false, "none"), u(54, 2, 6, true, "laundry"), u(52, 4, 1, true, "tank"), u(56, 3, 2, false, "none"), u(52, 3, 3, true, "laundry"),
];
const CHEDI_W = 96;

const num = (n: number) => Number(n.toFixed(1));
const rectPath = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${-num(w)}Z`;
const pushTo = (map: Record<string, string[]>, key: string, d: string) => {
  (map[key] ??= []).push(d);
};

function chediMarkup(cx: number): string {
  return `<g class="sk-gold"><path d="${rectPath(cx - 40, GROUND - 8, 80, 8)}${rectPath(cx - 32, GROUND - 16, 64, 8)}${rectPath(cx - 24, GROUND - 24, 48, 8)}M${cx - 21},${GROUND - 24}C${cx - 21},${GROUND - 52} ${cx - 7},${GROUND - 56} ${cx - 6},${GROUND - 64}H${cx + 6}C${cx + 7},${GROUND - 56} ${cx + 21},${GROUND - 52} ${cx + 21},${GROUND - 24}Z"/><rect x="${cx - 8}" y="${GROUND - 68}" width="16" height="4" rx="1"/><polygon points="${cx - 6},${GROUND - 68} ${cx + 6},${GROUND - 68} ${cx},${GROUND - 112}"/><circle cx="${cx}" cy="${GROUND - 113}" r="2.2"/></g>`;
}

const SKYLINE_MARKUP = (() => {
  const walls: Record<string, string[]> = {};
  const flags: Record<string, string[]> = {};
  const trims: string[] = [];
  const thinTrims: string[] = [];
  const winsOn: string[] = [];
  const winsOff: string[] = [];
  const acs: string[] = [];
  const darks: string[] = [];
  const shutters: string[] = [];
  const rails: string[] = [];
  const strings: string[] = [];
  const tanks: string[] = [];
  const awnings: string[] = [];
  const signs: string[] = [];

  let x = -20;
  let chediX = 0;
  STREET.forEach((item, n) => {
    if (item === "chedi") {
      chediX = x + CHEDI_W / 2;
      x += CHEDI_W;
      return;
    }
    const { w, floors, wall, shop, top, sign } = item;
    const h = SHOP_H + floors * FLOOR_H;
    const roofY = GROUND - h;
    const winW = (w - 18) / 2;

    pushTo(walls, `w${wall}`, rectPath(x, roofY, w, h));
    trims.push(rectPath(x - 1, roofY - 3, w + 2, 4));

    if (top === "tank") {
      trims.push(rectPath(x + w - 22, roofY - 8, 2, 6), rectPath(x + w - 10, roofY - 8, 2, 6));
      tanks.push(`<rect class="sk-tank" x="${x + w - 25}" y="${roofY - 19}" width="20" height="12" rx="3"/>`);
    } else if (top === "laundry") {
      trims.push(rectPath(x + 6, roofY - 15, 1.5, 13), rectPath(x + w - 8, roofY - 15, 1.5, 13));
      strings.push(`M${x + 7},${roofY - 14}Q${x + w / 2},${roofY - 10} ${x + w - 7},${roofY - 14}`);
      [0.22, 0.4, 0.58, 0.76].forEach((t, i) => {
        pushTo(flags, `f${((i + n) % 4) + 1}`, rectPath(x + 7 + (w - 14) * t - 3, roofY - 12, 6, 7));
      });
    }

    for (let f = 0; f < floors; f++) {
      const y = roofY + 7 + f * FLOOR_H;
      for (const c of [0, 1]) {
        const wx = x + 6 + c * (winW + 6);
        const lit = (f * 3 + c * 5 + n) % 4 !== 0;
        (lit ? winsOn : winsOff).push(rectPath(wx, y, winW, 11));
        trims.push(rectPath(wx + winW / 2 - 0.5, y, 1, 11));
      }
      rails.push(`M${x + 3},${y + 15}H${x + w - 3}`);
      if ((f + n) % 3 === 0) acs.push(rectPath(x + w - 9, y + 12, 8, 6));
    }

    if (shop) {
      darks.push(rectPath(x + 4, GROUND - 22, w - 8, 22));
      awnings.push(`<polygon class="sk-awn a${(n % 2) + 1}" points="${x},${GROUND - 26} ${x + w},${GROUND - 26} ${x + w + 4},${GROUND - 19} ${x - 4},${GROUND - 19}"/>`);
      winsOn.push(rectPath(x + 8, GROUND - 14, w - 16, 8));
    } else {
      shutters.push(rectPath(x + 4, GROUND - 24, w - 8, 24));
      for (let i = 0; i < Math.floor((w - 8) / 5); i++) {
        thinTrims.push(rectPath(x + 6 + i * 5, GROUND - 24, 0.8, 24));
      }
    }

    if (sign) {
      signs.push(`<rect class="sk-sign s${(n % 3) + 1}" x="${x + 3}" y="${GROUND - SHOP_H - 9}" width="${w - 6}" height="11" rx="1.5"/><text class="sk-signtext" x="${x + w / 2}" y="${GROUND - SHOP_H - 0.8}" text-anchor="middle">${sign}</text>`);
    }
    x += w;
  });

  const stars = [[120, 26], [330, 14], [500, 30], [840, 18], [1010, 30], [1130, 12], [760, 10], [60, 12]]
    .map(([sx, sy]) => `M${sx},${sy - 5}l1.4,3.6 3.6,1.4-3.6,1.4-1.4,3.6-1.4-3.6-3.6-1.4 3.6-1.4z`)
    .join("");
  const pillars = [90, 290, 490, 690, 890, 1090]
    .map((px) => rectPath(px - 4, 44, 8, 122) + rectPath(px - 14, 40, 28, 6))
    .join("") + rectPath(0, 34, 1200, 7);
  const trainWins = [710, 732, 754, 776, 798, 820].map((wx) => rectPath(wx, 18, 15, 7)).join("");
  const poles = [214, 618, 1022]
    .map((px) => rectPath(px, 78, 3, 88) + rectPath(px - 9, 84, 21, 2.5) + rectPath(px - 6, 92, 15, 2))
    .join("");
  const wires = [84, 88, 93]
    .map((wy, i) => `M-10,${wy + 6}Q100,${wy + 18 + i * 2} 215,${wy}Q417,${wy + 22 + i * 3} 619,${wy}Q821,${wy + 22 + i * 3} 1023,${wy}Q1120,${wy + 16 + i * 2} 1210,${wy + 6}`)
    .join("");
  const kerbA: string[] = [];
  const kerbB: string[] = [];
  for (let i = 0; i < 60; i++) (i % 2 ? kerbB : kerbA).push(rectPath(i * 20, GROUND, 20, 5));

  return [
    `<circle class="sk-orb" cx="648" cy="17" r="13"/><circle class="sk-orb-bite" cx="654" cy="13" r="11.5"/>`,
    `<path class="sk-star" d="${stars}"/>`,
    `<path class="sk-cloud" d="M900,30a12,12 0 0 1 22-6a15,15 0 0 1 28,4a10,10 0 0 1 4,18h-52a9,9 0 0 1-2-16zM170,34a10,10 0 0 1 18-5a12,12 0 0 1 23,3a8,8 0 0 1 3,15h-42a8,8 0 0 1-2-13z"/>`,
    `<path class="sk-concrete" d="${pillars}"/>`,
    `<rect class="sk-train" x="700" y="14" width="150" height="20" rx="6"/><rect class="sk-stripe" x="700" y="27" width="150" height="3"/><path class="sk-win" d="${trainWins}"/>`,
    chediMarkup(chediX),
    ...Object.entries(walls).map(([cls, list]) => `<path class="sk-wall ${cls}" d="${list.join("")}"/>`),
    `<path class="sk-trim" d="${trims.join("")}"/>`,
    `<path class="sk-trim thin" d="${thinTrims.join("")}"/>`,
    tanks.join(""),
    `<path class="sk-string" d="${strings.join("")}"/>`,
    ...Object.entries(flags).map(([cls, list]) => `<path class="sk-flag ${cls}" d="${list.join("")}"/>`),
    `<path class="sk-dark" d="${darks.join("")}"/>`,
    `<path class="sk-shutter" d="${shutters.join("")}"/>`,
    `<path class="sk-win off" d="${winsOff.join("")}"/>`,
    `<path class="sk-win" d="${winsOn.join("")}"/>`,
    `<path class="sk-rail-line" d="${rails.join("")}"/>`,
    `<path class="sk-ac" d="${acs.join("")}"/>`,
    awnings.join(""),
    signs.join(""),
    `<path class="sk-pole" d="${poles}"/>`,
    `<path class="sk-wire" d="${wires}"/>`,
    `<g><rect class="sk-pole" x="352" y="128" width="1.5" height="30"/><path class="sk-flag f1" d="M330,130a23,13 0 0 1 15-12v12z"/><path class="sk-flag f3" d="M345,118a23,13 0 0 1 15,0v12h-15z"/><path class="sk-flag f2" d="M360,118a23,13 0 0 1 15,12h-15z"/><rect class="sk-cart" x="334" y="146" width="38" height="13" rx="1.5"/><rect class="sk-win" x="338" y="140" width="30" height="6" rx="1"/><circle class="sk-dark" cx="364" cy="161" r="5"/><circle class="sk-win" cx="364" cy="161" r="1.6"/><polygon class="sk-flag f4" points="380,157 388,157 390,166 378,166"/><polygon class="sk-flag f2" points="394,157 402,157 404,166 392,166"/></g>`,
    `<g><rect class="sk-truck" x="742" y="144" width="66" height="16" rx="2"/><rect class="sk-truck" x="730" y="150" width="16" height="10" rx="2"/><rect class="sk-truck" x="760" y="134" width="50" height="4" rx="1.5"/><rect class="sk-truck" x="762" y="136" width="2" height="10"/><rect class="sk-truck" x="805" y="136" width="2" height="10"/><rect class="sk-win" x="746" y="146" width="11" height="6" rx="1"/><rect class="sk-stripe" x="762" y="151" width="46" height="2.5"/><circle class="sk-dark" cx="748" cy="161" r="5"/><circle class="sk-dark" cx="796" cy="161" r="5"/></g>`,
    `<g><path class="sk-tuk" d="M1090,146q0-12 12-12h22q6,0 6,6v6z"/><rect class="sk-tuk" x="1084" y="146" width="50" height="12" rx="3"/><rect class="sk-win" x="1096" y="138" width="12" height="8" rx="1"/><circle class="sk-dark" cx="1092" cy="161" r="4.5"/><circle class="sk-dark" cx="1126" cy="161" r="4.5"/></g>`,
    `<path class="sk-kerb" d="${kerbA.join("")}"/>`,
    `<path class="sk-kerb b" d="${kerbB.join("")}"/>`,
    `<rect class="sk-ground" x="0" y="${GROUND + 5}" width="1200" height="10"/>`,
  ].join("");
})();

export default function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 1200 180"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: SKYLINE_MARKUP }}
    />
  );
}
