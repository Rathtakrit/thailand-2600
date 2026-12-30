import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPrismsGeometry,
  fitDistance,
  FOV_RAD,
  invertMat4,
  lookAtMat4,
  multiplyMat4,
  parseCssColor,
  perspectiveMat4,
  pickProvince,
  provinceCoords,
  screenRay,
  sphericalToEye,
} from "../lib/map3d-math.ts";
import { PROVINCES } from "../lib/provinces.ts";

test("buildPrismsGeometry generates valid non-NaN vertices and indices for all 77 provinces", () => {
  const { xs, zs } = provinceCoords();
  const { verts, indices } = buildPrismsGeometry(xs, zs);
  assert.equal(verts.length, PROVINCES.length * 19 * 7);
  assert.equal(indices.length, PROVINCES.length * 54);
  for (let i = 0; i < verts.length; i++) assert.ok(Number.isFinite(verts[i]));
  const maxVert = PROVINCES.length * 19 - 1;
  for (let i = 0; i < indices.length; i++) assert.ok(indices[i] <= maxVert);
});

test("invertMat4 inverts a perspective * lookAt matrix accurately", () => {
  const eye = sphericalToEye(fitDistance(0.8), Math.PI * 0.23, -0.3);
  const mvp = multiplyMat4(perspectiveMat4(FOV_RAD, 0.8, 0.1, 200), lookAtMat4(eye));
  const inv = invertMat4(mvp);
  assert.ok(inv);
  const id = multiplyMat4(mvp, inv);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const expected = r === c ? 1 : 0;
      assert.ok(Math.abs(id[c * 4 + r] - expected) < 1e-4);
    }
  }
});

test("pickProvince hits Bangkok when aiming straight at its top center and misses empty sky", () => {
  const { xs, zs } = provinceCoords();
  const heights = new Float32Array(PROVINCES.length).fill(0.5);
  const bkkIndex = PROVINCES.findIndex((p) => p.region === "bkk");
  assert.ok(bkkIndex >= 0);

  const eye = sphericalToEye(fitDistance(0.8), Math.PI * 0.23, -0.3);
  const mvp = multiplyMat4(perspectiveMat4(FOV_RAD, 0.8, 0.1, 200), lookAtMat4(eye));
  const inv = invertMat4(mvp)!;

  const bx = xs[bkkIndex], by = heights[bkkIndex], bz = zs[bkkIndex];
  const cx = mvp[0] * bx + mvp[4] * by + mvp[8] * bz + mvp[12];
  const cy = mvp[1] * bx + mvp[5] * by + mvp[9] * bz + mvp[13];
  const cw = mvp[3] * bx + mvp[7] * by + mvp[11] * bz + mvp[15];
  const ray = screenRay(inv, cx / cw, cy / cw);
  assert.equal(pickProvince(ray.origin, ray.dir, xs, zs, heights), bkkIndex);

  const miss = screenRay(inv, -0.99, 0.99);
  assert.equal(pickProvince(miss.origin, miss.dir, xs, zs, heights), null);
});

test("parseCssColor parses hex and rgb colors", () => {
  assert.deepEqual(parseCssColor("#ff8000").map((n) => Math.round(n * 255)), [255, 128, 0]);
  assert.deepEqual(parseCssColor("#f80").map((n) => Math.round(n * 255)), [255, 136, 0]);
  assert.deepEqual(parseCssColor("rgb(10, 20, 30)").map((n) => Math.round(n * 255)), [10, 20, 30]);
});
