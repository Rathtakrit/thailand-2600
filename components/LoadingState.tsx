import type { Lang } from "@/lib/content";

const labels = {
  problems: { en: "Loading problems…", th: "กำลังโหลดรายการปัญหา…" },
  problem: { en: "Loading problem…", th: "กำลังโหลดปัญหา…" },
  solutions: { en: "Loading solutions…", th: "กำลังโหลดทางแก้…" },
  gallery: { en: "Loading gallery…", th: "กำลังโหลดแกลเลอรี…" },
};

export default function LoadingState({ section, lang }: { section: keyof typeof labels; lang?: Lang }) {
  const label = labels[section];
  return (
    <div className={section === "solutions" ? "loading-solutions" : "wrap page"} lang={lang}>
      <p className="loading-label" role="status">
        <span lang="en">{label.en}</span><span lang="th">{label.th}</span>
      </p>
      <div className={section === "gallery" ? "gallery loading-gallery" : "rows"} aria-hidden="true">
        <div className="loading-shape" />
        {section !== "problem" && <div className="loading-shape" />}
        {section === "gallery" && <div className="loading-shape" />}
      </div>
    </div>
  );
}
