"use client";
// Settings as a handful of tabs with an index on the left, in groups with an icon each and a dot where something waits (a row of chips on
// a phone), instead of one long page. The tab follows the
// address's #section, so every link that already names a section (/settings#people, #record, #sessions…) opens the tab holding it.
// An act's own push to a #section does not fire hashchange, so saving never moves you off the tab you are on.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { Icon, type IconName } from "@/ui/icons";

export type SettingsTab = { id: string; label: string; sections: string[]; group: string; icon: IconName;
  /** something waits here: a dot, and these words for a screen reader */ flag?: string; /** a figure beside the name (people, the score) */ count?: number | string };
const Active = createContext<string>("");

const tabFor = (tabs: SettingsTab[], hash: string) => {
  const h = decodeURIComponent(hash.replace(/^#/, ""));
  return tabs.find((t) => t.id === h || t.sections.includes(h))?.id ?? null;
};

export function SettingsTabs({ tabs, children }: { tabs: SettingsTab[]; children: React.ReactNode }) {
  const [active, setActive] = useState(tabs[0]!.id);
  const [arrived, setArrived] = useState(0);
  const list = useRef(tabs);
  useEffect(() => { list.current = tabs; }, [tabs]);
  // the router scrolls to a #section before its tab shows; once it does, it is scrolled to unless already in view (Differences 12)
  useEffect(() => {
    const el = arrived ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
    if (el instanceof HTMLDetailsElement) el.open = true; // the full list folds under the Overview; its own address opens it
    const top = el?.getBoundingClientRect().top;
    if (el && top !== undefined && (top < 0 || top > window.innerHeight / 2)) el.scrollIntoView({ block: "start" });
  }, [arrived]);
  useEffect(() => {
    const sync = () => { const t = tabFor(list.current, window.location.hash); if (t) { setActive(t); setArrived((n) => n + 1); } };
    const first = window.setTimeout(sync, 0); // the address a person arrived with; a timer, so the first paint is the server's
    // a Next <Link> to /settings#… from this page (the top bar's company switch) moves the address without a hashchange
    const onClick = (e: MouseEvent) => { if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = (e.target as Element | null)?.closest?.("a[href]"); if (a && /^\/settings#/.test(a.getAttribute("href") ?? "")) window.setTimeout(sync, 80); }; // after the router has moved the address
    window.addEventListener("hashchange", sync);
    document.addEventListener("click", onClick);
    return () => { window.clearTimeout(first); window.removeEventListener("hashchange", sync); document.removeEventListener("click", onClick); };
  }, []);
  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
    document.getElementById("settings-panels")?.scrollIntoView({ block: "nearest" });
  };
  const groups = [...new Set(tabs.map((t) => t.group))];
  const link = (t: SettingsTab, chip: boolean) => {
    const on = t.id === active;
    return (
      // relative: the sr-only flag words are absolute, and with no positioned box above them they escaped the chip row's scroll and
      // widened the page at 390 whenever a tab carried a flag (the verification check not done)
      <a href={`#${t.id}`} onClick={(e) => go(e, t.id)} aria-current={on ? "page" : undefined}
        className={chip ? `relative isolate flex items-center gap-2 h-10 px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap ${on ? "text-brand-ink" : "bg-surface text-ink"}`
          : `relative isolate flex items-center gap-3 min-h-11 px-3.5 rounded-[14px] text-[14px] font-semibold ${on ? "text-brand-ink" : "text-ink hover:bg-sunk"}`}>
        {on && <ActiveSlide id={chip ? "settings-chip" : "settings-tab"} className="bg-brand-soft" radius={chip ? 999 : 14} />}
        {!chip && <Icon name={t.icon} />}
        <span className="flex-1">{t.label}</span>
        {t.flag && <><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 bg-brand" /><span className="sr-only">, {t.flag}</span></>}
        {!t.flag && t.count !== undefined && <span className="font-mono text-[12px] font-medium text-ink-3">{t.count}</span>}
      </a>
    );
  };
  return (
    <div className="grid gap-5 lg:gap-8 lg:grid-cols-[256px_minmax(0,1fr)] items-start">
      <nav aria-label="Settings sections" className="lg:sticky lg:top-[88px] min-w-0">
        <ul className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">{tabs.map((t) => <li key={t.id} className="shrink-0">{link(t, true)}</li>)}</ul>
        <div className="hidden lg:grid gap-[18px]">
          {groups.map((g) => (
            <div key={g} className="grid gap-0.5">
              <p aria-hidden className="px-3.5 pb-1.5 text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">{g}</p>
              <ul aria-label={g} className="grid gap-0.5">{tabs.filter((t) => t.group === g).map((t) => <li key={t.id}>{link(t, false)}</li>)}</ul>
            </div>
          ))}
        </div>
      </nav>
      <div id="settings-panels" className="min-w-0 scroll-mt-[88px]"><Active.Provider value={active}>{children}</Active.Provider></div>
    </div>
  );
}

/** One tab's rooms; hidden, not unmounted, so a half-typed form on another tab survives a switch. */
export function SettingsPanel({ tab, children }: { tab: string; children: React.ReactNode }) {
  const active = useContext(Active);
  return <div hidden={active !== tab} className="grid gap-5">{children}</div>;
}
