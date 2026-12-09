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
    { href: "/visuals", text: visuals, icon: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M3 18 L9 13 L13 16 L16 13 L21 17" /></> },
    { href: "/about", text: about, icon: <path d="M3 10 L12 4 L21 10 M6 10 V19 M18 10 V19 M4 19 H20" /> },
  ];
  return (
    <nav className="tab-bar" aria-label={label}>
      {tabs.map(({ href, text, icon }) => {
        const add = href === "/new";
        return (
          <Link key={href} href={href} className={add ? "tab-add" : undefined} aria-label={add ? text : undefined} aria-current={active === href ? "page" : undefined}>
            <svg width={add ? 26 : 24} height={add ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={add ? 2.6 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            {!add && <span>{text}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
