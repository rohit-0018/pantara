"use client";
// A record as a row of tabs over one long overview (client call 2026-10-19, items 6–7; the prototype's record is one page): the overview
// holds the work, what was written about it and what is attached, and a tab that names a part of it is a jump link into it; the score's
// workings and the people keep panels of their own. Every panel is rendered by the server and only hidden, so a link, search or screen
// reader still finds all of it. The tab follows the address's #section, so the links that already name one (#score, #wall, #people) work.
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { createContext, useContext, useEffect, useRef, useState } from "react";

/** `into`: the tab is a jump link to the section `id` inside that panel, never a panel itself. */
export type RecordTab = { id: string; label: string; count?: number; sections?: string[]; into?: string };
const Active = createContext<string>("");

const tabFor = (tabs: RecordTab[], hash: string) => {
  const h = decodeURIComponent(hash.replace(/^#/, ""));
  const t = tabs.find((x) => x.id === h || x.sections?.includes(h));
  return t ? t.into ?? t.id : null;
};
const scrollTo = (id: string) => window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 0);

export function RecordTabs({ tabs, bar = false, className = "-mx-1 px-1 py-2", children }: { tabs: RecordTab[]; /** a member's sticky top bar (56px) is over the page: the tabs stick under it, not behind it */ bar?: boolean; /** the strip's own room: the record's middle column draws it as the Wire's head, a hairline under it */ className?: string; children: React.ReactNode }) {
  const [active, setActive] = useState(tabs[0]!.id);
  const list = useRef(tabs);
  useEffect(() => { list.current = tabs; }, [tabs]);
  useEffect(() => {
    const sync = () => {
      const t = tabFor(list.current, window.location.hash);
      if (!t) return;
      setActive(t);
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (h && h !== t) scrollTo(h); // a section inside the tab
    };
    const first = window.setTimeout(sync, 0); // the address a person arrived with; a timer, so the first paint is the server's
    window.addEventListener("hashchange", sync);
    return () => { window.clearTimeout(first); window.removeEventListener("hashchange", sync); };
  }, []);
  const go = (e: React.MouseEvent, t: RecordTab) => {
    e.preventDefault();
    if (t.into) { setActive(t.into); window.history.replaceState(null, "", `#${t.id}`); scrollTo(t.id); return; }
    const id = t.id;
    setActive(id);
    window.history.replaceState(null, "", id === tabs[0]!.id ? window.location.pathname + window.location.search : `#${id}`);
    document.getElementById("record-tabs")?.scrollIntoView({ block: "nearest" });
  };
  return (
    <div className="grid gap-6 min-w-0">
      <nav id="record-tabs" aria-label="Record sections" className={`sticky ${bar ? "top-[56px]" : "top-0"} z-10 ${className} bg-paper/95 backdrop-blur scroll-mt-2 min-w-0`}>
        <ul className="flex gap-1.5 overflow-x-auto pb-0.5">
          {tabs.map((t) => {
            const on = !t.into && t.id === active;
            return (
              <li key={t.id} className="shrink-0">
                <a href={`#${t.id}`} onClick={(e) => go(e, t)} aria-current={on ? "page" : undefined}
                  className={`relative isolate flex items-center gap-1.5 rounded-full px-4 h-9 text-[13.5px] font-semibold whitespace-nowrap ${on ? "text-oink" : "bg-surface text-ink hover:bg-sunk"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand`}>
                  {on && <ActiveSlide id="record-tab" className="bg-brand-deep" />}{t.label}{t.count !== undefined && <span className={`text-[12px] font-bold ${on ? "text-oink-2" : "text-ink-2"}`}>{t.count}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <Active.Provider value={active}>{children}</Active.Provider>
    </div>
  );
}

/** One tab's content: hidden, not unmounted, so everything stays in the page for links and for search. */
export function RecordPanel({ tab, children }: { tab: string; children: React.ReactNode }) {
  const active = useContext(Active);
  return <div hidden={active !== tab} className="grid gap-10 min-w-0">{children}</div>;
}
