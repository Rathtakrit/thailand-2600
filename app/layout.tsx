import type { Metadata, Viewport } from "next";
import { Poppins, Prompt } from "next/font/google";
import { Suspense } from "react";
import Header from "@/components/Header";
import BrandMark from "@/components/BrandMark";
import { dict } from "@/lib/content";
import { getLang } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Poppins is round and easy to read but has no Thai letters; Prompt is its Thai partner and fills them in.
const latin = Poppins({ variable: "--font-latin", subsets: ["latin"], weight: ["400", "600", "700"] });
const thai = Prompt({ variable: "--font-thai", subsets: ["thai"], weight: ["400", "600", "700"] });

export async function generateMetadata(): Promise<Metadata> {
  const { h1, lede } = dict(await getLang());
  const title = `Thailand 2600 · ${h1}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s · Thailand 2600" },
    description: lede,
    // The same page also answers on older addresses and with ?sort= or ?orig=. This names the one to list.
    alternates: { canonical: "./" },
    openGraph: { type: "website", siteName: "Thailand 2600", url: "./" },
    twitter: { card: "summary_large_image" },
    icons: { icon: { url: "/tab-icon.svg", type: "image/svg+xml", sizes: "any" } },
  };
}

export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${latin.variable} ${thai.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">{lang === "th" ? "ข้ามไปยังเนื้อหา" : "Skip to content"}</a>
        <Suspense fallback={<header className="top"><div className="wrap topin"><span className="brand"><BrandMark /></span></div></header>}>
          <Header />
        </Suspense>
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
