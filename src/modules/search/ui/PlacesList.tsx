// The places, grouped by what you came to do: a tag in the group's deep hue, one line on what the group is for, and a tile per
// place with its icon in the group's room. Drawn on /search and inside the quick-find panel; a click on a tile may close the panel.
// A place a new company has not opened yet (../unlock) keeps its tile, dimmed under a lock, saying how it opens instead of what it is.
import Link from "next/link";
import { Icon, type IconName } from "@/ui/icons";
import type { PlaceGroup } from "./places";
import { lockOf } from "../unlock";
import { Lock } from "@/ui/RailNav";
import "./search.css";

const ICON: Record<string, IconName> = {
  "/market": "market", "/market/saved": "check", "/directory": "building", "/directory/shortlist": "people", "/prices": "chart",
  "/": "home", "/work": "work", "/jobs/new": "doc", "/inbox": "inbox", "/inbox/requests": "ask", "/projects": "folder", "/studio": "bolt",
  "/money": "money", "/premium": "crown", "/record": "shield", "/wire": "wire", "/network": "sprout", "/societies": "people", "/societies/new": "people",
  "/race": "flame", "/seo": "search", "/assistant": "ask", "/notifications": "bell", "/settings": "sliders", "/help": "help", "/trust": "shield", "/promises": "doc",
};

export function Places({ groups, onOpen, locked = {} }: { groups: PlaceGroup[]; onOpen?: () => void; locked?: Record<string, string> }) {
  let n = 0;
  return (
    <div className="grid gap-7">
      {groups.map((g) => (
        <section key={g.id} aria-label={g.name} className="grid gap-3">
          {/* the group's name alone (user 2026-11-24: the line beside it said what the places already say) */}
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] bg-sunk text-ink"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: g.hue.solid }} />{g.name}<span className="tabular-nums text-ink-3">{g.places.length}</span></span>
          </div>
          <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {g.places.map((p) => lockOf(locked, p.path) ? (
              // not a link and no data-place: the quick find's arrow keys pass over it
              <div key={p.path} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line text-ink-3">
                <span aria-hidden className="row-span-2 grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-2"><Lock /></span>
                <span className="flex items-center gap-2 min-w-0"><span className="text-[14px] font-bold tracking-[-0.01em] truncate">{p.name}</span><span className="sr-only">, not open yet</span></span>
                <span className="text-[12.5px] leading-[1.4]">{lockOf(locked, p.path)}</span>
              </div>
            ) : (
              <Link key={p.path} href={p.path} onClick={onOpen} data-place className="place-tile group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] bg-surface p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                style={{ "--hue": g.hue.solid, "--room": g.hue.room, "--i": n++ } as React.CSSProperties}>
                <span aria-hidden className="place-icon row-span-2 grid place-items-center size-10 rounded-[12px]" style={{ background: g.hue.room, color: g.hue.deep }}><Icon name={ICON[p.path] ?? "arrow"} size={18} /></span>
                <span className="flex items-center gap-2 min-w-0"><span className="text-[14px] font-bold tracking-[-0.01em] text-ink truncate">{p.name}</span><span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: g.hue.deep }}>→</span></span>
                <span className="text-[12.5px] leading-[1.4] text-ink-2">{p.what}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
