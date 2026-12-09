"use client";

import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { createSolution } from "@/app/actions";
import type { Dict } from "@/lib/content";
import type { DrawLabels } from "./DrawPad";
import ModelView from "./ModelView";
import SubmitButton from "./SubmitButton";

const DrawPad = lazy(() => import("./DrawPad"));

type Labels = Pick<Dict,
  | "dsName" | "dsBody" | "dsSubmit" | "dsSteps" | "dsIdea" | "dsShow" | "dsSend" | "dsOptional"
  | "dsTitlePh" | "dsBodyPh" | "dsWhat" | "dsWho" | "dsWhy" | "dsJudge"
  | "picHint" | "picChoose" | "picChange" | "picRemove" | "picUploading" | "picErrType" | "picErrBig" | "picErrLimit" | "picErrFail"
  | "drawBtn" | "drawOn" | "drawTile" | "drawLoading" | "modelHint" | "modelChoose" | "modelChange" | "modelRemove"
  | "modelErrType" | "modelErrBig" | "modelRotate" | "modelLoading"
> & DrawLabels;

export function PitchLink({ children }: { children: ReactNode }) {
  return <a className="btn primary" href="#pitch" onClick={(event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const pitch = document.querySelector<HTMLDetailsElement>("#pitch");
    if (pitch) {
      pitch.open = true;
      pitch.querySelector("summary")?.focus({ preventScroll: true });
    }
  }}>{children}</a>;
}

function Tile({ kind, label, hint, disabled, onClick, expanded }: {
  kind: "draw" | "picture" | "model";
  label: string;
  hint: string;
  disabled?: boolean;
  onClick: () => void;
  expanded?: boolean;
}) {
  return (
    <button className={`pitch-tile pitch-${kind}`} type="button" disabled={disabled} onClick={onClick} aria-expanded={expanded}>
      <span className="pitch-tile-icon">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {kind === "draw" ? <path d="M4 20l4-1L19 8l-3-3L5 16Z M14 7l3 3" /> : kind === "picture" ? (
            <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M3 18l6-5 4 3 3-3 5 4" /></>
          ) : <path d="M12 2l9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5 M12 12v10" />}
        </svg>
      </span>
      <strong>{label}</strong><span className="small muted">{hint}</span>
    </button>
  );
}

const MAX_SIDE = 1600;
const MAX_MODEL_BYTES = 10 * 1024 * 1024;

/** Shrinks a picture in the browser so uploads stay small on a phone connection. */
async function shrink(file: File): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // A white ground keeps transparent pictures readable once saved as JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

export default function PitchForm({ problemId, t }: { problemId: string; t: Labels }) {
  const [pic, setPic] = useState<{ id: string; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const plan = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (window.location.hash === "#pitch") {
      const pitch = document.querySelector<HTMLDetailsElement>("#pitch");
      if (pitch) pitch.open = true;
    }
  }, []);

  function addHeading(heading: string) {
    const field = plan.current;
    if (!field) return;
    const insert = `${field.value && !field.value.endsWith("\n") ? "\n" : ""}${heading}\n`;
    const end = field.value.length;
    field.focus();
    if (end + insert.length <= field.maxLength) field.setRangeText(insert, end, end, "end");
  }

  const [drawing, setDrawing] = useState(false);
  const [model, setModel] = useState<{ id: string; url: string } | null>(null);
  const [modelBusy, setModelBusy] = useState(false);
  const [modelError, setModelError] = useState("");
  const modelInput = useRef<HTMLInputElement>(null);

  /** A 3D model goes up as it is; only its size is checked here so the message is quick. */
  async function chooseModel(file: File | undefined) {
    if (!file) return;
    setModelError("");
    setModelBusy(true);
    try {
      if (file.size > MAX_MODEL_BYTES) return setModelError(t.modelErrBig);
      const body = new FormData();
      body.append("file", file, "model.glb");
      const res = await fetch("/api/files", { method: "POST", body });
      const saved = res.status === 201 ? ((await res.json()) as { id: string; url: string; kind: string }) : null;
      if (saved?.kind === "model") setModel({ id: saved.id, url: saved.url });
      else setModelError(res.status === 413 ? t.modelErrBig : res.status === 429 ? t.picErrLimit : res.status === 201 || res.status === 415 ? t.modelErrType : t.picErrFail);
    } catch {
      setModelError(t.picErrFail);
    } finally {
      setModelBusy(false);
      if (modelInput.current) modelInput.current.value = "";
    }
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await shrink(file);
      if (blob) await upload(blob);
      else setError(t.picErrType);
    } catch {
      setError(t.picErrFail);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  /** Sends a picture (chosen or drawn) to the server and makes it this pitch's picture. */
  async function upload(blob: Blob) {
    setError("");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", blob, "picture.jpg");
      const res = await fetch("/api/files", { method: "POST", body });
      if (res.status === 201) {
        const saved = (await res.json()) as { id: string; url: string };
        setPic({ id: saved.id, url: saved.url });
      } else setError(res.status === 413 ? t.picErrBig : res.status === 415 ? t.picErrType : res.status === 429 ? t.picErrLimit : t.picErrFail);
    } catch {
      setError(t.picErrFail);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <form
      className="form"
      action={async (data) => {
        await createSolution(data);
        setPic(null);
        setDrawing(false);
        setModel(null);
      }}
    >
      <input type="hidden" name="problemId" value={problemId} />
      <input type="hidden" name="imageId" value={pic?.id ?? ""} />
      <input type="hidden" name="modelId" value={model?.id ?? ""} />
      <ol className="pitch-steps" aria-label={t.dsSteps}>
        {[t.dsIdea, t.dsShow, t.dsSend].map((step, index) => <li key={step}>{index + 1} · {step}</li>)}
      </ol>
      <div className="field">
        <label htmlFor="sTitle">{t.dsName}</label>
        <input type="text" id="sTitle" name="title" placeholder={t.dsTitlePh} required minLength={6} maxLength={160} />
      </div>
      <div className="field">
        <label htmlFor="sBody">{t.dsBody}</label>
        <div className="pitch-prompts">
          {[t.dsWhat, t.dsWho, t.dsWhy].map((heading) => <button key={heading} className="btn" type="button" onClick={() => addHeading(heading)}>+ {heading}</button>)}
        </div>
        <textarea ref={plan} id="sBody" name="body" rows={5} placeholder={t.dsBodyPh} required minLength={60} maxLength={4000} />
      </div>

      <fieldset className="pitch-media">
        <legend>{t.dsShow} <span className="muted">· {t.dsOptional}</span></legend>
        <div className="pitch-tiles">
          <Tile kind="draw" label={pic ? t.drawOn : t.drawBtn} hint={t.drawTile} expanded={drawing} disabled={busy} onClick={() => setDrawing(!drawing)} />
          <Tile kind="picture" label={busy ? t.picUploading : pic ? t.picChange : t.picChoose} hint={t.picHint} disabled={busy || drawing} onClick={() => input.current?.click()} />
          <Tile kind="model" label={modelBusy ? t.picUploading : model ? t.modelChange : t.modelChoose} hint={t.modelHint} disabled={modelBusy} onClick={() => modelInput.current?.click()} />
        </div>
        <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => choose(e.target.files?.[0])} />
        <input ref={modelInput} hidden type="file" accept=".glb,model/gltf-binary" onChange={(e) => chooseModel(e.target.files?.[0])} />
        {drawing && <Suspense fallback={<p className="muted small" role="status">{t.drawLoading}</p>}>
          <DrawPad
            backgroundUrl={pic?.url}
            t={t}
            onCancel={() => setDrawing(false)}
            onDone={(blob) => {
              setDrawing(false);
              upload(blob);
            }}
          />
        </Suspense>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic && !drawing && <img className="vis" src={pic.url} alt="" />}
        {pic && !drawing && !busy && <button className="link" type="button" onClick={() => setPic(null)}>{t.picRemove}</button>}
        {error && <p className="err" role="alert">{error}</p>}
        {model && <ModelView src={model.url} alt="" hint={t.modelRotate} loading={t.modelLoading} />}
        {model && !modelBusy && <button className="link" type="button" onClick={() => setModel(null)}>{t.modelRemove}</button>}
        {modelError && <p className="err" role="alert">{modelError}</p>}
      </fieldset>

      <div className="pitch-send">
        <SubmitButton className="btn primary" disabled={busy || drawing || modelBusy}>{t.dsSubmit}</SubmitButton>
        <span className="muted small">{t.dsJudge}</span>
      </div>
    </form>
  );
}
