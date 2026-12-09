"use client";
// The prototype's route loader (legacy Loading.tsx): the mark's tile opens, its four squares fly in from the corners and settle (2026-12-08,
// "the hints of the brand should be everywhere"), then it thinks; one line under it says what the page is (user 2026-11-26).
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { guideFor } from "@/modules/assistant/guide";
import { Mark } from "./Mark";
import { usePlayOnce } from "./brand/BrandMark";

/** The guide's first clause, cut at a word near 90 characters. */
export function captionOf(what: string): string {
  const first = what.split(/[.;:](?:\s|$)/)[0]!.trim();
  if (first.length <= 90) return first;
  const cut = first.slice(0, 90);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,\s]+$/, "")}…`;
}

/** Where each square comes from, as data-cell 0 to 3 (top left, top right, bottom left, bottom right). */
const FROM = [[-14, -14], [14, -14], [-14, 14], [14, 14]] as const;

function assemble(tile: HTMLElement): Animation[] {
  return [...tile.querySelectorAll("[data-cell]")].map((g, i) => {
    const [x, y] = FROM[i] ?? [0, 0];
    return g.animate([{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.4)` }, { opacity: 1, transform: "none" }],
      { duration: 420, delay: 60 + i * 60, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" });
  });
}

export function RouteLoader({ title }: { /** what is loading, said in words: "My Work", "the Market" */ title: string }) {
  const what = guideFor(usePathname() ?? "/")?.what;
  const tile = useRef<HTMLSpanElement>(null);
  usePlayOnce(tile, assemble, title);
  return (
    <div className="rl" role="status" aria-busy="true" aria-live="polite" aria-label={`Loading ${title}`}>
      <span ref={tile} className="rl-tile"><Mark size={92} className="mark-think" build /></span>
      <span className="rl-said" aria-hidden>{what ? captionOf(what) : `Loading ${title}`}</span>
    </div>
  );
}
