import { GRID, PROVINCES } from "./provinces.ts";

export const HEX_R = 0.58;
export const TILE_R = HEX_R * 0.94;
export const STEP_X = Math.sqrt(3) * HEX_R;
export const STEP_Z = 1.5 * HEX_R;
export const SPAN_X = (GRID.cols - 0.5) * STEP_X;
export const SPAN_Z = (GRID.rows - 1) * STEP_Z;
export const MAP_REACH = Math.hypot(SPAN_X, SPAN_Z) / 2 + 0.8;
export const TARGET: readonly [number, number, number] = [0, 0.6, 0];
export const FOV_RAD = (30 * Math.PI) / 180;
export const MIN_POLAR = Math.PI * 0.1;
export const MAX_POLAR = Math.PI * 0.4;

const SQRT3_2 = Math.sqrt(3) / 2;

export type Vec3 = [number, number, number];
export type Mat4 = Float32Array<ArrayBuffer>;

export function provinceCoords() {
  const xs = new Float32Array(PROVINCES.length);
  const zs = new Float32Array(PROVINCES.length);
  for (let i = 0; i < PROVINCES.length; i++) {
    const p = PROVINCES[i];
    xs[i] = (p.col + (p.row % 2) * 0.5) * STEP_X - SPAN_X / 2;
    zs[i] = p.row * STEP_Z - SPAN_Z / 2;
  }
  return { xs, zs };
}

export function fitDistance(aspect: number): number {
  const vertical = FOV_RAD / 2;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return (MAP_REACH * 0.8) / Math.sin(Math.min(vertical, horizontal));
}

export function sphericalToEye(radius: number, phi: number, theta: number, target = TARGET): Vec3 {
  const sinPhi = Math.sin(phi);
  return [
    target[0] + radius * sinPhi * Math.sin(theta),
    target[1] + radius * Math.cos(phi),
    target[2] + radius * sinPhi * Math.cos(theta),
  ];
}

export function perspectiveMat4(fovRad: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

export function lookAtMat4(eye: Vec3, target = TARGET): Mat4 {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  const zLen = Math.hypot(zx, zy, zz) || 1;
  zx /= zLen; zy /= zLen; zz /= zLen;

  let xx = zz, xz = -zx;
  const xLen = Math.hypot(xx, xz) || 1;
  xx /= xLen; xz /= xLen;

  const yx = zy * xz;
  const yy = zz * xx - zx * xz;
  const yz = -zy * xx;

  return new Float32Array([
    xx, yx, zx, 0,
    0, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

export function multiplyMat4(a: Float32Array, b: Float32Array): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function invertMat4(m: Float32Array): Mat4 | null {
  const [m00, m01, m02, m03, m10, m11, m12, m13, m20, m21, m22, m23, m30, m31, m32, m33] = m;
  const b00 = m00 * m11 - m01 * m10, b01 = m00 * m12 - m02 * m10, b02 = m00 * m13 - m03 * m10;
  const b03 = m01 * m12 - m02 * m11, b04 = m01 * m13 - m03 * m11, b05 = m02 * m13 - m03 * m12;
  const b06 = m20 * m31 - m21 * m30, b07 = m20 * m32 - m22 * m30, b08 = m20 * m33 - m23 * m30;
  const b09 = m21 * m32 - m22 * m31, b10 = m21 * m33 - m23 * m31, b11 = m22 * m33 - m23 * m32;
  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return null;
  const inv = 1 / det;
  return new Float32Array([
    (m11 * b11 - m12 * b10 + m13 * b09) * inv,
    (m02 * b10 - m01 * b11 - m03 * b09) * inv,
    (m31 * b05 - m32 * b04 + m33 * b03) * inv,
    (m22 * b04 - m21 * b05 - m23 * b03) * inv,
    (m12 * b08 - m10 * b11 - m13 * b07) * inv,
    (m00 * b11 - m02 * b08 + m03 * b07) * inv,
    (m32 * b02 - m30 * b05 - m33 * b01) * inv,
    (m20 * b05 - m22 * b02 + m23 * b01) * inv,
    (m10 * b10 - m11 * b08 + m13 * b06) * inv,
    (m01 * b08 - m00 * b10 - m03 * b06) * inv,
    (m30 * b04 - m31 * b02 + m33 * b00) * inv,
    (m21 * b02 - m20 * b04 - m23 * b00) * inv,
    (m11 * b07 - m10 * b09 - m12 * b06) * inv,
    (m00 * b09 - m01 * b07 + m02 * b06) * inv,
    (m31 * b01 - m30 * b03 - m32 * b00) * inv,
    (m20 * b03 - m21 * b01 + m22 * b00) * inv,
  ]);
}

function unprojectPoint(invMvp: Float32Array, nx: number, ny: number, nz: number): Vec3 {
  const x = invMvp[0] * nx + invMvp[4] * ny + invMvp[8] * nz + invMvp[12];
  const y = invMvp[1] * nx + invMvp[5] * ny + invMvp[9] * nz + invMvp[13];
  const z = invMvp[2] * nx + invMvp[6] * ny + invMvp[10] * nz + invMvp[14];
  const w = invMvp[3] * nx + invMvp[7] * ny + invMvp[11] * nz + invMvp[15] || 1;
  return [x / w, y / w, z / w];
}

export function screenRay(invMvp: Float32Array, ndcX: number, ndcY: number): { origin: Vec3; dir: Vec3 } {
  const near = unprojectPoint(invMvp, ndcX, ndcY, -1);
  const far = unprojectPoint(invMvp, ndcX, ndcY, 1);
  let dx = far[0] - near[0], dy = far[1] - near[1], dz = far[2] - near[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len; dy /= len; dz /= len;
  return { origin: near, dir: [dx, dy, dz] };
}

function slab(o: number, d: number, lo: number, hi: number): [number, number] | null {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi ? [-Infinity, Infinity] : null;
  let t0 = (lo - o) / d;
  let t1 = (hi - o) / d;
  if (t0 > t1) { const tmp = t0; t0 = t1; t1 = tmp; }
  return [t0, t1];
}

export function pickProvince(
  origin: Vec3,
  dir: Vec3,
  xs: Float32Array,
  zs: Float32Array,
  heights: Float32Array,
  radius = TILE_R,
): number | null {
  const apothem = radius * SQRT3_2;
  let best = -1;
  let bestT = Infinity;

  for (let i = 0; i < xs.length; i++) {
    const sy = slab(origin[1], dir[1], 0, heights[i]);
    if (!sy) continue;
    let tMin = sy[0], tMax = sy[1];
    if (tMax < 0 || tMin >= bestT) continue;

    const ox = origin[0] - xs[i];
    const oz = origin[2] - zs[i];

    const s0 = slab(ox, dir[0], -apothem, apothem);
    if (!s0) continue;
    if (s0[0] > tMin) tMin = s0[0];
    if (s0[1] < tMax) tMax = s0[1];
    if (tMin > tMax || tMax < 0 || tMin >= bestT) continue;

    const s1 = slab(0.5 * ox + SQRT3_2 * oz, 0.5 * dir[0] + SQRT3_2 * dir[2], -apothem, apothem);
    if (!s1) continue;
    if (s1[0] > tMin) tMin = s1[0];
    if (s1[1] < tMax) tMax = s1[1];
    if (tMin > tMax || tMax < 0 || tMin >= bestT) continue;

    const s2 = slab(0.5 * ox - SQRT3_2 * oz, 0.5 * dir[0] - SQRT3_2 * dir[2], -apothem, apothem);
    if (!s2) continue;
    if (s2[0] > tMin) tMin = s2[0];
    if (s2[1] < tMax) tMax = s2[1];
    if (tMin > tMax || tMax < 0 || tMin >= bestT) continue;

    const hitT = tMin >= 0 ? tMin : tMax;
    if (hitT < bestT) {
      bestT = hitT;
      best = i;
    }
  }
  return best >= 0 ? best : null;
}

export function parseCssColor(raw: string): [number, number, number] {
  const s = raw.trim();
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      return [parseInt(hex[0] + hex[0], 16) / 255, parseInt(hex[1] + hex[1], 16) / 255, parseInt(hex[2] + hex[2], 16) / 255];
    }
    if (hex.length >= 6) {
      return [parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
  return [0.8, 0.8, 0.8];
}

export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function buildPrismsGeometry(xs: Float32Array, zs: Float32Array, radius = TILE_R) {
  const count = xs.length;
  const verts = new Float32Array(count * 19 * 7);
  const indices = new Uint16Array(count * 54);
  const cosA = new Float32Array(6);
  const sinA = new Float32Array(6);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    sinA[k] = Math.sin(a);
    cosA[k] = Math.cos(a);
  }

  let vOff = 0;
  let iOff = 0;
  const pushV = (x: number, y: number, z: number, nx: number, ny: number, nz: number, idx: number) => {
    verts[vOff++] = x;
    verts[vOff++] = y;
    verts[vOff++] = z;
    verts[vOff++] = nx;
    verts[vOff++] = ny;
    verts[vOff++] = nz;
    verts[vOff++] = idx;
  };

  for (let i = 0; i < count; i++) {
    const cx = xs[i], cz = zs[i];
    const baseV = i * 19;
    pushV(cx, 1, cz, 0, 1, 0, i);
    for (let k = 0; k < 6; k++) {
      pushV(cx + radius * sinA[k], 1, cz + radius * cosA[k], 0, 1, 0, i);
    }
    for (let k = 0; k < 6; k++) {
      indices[iOff++] = baseV;
      indices[iOff++] = baseV + 1 + k;
      indices[iOff++] = baseV + 1 + ((k + 1) % 6);
    }
    for (let k = 0; k < 6; k++) {
      pushV(cx + radius * sinA[k], 0, cz + radius * cosA[k], sinA[k], 0, cosA[k], i);
    }
    for (let k = 0; k < 6; k++) {
      pushV(cx + radius * sinA[k], 1, cz + radius * cosA[k], sinA[k], 0, cosA[k], i);
    }
    for (let k = 0; k < 6; k++) {
      const next = (k + 1) % 6;
      const b0 = baseV + 7 + k;
      const b1 = baseV + 7 + next;
      const t0 = baseV + 13 + k;
      const t1 = baseV + 13 + next;
      indices[iOff++] = b0;
      indices[iOff++] = b1;
      indices[iOff++] = t1;
      indices[iOff++] = b0;
      indices[iOff++] = t1;
      indices[iOff++] = t0;
    }
  }
  return { verts, indices };
}
