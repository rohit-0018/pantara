"use client";
// The prototype's route loader (legacy Loading.tsx): the mark's tile opens and thinks, one line under it says what the page is (user 2026-11-26).
import { usePathname } from "next/navigation";
import { guideFor } from "@/modules/assistant/guide";
import { Mark } from "./Mark";

/** The guide's first clause, cut at a word near 90 characters. */
export function captionOf(what: string): string {
  const first = what.split(/[.;:](?:\s|$)/)[0]!.trim();
  if (first.length <= 90) return first;
  const cut = first.slice(0, 90);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,\s]+$/, "")}…`;
}

export function RouteLoader({ title }: { /** what is loading, said in words: "My Work", "the Market" */ title: string }) {
  const what = guideFor(usePathname() ?? "/")?.what;
  return (
    <div className="rl" role="status" aria-busy="true" aria-live="polite" aria-label={`Loading ${title}`}>
      <span className="rl-tile"><Mark size={92} className="mark-think" /></span>
      <span className="rl-said" aria-hidden>{what ? captionOf(what) : `Loading ${title}`}</span>
    </div>
  );
}
