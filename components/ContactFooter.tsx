"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { use } from "react";
import type { Lang } from "@/lib/content";

export default function ContactFooter({ lang }: { lang: Promise<Lang> }) {
  const path = usePathname();
  const language = use(lang);
  if (path === "/about") return null;
  return (
    <footer className="wrap contact-footer">
      <Link className="link" href="/about#about-contact">{language === "th" ? "ติดต่อเรา" : "Contact"}</Link>
    </footer>
  );
}
