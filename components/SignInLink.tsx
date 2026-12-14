"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function SignInLink({ label }: { label: string }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  if (pathname === "/signin") return null;
  const next = query ? `${pathname}?${query}` : pathname;
  return (
    <Link className="toptext top-signin" aria-label={label} href={{ pathname: "/signin", query: { next } }} prefetch={false}>
      <span>{label}</span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21 C4 15 20 15 20 21" />
      </svg>
    </Link>
  );
}
