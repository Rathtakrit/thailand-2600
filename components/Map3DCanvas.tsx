"use client";

import { useEffect, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Sphere,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GRID, PROVINCES } from "@/lib/provinces";

type Apply = (counts: Record<string, number>, picked: number | null) => void;

const PASSIVE_FRAME_MS = 66;
const AUTO_ROTATE_MS = 5000;

/** WebGL renderer for Map3D, split out so Three.js only ships in a browser-only dynamic chunk. */
export default function Map3DCanvas({
  counts,
  picked,
  onPick,
  onReady,
}: {
  counts: Record<string, number>;
  picked: number | null;
  onPick: (index: number | null) => void;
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

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // No 3D on this device: the flat map underneath stays.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const canvas = renderer.domElement;
    canvas.style.pointerEvents = "auto";
    host.appendChild(canvas);

    const scene = new Scene();
    scene.add(new HemisphereLight(0xffffff, 0x8c7a6b, 1.5));
    const sun = new DirectionalLight(0xffffff, 1.6);
    sun.position.set(-6, 12, 8);
    scene.add(sun);

    const camera = new PerspectiveCamera(30, 1, 0.1, 200);
    // Honeycomb: six-sided tiles, every second row shifted half a tile so they nest.
    const R = 0.58, stepX = Math.sqrt(3) * R, stepZ = 1.5 * R;
    const spanX = (GRID.cols - 0.5) * stepX, spanZ = (GRID.rows - 1) * stepZ;
    const reach = Math.hypot(spanX, spanZ) / 2 + 0.8;

    const css = getComputedStyle(host);
    const colourOf = (region: string) => new Color(css.getPropertyValue(`--rg-${region}`).trim() || "#cccccc");

    const geometry = new CylinderGeometry(R * 0.94, R * 0.94, 1, 6);
    const baseMaterial = new MeshLambertMaterial();
    const highlightMaterial = new MeshLambertMaterial();
    const instanced = new InstancedMesh(geometry, baseMaterial, PROVINCES.length);
    instanced.boundingSphere = new Sphere(new Vector3(0, 1, 0), reach + 2);
    const highlight = new Mesh(geometry, highlightMaterial);
    highlight.visible = false;
    scene.add(instanced, highlight);

    const xs = new Float32Array(PROVINCES.length);
    const zs = new Float32Array(PROVINCES.length);
    const heights = new Float32Array(PROVINCES.length);
    const targets = new Float32Array(PROVINCES.length);
    const dummy = new Object3D();
    for (let i = 0; i < PROVINCES.length; i++) {
      const prov = PROVINCES[i];
      xs[i] = (prov.col + (prov.row % 2) * 0.5) * stepX - spanX / 2;
      zs[i] = prov.row * stepZ - spanZ / 2;
      heights[i] = 0.35;
      targets[i] = 0.35;
    }

    let activePick: number | null = null;
    let matrixDirty = true;
    let visible = false;
    let frame = 0;
    let inTick = false;
    let userInteracting = false;
    let lastRender = 0;

    const writeMatrices = () => {
      for (let i = 0; i < PROVINCES.length; i++) {
        const h = heights[i];
        if (i === activePick) {
          dummy.position.set(xs[i], 0, zs[i]);
          dummy.scale.set(0, 0, 0);
          highlight.position.set(xs[i], h / 2, zs[i]);
          highlight.scale.set(1, h, 1);
        } else {
          dummy.position.set(xs[i], h / 2, zs[i]);
          dummy.scale.set(1, h, 1);
        }
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;
      matrixDirty = false;
    };

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.6, 0);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    camera.position.setFromSphericalCoords(10, Math.PI * 0.23, -0.3).add(controls.target);
    controls.minPolarAngle = Math.PI * 0.1;
    controls.maxPolarAngle = Math.PI * 0.4;
    controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 0.6;
    canvas.style.touchAction = "pan-y";

    let autoRotateUntil = controls.autoRotate ? performance.now() + AUTO_ROTATE_MS : 0;

    const prevPos = new Vector3();
    const tick = (now = performance.now()) => {
      frame = 0;
      if (!visible || document.hidden) return;
      if (controls.autoRotate && now >= autoRotateUntil) {
        controls.autoRotate = false;
      }
      let hasHeightDiff = false;
      for (let i = 0; i < PROVINCES.length; i++) {
        if (targets[i] !== heights[i]) {
          hasHeightDiff = true;
          break;
        }
      }
      const passiveOnly = controls.autoRotate && !userInteracting && !hasHeightDiff && !matrixDirty;
      if (passiveOnly && lastRender && now - lastRender < PASSIVE_FRAME_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const deltaSec = lastRender ? Math.min(0.1, (now - lastRender) / 1000) : 1 / 60;
      lastRender = now;

      let animating = false;
      inTick = true;
      try {
        prevPos.copy(camera.position);
        controls.update(deltaSec);
        animating = controls.autoRotate || prevPos.distanceToSquared(camera.position) > 1e-8;
      } finally {
        inTick = false;
      }
      for (let i = 0; i < PROVINCES.length; i++) {
        const diff = targets[i] - heights[i];
        if (Math.abs(diff) > 0.002) {
          heights[i] += diff * 0.18;
          matrixDirty = true;
          animating = true;
        } else if (diff !== 0) {
          heights[i] = targets[i];
          matrixDirty = true;
        }
      }
      if (matrixDirty) writeMatrices();
      renderer.render(scene, camera);
      if (animating) frame = requestAnimationFrame(tick);
      else lastRender = 0;
    };

    const wake = () => {
      if (!inTick && !frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const apply: Apply = (c, pick) => {
      activePick = pick;
      highlight.visible = pick !== null;
      for (let i = 0; i < PROVINCES.length; i++) {
        const prov = PROVINCES[i];
        const n = c[prov.region] ?? 0;
        const isPicked = pick === i;
        targets[i] = 0.35 + Math.min(n, 4) * 0.18 + (isPicked ? 0.6 : 0);
        const base = colourOf(prov.region);
        if (n === 0 && !isPicked) base.lerp(colourOf("none"), 0.5);
        instanced.setColorAt(i, base);
        if (isPicked) {
          highlightMaterial.color.copy(base);
          highlightMaterial.emissive.copy(base).multiplyScalar(0.45);
        }
      }
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
      matrixDirty = true;
      wake();
    };

    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vertical = MathUtils.degToRad(camera.fov) / 2;
      const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
      const distance = (reach * 0.8) / Math.sin(Math.min(vertical, horizontal));
      const dir = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(dir.setLength(distance));
      camera.updateProjectionMatrix();
      wake();
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(host);

    const ray = new Raycaster();
    const pointer = new Vector2();
    let downAt: [number, number] | null = null;
    const onDown = (e: PointerEvent) => {
      downAt = [e.clientX, e.clientY];
      controls.autoRotate = false;
      autoRotateUntil = 0;
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
      const r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const targetsToHit = highlight.visible ? [instanced, highlight] : [instanced];
      const hit = ray.intersectObjects(targetsToHit)[0];
      if (!hit) callbacks.current.onPick(null);
      else if (hit.object === highlight) callbacks.current.onPick(activePick);
      else callbacks.current.onPick(hit.instanceId ?? null);
    };
    const onStart = () => {
      userInteracting = true;
      wake();
    };
    const onEnd = () => {
      userInteracting = false;
      wake();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    controls.addEventListener("change", wake);
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);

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
      } else if (!document.hidden) {
        wake();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => apply(latest.current.counts, latest.current.picked);
    scheme.addEventListener("change", recolour);

    live.current = apply;
    recolour();
    writeMatrices();
    renderer.render(scene, camera);
    callbacks.current.onReady();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      scheme.removeEventListener("change", recolour);
      controls.removeEventListener("change", wake);
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
      watch.disconnect();
      resize.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      controls.dispose();
      geometry.dispose();
      baseMaterial.dispose();
      highlightMaterial.dispose();
      renderer.dispose();
      canvas.remove();
      live.current = null;
    };
  }, []);

  return <div ref={hostRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
