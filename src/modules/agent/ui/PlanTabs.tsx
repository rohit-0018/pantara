"use client";
// Pieces in one project are one tab; a long strip keeps the open tab in view (owner 2026-12-03).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type PlanTab = { id: string; label: string; plans?: string[] };

const edgesOf = (el: HTMLElement) => ({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });

export function PlanTabs({ tabs, current, threadId, projectId }: { tabs: PlanTab[]; current: string; threadId: string | null; projectId?: string }) {
  const strip = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const shape = tabs.map((t) => `${t.id}:${t.label}:${t.plans?.length ?? 0}`).join("|");
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    // a phone mounts the strip in a closed sheet: placed again once it has a width (owner 2026-12-03)
    const place = () => { const on = el.querySelector<HTMLElement>("[aria-current]"); if (on && el.clientWidth) el.scrollLeft = Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2); setMore(edgesOf(el)); };
    const seen = new ResizeObserver(place); seen.observe(el);
    return () => seen.disconnect();
  }, [current, shape]);
  if (tabs.length < 2) return null;
  return (
    <nav ref={strip} onScroll={(e) => setMore(edgesOf(e.currentTarget))} aria-label="This conversation's plans" style={more.left || more.right ? { maskImage: `linear-gradient(to right, ${more.left ? "transparent, #000 32px" : "#000"}, ${more.right ? "#000 calc(100% - 32px), transparent" : "#000"})` } : undefined} className="flex gap-1.5 overflow-x-auto overscroll-x-contain scroll-px-8 -mx-1 px-1 pb-1">
      {tabs.map((t, i) => {
        const here = t.id === current || !!t.plans?.includes(current);
        return (
          <Link key={t.id} href={threadId ? `/studio?c=${threadId}&plan=${t.id}` : `/studio?project=${projectId}&plan=${t.id}`} scroll={false} aria-current={here ? "page" : undefined}
            className={`shrink-0 rounded-full px-3 h-8 inline-flex items-center gap-1.5 text-[12px] font-semibold max-w-[200px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${here ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`}>
            <span className="truncate">{i + 1}. {t.label}</span>
            {t.plans && <span className={`shrink-0 rounded-full px-1.5 text-[10.5px] leading-[18px] ${here ? "bg-paper/20" : "bg-line"}`}>Project · {t.plans.length}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
