"use client";
// One Back and Forward for every page in the bar: browser history when there is some, else the page's parent (client call 2026-11-07).
// Back stays in its place on every page and is off until there is somewhere in the app to go back to (user 2026-11-24: "on the very
// first page there is nowhere to go back to"): the page you signed in or joined from does not count, and a top-level page opened first
// does not send you Home. A deeper page opened directly still goes up a level, to the page it belongs to.
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { parentRoute } from "./parent-route";

type Entry = { url: string | null; index: number };
type Nav = { canGoBack: boolean; canGoForward: boolean; currentEntry: Entry | null; entries: () => Entry[]; addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
const KEY = "pn-moved";
/** Pages a tab passes through on the way in: going back to one of them is not going back anywhere. */
const DOORS = ["/enter", "/join", "/verify", "/start", "/welcome", "/forgot", "/reset", "/invite"];
const isDoor = (url: string | null) => { if (!url) return true; try { const p = new URL(url).pathname; return DOORS.some((d) => p === d || p.startsWith(`${d}/`)); } catch { return true; } };

const BTN = "grid place-items-center w-9 h-9 rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink motion-safe:transition-colors disabled:opacity-35 disabled:pointer-events-none";
const Chev = ({ flip }: { flip?: boolean }) => <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M10 3 5 8l5 5" /></svg>;

export function BackForward() {
  const path = usePathname() ?? "/";
  const router = useRouter();
  const [hist, setHist] = useState({ back: false, fwd: false });
  useEffect(() => {
    const first = !sessionStorage.getItem("pn-seen");
    if (!isDoor(location.href)) sessionStorage.setItem("pn-seen", "1");
    if (!first && !isDoor(location.href)) sessionStorage.setItem(KEY, "1");
  }, [path]);
  useEffect(() => {
    const nav = (window as unknown as { navigation?: Nav }).navigation;
    const read = () => {
      if (nav) {
        // the entry before this one, if it is an app page and not the door the tab came in by
        const at = nav.currentEntry?.index ?? 0;
        const before = at > 0 ? nav.entries()[at - 1] : null;
        return setHist({ back: nav.canGoBack && !!before && !isDoor(before.url), fwd: nav.canGoForward });
      }
      // no Navigation API: Back once this tab has moved inside the app; Forward only right after our own Back
      const moved = sessionStorage.getItem(KEY) === "1";
      setHist((h) => ({ back: moved, fwd: h.fwd && moved }));
    };
    read();
    // the router fires this from its insertion effect, where React refuses a state update: read it a tick later
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(read, 0); };
    nav?.addEventListener("currententrychange", later);
    return () => { clearTimeout(t); nav?.removeEventListener("currententrychange", later); };
  }, [path]);
  const up = parentRoute(path);
  const parent = up && up !== "/" ? up : null; // a top-level page's "above" is Home, which is not where its reader came from
  const can = hist.back || !!parent;
  const back = () => {
    if (hist.back) { router.back(); setHist((h) => ({ ...h, fwd: true })); } else if (parent) router.push(parent);
  };
  return (
    <div className="flex items-center -ml-2" role="group" aria-label="History">
      <button type="button" onClick={back} disabled={!can} aria-label={!can ? "Back, nowhere to go back to yet" : hist.back ? "Back" : "Back to the page above"} title={can ? "Back  (Alt+←)" : undefined} className={BTN}><Chev /></button>
      {hist.fwd && <button type="button" onClick={() => router.forward()} aria-label="Forward" title="Forward  (Alt+→)" className={BTN}><Chev flip /></button>}
    </div>
  );
}
