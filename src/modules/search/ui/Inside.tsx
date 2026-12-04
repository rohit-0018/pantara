"use client";
// A place with pages inside it (ui/nav-places INSIDE, Kirill's call 2026-11-26): one card, the place's own tile on top and, under a hairline,
// a row that opens what is inside it, folded until pressed (user 2026-11-27: "an expand button here itself, when we click it show the sub
// pages inside here"). Typing a page's name opens it. A page not open to the viewer yet is left out; a place with nothing inside is its tile
// alone. Opened, the pages drop down at once and their rows slide in (transform only); folded, they are hidden and the quick find's arrows
// pass them by.
import Link from "next/link";
import { useContext, useId, useState } from "react";
import { Icon, type IconName } from "@/ui/icons";
import type { Place } from "./places";
import { lockOf } from "../unlock";
import { PinToggle, PinsContext } from "./PinToggle";

/** Each inside page's icon; the pages that make something (a job, a society) wear a plus in the place's colour. Saved and Shortlist draw the
 *  bookmark and ticked list the Market's own column shows them with (jobs/ui/market/MarketNav). */
const ICON: Record<string, IconName> = {
  "/directory": "building", "/projects": "folder", "/seo": "chart", "/inbox/requests": "people", "/record": "doc",
  "/notifications": "bell", "/start": "checklist", "/work?side=held": "work", "/work?side=issued": "checklist",
  "/wire?lens=foryou": "you", "/wire?lens=following": "people", "/wire?lens=trending": "flame",
  "/studio/insights": "eye", "/studio/made": "bolt", "/studio/templates": "folder", "/inbox?view=outside": "shield",
  "/money/owed": "money", "/money/owing": "money", "/money/held": "lock", "/money/settled": "check", "/money/pending": "money",
  "/premium#plans": "crown", "/premium#investor": "chart", "/premium#credits": "bolt", "/capital/pipeline": "chart",
};
const svg = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const DRAWN: Record<string, React.ReactNode> = {
  "/market/saved": <svg {...svg}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg>,
  "/directory/shortlist": <svg {...svg}><path d="M11 6h9M11 12h9M11 18h9M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" /></svg>,
};
const MAKES = new Set(["/jobs/new", "/societies/new"]);

type Hue = { solid: string; room: string; deep: string };

export function WithInside({ place, hue, q = "", onOpen, locked = {}, children }: { place: Place; hue: Hue; q?: string; onOpen?: () => void; locked?: Record<string, string>; children: React.ReactNode }) {
  const [open, setOpen] = useState<boolean | null>(null); // null: not pressed yet, so a typed page name decides
  const [drawn, setDrawn] = useState(false);
  const id = useId();
  const pinning = !!useContext(PinsContext); // in the quick find, each page inside carries its pin at the end of its row
  const inner = place.inner.filter((x) => !lockOf(locked, x.path));
  if (!inner.length) return <div className="relative grid content-start">{children}</div>;
  const typed = q.trim().toLowerCase();
  const shown = open ?? (!!typed && inner.some((x) => x.name.toLowerCase().includes(typed)));
  return (
    <div className="place-card grid content-start" data-open={shown || undefined} style={{ "--hue": hue.solid, "--room": hue.room } as React.CSSProperties}>
      {/* the tile, and in its bottom right corner the arrow that opens what is inside (user 2026-11-27: "very simple") */}
      <div className="place-head relative grid">
        {children}
        <button type="button" aria-expanded={shown} aria-controls={id} onClick={() => { setOpen(!shown); setDrawn(true); }}
          aria-label={`${shown ? "Hide" : "Show"} the pages inside ${place.name}`}
          className="place-more absolute right-2.5 bottom-2.5 grid place-items-center size-8 rounded-full text-ink-2 hover:text-ink cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ink">
          <span aria-hidden className="place-chev grid"><Icon name="chevron" size={16} /></span>
        </button>
      </div>
      <div id={id} className="place-inside" inert={!shown}>
        <div className="min-h-0 overflow-hidden">
          {(shown || drawn) && (
            <ul className="grid gap-0.5 px-2 pt-2 pb-2 border-t border-line" aria-label={`Inside ${place.name}`}>
              {inner.map((x, j) => {
                const makes = MAKES.has(x.path);
                return (
                  <li key={x.path} className="relative" style={{ "--j": j } as React.CSSProperties}>
                    <Link href={x.path} onClick={onOpen} data-place={shown ? "" : undefined} data-split
                      className={`place-sub group/sub flex items-center gap-2.5 min-h-10 px-2 ${pinning ? "md:pr-10" : ""} rounded-[12px] text-[13px] font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink`}>
                      <span aria-hidden className={`grid place-items-center size-7 shrink-0 rounded-[9px] ${makes ? "" : "bg-sunk text-ink-2"}`} style={makes ? { background: hue.room, color: hue.deep } : undefined}>
                        {makes ? <span className="text-[16px] leading-none font-bold">+</span> : DRAWN[x.path] ?? <Icon name={ICON[x.path] ?? "arrow"} size={14} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{x.name}</span>
                      <span aria-hidden className="place-sub-go text-[13px]" style={{ color: hue.deep }}>&rarr;</span>
                    </Link>
                    <PinToggle href={x.path} name={x.name} className="absolute right-1.5 top-1/2 -translate-y-1/2" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
