// All | Solo | Project over the Market feed: the shape filter (?shape=) as three links drawn like Browse | Swipe, so which jobs show is
// picked where they are read. A real URL each, so it works with no script; the left column's Shape menu sets the same filter.
import Link from "next/link";

const TABS = [[undefined, "All"], ["solo", "Solo"], ["project", "Project"]] as const;

export function ShapeTabs({ shape, href }: { shape?: string; /** the page's URL with this shape, the feed starting afresh */ href: (shape?: string) => string }) {
  const now = shape === "solo" || shape === "project" ? shape : undefined;
  return (
    <nav aria-label="Which jobs" className="inline-flex justify-self-start rounded-full bg-sunk p-[3px]">
      {TABS.map(([v, l]) => (
        <Link key={l} href={href(v)} scroll={false} aria-current={now === v ? "true" : undefined}
          className={`grid place-items-center rounded-full px-4 h-8 text-[13px] font-bold ${now === v ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>{l}</Link>
      ))}
    </nav>
  );
}
