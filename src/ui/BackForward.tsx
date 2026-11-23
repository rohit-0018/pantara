"use client";
// One Back and Forward for every page in the bar: browser history when there is some, else the page's parent (client call 2026-11-07).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { parentRoute } from "./parent-route";

type Nav = { canGoBack: boolean; canGoForward: boolean; addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
const KEY = "pn-moved";

const BTN = "grid place-items-center w-9 h-9 rounded-full text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink motion-safe:transition-colors";
const Chev = ({ flip }: { flip?: boolean }) => <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M10 3 5 8l5 5" /></svg>;

export function BackForward() {
  const path = usePathname() ?? "/";
  const router = useRouter();
  const [hist, setHist] = useState({ back: false, fwd: false });
  useEffect(() => {
    const first = !sessionStorage.getItem("pn-seen");
    sessionStorage.setItem("pn-seen", "1");
    if (!first) sessionStorage.setItem(KEY, "1");
  }, [path]);
  useEffect(() => {
    const nav = (window as unknown as { navigation?: Nav }).navigation;
    const read = () => {
      if (nav) return setHist({ back: nav.canGoBack, fwd: nav.canGoForward });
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
  const parent = parentRoute(path);
  if (!hist.back && !hist.fwd && !parent) return null;
  const back = () => {
    if (hist.back) { router.back(); setHist((h) => ({ ...h, fwd: true })); } else if (parent) router.push(parent);
  };
  return (
    <div className="flex items-center -ml-2" role="group" aria-label="History">
      {(hist.back || parent) && <button type="button" onClick={back} aria-label={hist.back ? "Back" : "Back to the page above"} title="Back  (Alt+←)" className={BTN}><Chev /></button>}
      {hist.fwd && <button type="button" onClick={() => router.forward()} aria-label="Forward" title="Forward  (Alt+→)" className={BTN}><Chev flip /></button>}
    </div>
  );
}
