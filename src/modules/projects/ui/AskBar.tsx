"use client";
// The phone's "Ask the Studio" bar (design/35, 2026-12-09): the Studio column sits last on a phone, so a bar above the tab bar takes the member to it
// and into its box. Not drawn from a desktop's width up, where the column stands beside the page; hidden while the column is on screen or its box has focus.
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";

export function AskBar() {
  const me = useRef<HTMLButtonElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const col = me.current?.nextElementSibling as HTMLElement | null; // the project's Studio, drawn right after this bar
    if (!col) return;
    let seen = false, typing = false;
    const sync = () => setAway(seen || typing);
    const io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; sync(); }, { threshold: 0.2 });
    const on = () => { typing = true; sync(); }, off = () => { typing = false; sync(); };
    io.observe(col); col.addEventListener("focusin", on); col.addEventListener("focusout", off);
    return () => { io.disconnect(); col.removeEventListener("focusin", on); col.removeEventListener("focusout", off); };
  }, []);
  const go = (e: React.MouseEvent<HTMLButtonElement>) => {
    const col = e.currentTarget.nextElementSibling as HTMLElement | null;
    col?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    col?.querySelector<HTMLElement>("textarea, [contenteditable=true]")?.focus({ preventScroll: true });
  };
  return (
    <button ref={me} type="button" onClick={go} tabIndex={away ? -1 : 0} aria-hidden={away} className={`${away ? "hidden" : "flex"} lg:hidden fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] z-30 items-center gap-2.5 min-h-[52px] pl-4 pr-2 rounded-full border border-line bg-surface text-[15px] text-ink-2 text-left shadow-[var(--lift-pop)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}>
      <Mark size={20} /><span className="flex-1 truncate">Ask the Studio about this project</span>
      <span aria-hidden className="grid place-items-center size-9 rounded-full bg-brand text-[#1b1420]"><Icon name="arrow" size={16} className="-rotate-90" /></span>
    </button>
  );
}
