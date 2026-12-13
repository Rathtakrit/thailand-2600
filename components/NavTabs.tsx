"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type SectionLabels = { problems: string; visuals: string; about: string; label: string };

export function activeSection(path: string) {
  if (path.startsWith("/p/") || path === "/new") return "/problems";
  return path;
}

export default function NavTabs({ problems, visuals, about, label }: SectionLabels) {
  const active = activeSection(usePathname());
  return (
    <nav className="tabs" aria-label={label}>
      <Link href="/problems" prefetch={true} aria-current={active === "/problems" ? "page" : undefined}>{problems}</Link>
      <Link href="/visuals" aria-current={active === "/visuals" ? "page" : undefined}>{visuals}</Link>
      <Link href="/about" aria-current={active === "/about" ? "page" : undefined}>{about}</Link>
    </nav>
  );
}
