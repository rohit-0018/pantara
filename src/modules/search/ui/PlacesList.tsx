// The places, grouped by what you came to do: a tag in the group's deep hue and a tile per place with its icon in the group's room. Drawn
// on /search and inside the quick-find panel; a click on a tile may close the panel. Each group shows how each place stands for the viewer
// (user 2026-11-25: "each section show the available ones, the ones that are locked and ones that are premium"): open places first as they
// always were; then a place a bigger plan holds, on its plan's colour with a crown and the plan's name, still a link (the page says what
// the plan adds); then a place a new company has not opened yet (../unlock), dashed, under a lock, saying how it opens.
import Link from "next/link";
import { Icon, type IconName } from "@/ui/icons";
import { PREMIUM, type PlaceGroup } from "./places";
import { lockOf } from "../unlock";
import { Lock } from "@/ui/RailNav";
import "./search.css";

/** Each place's icon, shared with the quick find's stages (./Stages). */
export const PLACE_ICON: Record<string, IconName> = {
  "/market": "market", "/market/saved": "check", "/directory": "building", "/directory/shortlist": "people", "/prices": "chart",
  "/": "home", "/work": "work", "/jobs/new": "doc", "/inbox": "inbox", "/inbox/requests": "ask", "/projects": "folder", "/studio": "bolt",
  "/money": "money", "/premium": "crown", "/record": "shield", "/wire": "wire", "/network": "sprout", "/societies": "people", "/societies/new": "people",
  "/race": "flame", "/seo": "search", "/assistant": "ask", "/notifications": "bell", "/settings": "sliders", "/help": "help", "/trust": "shield", "/promises": "doc",
};

/** A plan's own colour: House's purple (premium/ui/plan-hue), the colour its crown wears everywhere. */
const PLAN = { solid: "var(--color-d-fe)", room: "var(--color-d-fe-room)", deep: "var(--color-d-fe-deep)" };

type Standing = "open" | "premium" | "locked";
/** How a place stands for this viewer: not open yet, held by a plan they are not on, or open. An unknown plan (the /search page) keeps
 *  nothing back: the place shows its crown only. */
function standing(path: string, locked: Record<string, string>, plan: string | null): Standing {
  if (lockOf(locked, path)) return "locked";
  const p = PREMIUM[path];
  return p && plan && !p.has(plan) ? "premium" : "open";
}
const RANK: Record<Standing, number> = { open: 0, premium: 1, locked: 2 };
/** A place a bigger plan holds and this viewer's plan does not, locked or not (null plan: unknown, nothing is kept back). */
const heldBack = (path: string, plan: string | null) => { const p = PREMIUM[path]; return !!p && !!plan && !p.has(plan); };
const CROWN_BADGE = "absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full text-[#1b1420]";

export function Places({ groups, onOpen, locked = {}, plan = null }: { groups: PlaceGroup[]; onOpen?: () => void; locked?: Record<string, string>; /** the viewer's plan code */ plan?: string | null }) {
  let n = 0;
  return (
    <div className="grid gap-7">
      {groups.map((g) => {
        // open first, then what a plan holds, then what is not open yet: each kind together, in the group's own order within it
        const rows = g.places.map((p, i) => ({ p, i, s: standing(p.path, locked, plan) })).sort((a, z) => RANK[a.s] - RANK[z.s] || a.i - z.i);
        const shut = rows.filter((r) => r.s === "locked").length, held = rows.filter((r) => heldBack(r.p.path, plan)).length;
        return (
          <section key={g.id} aria-label={g.name} className="grid gap-3">
            {/* the group's name and count; what is kept back in it, said after */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] bg-sunk text-ink"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: g.hue.solid }} />{g.name}<span className="tabular-nums text-ink-3">{g.places.length}</span></span>
              {held > 0 && <span className="inline-flex items-center gap-1 text-[12px] font-semibold" style={{ color: PLAN.deep }}><Icon name="crown" size={12} />{held} premium</span>}
              {shut > 0 && <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-3"><Lock />{shut} locked</span>}
            </div>
            <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {rows.map(({ p, s }) => {
                const icon = PLACE_ICON[p.path] ?? "arrow";
                const crown = PREMIUM[p.path];
                if (s === "locked") return (
                  // not a link and no data-place: the quick find's arrow keys pass over it
                  <div key={p.path} className="place-locked grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line" style={{ "--i": n++ } as React.CSSProperties}>
                    <span aria-hidden className="row-span-2 relative grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-3"><span className="grid opacity-50"><Icon name={icon} size={18} /></span>
                      <span className="absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full bg-paper text-ink-2 shadow-[0_0_0_1px_var(--color-line)]"><Lock /></span></span>
                    <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink-2 min-w-0">{p.name}</span>
                      <span className="ml-auto shrink-0 inline-flex items-center h-5 px-2 rounded-full bg-sunk text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-3">Locked</span><span className="sr-only">, not open yet</span></span>
                    <span className="grid gap-1 text-[12.5px] leading-[1.4] text-ink-3">{lockOf(locked, p.path)}
                      {heldBack(p.path, plan) && <span className="inline-flex items-center gap-1 font-semibold" style={{ color: PLAN.deep }}><Icon name="crown" size={12} />Part of {crown!.plan}</span>}</span>
                  </div>
                );
                if (s === "premium") return (
                  <Link key={p.path} href={p.path} onClick={onOpen} data-place className="place-tile place-premium group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                    style={{ "--hue": PLAN.solid, "--room": PLAN.room, "--i": n++ } as React.CSSProperties}>
                    <span aria-hidden className="place-icon row-span-2 relative grid place-items-center size-10 rounded-[12px]" style={{ background: PLAN.room, color: PLAN.deep }}><Icon name={icon} size={18} />
                      <span className={CROWN_BADGE} style={{ background: PLAN.solid }}><Icon name="crown" size={11} /></span></span>
                    <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span>
                      <span className="ml-auto shrink-0 inline-flex items-center gap-1 h-5 px-2 rounded-full text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#1b1420]" style={{ background: PLAN.solid }}><Icon name="crown" size={11} />{crown!.plan}</span></span>
                    <span className="text-[12.5px] leading-[1.4] text-ink-2">Part of {crown!.plan}. {p.what}</span>
                  </Link>
                );
                return (
                  <Link key={p.path} href={p.path} onClick={onOpen} data-place className="place-tile group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] bg-surface p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                    style={{ "--hue": g.hue.solid, "--room": g.hue.room, "--i": n++ } as React.CSSProperties}>
                    <span aria-hidden className="place-icon row-span-2 relative grid place-items-center size-10 rounded-[12px]" style={{ background: g.hue.room, color: g.hue.deep }}><Icon name={icon} size={18} />
                      {/* premium and in the viewer's plan: the crown on the icon says so */}
                      {crown && <span className={CROWN_BADGE} style={{ background: PLAN.solid }}><Icon name="crown" size={11} /></span>}</span>
                    <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span>
                      {crown && <span className="sr-only">, premium: part of {crown.plan}</span>}
                      <span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: g.hue.deep }}>→</span></span>
                    <span className="text-[12.5px] leading-[1.4] text-ink-2">{p.what}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
