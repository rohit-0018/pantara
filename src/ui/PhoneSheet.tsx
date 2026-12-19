"use client";
// What More opens on a phone: every place the rail and All have on a wide screen, with the same two things there (the user 2026-12-19:
// "missing the drop down option and the pinning option"): a place opens the pages inside it, and a pin keeps a place at the top. The pins are
// the rail's own (a cookie), so a phone and a wide window of one browser agree. The five on the bar are always there, so they carry no pin.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon, type IconName } from "./icons";
import { Lock } from "./RailNav";
import { NAV, BAR, SOON, INSIDE, PINNABLE, NO_PINS, isPinned, within, type Pins } from "./nav-places";
import { lockOf } from "@/modules/search/unlock";
import { PinToggle, PinsContext } from "@/modules/search/ui/PinToggle";
import { usePins, PIN_MS } from "@/modules/search/ui/usePins";
import "@/modules/search/ui/search.css";

type Row = { href: string; name: string; icon: IconName; pin?: boolean };
const ROW = "min-h-[46px] flex items-center gap-3 rounded-[14px] text-[15px] font-semibold min-w-0";
const TILE = "w-[34px] h-[34px] rounded-[11px] grid place-items-center shrink-0";
/** a pick shuts the sheet, also when it only changes the page's own view and no navigation would */
const shut = (e: React.MouseEvent) => { if ((e.target as Element).closest("a")) (e.currentTarget as Element).closest<HTMLDetailsElement>("details[data-menu]")?.removeAttribute("open"); };

function Place({ r, badge = 0, locked }: { r: Row; badge?: number; locked: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const path = usePathname() ?? "/";
  const why = lockOf(locked, r.href);
  if (why) return ( // not open yet: said with how it opens, instead of a door that leads nowhere new
    <div className={`${ROW} px-2 py-1.5 text-ink-3`}><span aria-hidden className={`${TILE} bg-sunk text-ink-2`}><Lock /></span><span className="grid leading-[1.25]"><span>{r.name}</span><span className="text-[12px] font-normal">{why}</span></span></div>
  );
  const inner = (INSIDE[r.href] ?? []).filter((x) => !lockOf(locked, x.href));
  const here = within(path, r.href);
  return (
    <div className={`rounded-[16px] transition-colors ${open ? "bg-sunk" : ""}`}>
      <div className="flex items-center">
        <Link href={r.href} data-split aria-current={here ? "page" : undefined} className={`${ROW} flex-1 px-2 py-1.5 text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink`}>
          <span aria-hidden className={`${TILE} ${here ? "bg-brand text-[#1b1420]" : "bg-brand-soft text-brand-ink"}`}><Icon name={r.icon} size={17} /></span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{r.name}</span>
          {badge > 0 && <span className="ml-auto rounded-full bg-brand text-[#1b1420] px-1.5 text-[11px]">{badge}</span>}
        </Link>
        {inner.length > 0 && (
          <button type="button" aria-expanded={open} aria-controls={id} aria-label={`${open ? "Hide" : "Show"} the pages inside ${r.name}`} onClick={() => setOpen(!open)} className="grid place-items-center size-11 shrink-0 rounded-full text-ink-2 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
            <Icon name="chevron" size={16} className={`motion-safe:transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
          </button>
        )}
        {r.pin && <PinToggle href={r.href} name={r.name} phone />}
      </div>
      {open && (
        <ul id={id} aria-label={`Inside ${r.name}`} className="arrive grid pl-[54px] pr-0 pb-1.5">
          {inner.map((x) => (
            <li key={x.href} className="flex items-center border-t border-line first:border-t-0">
              <Link href={x.href} data-split className="flex-1 min-w-0 flex items-center min-h-11 text-[14px] font-semibold text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">{x.label}</Link>
              <PinToggle href={x.href} name={x.label} phone />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PhoneSheet({ pins: drawn, badges = {}, unread = 0, locked = {}, operator = false }: { pins: Pins; badges?: Record<string, number>; unread?: number; locked?: Record<string, string>; operator?: boolean }) {
  const { pins: now, toggle } = usePins(drawn);
  const pins = now ?? NO_PINS;
  // a row moves to its new group once its pin has landed, not under the finger
  const [laid, setLaid] = useState(pins);
  useEffect(() => { const t = window.setTimeout(() => setLaid(pins), PIN_MS); return () => window.clearTimeout(t); }, [pins]);
  const ctx = useMemo(() => ({ pins, toggle }), [pins, toggle]);
  const row = (p: (typeof NAV)[number], pin: boolean): Row => ({ href: p.href, name: p.label, icon: p.icon, pin });
  const rest = NAV.filter((p) => !BAR.includes(p.href));
  const groups: { name: string; rows: Row[] }[] = [
    { name: "Pinned", rows: [...rest.filter((p) => isPinned(laid, p.href)).map((p) => row(p, true)), ...laid.on.map((h) => ({ href: h, name: PINNABLE[h]!.label, icon: PINNABLE[h]!.icon, pin: true }))] },
    { name: "Your tabs", rows: NAV.filter((p) => BAR.includes(p.href)).map((p) => row(p, false)) },
    { name: "Not pinned", rows: rest.filter((p) => !isPinned(laid, p.href)).map((p) => row(p, true)) },
  ];
  const account: Row[] = [{ href: "/search", name: "Search", icon: "search" }, { href: "/notifications", name: "Notifications", icon: "bell", pin: true }, { href: "/settings", name: "You · settings", icon: "sliders", pin: true },
    ...(operator ? [{ href: "/ops", name: "Operator", icon: "shield" as const }] : []), { href: "/help", name: "Help", icon: "help", pin: true }, { href: "/promises", name: "Terms", icon: "doc", pin: true }];
  const head = (t: string) => <h3 className="text-[12.5px] font-semibold text-ink-3 px-1">{t}</h3>;
  return (
    <PinsContext.Provider value={ctx}>
      <div className="grid gap-4" onClick={shut}>
        {groups.filter((g) => g.rows.length > 0).map((g) => <section key={g.name} aria-label={g.name} className="grid gap-0.5">{head(g.name)}{g.rows.map((r) => <Place key={r.href} r={r} badge={badges[r.href] ?? 0} locked={locked} />)}</section>)}
        <section aria-label="Coming soon" className="grid gap-0.5">
          {head("Coming soon")}
          {/* shown, greyed, never a link */}
          {SOON.map((s) => <div key={s.path} className={`${ROW} px-2 py-1.5 text-ink-3`}><span aria-hidden className={`${TILE} bg-sunk font-[800] text-[13px]`}>{s.label.slice(0, 1)}</span><span>{s.label}</span></div>)}
        </section>
        <section aria-label="Your account" className="grid gap-0.5">{head("Your account")}{account.map((r) => <Place key={r.href} r={r} badge={r.href === "/notifications" ? unread : 0} locked={{}} />)}</section>
      </div>
    </PinsContext.Provider>
  );
}
