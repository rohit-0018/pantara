"use client";
// Settings as a handful of tabs with an index on the left (a row of chips on a phone) instead of one long page. The tab follows the
// address's #section, so every link that already names a section (/settings#people, #record, #sessions…) opens the tab holding it.
// An act's own push to a #section does not fire hashchange, so saving never moves you off the tab you are on.
import { createContext, useContext, useEffect, useRef, useState } from "react";

export type SettingsTab = { id: string; label: string; sections: string[]; note?: string };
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
  return (
    <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] items-start">
      <nav aria-label="Settings sections" className="lg:sticky lg:top-4 min-w-0">
        <ul className="flex lg:grid gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 -mx-1 px-1">
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} className="shrink-0">
                <a href={`#${t.id}`} onClick={(e) => go(e, t.id)} aria-current={on ? "page" : undefined}
                  className={`flex lg:grid gap-0.5 items-center rounded-full lg:rounded-[14px] px-4 lg:px-4 h-9 lg:h-auto lg:py-2.5 text-[13.5px] font-semibold whitespace-nowrap ${on ? "bg-brand-deep text-oink" : "bg-surface lg:bg-transparent text-ink hover:bg-sunk"}`}>
                  {t.label}
                  {t.note && <span className={`hidden lg:block text-[12px] font-normal whitespace-normal ${on ? "text-oink-2" : "text-ink-3"}`}>{t.note}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div id="settings-panels" className="min-w-0 scroll-mt-4"><Active.Provider value={active}>{children}</Active.Provider></div>
    </div>
  );
}

/** One tab's rooms; hidden, not unmounted, so a half-typed form on another tab survives a switch. */
export function SettingsPanel({ tab, children }: { tab: string; children: React.ReactNode }) {
  const active = useContext(Active);
  return <div hidden={active !== tab} className="grid gap-5">{children}</div>;
}
