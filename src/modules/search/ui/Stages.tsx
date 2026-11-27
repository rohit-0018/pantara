// Everywhere you can get to (the rail's All, ⌘K), as the prototype's switcher draws it (legacy/src/components/Switcher.tsx, user 2026-11-25:
// "simple tabs with icons, title and a one-line description"): the navigation's ten places (ui/nav-places, Kirill's call 2026-11-26) as a
// progression, top to bottom: what every company has from the first day, then what its first job, its first money and its first confirmed
// job open (../unlock). A place with pages inside it (the Market, the Studio, the Inbox, Societies, Settings) opens them under its own
// expand (./Inside, user 2026-11-27); Network and the Race follow,
// greyed, as coming soon; then the account's own doors. Each stage says whether you are there; typing narrows every part of it. Drawn in
// the app's own look: the panel's surface tiles with the icon in its group's room, the app's pill for each stage, the brand for where you
// are and what is done.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Lock } from "@/ui/RailNav";
import { NAV } from "@/ui/nav-places";
import { PLACE_GROUPS, filterPlaces, type Place, type PlaceGroup } from "./places";
import { PLACE_ICON, PLACE_HUE, SoonTile } from "./PlacesList";
import { WithInside } from "./Inside";
import { lockOf, STEPS, stepOf } from "../unlock";

/** Each place's group colour (./places), for a place without a colour of its own in PLACE_HUE. */
const GROUP_HUE: Record<string, PlaceGroup["hue"]> = Object.fromEntries(PLACE_GROUPS.flatMap((g) => g.places.map((p) => [p.path, g.hue])));

/** One line a tile says, a few words long (the prototype's notes; the guide's longer line stays for /search and the assistant). */
const NOTE: Record<string, string> = {
  "/": "what waits on you today", "/work": "take a job, or issue one", "/wire": "what just happened", "/market": "read every open job",
  "/studio": "one sentence, cut into jobs", "/inbox": "people, rooms and messages", "/societies": "rooms that decide who gets in",
  "/money": "held, owed and settled", "/premium": "what each plan allows", "/capital": "raises, for checked investors",
  "/notifications": "everything that needs you", "/settings": "you, your company, sign-in", "/help": "answers, or a person", "/trust": "report, or follow a disagreement",
  "/promises": "the terms you accepted",
};

/** The order places take inside each stage: the rail's (ui/nav-places). */
const rank = (p: Place) => { const i = NAV.findIndex((n) => n.href === p.path); return i < 0 ? NAV.length : i; };

type Stage = { tag: string; name: string; how: string; places: Place[]; reached: boolean; detail: string };

export function Stages({ q, locked, onOpen }: { q: string; locked: Record<string, string>; onOpen: () => void }) {
  const match = new Set(filterPlaces(q).flatMap((g) => g.places.map((p) => p.path)));
  const places = PLACE_GROUPS.filter((g) => g.id !== "account" && g.id !== "soon").flatMap((g) => g.places);
  const soon = (PLACE_GROUPS.find((g) => g.id === "soon")?.places ?? []).filter((p) => match.has(p.path));
  const account = (PLACE_GROUPS.find((g) => g.id === "account")?.places ?? []).filter((p) => match.has(p.path));
  // every place sits in the step that opens it (none: the first day)
  const at = (p: Place) => (stepOf(p.path) ?? -1) + 1;
  const open = (ps: Place[]) => ps.every((p) => !lockOf(locked, p.path));
  const of = (i: number) => places.filter((p) => at(p) === i).sort((a, b) => rank(a) - rank(b));
  const stages: Stage[] = [
    { tag: "01 · Open", name: "From the first day", how: "Every company has these from its first sign-in.", places: of(0), reached: true, detail: "Open" },
    ...STEPS.map((s, i) => ({
      tag: `0${i + 2} · ${["Working", "Paid", "Standing"][i]}`, name: ["Once you have your first job", "When money first moves", "After your first confirmed job"][i]!,
      how: `${s.todo}.`, places: of(i + 1), reached: open(of(i + 1)), detail: open(of(i + 1)) ? "Open" : "Locked",
    })),
  ];
  // a progression only goes forward: reaching a later step means every one before it is passed (legacy progression.ts)
  for (let i = 2; i >= 1; i--) if (stages[i + 1]!.reached && !stages[i]!.reached) stages[i] = { ...stages[i]!, reached: true, detail: "Open" };
  const here = [0, 1, 2, 3].filter((i) => stages[i]!.reached).pop() ?? 0;
  const shownStages = stages.map((st) => ({ st, shown: st.places.filter((p) => match.has(p.path)) })).filter((x) => x.shown.length);
  let n = 0;
  return (
    <div className="grid gap-0">
      {shownStages.map(({ st, shown }, si) => (
        <section key={st.tag} aria-label={`${st.name}: ${st.detail}`} className="grid grid-cols-[34px_minmax(0,1fr)] gap-4">
          {/* the line down the side and the mark that says whether you got here */}
          <div aria-hidden className="relative grid justify-items-center">
            <span className={`absolute inset-y-0 w-0.5 ${st.reached ? "bg-brand" : "bg-line"}`} />
            <span className={`relative grid place-items-center size-[26px] mt-3.5 rounded-full ${st.reached ? "bg-brand text-[#1b1420]" : "bg-paper text-ink-3 shadow-[inset_0_0_0_2px_var(--color-line)]"}`}>
              {st.reached ? <Icon name="check" size={14} /> : <Lock />}
            </span>
          </div>
          <div className={`grid gap-3 pt-3 ${si === shownStages.length - 1 && !soon.length && !account.length ? "pb-1" : "pb-8"}`}>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="inline-flex items-center self-center h-6 px-2.5 rounded-full bg-sunk text-[12px] font-semibold text-ink">{st.tag}</span>
              <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">{st.name}</h3>
              {stages.indexOf(st) === here && <span className="self-center inline-flex items-center h-6 px-2.5 rounded-full bg-brand text-[#1b1420] text-[12px] font-semibold">You are here</span>}
            </div>
            <p className="text-[13px] leading-[1.45] text-ink-2 max-w-[74ch]">{st.how}</p>
            <div className="grid gap-2.5 items-start grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shown.map((p) => <Tile key={p.path} p={p} why={lockOf(locked, p.path)} i={n++} onOpen={onOpen} locked={locked} q={q} />)}
            </div>
          </div>
        </section>
      ))}
      {account.length > 0 && (
        <section aria-label="Your account" className={`grid gap-3 pl-[50px] pt-2 ${soon.length ? "pb-8" : "pb-1"}`}>
          <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">Your account</h3>
          <div className="grid gap-2.5 items-start grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{account.map((p) => <Tile key={p.path} p={p} why={null} i={n++} onOpen={onOpen} locked={locked} q={q} />)}</div>
        </section>
      )}
      {/* what is coming, last of all, under the account (user 2026-11-27: "put under at the last") */}
      {soon.length > 0 && (
        <section aria-label="Coming soon" className="grid gap-3 pl-[50px] pt-2 pb-1">
          <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink-2">Coming soon</h3>
          <div className="grid gap-2.5 items-start grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{soon.map((p) => <SoonTile key={p.path} place={p} i={n++} />)}</div>
        </section>
      )}
    </div>
  );
}

/** A place as the panel has always drawn it: a surface card, its icon a flat square of its own colour with a white glyph, its name, one
 *  line and an arrow, with the pages inside it under its expand; under a lock, dashed and grey, saying how it opens. */
function Tile({ p, why, i, onOpen, locked, q }: { p: Place; why: string | null; i: number; onOpen: () => void; locked: Record<string, string>; q: string }) {
  const h = PLACE_HUE[p.path] ?? GROUP_HUE[p.path] ?? PLACE_GROUPS[0]!.hue;
  const icon = PLACE_ICON[p.path] ?? "arrow";
  if (why) return (
    // not a link and no data-place: the quick find's arrow keys pass over it
    <div className="place-locked grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line" style={{ "--i": i } as React.CSSProperties}>
      <span aria-hidden className="row-span-2 relative grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-3"><span className="grid opacity-50"><Icon name={icon} size={18} /></span>
        <span className="absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full bg-paper text-ink-2 shadow-[0_0_0_1px_var(--color-line)]"><Lock /></span></span>
      <span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink-2">{p.name}<span className="sr-only">, not open yet</span></span>
      <span className="text-[12.5px] leading-[1.4] text-ink-3">{why}</span>
    </div>
  );
  return (
    <WithInside place={p} hue={h} q={q} onOpen={onOpen} locked={locked}>
      <Link href={p.path} onClick={onOpen} data-place data-split className="place-tile group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] bg-surface p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        style={{ "--hue": h.solid, "--room": h.room, "--i": i } as React.CSSProperties}>
        <span aria-hidden className="place-icon row-span-2 grid place-items-center size-10 rounded-[12px] text-white" style={{ background: h.solid }}><Icon name={icon} size={18} /></span>
        <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span><span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: h.deep }}>&rarr;</span></span>
        <span className="text-[12.5px] leading-[1.4] text-ink-2">{NOTE[p.path] ?? p.what}</span>
      </Link>
    </WithInside>
  );
}
