"use client";
// The panel's tabs beside the chat: plans, a project's pieces as one tab, and what Pantara AI did in the member's Google; a long strip keeps
// the open tab in view (owner 2026-12-03, 2026-12-05).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/ui/icons";

export type PlanTab = { id: string; label: string; plans?: string[] };
export type PanelTab = { key: string; label: string; icon: IconName; current: boolean; href?: string; onPick?: () => void; badge?: string };

const edgesOf = (el: HTMLElement) => ({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });

export function PanelTabs({ tabs }: { tabs: PanelTab[] }) {
  const strip = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const shape = tabs.map((t) => `${t.key}:${t.label}:${t.current}`).join("|");
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    // a phone mounts the strip in a closed sheet: placed again once it has a width (owner 2026-12-03)
    const place = () => { const on = el.querySelector<HTMLElement>("[aria-current]"); if (on && el.clientWidth) el.scrollLeft = Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2); setMore(edgesOf(el)); };
    const seen = new ResizeObserver(place); seen.observe(el);
    return () => seen.disconnect();
  }, [shape]);
  if (tabs.length < 2 && !tabs.some((t) => !t.current && !t.href)) return null; // one Google item not open yet is still a way to it
  return (
    <nav ref={strip} onScroll={(e) => setMore(edgesOf(e.currentTarget))} aria-label="In this conversation" style={more.left || more.right ? { maskImage: `linear-gradient(to right, ${more.left ? "transparent, #000 32px" : "#000"}, ${more.right ? "#000 calc(100% - 32px), transparent" : "#000"})` } : undefined} className="flex gap-1.5 overflow-x-auto overscroll-x-contain scroll-px-8 -mx-1 px-1 pb-1 mb-3">
      {tabs.map((t) => {
        const cls = `shrink-0 rounded-full px-3 h-8 inline-flex items-center gap-1.5 text-[12px] font-semibold max-w-[220px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${t.current ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`;
        const inner = <>
          <Icon name={t.icon} size={13} className="shrink-0" />
          <span className="truncate">{t.label}</span>
          {t.badge && <span className={`shrink-0 rounded-full px-1.5 text-[10.5px] leading-[18px] ${t.current ? "bg-paper/20" : "bg-line"}`}>{t.badge}</span>}
        </>;
        return t.href
          ? <Link key={t.key} href={t.href} scroll={false} onClick={t.onPick} aria-current={t.current ? "page" : undefined} className={cls}>{inner}</Link>
          : <button key={t.key} type="button" onClick={t.onPick} aria-current={t.current ? "true" : undefined} className={cls}>{inner}</button>;
      })}
    </nav>
  );
}
