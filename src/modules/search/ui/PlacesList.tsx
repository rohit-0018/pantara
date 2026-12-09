// The places, grouped by what you came to do: a tag in the group's deep hue and a tile per place with its icon in the group's room. Drawn
// on /search and inside the quick find; a click on a tile may close the panel. Each group shows how each place stands for the viewer
// (user 2026-11-25: "each section show the available ones, the ones that are locked"): open places first; then a place a new company has
// not opened yet (../unlock), dashed, under a lock, saying how it opens. A place with pages inside it opens them under its own expand
// (./Inside: Kirill's call 2026-11-26, user 2026-11-27), and Network and the Race show greyed as coming soon, never a link.
import Link from "next/link";
import { Icon, type IconName } from "@/ui/icons";
import type { Place, PlaceGroup } from "./places";
import { lockOf } from "../unlock";
import { Lock } from "@/ui/RailNav";
import { WithInside } from "./Inside";
import "./search.css";

/** Each place's icon, shared with the quick find's stages (./Stages). */
export const PLACE_ICON: Record<string, IconName> = {
  "/": "home", "/work": "work", "/wire": "wire", "/market": "market", "/studio": "bolt", "/inbox": "inbox", "/contacts": "contacts", "/societies": "people",
  "/money": "money", "/premium": "crown", "/capital": "chart", "/network": "sprout", "/race": "flame",
  "/notifications": "bell", "/settings": "sliders", "/help": "help", "/trust": "shield", "/promises": "doc",
};

const d = (t: string) => ({ solid: `var(--color-d-${t})`, room: `var(--color-d-${t}-room)`, deep: `var(--color-d-${t}-deep)` });
/** Each place's own colour (user 2026-11-27: "icon should be cleaner, with colour should be good"): its icon is a flat square of it with a
 *  white glyph, and its tile's tint and its card's ring take it too, so no two places share a pale square any more. The account's doors
 *  share one quiet slate. */
export const PLACE_HUE: Record<string, { solid: string; room: string; deep: string }> = {
  "/": { solid: "var(--color-brand)", room: "var(--color-brand-soft)", deep: "var(--color-brand-ink)" },
  "/work": d("tk"), "/wire": d("sc"), "/market": d("pr"), "/studio": d("fe"), "/inbox": d("in"), "/contacts": d("it"), "/societies": d("rs"),
  "/money": d("gr"), "/premium": d("le"), "/capital": d("cp"),
  "/notifications": d("cm"), "/settings": d("cm"), "/help": d("cm"), "/trust": d("cm"), "/promises": d("cm"),
};


/** A place that is coming: shown, greyed, never a link (and no data-place: the quick find's arrow keys pass over it). */
export function SoonTile({ place, i }: { place: Place; i: number }) {
  return (
    <div className="place-locked grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line" style={{ "--i": i } as React.CSSProperties}>
      <span aria-hidden className="row-span-2 grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-3"><span className="grid opacity-50"><Icon name={PLACE_ICON[place.path] ?? "arrow"} size={18} /></span></span>
      <span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink-2">{place.name}<span className="sr-only">.</span></span>
      <span className="text-[12.5px] leading-[1.4] text-ink-3">Coming soon</span>
    </div>
  );
}

export function Places({ groups, onOpen, locked = {} }: { groups: PlaceGroup[]; onOpen?: () => void; locked?: Record<string, string> }) {
  let n = 0;
  return (
    <div className="grid gap-7">
      {groups.map((g) => {
        // open first, then what is not open yet: each kind together, in the group's own order within it
        const rows = g.places.map((p, i) => ({ p, i, shut: !!lockOf(locked, p.path) })).sort((a, z) => Number(a.shut) - Number(z.shut) || a.i - z.i);
        const shut = rows.filter((r) => r.shut).length;
        return (
          <section key={g.id} aria-label={g.name} className="grid gap-3">
            {/* the group's name and count; what is kept back in it, said after */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[12px] font-semibold bg-sunk text-ink">{g.name}<span className="tabular-nums text-ink-3">{g.places.length}</span></span>
              {shut > 0 && <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-3"><Lock />{shut} locked</span>}
            </div>
            <div className="grid gap-2.5 items-start grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {rows.map(({ p, shut: isShut }) => {
                const icon = PLACE_ICON[p.path] ?? "arrow";
                const h = PLACE_HUE[p.path] ?? g.hue;
                if (p.soon) return <SoonTile key={p.path} place={p} i={n++} />;
                if (isShut) return (
                  // not a link and no data-place: the quick find's arrow keys pass over it
                  <div key={p.path} className="place-locked grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line" style={{ "--i": n++ } as React.CSSProperties}>
                    <span aria-hidden className="row-span-2 relative grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-3"><span className="grid opacity-50"><Icon name={icon} size={18} /></span>
                      <span className="absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full bg-paper text-ink-2 shadow-[0_0_0_1px_var(--color-line)]"><Lock /></span></span>
                    <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink-2 min-w-0">{p.name}</span>
                      <span className="ml-auto shrink-0 inline-flex items-center h-5 px-2 rounded-full bg-sunk text-[12px] font-semibold text-ink-3">Locked</span><span className="sr-only">, not open yet</span></span>
                    <span className="text-[12.5px] leading-[1.4] text-ink-3">{lockOf(locked, p.path)}</span>
                  </div>
                );
                return (
                  <WithInside key={p.path} place={p} hue={h} onOpen={onOpen} locked={locked}>
                    <Link href={p.path} onClick={onOpen} data-place data-split className="place-tile group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] bg-surface p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                      style={{ "--hue": h.solid, "--room": h.room, "--i": n++ } as React.CSSProperties}>
                      <span aria-hidden className="place-icon row-span-2 relative grid place-items-center size-10 rounded-[12px] text-white" style={{ background: h.solid }}><Icon name={icon} size={18} /></span>
                      <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span>
                        <span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: h.deep }}>→</span></span>
                      <span className="text-[12.5px] leading-[1.4] text-ink-2">{p.what}</span>
                    </Link>
                  </WithInside>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
