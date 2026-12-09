"use client";
// When an act's form leaves the page with its outcome (the row it acted on is gone), the sentence still has to be read:
// ActForm hands it over on unmount and this line at the top of the page says it once (known leftover, design/15).
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SAID_COOKIE } from "./said";
import { BrandMark } from "./brand/BrandMark";

export const SAID_EVENT = "pantara:said";

export function LastSaid() {
  const [said, setSaid] = useState<{ text: string; path: string } | null>(null);
  const path = usePathname();
  useEffect(() => {
    const on = (e: Event) => setSaid({ text: (e as CustomEvent<string>).detail, path: window.location.pathname });
    window.addEventListener(SAID_EVENT, on);
    return () => window.removeEventListener(SAID_EVENT, on);
  }, []);
  // a sentence a redirect carried here (a notice that switched company, 27 P-6): read once, then cleared
  useEffect(() => {
    const m = document.cookie.split("; ").find((c) => c.startsWith(`${SAID_COOKIE}=`));
    if (!m) return;
    document.cookie = `${SAID_COOKIE}=; path=/; max-age=0`;
    let text = ""; try { text = decodeURIComponent(m.slice(SAID_COOKIE.length + 1)); } catch { /* a mangled value says nothing */ }
    if (text) window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: text })); // through the listener above, which is already in place
  }, [path]);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 12_000);
    return () => clearTimeout(t);
  }, [said]);
  const text = said && said.path === path ? said.text : null; // a sentence belongs to the page it was said on
  // said, it opens on the mark with its green square ticked (Kirill 2026-12-08); the mark plays again for each new sentence
  return (
    <p aria-live="polite" className={`text-[13px] text-verified-deep ${text ? "pt-2 flex items-center gap-2" : "sr-only"}`}>
      {text && <BrandMark key={text} moment="tick" size={16} />}{text ?? ""}
    </p>
  );
}
