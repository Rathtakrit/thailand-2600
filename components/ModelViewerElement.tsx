"use client";

import { createElement, useLayoutEffect, type Ref } from "react";
import "@google/model-viewer";

/** Browser-only <model-viewer> wrapper loaded dynamically so its bundle never ships to SSR/Workers. */
export default function ModelViewerElement({
  src,
  alt,
  preview,
  rotate,
  viewerRef,
  onMount,
}: {
  src: string;
  alt: string;
  preview?: boolean;
  rotate?: boolean;
  viewerRef?: Ref<HTMLElement>;
  onMount?: () => void;
}) {
  useLayoutEffect(() => {
    onMount?.();
  }, [onMount]);

  if (preview) {
    return createElement("model-viewer", {
      ref: viewerRef,
      src,
      alt,
      "auto-rotate": rotate ? "" : undefined,
      "auto-rotate-delay": "0",
      "camera-orbit": "30deg 65deg auto",
      "shadow-intensity": "0",
      "interaction-prompt": "none",
      loading: "lazy",
      class: "shotmodel",
    });
  }

  return createElement("model-viewer", {
    src,
    alt,
    "camera-controls": "",
    "touch-action": "pan-y",
    "shadow-intensity": "0.6",
    "interaction-prompt": "none",
    class: "modelbox",
  });
}
