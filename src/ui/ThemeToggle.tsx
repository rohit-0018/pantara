"use client";
import { useState } from "react";
import { Icon, type IconName } from "./icons";
import { THEME_COOKIE, THEMES, type Theme } from "./theme";

const LOOK: Record<Theme, { icon: IconName; word: string }> = { system: { icon: "laptop", word: "System" }, light: { icon: "sun", word: "Light" }, dark: { icon: "moon", word: "Dark" } };
const YEAR_S = 60 * 60 * 24 * 365;

/** One press steps Light → Dark → System; the page changes at once and the cookie keeps it for the next visit. */
export function ThemeToggle({ initial, className, showWord = false }: { initial: Theme; className?: string; showWord?: boolean }) {
  const [theme, setTheme] = useState(initial);
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!;
  const press = () => {
    document.documentElement.dataset.theme = next;
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${YEAR_S}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    setTheme(next);
  };
  return (
    <button type="button" onClick={press} className={className} aria-label={`Theme: ${LOOK[theme].word}. Switch to ${LOOK[next].word}`} title={`Theme: ${LOOK[theme].word}`}>
      <Icon name={LOOK[theme].icon} />{showWord && <span className="text-[10px]">{LOOK[theme].word}</span>}
    </button>
  );
}
