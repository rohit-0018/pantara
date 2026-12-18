"use client";
// The rail's places (the ten of ui/nav-places, Kirill's call 2026-11-26): a tile each, its icon and its name, the active one filled in
// persimmon with ink on it, a count badge where something waits. ⌘0 goes Home, ⌘1 to ⌘9 jump to the first nine. A place with pages
// inside it (the Market: Saved, Companies, Shortlist, Post a job) carries a small chevron that expands it beside the rail; its own pages
// light its tile. No ordinals and no "New" mark any more: a place is its name (Kirill hates signal marks, user 2026-11-27).
// A place a new company has not opened yet (modules/search/unlock) shows dimmed under a small lock; pressing it says how it opens, with
// the way to the first steps on Home and "Show everything".
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import { guideFor } from "@/modules/assistant/guide";
import { NavChoice } from "@/modules/search/ui/NavChoice";
import { parentRoute } from "./parent-route";
import { useUp } from "./UpLink";
import { ActiveSlide } from "./fx/ActiveSlide";
import { OPEN_ASSISTANT } from "./assistant-event";
import { placeOf, within, type NavPlace } from "./nav-places";
import { cueSplit } from "./SplitReveal";

export type RailPlace = NavPlace;

export function Lock({ className }: { className?: string }) {
  return <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
}

/** The keys that jump: ⌘1 to ⌘9 for the first nine places, in rail order. */
const KEYED = 9;

export function RailNav({ places, badges = {}, locked = {}, from = 0 }: { places: readonly RailPlace[]; badges?: Record<string, number>; /** a place not open yet, with how it opens */ locked?: Record<string, string>; /** the first tile's place in the rail's fold-away sequence (ui/RailFrame) */ from?: number }) {
  const path = usePathname() ?? "/";
  const router = useRouter();
  // one panel beside the rail at a time: how a locked place opens, or what is inside an expanded one. It remembers the page it was opened
  // on, so going to another page simply stops showing it.
  const [pop, setPop] = useState<{ kind: "lock" | "inside"; href: string; top: number; left: number; at: string } | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const go = (href: string) => { cueSplit(href); router.push(href); };
      if (e.key === "0") { e.preventDefault(); go("/"); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= Math.min(KEYED, places.length)) { e.preventDefault(); if (!locked[places[n - 1]!.href]) go(places[n - 1]!.href); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [places, router, locked]);
  // the panel closes on a press outside it, on Escape, and when the page changes
  useEffect(() => {
    if (!pop) return;
    const out = (e: PointerEvent) => { const t = e.target as HTMLElement; if (!popRef.current?.contains(t) && !t.closest?.("[data-pop-trigger]")) setPop(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPop(null); };
    window.addEventListener("pointerdown", out); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", out); window.removeEventListener("keydown", esc); };
  }, [pop]);
  const toggle = (kind: "lock" | "inside", href: string, el: HTMLElement) => {
    const r = (el.closest("[data-tile]") ?? el).getBoundingClientRect();
    setPop((o) => (o?.kind === kind && o.href === href && o.at === path ? null : { kind, href, top: r.top, left: r.right + 10, at: path }));
  };
  // the tile the page is under: the deepest one on the rail (a pinned Saved lights for /market/saved, not the Market), else its place
  const bare = path.split(/[?#]/)[0] || "/";
  const here = places.filter((p) => within(bare, p.href)).sort((a, z) => z.href.length - a.href.length)[0]?.href ?? placeOf(path);
  const tile = "relative grid justify-items-center gap-0.5 py-[7px] rounded-[14px] transition-colors";
  const open = pop && pop.at === path ? pop : null;
  const shown = open ? places.find((p) => p.href === open.href) : null;
  return (
    <nav aria-label="Places" className="grid gap-1 w-full px-2">
      {places.map((p, i) => {
        const active = here === p.href;
        const badge = badges[p.href] ?? 0;
        const why = locked[p.href];
        const step = { "--i": from + i } as React.CSSProperties;
        if (why) {
          return (
            <button key={p.href} type="button" data-pop-trigger data-tile data-tour={p.href} aria-expanded={open?.kind === "lock" && open.href === p.href} aria-label={`${p.label}, not open yet. ${why}`}
              onClick={(e) => toggle("lock", p.href, e.currentTarget)}
              className={`rail-item ${tile} cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)]`} style={{ color: "var(--color-ink-3)", ...step }}>
              {/* only the icon fades: the words keep the muted ink, which still meets contrast (a faded label failed axe at 2.5:1) */}
              <span aria-hidden className="relative grid opacity-40"><Icon name={p.icon} /></span>
              <span aria-hidden className="absolute top-[3px] right-[9px] grid place-items-center w-[17px] h-[17px] rounded-full bg-paper border border-line text-ink-2"><Lock /></span>
              <span aria-hidden className="text-[10px] font-semibold text-center leading-[1.15]">{p.label}</span>
            </button>
          );
        }
        const link = (
          <Link key={p.href} href={p.href} data-split data-tile={p.inner ? undefined : ""} data-tour={p.inner ? undefined : p.href} title={i < KEYED ? `${p.label}  ⌘${i + 1}` : p.label} aria-current={active ? "page" : undefined}
            className={`${p.inner ? "" : "rail-item "}${tile} isolate hover:bg-[color:var(--tint-brand)]`}
            style={{ background: active ? "var(--color-brand)" : undefined, color: active ? "#1b1420" : "var(--color-ink-2)", ...(p.inner ? {} : step) } as React.CSSProperties}>
            {active && <ActiveSlide id="rail-active" color="var(--color-brand)" radius={14} />}
            {/* the name reads "My Work, 4 waiting", not "My Work 4" (25 X-12); the badge on the icon, inverted on an active tile (Differences 11) */}
            <span className="relative grid"><Icon name={p.icon} />
              {badge > 0 && <span className="absolute -top-1.5 left-[calc(100%-5px)] min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center" style={active ? { background: "#1b1420", color: "var(--color-brand)" } : { background: "var(--color-brand)", color: "#1b1420" }} aria-hidden>{badge > 99 ? "99+" : badge}</span>}
            </span>
            <span className="text-[10px] font-semibold text-center leading-[1.15]">{p.label}</span>{/* a two-word name ("Capital markets") wraps under the icon, centred */}
            {badge > 0 && <span className="sr-only">, {badge} waiting</span>}
          </Link>
        );
        if (!p.inner) return link;
        const expanded = open?.kind === "inside" && open.href === p.href;
        return (
          // a place with pages inside it: the tile, and beside its icon the chevron that expands it (a sibling, never a button in a link)
          <div key={p.href} data-tile data-tour={p.href} className="rail-item relative" style={step}>
            {link}
            <button type="button" data-pop-trigger aria-expanded={expanded} aria-controls={expanded ? "rail-inside" : undefined} aria-label={`Inside the ${p.label}`} title={`Inside the ${p.label}`}
              onClick={(e) => toggle("inside", p.href, e.currentTarget)}
              className={`absolute top-[3px] right-[3px] z-10 grid place-items-center size-5 rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink ${active ? "text-[#1b1420] hover:bg-[#1b1420]/10" : "text-ink-3 hover:text-ink hover:bg-sunk"}`}>
              <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={`motion-safe:transition-transform ${expanded ? "rotate-180" : ""}`}><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </div>
        );
      })}
      {open && shown && createPortal(
        // fixed beside the tile, drawn at the page's top level: inside the rail it was clipped by the rail's own scroll and painted under
        // the page beside it (the Home hero covered it)
        <div ref={popRef} style={{ top: Math.max(8, Math.min(open.top, window.innerHeight - (open.kind === "lock" ? 210 : 250))), left: open.left }}
          className="fixed z-50 rounded-[18px] bg-surface border border-line shadow-[var(--lift-2)] text-left">
          {open.kind === "lock" ? (
            <div role="dialog" aria-label={`${shown.label} is not open yet`} className="w-[272px] p-4 grid gap-2.5">
              <span className="flex items-center gap-2 text-[14px] font-bold text-ink"><span className="grid place-items-center w-6 h-6 rounded-full bg-sunk text-ink-2"><Lock /></span>{shown.label} opens soon</span>
              <p className="text-[13px] leading-[1.45] text-ink-2">{locked[shown.href]}</p>
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <Link href="/#getting-around" onClick={() => setPop(null)} className="inline-flex items-center h-8 px-3.5 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-semibold">Your first steps</Link>
                <NavChoice all onDone={() => setPop(null)} className="inline-flex items-center h-8 px-3.5 rounded-full border border-line text-[12.5px] font-semibold text-ink-2 hover:text-ink cursor-pointer">Show everything</NavChoice>
              </div>
            </div>
          ) : <Inside id="rail-inside" place={shown} path={path} onGo={() => setPop(null)} />}
        </div>,
        document.body,
      )}
    </nav>
  );
}

/** What is inside a place, beside the rail: the place itself, its pages, and posting (the Market's) set apart as its own button, in the ink
 *  as on the Market's head (the persimmon stays the place you are on). */
export function Inside({ id, place, path, onGo }: { id?: string; place: RailPlace; path: string; onGo?: () => void }) {
  const inner = place.inner ?? [];
  const post = inner.find((x) => x.href === "/jobs/new");
  // the page you are on: the longest of the place's own pages that the address is under ("/directory/shortlist" is Shortlist, not Companies)
  const on = [place, ...inner].filter((x) => path === x.href || path.startsWith(`${x.href}/`)).sort((a, z) => z.href.length - a.href.length)[0]?.href;
  return (
    <nav id={id} aria-label={`Inside the ${place.label}`} className="w-[216px] p-2 grid gap-0.5">
      <Link href={place.href} data-split onClick={onGo} aria-current={on === place.href ? "page" : undefined} className="flex items-center h-9 px-2.5 rounded-[12px] text-[14px] font-bold text-ink hover:bg-sunk aria-[current=page]:bg-[color:var(--tint-brand)]">{place.label}</Link>
      {inner.filter((x) => x !== post).map((x) => (
        <Link key={x.href} href={x.href} data-split onClick={onGo} aria-current={on === x.href ? "page" : undefined}
          className="flex items-center h-9 px-2.5 rounded-[12px] text-[14px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk aria-[current=page]:bg-[color:var(--tint-brand)] aria-[current=page]:text-ink">{x.label}</Link>
      ))}
      {post && <Link href={post.href} data-split onClick={onGo} aria-current={on === post.href ? "page" : undefined} className="mt-1.5 inline-flex items-center justify-center h-9 px-4 rounded-full bg-ink text-paper text-[13.5px] font-bold hover:opacity-90">{post.label}</Link>}
    </nav>
  );
}

/** "You are in <place>" in the top bar, read from the same guide the notes and the assistant use. */
export function PlaceCrumb({ names, operator = false }: { names: Record<string, string>; /** the operator's pages are named to operators only: a member's 404 read "Operator overview" above it (26 C-29) */ operator?: boolean }) {
  const path = usePathname() ?? "/";
  const set = useUp();
  if (!operator && (path === "/ops" || path.startsWith("/ops/"))) return null;
  // the guide's own matcher first: "/jobs/:code" and "/jobs/:code/edit" both shorten to "/jobs", so a prefix map alone names a job page "Edit a job"
  const key = Object.keys(names).filter((k) => (k === "/" ? path === "/" : path === k || path.startsWith(`${k}/`))).sort((a, b) => b.length - a.length)[0];
  const name = guideFor(path)?.name ?? (key ? names[key] : null);
  const from = parentRoute(path), fromPath = from?.split("?")[0] ?? "";
  const parent = set?.path === path ? set : from && fromPath !== "/" && names[fromPath] ? { href: from, label: names[fromPath]! } : null; // a path with a page of its own, never a guessed one
  if (!name) return null;
  // the page you are on, said plainly at the head of every page; a page with a parent of its own names it first, one step up
  // on a phone a long name takes two smaller lines beside the bar's buttons, and the parent before it gives way when the two do not fit on
  // one line (Back, at its left, is the way up): the name is never cut. A zero basis there: the bar's row wraps by an item's full width
  // before anything shrinks, which dropped a long crumb to a second row
  const long = name.length > 17, crowded = !!parent && parent.label.length + name.length > 17;
  const own = <span className={`font-display font-[800] text-ink text-[19px] leading-none tracking-[-0.03em] sm:whitespace-nowrap max-sm:min-w-0 max-sm:flex-1 max-sm:basis-0 ${long ? "max-sm:text-[16px] max-sm:leading-[1.1] max-sm:text-balance" : "max-sm:whitespace-nowrap"}`}>{name}</span>;
  if (!parent || parent.label === name) return own;
  return (
    <nav aria-label="Breadcrumb" className="inline-flex items-baseline gap-1.5 min-w-0 max-sm:flex-1 max-sm:basis-0">
      <Link href={parent.href} aria-label={`Up to ${parent.label}`} className={`${crowded ? "max-sm:hidden " : ""}shrink-0 sm:max-w-[16rem] truncate font-display font-[700] text-ink-3 text-[15px] leading-none tracking-[-0.02em] hover:text-ink motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-[4px]`}>{parent.label}</Link>
      <span aria-hidden className={`${crowded ? "max-sm:hidden " : ""}text-ink-3 text-[15px] leading-none`}>/</span>
      {own}
    </nav>
  );
}


