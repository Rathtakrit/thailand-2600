const icons: Record<string, React.ReactNode> = {
  edu: <path d="M2 9 L12 4 L22 9 L12 14 Z M6 11 V16 C9 18 15 18 18 16 V11" />,
  health: <path d="M12 20 C5 15 3 12 3 9 A4.5 4.5 0 0 1 12 6.5 A4.5 4.5 0 0 1 21 9 C21 12 19 15 12 20 Z" />,
  env: <path d="M5 19 C5 10 11 5 20 4 C19 13 14 19 5 19 Z M5 19 L13 11" />,
  econ: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7 V5 H16 V7" /></>,
  city: <><rect x="4" y="9" width="6" height="11" rx="1" /><rect x="12" y="4" width="8" height="16" rx="1" /><path d="M2 20 H22" /></>,
  gov: <path d="M3 10 L12 4 L21 10 Z M6 10 V18 M10 10 V18 M14 10 V18 M18 10 V18 M3 20 H21" />,
  farm: <path d="M12 21 V9 M12 13 C8 13 6 10 6 7 C10 7 12 10 12 13 Z M12 11 C16 11 18 8 18 5 C14 5 12 8 12 11 Z" />,
  society: <><circle cx="8" cy="8" r="3" /><circle cx="16" cy="9" r="2.5" /><path d="M3 20 C3 15 13 15 13 20 M13 19 C13 15 21 15 21 19" /></>,
};

export default function TopicIcon({ cat, size = 44 }: { cat: string; size?: number }) {
  if (!Object.hasOwn(icons, cat)) return null;
  return (
    <span className={`topic-icon topic-${cat}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg width="50%" height="50%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[cat]}</svg>
    </span>
  );
}
