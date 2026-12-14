"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeSection, type SectionLabels } from "./NavTabs";

export default function TabBar({ home, problems, propose, visuals, about, label }: SectionLabels & { home: string; propose: string }) {
  const active = activeSection(usePathname());
  const tabs = [
    { href: "/", text: home, icon: <path d="M3 11 L12 4 L21 11 V20 H3 Z M10 20 V14 H14 V20" /> },
    { href: "/problems", text: problems, icon: <path d="M4 6 H20 M4 12 H20 M4 18 H14" /> },
    { href: "/new", text: propose, icon: <path d="M12 5 V19 M5 12 H19" /> },
    { href: "/visuals", text: visuals, icon: <path d="M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 C9 14.5 9 15 9 16 H15 C15 15 15 14.5 16 13.5 A6 6 0 0 0 12 3 Z" /> },
    { href: "/about", text: about, icon: <path d="M3 10 L12 4 L21 10 M6 10 V19 M18 10 V19 M4 19 H20" /> },
  ];
  return (
    <nav className="tab-bar" aria-label={label}>
      {tabs.map(({ href, text, icon }) => {
        const add = href === "/new";
        return (
          <Link key={href} href={href} prefetch={href === "/problems" ? true : undefined} className={add ? "tab-add" : undefined} aria-label={add ? text : undefined} aria-current={active === href ? "page" : undefined}>
            <svg width={add ? 26 : 24} height={add ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={add ? 2.6 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            {!add && <span>{text}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
