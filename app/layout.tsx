import type { Metadata, Viewport } from "next";
import { Poppins, Prompt } from "next/font/google";
import { Suspense } from "react";
import Header from "@/components/Header";
import BrandMark from "@/components/BrandMark";
import { getLang } from "@/lib/session";
import "./globals.css";

// Poppins is round and easy to read but has no Thai letters; Prompt is its Thai partner and fills them in.
const latin = Poppins({ variable: "--font-latin", subsets: ["latin"], weight: ["400", "600", "700"] });
const thai = Prompt({ variable: "--font-thai", subsets: ["thai"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "Thailand 2600",
  icons: { icon: { url: "/tab-icon.svg", type: "image/svg+xml", sizes: "any" } },
  description: "Name a problem in Thailand, pitch the solution you believe would solve it by B.E. 2600, and have it judged in the open.",
};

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
