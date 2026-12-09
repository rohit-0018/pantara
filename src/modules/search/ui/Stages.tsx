// Everywhere you can get to (the rail's All, ⌘K), as the prototype's switcher draws it (legacy/src/components/Switcher.tsx, user 2026-11-25:
// "simple tabs with icons, title and a one-line description"): the navigation's places (ui/nav-places, the client's call 2026-11-26) in three
// plain groups, Work, Money and People (./places; user 2026-11-27: the stages by what unlocks when "don't make sense, we need to categorize
// it more cleanly"), each in the rail's order, then what is coming, greyed, then the account's own doors (client 2026-11-30: coming soon above the
// account; it was last, user 2026-11-27). A place not open yet keeps its dashed tile saying how it opens (../unlock), and while any place waits, one line on top says what
// opens next. A place with pages inside it opens them under its own expand (./Inside). Typing narrows every part of it.
import Link from "next/link";
import { memo } from "react";
import { Icon } from "@/ui/icons";
import { Lock } from "@/ui/RailNav";
import { NAV } from "@/ui/nav-places";
import { PLACE_GROUPS, filterPlaces, type Place, type PlaceGroup } from "./places";
import { PLACE_ICON, PLACE_HUE, SoonTile } from "./PlacesList";
import { WithInside } from "./Inside";
import { PinToggle } from "./PinToggle";
import { lockOf, STEPS, stepOf } from "../unlock";

/** Each place's group colour (./places), for a place without a colour of its own in PLACE_HUE. */
const GROUP_HUE: Record<string, PlaceGroup["hue"]> = Object.fromEntries(PLACE_GROUPS.flatMap((g) => g.places.map((p) => [p.path, g.hue])));

/** One line a tile says, a few words long (the prototype's notes; the guide's longer line stays for /search and the assistant). */
const NOTE: Record<string, string> = {
  "/": "what waits on you today", "/work": "take a job, or issue one", "/wire": "what just happened", "/market": "read every open job",
  "/studio": "one sentence, cut into jobs", "/inbox": "people, rooms and messages", "/contacts": "everyone you know, on every channel", "/societies": "rooms that decide who gets in",
  "/money": "held, owed and settled", "/premium": "what each plan allows", "/capital": "raises, for checked investors",
  "/notifications": "everything that needs you", "/settings": "you, your company, sign-in", "/help": "answers, or a person", "/trust": "report, or follow a disagreement",
  "/promises": "the terms you accepted",
};

/** The order places take inside each group: the rail's (ui/nav-places). */
const rank = (p: Place) => { const i = NAV.findIndex((n) => n.href === p.path); return i < 0 ? NAV.length : i; };

/** What opens next for a company still on its way (../unlock STEPS): the earliest step any waiting place needs, said in one line. */
function nextStep(locked: Record<string, string>) {
  const steps = Object.keys(locked).map(stepOf).filter((s): s is number => s !== null);
  return steps.length ? STEPS[Math.min(...steps)] ?? null : null;
}

const GRID = "grid gap-2.5 items-start grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const H = "font-display font-[800] text-[18px] tracking-[-0.02em]";

export function Stages({ q, locked, onOpen }: { q: string; locked: Record<string, string>; onOpen: () => void }) {
  const match = new Set(filterPlaces(q).flatMap((g) => g.places.map((p) => p.path)));
  const of = (id: string) => (PLACE_GROUPS.find((g) => g.id === id)?.places ?? []).filter((p) => match.has(p.path)).sort((a, b) => rank(a) - rank(b));
  const groups = PLACE_GROUPS.filter((g) => g.id !== "account" && g.id !== "soon").map((g) => ({ g, shown: of(g.id) })).filter((x) => x.shown.length);
  const account = of("account");
  const soon = of("soon");
  const next = q.trim() ? null : nextStep(locked);
  let n = 0;
  return (
    <div className="grid gap-8 pb-1">
      {/* while a place waits, what opens it next, in one line (the stages' headings said it before, one per step) */}
      {next && (
        <p className="flex items-start gap-2.5 rounded-[14px] bg-sunk px-3.5 py-2.5 text-[13px] leading-[1.45] text-ink-2">
          <span aria-hidden className="mt-0.5 shrink-0 text-ink-3"><Lock /></span>
          <span><b className="font-semibold text-ink">Next: </b>{next.todo}. It opens {next.opens}.</span>
        </p>
      )}
      {groups.map(({ g, shown }) => (
        <section key={g.id} aria-label={g.name} className="grid gap-3">
          <h3 className={`${H} text-ink`}>{g.name}</h3>{/* the name alone, no line under it (user 2026-11-27: "remove all the sub titles") */}
          <div className={GRID}>{shown.map((p) => <Tile key={p.path} p={p} why={lockOf(locked, p.path)} i={n++} onOpen={onOpen} locked={locked} q={q} />)}</div>
        </section>
      ))}
      {/* what is coming, above the account (client 2026-11-30; it was last of all, user 2026-11-27) */}
      {soon.length > 0 && (
        <section aria-label="Coming soon" className="grid gap-3">
          <h3 className={`${H} text-ink-2`}>Coming soon</h3>
          <div className={GRID}>{soon.map((p) => <SoonTile key={p.path} place={p} i={n++} />)}</div>
        </section>
      )}
      {account.length > 0 && (
        <section aria-label="Your account" className="grid gap-3">
          <h3 className={`${H} text-ink`}>Your account</h3>
          <div className={GRID}>{account.map((p) => <Tile key={p.path} p={p} why={null} i={n++} onOpen={onOpen} locked={locked} q={q} />)}</div>
        </section>
      )}
    </div>
  );
}

/** A place as the panel has always drawn it: a surface card, its icon a flat square of its own colour with a white glyph, its name, one
 *  line and an arrow, with the pages inside it under its expand; under a lock, dashed and grey, saying how it opens. */
// a tile draws again only when its own props change: a pin pressed or a key typed no longer redraws every tile (the menu's lag, 2026-12-03)
const Tile = memo(function Tile({ p, why, i, onOpen, locked, q }: { p: Place; why: string | null; i: number; onOpen: () => void; locked: Record<string, string>; q: string }) {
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
        <span className="flex items-start gap-2 min-w-0 md:pr-7"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span><span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: h.deep }}>&rarr;</span></span>
        <span className="text-[12.5px] leading-[1.4] text-ink-2">{NOTE[p.path] ?? p.what}</span>
      </Link>
      {/* pin it to the rail or take it off (client 2026-11-30); a sibling of the link, never a button inside it */}
      <PinToggle href={p.path} name={p.name} className="absolute top-2.5 right-2.5" />
    </WithInside>
  );
});
