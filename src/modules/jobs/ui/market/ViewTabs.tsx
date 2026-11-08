"use client";
// Feed | Grid over the Market: the same jobs and filters read two ways. The feed is one post at a time to scroll through; the grid is
// three cards to a row, for taking in every job quickly. Switching runs inside a view transition: every post carries its own transition
// name (JobPost), so the browser carries each card from where it was to where it lands, the column breaking into rows or folding back
// (globals.css · ::view-transition-group(.post)). A plain link underneath: no script, no View Transitions, or reduced motion, it just goes.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useLayoutEffect, useRef } from "react";

const icon = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const VIEWS = [
  ["feed", "Feed", <svg key="f" {...icon}><rect x="5" y="3.5" width="14" height="8" rx="2" /><rect x="5" y="14.5" width="14" height="6" rx="2" /></svg>],
  ["grid", "Grid", <svg key="g" {...icon}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>],
] as const;

type VT = Document & { startViewTransition?: (update: () => Promise<void>) => unknown };

export function ViewTabs({ view, feedHref, gridHref }: { view?: string; /** the page's URL in each view, the list starting afresh */ feedHref: string; gridHref: string }) {
  const now = view === "grid" ? "grid" : "feed";
  const router = useRouter();
  // the transition's update finishes once the other layout has committed: the new `view` arriving is that moment
  const landed = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { landed.current?.(); landed.current = null; }, [now]);

  const go = (e: React.MouseEvent, to: "feed" | "grid", href: string) => {
    const doc = document as VT;
    if (to === now || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab, or nothing to do: the link's own way
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    doc.startViewTransition(() => new Promise<void>((done) => {
      landed.current = done;
      setTimeout(done, 2500); // never hold the page frozen if the render is slow
      startTransition(() => router.push(href, { scroll: false }));
    }));
  };

  return (
    <nav aria-label="How the jobs are laid out" className="inline-flex justify-self-start rounded-full bg-sunk p-[3px]">
      {VIEWS.map(([v, l, i]) => (
        <Link key={v} href={v === "grid" ? gridHref : feedHref} scroll={false} aria-current={now === v ? "true" : undefined} onClick={(e) => go(e, v, v === "grid" ? gridHref : feedHref)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 h-8 text-[13px] font-bold transition-colors ${now === v ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>{i}{l}</Link>
      ))}
    </nav>
  );
}
