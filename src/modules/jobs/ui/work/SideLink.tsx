"use client";
// Switching between You are doing and You are waiting on (user 2026-12-01: "Where your work stands should be animated in a very smooth and
// awesome way"): the switch runs inside a view transition, as the Market's Feed | Grid does (market/ViewTabs). While it runs the page wears
// `side-vt`, which names the map's lanes, the bar's parts and each card (work-motion.css): the lanes and the bar glide to their new sizes, the
// side's cards slide out toward the side left behind and the other side's rise in from the side chosen, the counts roll. A plain link
// underneath: no script, no View Transitions or reduced motion, it just goes.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Count } from "@/ui/Charts";
import { CountFigure, whenSeen } from "@/ui/motion";

type VT = Document & { startViewTransition?: (update: () => Promise<void>) => { finished?: Promise<void> } };

export function SideLink({ href, now, to, className, children }: { href: string; /** the side the page shows */ now: string; /** the side this link opens */ to: "held" | "issued"; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  // the transition's update finishes once the other side has committed: the new `now` arriving is that moment
  const landed = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { landed.current?.(); landed.current = null; }, [now]);
  const go = (e: React.MouseEvent) => {
    const doc = document as VT;
    if (to === now || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab, or nothing to do: the link's own way
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const root = document.documentElement;
    root.classList.add("side-vt");
    root.dataset.sideTo = to === "issued" ? "right" : "left"; // the tabs read left to right: the cards travel the way the pill does
    const t = doc.startViewTransition(() => new Promise<void>((done) => {
      landed.current = done;
      setTimeout(done, 2500); // never hold the page frozen if the render is slow
      startTransition(() => router.push(href, { scroll: false }));
    }));
    const end = () => { root.classList.remove("side-vt"); delete root.dataset.sideTo; };
    if (t?.finished) t.finished.then(end, end); else end();
  };
  return <Link href={href} scroll={false} aria-current={to === now ? "page" : undefined} onClick={go} className={className}>{children}</Link>;
}

/** A lane's count: it counts up from nothing as the map is seen (on screen, the split parted), then rolls digit by digit to each new figure
 *  (the side switched). The hand-over waits for the count-up to finish, so a count held under the split is never swapped out at nothing. */
export function LaneCount({ n, ms }: { n: number; ms: number }) {
  const [rolling, setRolling] = useState(false); // the count-up first, then the rolling figure in its place, at the same value
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const roll = (after: number) => { t = setTimeout(() => setRolling(true), after); };
    const stop = whenSeen(el, () => roll(ms + 150), "0px");
    if (!stop) roll(0); // reduced motion: the figure stands, and rolls from the first switch
    return () => { stop?.(); clearTimeout(t); };
  }, [ms]);
  return <span ref={ref}>{rolling ? <Count value={n} /> : <CountFigure text={String(n)} ms={ms} />}</span>;
}
