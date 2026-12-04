"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export function SignInLink({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  if (pathname === "/signin") return null;
  const next = query ? `${pathname}?${query}` : pathname;
  return <Link className="btn ghost" href={{ pathname: "/signin", query: { next } }}>{children}</Link>;
}
