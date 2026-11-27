"use client";
// The opening split (client recording 2026-11-27): the mark on a dark ground, a line drawn through it, and the page opening from that line.
// Pure CSS on markup the server sends: it ends off screen without script, never takes a click, and reduced motion never shows it.
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Mark } from "./Mark";

export function SplitReveal() {
  const path = usePathname() ?? "/";
  const [first] = useState(path); // the page a visit lands on opens in full; each move after it opens quickly
  return (
    <div key={path} aria-hidden className={`sr ${path === first ? "sr-full" : "sr-quick"}`}>
      <span className="sr-half sr-l" />
      <span className="sr-half sr-r" />
      <span className="sr-line" />
      {path === first && <span className="sr-mark"><Mark size={44} /></span>}
    </div>
  );
}
