"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAP, RKEY } from "@/lib/content";
import { GRID, PROVINCES } from "@/lib/provinces";

type Props = {
  /** Problems named per region key. */
  counts: Record<string, number>;
  thai: boolean;
  /** Region key to its display name and to the link that filters the list to it. */
  regionNames: Record<string, string>;
  hrefs: Record<string, string>;
  labels: { hint: string; show: string; aria: string };
};

type Apply = (counts: Record<string, number>, picked: number | null) => void;

/**
 * Thailand as 77 six-sided tiles you can turn by dragging. Tiles are coloured by region and stand taller
 * where problems have been named.
 * Tapping a tile shows the province's name and a link to its region.
 * The browser loads the 3D code when the map enters the viewport.
 */
export default function Map3D({ counts, thai, regionNames, hrefs, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<Apply | null>(null);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  // The newest props, readable from inside the 3D code without rebuilding it.
  const latest = useRef({ counts, picked });
  useEffect(() => {
    latest.current = { counts, picked };
    live.current?.(counts, picked);
  }, [counts, picked]);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    let cancelled = false;
    let cleanup = () => {};

    async function start(host: HTMLDivElement) {
      const modules = await Promise.all([
        import("three"),
        import("three/examples/jsm/controls/OrbitControls.js"),
      ]).catch(() => null);
      if (cancelled || !modules) return; // Keep the flat map if the download failed.
      const [THREE, { OrbitControls }] = modules;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // No 3D on this device: the flat map underneath stays.
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const canvas = renderer.domElement;
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8c7a6b, 1.5));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(-6, 12, 8);
      scene.add(sun);

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
      // Honeycomb: six-sided tiles, every second row shifted half a tile so they nest.
      const R = 0.58, stepX = Math.sqrt(3) * R, stepZ = 1.5 * R;
      const spanX = (GRID.cols - 0.5) * stepX, spanZ = (GRID.rows - 1) * stepZ;
      const reach = Math.hypot(spanX, spanZ) / 2 + 0.8; // radius of the whole map

      const css = getComputedStyle(host);
      const colourOf = (region: string) => new THREE.Color(css.getPropertyValue(`--rg-${region}`).trim() || "#cccccc");

      const geometry = new THREE.CylinderGeometry(R * 0.94, R * 0.94, 1, 6);
      const baseMaterial = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0 });
      const highlightMaterial = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0 });
      const instanced = new THREE.InstancedMesh(geometry, baseMaterial, PROVINCES.length);
      instanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), reach + 2);
      const highlight = new THREE.Mesh(geometry, highlightMaterial);
      highlight.visible = false;
      scene.add(instanced, highlight);

      const xs = new Float32Array(PROVINCES.length);
      const zs = new Float32Array(PROVINCES.length);
      const heights = new Float32Array(PROVINCES.length);
      const targets = new Float32Array(PROVINCES.length);
      const dummy = new THREE.Object3D();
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
      // Start looking from the south and a little above, so the shape reads as Thailand with north at the top.
      camera.position.setFromSphericalCoords(10, Math.PI * 0.23, -0.3).add(controls.target);
      controls.minPolarAngle = Math.PI * 0.1;
      controls.maxPolarAngle = Math.PI * 0.4;
      controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      controls.autoRotateSpeed = 0.6;
      // A sideways drag turns the map; an up-or-down swipe still scrolls the page on a phone.
      canvas.style.touchAction = "pan-y";

      const prevPos = new THREE.Vector3();
      const tick = () => {
        frame = 0;
        if (!visible || document.hidden) return;
        prevPos.copy(camera.position);
        controls.update();
        let animating = controls.autoRotate || prevPos.distanceToSquared(camera.position) > 1e-8;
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
      };

      const wake = () => {
        if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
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
        const vertical = THREE.MathUtils.degToRad(camera.fov) / 2;
        const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
        // 0.8: the map is long and thin, so it may sit a little closer than a full sphere would need.
        const distance = (reach * 0.8) / Math.sin(Math.min(vertical, horizontal));
        const dir = camera.position.clone().sub(controls.target);
        camera.position.copy(controls.target).add(dir.setLength(distance));
        camera.updateProjectionMatrix();
        wake();
      };
      fit();
      const resize = new ResizeObserver(fit);
      resize.observe(host);

      // Tap (not drag) picks a province.
      const ray = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downAt: [number, number] | null = null;
      const onDown = (e: PointerEvent) => {
        downAt = [e.clientX, e.clientY];
        controls.autoRotate = false;
        wake();
      };
      const onUp = (e: PointerEvent) => {
        if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
        const r = canvas.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        const targetsToHit = highlight.visible ? [instanced, highlight] : [instanced];
        const hit = ray.intersectObjects(targetsToHit)[0];
        if (!hit) setPicked(null);
        else if (hit.object === highlight) setPicked(activePick);
        else setPicked(hit.instanceId ?? null);
      };
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointerup", onUp);
      controls.addEventListener("change", wake);
      controls.addEventListener("start", wake);

      // Only draw while the map is on screen and the tab is visible.
      const watch = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) wake();
        else if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      });
      watch.observe(host);

      const onVisibility = () => {
        if (document.hidden && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else if (!document.hidden) {
          wake();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);

      // Day and night have different block colours.
      const scheme = window.matchMedia("(prefers-color-scheme: dark)");
      const recolour = () => apply(latest.current.counts, latest.current.picked);
      scheme.addEventListener("change", recolour);

      live.current = apply;
      recolour();
      writeMatrices();
      renderer.render(scene, camera);
      setReady(true);

      cleanup = () => {
        if (frame) cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", onVisibility);
        scheme.removeEventListener("change", recolour);
        controls.removeEventListener("change", wake);
        controls.removeEventListener("start", wake);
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
    }

    const load = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || cancelled) return;
      load.disconnect();
      void start(host);
    });
    load.observe(host);

    return () => {
      load.disconnect();
      cancelled = true;
      cleanup();
    };
  }, []);

  const prov = picked === null ? null : PROVINCES[picked];
  return (
    <div className="map3dwrap">
      <div className="map3d" ref={box} role={ready ? "img" : undefined} aria-label={ready ? labels.aria : undefined}>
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
            <b>{thai ? prov.th : prov.en}</b> · {regionNames[prov.region]} · <Link href={hrefs[prov.region]}>{labels.show} {regionNames[prov.region]}</Link>
          </>
        ) : (
          <span className="muted">{labels.hint}</span>
        )}
      </p>
    </div>
  );
}
