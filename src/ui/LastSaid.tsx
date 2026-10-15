"use client";
// When an act's form leaves the page with its outcome (the row it acted on is gone), the sentence still has to be read:
// ActForm hands it over on unmount and this line at the top of the page says it once (known leftover, design/15).
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export const SAID_EVENT = "pantara:said";

export function LastSaid() {
  const [said, setSaid] = useState<{ text: string; path: string } | null>(null);
  const path = usePathname();
  useEffect(() => {
    const on = (e: Event) => setSaid({ text: (e as CustomEvent<string>).detail, path: window.location.pathname });
    window.addEventListener(SAID_EVENT, on);
    return () => window.removeEventListener(SAID_EVENT, on);
  }, []);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 12_000);
    return () => clearTimeout(t);
  }, [said]);
  const text = said && said.path === path ? said.text : null; // a sentence belongs to the page it was said on
  return <p aria-live="polite" className={`text-[13px] text-verified-deep ${text ? "pt-2" : "sr-only"}`}>{text ?? ""}</p>;
}
