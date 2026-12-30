"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ className, children, disabled = false }: { className?: string; children: ReactNode; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const pendingChildren = typeof children === "string" ? `${children}…` : children;
  return <button className={className} type="submit" disabled={disabled || pending} aria-busy={pending} aria-live="polite">{pending ? pendingChildren : children}</button>;
}
