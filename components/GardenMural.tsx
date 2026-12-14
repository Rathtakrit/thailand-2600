"use client";

// Drawn flat like the home page room, in a 1600 × 900 frame. The path runs from the bottom edge
// to a small town hall on the horizon; GardenWalk's word spots sit on this path.
const HZ = 470;
const depth = (y: number) => (y - HZ) / 430;
const mid = (y: number) => { const k = depth(y); return 800 + 140 * k * Math.sin((1 / k - 1) / 2); };
const edge = (y: number, side: number) => mid(y) + side * 0.56 * (y - HZ);
const r = (n: number) => Math.round(n * 10) / 10;
const rows = Array.from({ length: 33 }, (_, i) => 490 + 410 * (i / 32) ** 1.7);
const outline = (wide: number) => `M${rows.map((y) => `${r(edge(y, -wide))} ${r(y)}`).join("L")}L${[...rows].reverse().map((y) => `${r(edge(y, wide))} ${r(y)}`).join("L")}Z`;
const joints = Array.from({ length: 16 }, (_, i) => HZ + 430 / (1.15 * 1.2 ** i));
const petals = [0, 72, 144, 216, 288];

// Path-building helpers collapse repeated <circle>/<ellipse> primitives into compact <path> strings.
const circleSubpath = (cx: number, cy: number, rad: number) =>
  `M${r(cx - rad)} ${r(cy)}a${r(rad)} ${r(rad)} 0 1 0 ${r(rad * 2)} 0a${r(rad)} ${r(rad)} 0 1 0 ${r(-rad * 2)} 0Z`;

const rotPt = (lx: number, ly: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [lx * Math.cos(a) - ly * Math.sin(a), lx * Math.sin(a) + ly * Math.cos(a)];
};

const fivePetalSubpaths = (cx: number, cy: number, dist: number, rad: number) =>
  petals.map((deg) => {
    const [dx, dy] = rotPt(0, -dist, deg);
    return circleSubpath(cx + dx, cy + dy, rad);
  }).join("");

const lanthomPetalSubpaths = (cx: number, cy: number, s = 1) =>
  petals.map((turn) => {
    const [x0, y0] = rotPt(1.8 * s, -11 * s, turn);
    const [x1, y1] = rotPt(1.8 * s, 0.2 * s, turn);
    return `M${r(cx + x0)} ${r(cy + y0)}A${r(3.9 * s)} ${r(5.6 * s)} ${turn} 0 1 ${r(cx + x1)} ${r(cy + y1)}A${r(3.9 * s)} ${r(5.6 * s)} ${turn} 0 1 ${r(cx + x0)} ${r(cy + y0)}Z`;
  }).join("");

const ixoraSubpaths = (cx: number, cy: number, s = 1) =>
  [[0, -7], [-6.2, -3.5], [6.2, -3.5], [0, 0], [-6.2, 3.5], [6.2, 3.5], [0, 7]].flatMap(([ox, oy]) =>
    [45, 135, 225, 315].map((deg) => {
      const [dx, dy] = rotPt(0, -1.7, deg);
      return circleSubpath(cx + (ox + dx) * s, cy + (oy + dy) * s, 1.45 * s);
    }),
  ).join("");

// The town hall shows its front and its right side: a point further back (bigger z) moves toward a
// vanishing point off to the right. Its own units; 0 0 is the middle of the porch's bottom edge.
const VX = 1600, VY = -44;
const ZF = 0.008, ZB = 0.05, ZR = (ZF + ZB) / 2; // wings' front wall, back wall, roof ridge (the porch front is 0)
const at = (x: number, y: number, z: number) => `${r(x + z * (VX - x))} ${r(y + z * (VY - y))}`;
const pt = ([x, y, z]: number[]) => at(x, y, z);
const face = (...corners: number[][]) => `M${corners.map(pt).join("L")}Z`;
const plane = (z: number) => `matrix(${1 - z} 0 0 ${1 - z} ${r(z * VX)} ${r(z * VY)})`;
const arch = (cx: number, base: number, wide: number, spring: number) =>
  `M${cx - wide / 2} ${base}V${spring}A${wide / 2} ${wide / 2} 0 0 1 ${cx + wide / 2} ${spring}V${base}Z`;
const hood = (cx: number, spring: number, radius: number) => `M${cx - radius} ${spring}A${radius} ${radius} 0 0 1 ${cx + radius} ${spring}`;
const sideArch = (z0: number, z1: number, base: number, spring: number) =>
  `M${at(180, base, z0)}L${at(180, base, z1)}L${at(180, spring, z1)}Q${at(180, spring - 22, (z0 + z1) / 2)} ${at(180, spring, z0)}Z`;
const sideDepth = (t: number) => ZF + t * (ZB - ZF);
const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const roofLeft = [-196, -196, ZF - 0.005], roofRight = [196, -196, ZF - 0.005], ridgeLeft = [-116, -246, ZR], ridgeRight = [116, -246, ZR];

const lanterns = [
  [330, 230, 16, "#ffb55c"], [520, 150, 13, "#f27a9a"], [640, 300, 11, "#ffc56b"], [980, 250, 12, "#8fd9a0"],
  [1120, 130, 15, "#ff9a4d"], [1360, 290, 14, "#e86fb0"], [1470, 170, 11, "#8db8f5"], [430, 340, 10, "#ffd77a"],
  [690, 392, 7, "#ffb55c"], [742, 348, 6, "#e95f6a"], [868, 342, 8, "#ffc56b"], [950, 402, 6, "#8fd9a0"],
  [668, 436, 5, "#ff8a5c"], [962, 446, 6, "#e86fb0"], [806, 328, 5, "#ffd77a"],
] as const;

// Soft round shapes like the home page room: a bump between each pair of points, bulging outward
// as the points go clockwise. puff() is a fluffy crown or cloud, mound() a bush sitting on the ground.
const bumps = (points: number[][]) => points.slice(1).map(([x, y], i) => {
  const bend = r(Math.hypot(x - points[i][0], y - points[i][1]) * 0.62);
  return `A${bend} ${bend} 0 0 1 ${r(x)} ${r(y)}`;
}).join("");
const around = (cx: number, cy: number, rx: number, ry: number, n: number, from = 0, turn = 2) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (from + turn * i / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const puff = (cx: number, cy: number, rx: number, ry: number, n: number) => `M${r(cx + rx)} ${r(cy)}${bumps(around(cx, cy, rx, ry, n))}Z`;
const puffSubpath = (cx: number, cy: number, rx: number, ry: number, n: number) => puff(cx, cy, rx, ry, n);
const BUSH = `M-95 0${bumps(around(0, 0, 95, 66, 9, 1, 1))}Z`;
const BUSH_LIGHT = puff(-30, -40, 36, 17, 7);
// Small flowers spread over a bush in staggered rows, each nudged a little so they don't look like a grid.
const bushFlowers = [-16, -34, -51].flatMap((fy, row) => Array.from({ length: 7 }, (_, i) => [(i - 3) * 25.5 + (row % 2) * 12.75, fy]))
  .filter(([fx, fy]) => (fx / 95) ** 2 + (fy / 66) ** 2 < 0.7)
  .map(([fx, fy], i) => [fx + ((i * 37) % 7 - 3) * 1.6, fy + ((i * 53) % 5 - 2) * 1.8, 16 + (i * 29) % 5] as const);
type BushFlower = "mali" | "orchid" | "lanthom" | "banburi" | "ixora";

// Hedges beside the path, set back from the stones: bigger near the bottom, smaller toward the town hall.
const beds = ([[540, -1, "mali"], [540, 1, "orchid"], [515, -1, "orchid"], [515, 1, "mali"], [500, -1, "lanthom"], [500, 1, "lanthom"],
  [578, -1, "banburi"], [578, 1, "ixora"], [640, -1, "orchid"], [640, 1, "lanthom"], [735, -1, "ixora"], [735, 1, "banburi"],
  [880, -1, "mali"]] as [number, number, BushFlower][]).map(([y, side, flower]) => {
  const s = depth(y) * 1.1;
  return { x: edge(y, side * 1.14) + side * 134 * s, y, s, side, flower };
});
// The lotus pond on the right, rim included: middle and half widths.
const POND = [1300, 806, 272, 82];
// Flower clumps along both edges of the path, alternating marigold and jasmine, left out where a hedge grows
// or where they would reach the pond.
const clumps = Array.from({ length: 19 }, (_, i) => HZ + 430 / (1.08 * 1.16 ** i)).flatMap((y, i) => [-1, 1].map((side) => {
  const w = 60 * (1.05 * depth(y) + 0.04);
  return { x: edge(y, side * 1.2), y, w, side, flower: i % 2 ? "mali" : "marigold" };
})).filter((c) => !beds.some((b) => b.side === c.side && Math.abs(c.x - b.x) < 97 * b.s + 0.38 * c.w && c.y - 0.82 * c.w < b.y && c.y > b.y - 70 * b.s))
  .filter((c) => {
    const [px, py, rx, ry] = POND;
    const nx = Math.min(Math.max(px, c.x - 0.38 * c.w), c.x + 0.38 * c.w), ny = Math.min(Math.max(py, c.y - 0.82 * c.w), c.y);
    return ((nx - px) / (rx + 14)) ** 2 + ((ny - py) / (ry + 10)) ** 2 > 1;
  });

function bushSymbolMarkup(flower: BushFlower): string {
  let blooms = "";
  if (flower === "mali") {
    const petalsPath = bushFlowers.map(([fx, fy, d]) => fivePetalSubpaths(fx, fy, (5.6 * d) / 24, (4.6 * d) / 24)).join("");
    const centersPath = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (2.8 * d) / 24)).join("");
    blooms = `<path class="garden-bloom" d="${petalsPath}" fill="#fffaf0"/><path d="${centersPath}" fill="#f2c65b"/>`;
  } else if (flower === "lanthom") {
    const petalsPath = bushFlowers.map(([fx, fy, d]) => lanthomPetalSubpaths(fx, fy, d / 24)).join("");
    const centersPath = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (3.4 * d) / 24)).join("");
    blooms = `<path class="garden-bloom" d="${petalsPath}" fill="#fff5de"/><path d="${centersPath}" fill="#f6c453"/>`;
  } else if (flower === "orchid") {
    const petalsPath = bushFlowers.map(([fx, fy, d]) => fivePetalSubpaths(fx, fy, (5.6 * d) / 24, (4.5 * d) / 24)).join("");
    const centersA = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (3.2 * d) / 24)).join("");
    const centersB = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (1.4 * d) / 24)).join("");
    blooms = `<path class="garden-bloom" d="${petalsPath}" fill="var(--gw-orchid)"/><path d="${centersA}" fill="#fbd0e4"/><path d="${centersB}" fill="#ffe4a0"/>`;
  } else if (flower === "banburi") {
    const petalsPath = bushFlowers.map(([fx, fy, d]) => fivePetalSubpaths(fx, fy, (5.6 * d) / 24, (5 * d) / 24)).join("");
    const centersA = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (3.4 * d) / 24)).join("");
    const centersB = bushFlowers.map(([fx, fy, d]) => circleSubpath(fx, fy, (1.3 * d) / 24)).join("");
    blooms = `<path class="garden-bloom" d="${petalsPath}" fill="#f8cf35"/><path d="${centersA}" fill="#eea41f"/><path d="${centersB}" fill="#d67f12"/>`;
  } else {
    const petalsPath = bushFlowers.map(([fx, fy, d]) => ixoraSubpaths(fx, fy, d / 24)).join("");
    blooms = `<path class="garden-bloom" d="${petalsPath}" fill="#f2603f"/>`;
  }
  return `<symbol id="garden-bush-${flower}" viewBox="-108 -80 216 84"><path d="${BUSH}" fill="var(--gw-leaf)"/><path d="${BUSH_LIGHT}" fill="var(--gw-leaf-light)" opacity=".5"/>${blooms}</symbol>`;
}

function bushUseMarkup(x: number, y: number, s: number, flower: BushFlower): string {
  return `<use transform="translate(${r(x)} ${r(y)}) scale(${r(s * 100) / 100})" href="#garden-bush-${flower}" x="-108" y="-80" width="216" height="84"/>`;
}

// A few stems with leaves and three flowers, standing on a tuft of grass, baked into compact paths.
function clumpSymbolMarkup(flower: "marigold" | "mali"): string {
  const spots: [number, number][] = [[-14, -38], [0, -48], [14, -36]];
  const ks = 17 / 24;
  const flowers = flower === "marigold"
    ? `<path d="${spots.map(([x, y]) => puffSubpath(x, y, 8.6 * ks, 8.6 * ks, 10)).join("")}" fill="#f39a2b"/>` +
      `<path d="${spots.map(([x, y]) => circleSubpath(x, y, 5.4 * ks)).join("")}" fill="#f9b544"/>` +
      `<path d="${spots.map(([x, y]) => circleSubpath(x, y, 2.2 * ks)).join("")}" fill="#e8801f"/>`
    : `<path d="${spots.map(([x, y]) => fivePetalSubpaths(x, y, 5.6 * ks, 4.6 * ks)).join("")}" fill="#fffaf0"/>` +
      `<path d="${spots.map(([x, y]) => circleSubpath(x, y, 2.8 * ks)).join("")}" fill="#f2c65b"/>`;
  return (
    `<symbol id="garden-clump-${flower}" viewBox="-30 -58 60 60">` +
    `<path d="M0 0Q-4-18-14-36M0 0V-46M0 0Q5-16 14-34" fill="none" stroke="var(--gw-leaf)" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M-1-8Q-14-9-18-20Q-6-21-1-8ZM1-13Q14-14 18-25Q6-26 1-13ZM-1-27Q-11-30-13-39Q-3-38-1-27Z" fill="var(--gw-leaf)"/>` +
    `<path d="M-22 2Q-20-8-14-2Q-12-12-6-2Q-3-14 0-2Q3-14 6-2Q12-12 14-2Q20-8 22 2Z" fill="var(--gw-leaf-light)"/>` +
    flowers +
    `</symbol>`
  );
}

function tuftSymbolMarkup(): string {
  const mk = 12 / 24, bk = 13 / 24, gk = 11 / 24;
  return (
    `<symbol id="garden-tuft" viewBox="-44 -22 88 24">` +
    `<path d="M-42 2Q-40-8-34-2Q-32-14-24-2Q-20-18-14-2Q-10-12-4-2Q0-20 6-2Q10-12 14-2Q20-16 26-2Q32-10 36-2Q40-6 42 2Z" fill="var(--gw-leaf-light)"/>` +
    `<path d="${fivePetalSubpaths(-25, -11, 5.6 * mk, 4.6 * mk)}" fill="#fffaf0"/>` +
    `<path d="${circleSubpath(-25, -11, 2.8 * mk)}" fill="#f2c65b"/>` +
    `<path d="${fivePetalSubpaths(2.5, -14.5, 5.6 * bk, 5 * bk)}" fill="#f8cf35"/>` +
    `<circle cx="2.5" cy="-14.5" r="${r(3.4 * bk)}" fill="#eea41f"/><circle cx="2.5" cy="-14.5" r="${r(1.3 * bk)}" fill="#d67f12"/>` +
    `<path d="${puffSubpath(25.5, -9.5, 8.6 * gk, 8.6 * gk, 10)}" fill="#f39a2b"/>` +
    `<circle cx="25.5" cy="-9.5" r="${r(5.4 * gk)}" fill="#f9b544"/><circle cx="25.5" cy="-9.5" r="${r(2.2 * gk)}" fill="#e8801f"/>` +
    `</symbol>`
  );
}

const mushroomMarkup = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  `<path d="M-7 0Q-8-12-5-19H5Q8-12 7 0Z" fill="var(--gw-hall-trim)"/>` +
  `<path d="M-20-17Q-21-40 0-40Q21-40 20-17Q0-12-20-17Z" fill="#e8584f"/>` +
  `<circle cx="-9" cy="-28" r="3.4" fill="var(--gw-hall-trim)"/><circle cx="6" cy="-33" r="2.6" fill="var(--gw-hall-trim)"/><circle cx="11" cy="-22" r="2.2" fill="var(--gw-hall-trim)"/>` +
  `</g>`;

function townHallMarkup(): string {
  const sideArches = [[0.18, 0.4], [0.6, 0.82]].map(([t0, t1]) =>
    `<g><path d="${sideArch(sideDepth(t0), sideDepth(t1), -8, -52)}" fill="var(--gw-hall-shutter)"/><path d="${sideArch(sideDepth(t0 + 0.03), sideDepth(t1 - 0.03), -114, -142)}" fill="var(--gw-hall-glass)"/></g>`,
  ).join("");
  const frontWindows = [-152, -100, 100, 152].map((cx) =>
    `<g>` +
    `<path d="${arch(cx, -8, 34, -52)}" fill="var(--gw-hall-shutter)"/>` +
    `<path d="M${cx - 8} -8V-62M${cx} -8V-68M${cx + 8} -8V-62" stroke="var(--gw-hall-shutter-light)" stroke-width="2"/>` +
    `<path d="${hood(cx, -52, 21)}" fill="none" stroke="var(--gw-hall-trim)" stroke-width="4"/>` +
    `<path d="M${cx - 24} -150h9v36h-9ZM${cx + 15} -150h9v36h-9Z" fill="var(--gw-hall-shutter)"/>` +
    `<path d="${arch(cx, -114, 28, -142)}" fill="var(--gw-hall-glass)"/>` +
    `<path d="M${cx} -114V-156M${cx - 14} -132H${cx + 14}" stroke="var(--gw-hall-shutter)" stroke-width="2.5"/>` +
    `<rect x="${cx - 18}" y="-117" width="36" height="5" fill="var(--gw-hall-trim)"/>` +
    `<path d="${hood(cx, -142, 18)}" fill="none" stroke="var(--gw-hall-trim)" stroke-width="3.5"/>` +
    `</g>`,
  ).join("");
  const roofLines = [0.22, 0.44, 0.66, 0.86].map((t) => `M${pt(lerp(roofLeft, ridgeLeft, t))}L${pt(lerp(roofRight, ridgeRight, t))}`).join("");
  const climbingBougainvillea = [[-176, -192, 17], [-150, -194, 13], [-164, -172, 14], [-172, -150, 12], [-158, -130, 11], [-168, -110, 10], [-156, -90, 9], [-192, -178, 10]]
    .map(([x, y, s]) => `<g><path d="${puff(x, y, s, s * 0.8, 6)}" fill="var(--gw-leaf)"/><use class="garden-bloom" href="#garden-bougainvillea" x="${x - s * 0.9}" y="${y - s * 0.9}" width="${s * 1.8}" height="${s * 1.8}"/></g>`)
    .join("");
  const finials = [[0, -280, 1], [-70, -224, 0.7], [70, -224, 0.7]]
    .map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-6 0h12l-2-5q6-5 0-13h-8q-6 8 0 13Z" fill="var(--pv-gold)"/>`)
    .join("");
  const balusters = Array.from({ length: 13 }, (_, i) => `<rect x="${r(-41 + i * 6.6)}" y="-132" width="3.4" height="22" rx="1.7" fill="var(--gw-hall-trim)"/>`).join("");
  const pots = [-82, 82].map((x) => {
    const blooms = [[-9, -36], [6, -40], [-2, -26], [11, -28]]
      .map(([fx, fy]) => `<use class="garden-bloom" href="#garden-bougainvillea" x="${fx - 8}" y="${fy - 8}" width="16" height="16"/>`)
      .join("");
    return `<g transform="translate(${x} 12)"><path d="${puff(0, -31, 17, 14, 8)}" fill="var(--gw-leaf)"/>${blooms}<path d="M-12-16h24l-4 16h-16Z" fill="var(--gw-pot)"/><rect x="-14" y="-19" width="28" height="6" rx="3" fill="var(--gw-pot-rim)"/></g>`;
  }).join("");

  return (
    `<g transform="translate(797 490) scale(.45)">` +
    `<ellipse cx="40" cy="6" rx="270" ry="14" fill="var(--gw-shadow)" opacity=".45"/>` +
    `<path d="${face([180, 0, ZF], [180, 0, ZB], [180, -196, ZB], [180, -196, ZF])}" fill="var(--gw-hall-side)"/>` +
    `<path d="${face([180, -8, ZF], [180, -8, ZB], [180, 0, ZB], [180, 0, ZF])}" fill="var(--gw-hall-plinth)"/>` +
    `<path d="${face([180, -100, ZF], [180, -100, ZB], [180, -84, ZB], [180, -84, ZF])}" fill="var(--gw-hall-shutter)"/>` +
    `<path d="${face([180, -196, ZF], [180, -196, ZB], [180, -186, ZB], [180, -186, ZF])}" fill="var(--gw-hall-trim-shade)"/>` +
    sideArches +
    `<g transform="${plane(ZF)}">` +
    `<rect x="-180" y="-196" width="360" height="196" fill="var(--gw-hall-wall)"/>` +
    `<path d="M-180-186h6V-8h-6ZM174-186h6V-8h-6Z" fill="var(--gw-hall-wall-light)"/>` +
    `<rect x="-180" y="-8" width="360" height="8" fill="var(--gw-hall-plinth)"/>` +
    `<rect x="-184" y="-104" width="368" height="7" fill="var(--gw-hall-trim)"/>` +
    `<path d="M-184-97H184L188-86H-188Z" fill="var(--gw-hall-shutter)"/>` +
    frontWindows +
    `<rect x="-188" y="-204" width="376" height="10" fill="var(--gw-hall-trim)"/>` +
    `</g>` +
    `<path d="${face(roofLeft, roofRight, ridgeRight, ridgeLeft)}" fill="var(--gw-hall-roof)"/>` +
    `<path d="${face(roofRight, [196, -196, ZB + 0.005], ridgeRight)}" fill="var(--gw-hall-roof-side)"/>` +
    `<path fill="none" stroke="var(--gw-hall-roof-line)" stroke-width="2.5" d="${roofLines}"/>` +
    `<path fill="none" stroke="var(--gw-hall-trim)" stroke-width="3" stroke-linecap="round" d="M${pt(roofLeft)}L${pt(ridgeLeft)}L${pt(ridgeRight)}L${pt(roofRight)}M${pt(ridgeRight)}L${at(196, -196, ZB + 0.005)}"/>` +
    `<path d="M-158 0Q-150-60-164-110T-172-190" fill="none" stroke="var(--gw-bark)" stroke-width="5" stroke-linecap="round"/>` +
    climbingBougainvillea +
    `<path d="${face([0, -274, 0], [66, -214, 0], [66, -214, 0.03], [0, -274, 0.03])}" fill="var(--gw-hall-roof)"/>` +
    `<path d="${face([58, 0, 0], [58, 0, ZF], [58, -214, ZF], [58, -214, 0])}" fill="var(--gw-hall-side)"/>` +
    `<rect x="-58" y="-214" width="116" height="214" fill="var(--gw-hall-wall)"/>` +
    `<path d="M-58-204h7V-8h-7ZM51-204h7V-8h-7Z" fill="var(--gw-hall-wall-light)"/>` +
    `<rect x="-58" y="-8" width="116" height="8" fill="var(--gw-hall-plinth)"/>` +
    `<path d="${arch(0, 0, 60, -58)}" fill="var(--gw-hall-glass)"/>` +
    `<path d="${hood(0, -58, 36)}" fill="none" stroke="var(--gw-hall-trim)" stroke-width="6"/>` +
    `<path d="M-6-100h12l-2 12h-8Z" fill="var(--gw-hall-trim)"/>` +
    `<rect x="-62" y="-110" width="124" height="7" fill="var(--gw-hall-trim)"/>` +
    `<path d="${arch(0, -112, 44, -150)}" fill="var(--gw-hall-shutter)"/>` +
    `<path d="M-11-112V-166M0-112V-172M11-112V-166M-22-136H22M0-150L-15-165M0-150L15-165" stroke="var(--gw-hall-shutter-light)" stroke-width="2"/>` +
    `<path d="${hood(0, -150, 27)}" fill="none" stroke="var(--gw-hall-trim)" stroke-width="5"/>` +
    `<rect x="-66" y="-224" width="132" height="10" fill="var(--gw-hall-trim)"/>` +
    `<path d="M-66-224L0-274 66-224Z" fill="var(--gw-hall-wall-light)"/>` +
    `<path d="M-72-222L0-278 72-222" fill="none" stroke="var(--gw-hall-trim)" stroke-width="7" stroke-linejoin="round"/>` +
    `<circle cy="-243" r="13" fill="var(--gw-hall-trim)"/><circle cy="-243" r="8" fill="var(--pv-gold)"/><circle cy="-243" r="3" fill="var(--gw-hall-trim)"/>` +
    finials +
    `<path d="${face([46, -136, -0.006], [46, -136, 0], [46, -104, 0], [46, -104, -0.006])}" fill="var(--gw-hall-trim-shade)"/>` +
    `<g transform="${plane(-0.006)}">` +
    `<rect x="-46" y="-110" width="92" height="7" fill="var(--gw-hall-trim)"/>` +
    `<rect x="-44" y="-136" width="88" height="5" rx="2" fill="var(--gw-hall-trim)"/>` +
    balusters +
    `</g>` +
    `<path d="M-44 0H44V5H-44ZM-50 5H50V10H-50ZM-56 10H56V15H-56Z" fill="var(--gw-hall-trim)"/>` +
    `<path d="M-44 4.5H44M-50 9.5H50" stroke="var(--gw-hall-trim-shade)" stroke-width="1.5"/>` +
    pots +
    `</g>`
  );
}

// Precompute the static decorative SVG markup once at module load so none of it is serialized in RSC Flight JSON.
const GARDEN_MURAL_MARKUP = (() => {
  const defs =
    `<defs>` +
    `<linearGradient id="garden-sky" x2="0" y2="1"><stop stop-color="var(--gw-sky)"/><stop offset="1" stop-color="var(--gw-horizon)"/></linearGradient>` +
    `<linearGradient id="garden-ground" x2="0" y2="1"><stop stop-color="var(--gw-meadow-light)"/><stop offset="1" stop-color="var(--gw-meadow)"/></linearGradient>` +
    `<radialGradient id="garden-moon-glow"><stop offset="0%" stop-color="#ffe7af" stop-opacity=".55"/><stop offset="100%" stop-color="#ffe7af" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="garden-lantern-glow"><stop offset="0%" stop-color="#fff4cc" stop-opacity=".75"/><stop offset="45%" stop-color="#ffcf6e" stop-opacity=".32"/><stop offset="100%" stop-color="#ffcf6e" stop-opacity="0"/></radialGradient>` +
    `<symbol id="garden-mali" viewBox="-12 -12 24 24"><path d="${fivePetalSubpaths(0, 0, 5.6, 4.6)}" fill="#fffaf0"/><circle r="2.8" fill="#f2c65b"/></symbol>` +
    `<symbol id="garden-lanthom" viewBox="-12 -12 24 24"><path d="${lanthomPetalSubpaths(0, 0)}" fill="#fff5de"/><circle r="3.4" fill="#f6c453"/></symbol>` +
    `<symbol id="garden-orchid" viewBox="-12 -12 24 24"><path d="${fivePetalSubpaths(0, 0, 5.6, 4.5)}" fill="var(--gw-orchid)"/><circle r="3.2" fill="#fbd0e4"/><circle r="1.4" fill="#ffe4a0"/></symbol>` +
    `<symbol id="garden-banburi" viewBox="-12 -12 24 24"><path d="${fivePetalSubpaths(0, 0, 5.6, 5)}" fill="#f8cf35"/><circle r="3.4" fill="#eea41f"/><circle r="1.3" fill="#d67f12"/></symbol>` +
    `<symbol id="garden-ixora" viewBox="-12 -12 24 24"><path d="${ixoraSubpaths(0, 0)}" fill="#f2603f"/></symbol>` +
    `<symbol id="garden-marigold" viewBox="-12 -12 24 24"><path d="${puff(0, 0, 8.6, 8.6, 10)}" fill="#f39a2b"/><circle r="5.4" fill="#f9b544"/><circle r="2.2" fill="#e8801f"/></symbol>` +
    `<symbol id="garden-raintree" viewBox="-12 -12 24 24"><path d="${puff(0, 0, 8.4, 8.4, 8)}" fill="#f39ab9"/><circle r="3.6" fill="#ffe1ea"/></symbol>` +
    tuftSymbolMarkup() +
    clumpSymbolMarkup("marigold") +
    clumpSymbolMarkup("mali") +
    (["mali", "orchid", "lanthom", "banburi", "ixora"] as BushFlower[]).map(bushSymbolMarkup).join("") +
    `<symbol id="garden-bougainvillea" viewBox="-12 -12 24 24">` +
    [0, 120, 240].map((turn) => `<path transform="rotate(${turn})" d="M0 0C-7-1-9-8-4-10C-1-11 0-9 0-8C0-9 1-11 4-10C9-8 7-1 0 0Z" fill="#d9409b"/>`).join("") +
    `<circle r="1.8" fill="#fff4e4"/></symbol>` +
    `<symbol id="garden-pea" viewBox="-12 -12 24 24"><path d="M0 10C-9 7-11-3-6-8C-3-11 3-11 6-8C11-3 9 7 0 10Z" fill="#3f5fd8"/><path d="M0 7C-3 4-3-1 0-4C3-1 3 4 0 7Z" fill="#f4f0ff"/><path d="M0 5C-1 3-1 1 0 0C1 1 1 3 0 5Z" fill="#f6cf5a"/></symbol>` +
    `<symbol id="garden-lotus" viewBox="-24 -22 48 30"><ellipse transform="rotate(-38 -10 -4)" cx="-10" cy="-4" rx="6.5" ry="11" fill="#f5a9c5"/><ellipse transform="rotate(38 10 -4)" cx="10" cy="-4" rx="6.5" ry="11" fill="#f5a9c5"/><ellipse cy="-9" rx="6.5" ry="12" fill="#f5a9c5"/><ellipse transform="rotate(-18 -5 0)" cx="-5" rx="5.5" ry="8.5" fill="#ffd2df"/><ellipse transform="rotate(18 5 0)" cx="5" rx="5.5" ry="8.5" fill="#ffd2df"/><ellipse cy="1" rx="5" ry="7.5" fill="#ffe6ee"/></symbol>` +
    `<symbol id="garden-cloud" viewBox="0 0 200 70"><path d="M14 66Q0 66 2 54Q4 42 20 42Q20 22 42 20Q52 2 76 6Q94-4 112 10Q134 4 144 22Q166 18 172 36Q196 36 198 54Q198 66 184 66Z" fill="var(--gw-cloud)"/></symbol>` +
    `<symbol id="garden-star" viewBox="-10 -10 20 20"><path d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10Z" fill="currentColor"/></symbol>` +
    `</defs>`;

  const starUses: string[] = [];
  const starDotsDim: string[] = [];
  const starDotsBright: string[] = [];
  for (let i = 0; i < 70; i++) {
    const x = (137 * i + 83) % 1597, y = 14 + (43 * i + 71) % 420;
    if (i % 5 === 0) starUses.push(`<use href="#garden-star" x="${x}" y="${y}" width="12" height="12"/>`);
    else if (i % 3) starDotsDim.push(circleSubpath(x, y, 1.3));
    else starDotsBright.push(circleSubpath(x, y, 2));
  }

  const ellipsePath = (cx: number, cy: number, rx: number, ry: number) =>
    `M${r(cx - rx)} ${r(cy)}a${r(rx)} ${r(ry)} 0 1 0 ${r(rx * 2)} 0a${r(rx)} ${r(ry)} 0 1 0 ${r(-rx * 2)} 0Z`;
  const farTreesOdd: string[] = [];
  const farTreesEven: string[] = [];
  for (let i = 0; i < 42; i++) {
    const p = ellipsePath(i * 39 + 8, 466 - (i % 3) * 3, 15 + (i % 4) * 3, 20 + (i * 7) % 13);
    if (i % 2) farTreesOdd.push(p);
    else farTreesEven.push(p);
  }

  const smallTrees = [[682, 1], [946, -1]].map(([x, flip]) =>
    `<g><rect x="${x - 2.5}" y="450" width="5" height="36" rx="2" fill="var(--gw-bark)"/><path d="${puff(x, 444, 21, 23, 8)}" fill="var(--gw-leaf)"/><path d="${puff(x - 6 * flip, 437, 10, 10, 6)}" fill="var(--gw-leaf-light)" opacity=".7"/></g>`,
  ).join("");

  const pathJoints = joints.map((y, i) => {
    const next = joints[i + 1] ?? HZ + 20;
    const cuts = i % 2 ? [0] : [-0.34, 0.34];
    return `<path stroke="var(--gw-stone-line)" stroke-width="${r(3.4 * depth(y) + 0.3)}" fill="none" stroke-linecap="round" d="M${r(edge(y, -1))} ${r(y)}H${r(edge(y, 1))}${cuts.map((f) => `M${r(edge(y, f))} ${r(y)}L${r(edge(next, f))} ${r(next)}`).join("")}"/>`;
  }).join("");

  const pathClumps = clumps.map(({ x, y, w, flower }) =>
    `<use class="garden-bloom" href="#garden-clump-${flower}" x="${r(x - w / 2)}" y="${r(y - (w * 58) / 60)}" width="${r(w)}" height="${r(w)}"/>`,
  ).join("");

  const frangipaniCrowns = [[-40, -124, 34], [6, -150, 38], [46, -126, 34], [-14, -142, 28], [28, -146, 28]]
    .map(([x, y, s]) => `<path d="${puff(x, y, s, s * 0.8, 8)}" fill="var(--gw-leaf)"/>`).join("");
  const frangipaniBlooms = [[-54, -128], [-32, -140], [-36, -112], [-6, -166], [12, -150], [24, -168], [40, -136], [58, -122], [46, -152], [-18, -148], [-4, -134]]
    .map(([x, y]) => `<use class="garden-bloom" href="#garden-lanthom" x="${x - 11}" y="${y - 11}" width="22" height="22"/>`).join("");

  const showerCrowns = [[-70, -190, 66, 48], [10, -222, 78, 54], [80, -186, 62, 46], [0, -165, 72, 46]]
    .map(([x, y, rx, ry]) => `<path d="${puff(x, y, rx, ry, 10)}" fill="var(--gw-shower-tree)"/>`).join("");
  const showerA: string[] = [];
  const showerB: string[] = [];
  for (let i = 0; i < 13; i++) {
    const x = -108 + i * 18, y = -150 + (i * 23) % 30;
    for (let j = 0; j < 4; j++) {
      const sub = circleSubpath(x + (j % 2) * 3, y + j * 10, 6 - j * 0.9);
      if (j % 2) showerA.push(sub);
      else showerB.push(sub);
    }
  }

  const fencePosts = [1190, 1250, 1310, 1370, 1430, 1490, 1550].map((x) =>
    `<g><rect x="${x - 5}" y="630" width="10" height="74" rx="5" fill="var(--gw-bark)"/><path d="M${x - 5} 660h10M${x - 5} 686h10" stroke="var(--gw-wood-light)" stroke-width="2" opacity=".7"/></g>`,
  ).join("");
  const fenceVines = Array.from({ length: 22 }, (_, i) => {
    const x = 1188 + i * 19, y = 646 + ((i * 7) % 4) * 9;
    return `<g><path d="${puff(x, y, 8, 6, 5)}" fill="var(--gw-leaf)"/>${i % 2 === 0 ? `<use class="garden-bloom" href="#garden-pea" x="${x - 2}" y="${y - 15}" width="17" height="17"/>` : ""}</g>`;
  }).join("");

  const nightLanterns = lanterns.map(([x, y, s, color], i) =>
    `<g transform="translate(${x} ${y}) scale(${r(s / 24)})">` +
    `<g class="garden-lantern" style="--drift:${i % 2 ? 19 : -21}px;--duration:${12 + (i % 5) * 2}s;--delay:${-i * 3}s">` +
    `<circle cy="-1" r="22" fill="url(#garden-lantern-glow)"/><circle cy="-1" r="15" fill="${color}" opacity=".22"/>` +
    `<path d="M-10-12Q0-17 10-12L8 10Q0 14-8 10Z" fill="${color}"/>` +
    `<path d="M-8 10Q0 14 8 10L6-2Q0 1-6-2Z" fill="#fff6c9" opacity=".75"/>` +
    `<ellipse cy="10" rx="7.8" ry="2.5" fill="#ae704b"/>` +
    `</g></g>`,
  ).join("");

  const rainTreeCrowns = [[40, 120, 150], [200, 50, 160], [370, 120, 140], [100, 280, 130], [300, 270, 125], [480, 230, 92], [-10, 300, 110]]
    .map(([x, y, s], i) =>
      `<g><path d="${puff(x, y, s, s, Math.round(s / 13))}" fill="${i % 3 ? "var(--gw-leaf)" : "var(--gw-far-tree)"}"/><path d="${puff(x - s * 0.28, y - s * 0.3, s * 0.42, s * 0.42, 7)}" fill="var(--gw-leaf-light)" opacity=".5"/></g>`,
    ).join("");
  const rainTreeBlooms = [[60, 210], [150, 160], [255, 120], [340, 205], [430, 175], [120, 330], [235, 300], [350, 300], [20, 290], [470, 255], [200, 230], [90, 90], [300, 60], [410, 95], [-20, 200]]
    .map(([x, y]) => `<use class="garden-bloom" href="#garden-raintree" x="${x - 12}" y="${y - 12}" width="24" height="24"/>`).join("");

  const lilyPads = [[1120, 800, 46], [1190, 836, 40], [1290, 770, 36], [1380, 830, 50], [1460, 790, 42], [1230, 760, 30]]
    .map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s / 40})" d="M0 0L30-6A40 13 0 1 1 30 6Z" fill="var(--gw-leaf-light)"/>`).join("");
  const lotuses = [[1150, 784, 64], [1312, 750, 56], [1400, 806, 70], [1232, 822, 54]]
    .map(([x, y, s]) => `<use class="garden-bloom" href="#garden-lotus" x="${x - s / 2}" y="${y - s * 0.6}" width="${s}" height="${s * 0.62}"/>`).join("");

  return [
    defs,
    `<rect width="1600" height="900" fill="url(#garden-sky)"/>`,
    `<g class="garden-day"><circle cx="1230" cy="160" r="86" fill="#ffe9b0" opacity=".55"/><circle cx="1230" cy="160" r="54" fill="#ffd56e"/></g>`,
    `<g class="garden-night" color="#ffe7af"><circle cx="1220" cy="158" r="88" fill="url(#garden-moon-glow)"/><path d="M1240 104a58 58 0 1 1-48 92 52 52 0 0 0 48-92Z" fill="currentColor" class="garden-moon"/>${starUses.join("")}<path d="${starDotsDim.join("")}" fill="currentColor" opacity=".55"/><path d="${starDotsBright.join("")}" fill="currentColor" opacity=".85"/></g>`,
    `<g opacity=".92"><use href="#garden-cloud" x="170" y="96" width="300" height="105"/><use href="#garden-cloud" x="900" y="70" width="240" height="84"/><use href="#garden-cloud" x="520" y="236" width="150" height="52"/><use href="#garden-cloud" x="1320" y="292" width="170" height="60"/></g>`,
    `<path d="M0 420Q200 360 420 400T820 392Q1050 350 1260 395T1600 380V480H0Z" fill="var(--gw-hill)"/>`,
    `<path d="M0 455Q180 420 380 445T760 452Q960 425 1180 450T1600 440V490H0Z" fill="var(--gw-hill-near)"/>`,
    `<path d="${farTreesOdd.join("")}" fill="var(--gw-leaf)"/><path d="${farTreesEven.join("")}" fill="var(--gw-far-tree)"/>`,
    `<path d="M0 474Q400 462 800 470T1600 468V900H0Z" fill="url(#garden-ground)"/>`,
    smallTrees,
    `<path d="${outline(1.12)}" fill="var(--gw-stone-light)"/><path d="${outline(1)}" fill="var(--gw-stone)"/>`,
    pathJoints,
    pathClumps,
    townHallMarkup(),
    `<g transform="translate(520 562) scale(.62)"><path fill="var(--gw-bark)" d="M-9 0C-7-30-8-50-10-64C-20-80-34-96-44-112L-34-118C-26-102-14-88-4-76C-2-96 0-116 2-136L12-136C10-116 8-96 8-78C18-90 30-104 40-118L48-112C38-96 22-78 10-62C8-44 8-24 10 0Z"/>${frangipaniCrowns}<path d="${puff(-8, -164, 22, 12, 6)}" fill="var(--gw-leaf-light)" opacity=".55"/>${frangipaniBlooms}<use href="#garden-tuft" x="-66" y="-33" width="132" height="36"/></g>`,
    `<g transform="translate(1120 612) scale(.78)"><path fill="var(--gw-bark)" d="M-12 0C-8-50-10-100-14-130C-30-150-50-165-66-180L-58-190C-40-176-22-164-6-150C-4-170-2-190 0-206L12-206C10-188 10-168 8-152C26-166 46-178 66-190L72-180C54-166 34-150 18-132C12-100 10-50 14 0Z"/>${showerCrowns}<path d="${puff(-20, -236, 38, 18, 7)}" fill="var(--gw-leaf-light)" opacity=".45"/><path class="garden-bloom" d="${showerA.join("")}" fill="#f9dc7a"/><path class="garden-bloom" d="${showerB.join("")}" fill="#f6cd57"/><use href="#garden-tuft" x="-62" y="-31" width="124" height="34"/></g>`,
    bushUseMarkup(1290, 572, 0.55, "ixora"),
    bushUseMarkup(1480, 592, 0.75, "banburi"),
    bushUseMarkup(390, 655, 0.7, "banburi"),
    bushUseMarkup(66, 770, 0.9, "ixora"),
    `<g transform="translate(470 694) scale(.55)"><ellipse rx="44" ry="7" fill="var(--gw-shadow)" opacity=".3"/><path d="M26-22L62-56" stroke="var(--gw-can)" stroke-width="9" stroke-linecap="round"/><ellipse transform="rotate(-45 66 -60)" cx="66" cy="-60" rx="10" ry="6" fill="var(--gw-can-dark)"/><path d="M-24-50Q-24-82 2-82Q28-82 24-50" fill="none" stroke="var(--gw-can-dark)" stroke-width="7" stroke-linecap="round"/><rect x="-34" y="-54" width="64" height="54" rx="12" fill="var(--gw-can)"/><rect x="-34" y="-38" width="64" height="9" fill="var(--gw-can-light)"/><ellipse cx="-2" cy="-54" rx="26" ry="5" fill="var(--gw-can-dark)"/></g>`,
    beds.map(({ x, y, s, flower }) => bushUseMarkup(x, y, s, flower)).join(""),
    `<path d="M1180 652H1600M1180 678H1600" stroke="var(--gw-wood-light)" stroke-width="7" stroke-linecap="round"/>`,
    fencePosts,
    fenceVines,
    `<g class="garden-night">${nightLanterns}</g>`,
    `<path fill="var(--gw-bark)" d="M140 900C170 800 180 660 166 540C140 470 100 420 62 386L74 372C112 404 156 446 186 474C190 420 196 360 200 300L222 302C218 360 214 420 214 462C260 420 310 380 356 342L364 356C318 392 262 440 240 520C246 660 262 800 330 900Z"/>`,
    rainTreeCrowns,
    rainTreeBlooms,
    `<g transform="translate(204 606)"><rect x="-18" y="-34" width="36" height="34" rx="3" fill="var(--gw-wood-light)"/><path d="M-25-30L0-53 25-30Q0-26-25-30Z" fill="var(--gw-hall-wall)"/><circle cy="-18" r="6.5" fill="var(--gw-hole)"/><path d="M-8-5H8" stroke="var(--gw-bark)" stroke-width="3" stroke-linecap="round"/></g>`,
    mushroomMarkup(112, 888, 1.3),
    mushroomMarkup(84, 897, 0.9),
    mushroomMarkup(44, 874, 0.8),
    `<ellipse cx="${POND[0]}" cy="${POND[1]}" rx="${POND[2]}" ry="${POND[3]}" fill="var(--gw-pond-rim)"/>`,
    `<ellipse cx="1300" cy="806" rx="250" ry="68" fill="var(--gw-water)"/>`,
    `<ellipse cx="1260" cy="790" rx="150" ry="30" fill="var(--gw-water-light)" opacity=".35"/>`,
    lilyPads,
    lotuses,
  ].join("");
})();

export default function GardenMural() {
  return (
    <svg
      className="garden-mural"
      viewBox="0 0 1600 900"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: GARDEN_MURAL_MARKUP }}
    />
  );
}
