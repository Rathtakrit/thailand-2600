"use client";

import { useEffect, useRef } from "react";
import {
  buildPrismsGeometry,
  fitDistance,
  FOV_RAD,
  invertMat4,
  lookAtMat4,
  MAX_POLAR,
  MIN_POLAR,
  multiplyMat4,
  parseCssColor,
  perspectiveMat4,
  pickProvince,
  provinceCoords,
  screenRay,
  sphericalToEye,
  srgbToLinear,
  type Mat4,
} from "@/lib/map3d-math";
import { PROVINCES, type Province } from "@/lib/provinces";

type Apply = (counts: Record<string, number>, picked: number | null) => void;

const PASSIVE_FRAME_MS = 66;
const AUTO_ROTATE_MS = 5000;
const AUTO_ROTATE_RAD_PER_SEC = (2 * Math.PI * 0.6) / 60;
const DAMPING = 0.08;

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute float aIdx;
uniform mat4 uMvp;
uniform vec4 uColorH[${PROVINCES.length}];
uniform float uPicked;
varying vec3 vNorm;
varying vec3 vColor;
varying float vPicked;
void main() {
  int i = int(aIdx + 0.5);
  vec4 ch = uColorH[i];
  vec3 p = vec3(aPos.x, aPos.y * ch.w, aPos.z);
  gl_Position = uMvp * vec4(p, 1.0);
  vNorm = aNorm;
  vColor = ch.rgb;
  vPicked = abs(aIdx - uPicked) < 0.25 ? 1.0 : 0.0;
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec3 vNorm;
varying vec3 vColor;
varying float vPicked;
const float INV_PI = 0.318309886;
const vec3 SUN_DIR = vec3(-0.38411064, 0.76822128, 0.51214752);
const vec3 SKY = vec3(1.5, 1.5, 1.5);
const vec3 GROUND = vec3(0.3917, 0.2903, 0.2202);
vec3 linearToSrgb(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}
void main() {
  vec3 n = normalize(vNorm);
  vec3 hemi = mix(GROUND, SKY, 0.5 * n.y + 0.5);
  float ndl = max(dot(n, SUN_DIR), 0.0);
  vec3 direct = vec3(1.6 * ndl);
  vec3 col = vColor * (hemi + direct) * INV_PI + vColor * (0.45 * vPicked);
  gl_FragColor = vec4(clamp(linearToSrgb(col), 0.0, 1.0), 1.0);
}
`;

function compileProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export default function Map3DCanvas({
  counts,
  picked,
  onPick,
  onReady,
}: {
  counts: Record<string, number>;
  picked: number | null;
  onPick: (pick: { index: number; province: Province } | null) => void;
  onReady: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef<Apply | null>(null);
  const latest = useRef({ counts, picked });
  const callbacks = useRef({ onPick, onReady });

  useEffect(() => {
    callbacks.current = { onPick, onReady };
  }, [onPick, onReady]);

  useEffect(() => {
    latest.current = { counts, picked };
    live.current?.(counts, picked);
  }, [counts, picked]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const canvas = document.createElement("canvas");
    canvas.style.pointerEvents = "auto";
    canvas.style.touchAction = "pan-y";
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" });
    if (!gl) return;

    const prog = compileProgram(gl);
    if (!prog) return;
    host.appendChild(canvas);

    const { xs, zs } = provinceCoords();
    const { verts, indices } = buildPrismsGeometry(xs, zs);
    const vbo = gl.createBuffer();
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.useProgram(prog);
    const stride = 7 * 4;
    const locPos = gl.getAttribLocation(prog, "aPos");
    const locNorm = gl.getAttribLocation(prog, "aNorm");
    const locIdx = gl.getAttribLocation(prog, "aIdx");
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(locNorm);
    gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(locIdx);
    gl.vertexAttribPointer(locIdx, 1, gl.FLOAT, false, stride, 24);

    const uMvp = gl.getUniformLocation(prog, "uMvp");
    const uColorH = gl.getUniformLocation(prog, "uColorH");
    const uPicked = gl.getUniformLocation(prog, "uPicked");

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);

    const heights = new Float32Array(PROVINCES.length).fill(0.35);
    const targets = new Float32Array(PROVINCES.length).fill(0.35);
    const colorH = new Float32Array(PROVINCES.length * 4);
    let activePick: number | null = null;

    let phi = Math.PI * 0.23;
    let theta = -0.3;
    let dPhi = 0;
    let dTheta = 0;
    let radius = 10;
    let aspect = 1;
    let mvp: Mat4 = new Float32Array(16);

    let autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let autoRotateUntil = autoRotate ? performance.now() + AUTO_ROTATE_MS : 0;
    let visible = false;
    let frame = 0;
    let dragging = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let downAt: [number, number] | null = null;
    let lastRender = 0;
    let uniformDirty = true;

    const render = () => {
      const eye = sphericalToEye(radius, phi, theta);
      mvp = multiplyMat4(perspectiveMat4(FOV_RAD, aspect, 0.1, 200), lookAtMat4(eye));
      if (uniformDirty) {
        for (let i = 0; i < PROVINCES.length; i++) colorH[i * 4 + 3] = heights[i];
        gl.uniform4fv(uColorH, colorH);
        gl.uniform1f(uPicked, activePick ?? -1);
        uniformDirty = false;
      }
      gl.uniformMatrix4fv(uMvp, false, mvp);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };

    const tick = (now = performance.now()) => {
      frame = 0;
      if (!visible || document.hidden) return;
      if (autoRotate && now >= autoRotateUntil) autoRotate = false;

      let hasHeightDiff = false;
      for (let i = 0; i < PROVINCES.length; i++) {
        if (targets[i] !== heights[i]) { hasHeightDiff = true; break; }
      }
      const passiveOnly = autoRotate && !dragging && !hasHeightDiff && !uniformDirty && Math.abs(dTheta) < 1e-5 && Math.abs(dPhi) < 1e-5;
      if (passiveOnly && lastRender && now - lastRender < PASSIVE_FRAME_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }

      const dt = lastRender ? Math.min(0.1, (now - lastRender) / 1000) : 1 / 60;
      lastRender = now;

      let animating = false;
      if (autoRotate && !dragging) {
        theta -= AUTO_ROTATE_RAD_PER_SEC * dt;
        animating = true;
      }
      if (Math.abs(dTheta) > 1e-5 || Math.abs(dPhi) > 1e-5) {
        const damp = 1 - Math.pow(1 - DAMPING, dt * 60);
        theta += dTheta * damp;
        phi = Math.max(MIN_POLAR, Math.min(MAX_POLAR, phi + dPhi * damp));
        const decay = Math.pow(1 - DAMPING, dt * 60);
        dTheta *= decay;
        dPhi *= decay;
        if (Math.abs(dTheta) < 1e-5) dTheta = 0;
        if (Math.abs(dPhi) < 1e-5) dPhi = 0;
        animating = true;
      }
      for (let i = 0; i < PROVINCES.length; i++) {
        const diff = targets[i] - heights[i];
        if (Math.abs(diff) > 0.002) {
          heights[i] += diff * Math.min(1, 0.18 * dt * 60);
          uniformDirty = true;
          animating = true;
        } else if (diff !== 0) {
          heights[i] = targets[i];
          uniformDirty = true;
        }
      }

      render();
      if (animating || dragging) frame = requestAnimationFrame(tick);
      else lastRender = 0;
    };

    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const apply: Apply = (c, pick) => {
      activePick = pick;
      const css = getComputedStyle(host);
      const cache = new Map<string, [number, number, number]>();
      const readLin = (region: string): [number, number, number] => {
        let val = cache.get(region);
        if (!val) {
          const [r, g, b] = parseCssColor(css.getPropertyValue(`--rg-${region}`) || "#cccccc");
          val = [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
          cache.set(region, val);
        }
        return val;
      };
      const none = readLin("none");
      for (let i = 0; i < PROVINCES.length; i++) {
        const prov = PROVINCES[i];
        const n = c[prov.region] ?? 0;
        const isPicked = pick === i;
        targets[i] = 0.35 + Math.min(n, 4) * 0.18 + (isPicked ? 0.6 : 0);
        const base = readLin(prov.region);
        const off = i * 4;
        if (n === 0 && !isPicked) {
          colorH[off] = (base[0] + none[0]) * 0.5;
          colorH[off + 1] = (base[1] + none[1]) * 0.5;
          colorH[off + 2] = (base[2] + none[2]) * 0.5;
        } else {
          colorH[off] = base[0];
          colorH[off + 1] = base[1];
          colorH[off + 2] = base[2];
        }
      }
      uniformDirty = true;
      wake();
    };

    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      aspect = w / h;
      radius = fitDistance(aspect);
      render();
      wake();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      pointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      downAt = [e.clientX, e.clientY];
      autoRotate = false;
      autoRotateUntil = 0;
      canvas.setPointerCapture(e.pointerId);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const scale = (2 * Math.PI) / Math.max(host.clientHeight, 200);
      dTheta -= dx * scale;
      dPhi -= dy * scale;
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) <= 6) {
        const r = canvas.getBoundingClientRect();
        const ndcX = ((e.clientX - r.left) / r.width) * 2 - 1;
        const ndcY = -((e.clientY - r.top) / r.height) * 2 + 1;
        const inv = invertMat4(mvp);
        if (inv) {
          const { origin, dir } = screenRay(inv, ndcX, ndcY);
          const idx = pickProvince(origin, dir, xs, zs, heights);
          callbacks.current.onPick(idx === null ? null : { index: idx, province: PROVINCES[idx] });
        }
      }
      downAt = null;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const resize = new ResizeObserver(fit);
    resize.observe(host);

    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastRender = 0;
      }
    });
    watch.observe(host);

    const onVisibility = () => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastRender = 0;
      } else if (!document.hidden) wake();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => apply(latest.current.counts, latest.current.picked);
    scheme.addEventListener("change", recolour);

    live.current = apply;
    recolour();
    fit();
    callbacks.current.onReady();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      scheme.removeEventListener("change", recolour);
      watch.disconnect();
      resize.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      live.current = null;
    };
  }, []);

  return <div ref={hostRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
