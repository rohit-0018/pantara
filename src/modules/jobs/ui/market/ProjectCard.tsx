// A project on the wall (prototype · BlockCard): dark, so a bundle of jobs never reads as one more job. Its steps as a bar (closed, held,
// open, waiting; a step this viewer may not open is drawn as not shown), what the shown steps pay, and how many of all of them finished.
// `flush`: drawn as the top of one combined card whose steps sit underneath it, so it drops its own corners (2026-10-28 recut).
import Link from "next/link";
import { clsx } from "clsx";
import { fmt } from "@/core/money";
import type { wallProjects } from "@/modules/jobs/market-queries";
import { CompanyMark } from "@/ui/CompanyMark";
import { Demo } from "./MarketCard";

type Project = Awaited<ReturnType<typeof wallProjects>>[number];

const tone = (s: string | null) => s === null ? "color-mix(in srgb, var(--color-oink) 9%, transparent)"
  : s === "confirmed" || s === "paid" ? "var(--color-verified)" : s === "accepted" || s === "delivered" ? "var(--color-brand)" : s === "open" ? "var(--color-oink-3)" : "color-mix(in srgb, var(--color-oink) 18%, transparent)";

export function ProjectCard({ p, flush, posted, due }: { p: Project; flush?: boolean; /** when its first step was posted and when its last is wanted done, said as the viewer reads dates */ posted?: string | null; due?: string | null }) {
  const of = p.steps.length; const hidden = p.steps.filter((s) => s === null).length;
  const pct = of ? Math.round((p.closed / of) * 100) : 0;
  const body = (
    <div className={clsx("relative overflow-hidden bg-brand-deep text-oink p-5 pl-7 grid gap-4", flush ? "content-start" : "h-full content-between rounded-[20px]")}>
      <span aria-hidden className="absolute left-0 inset-y-0 w-[5px] bg-brand" />
      <div className="grid gap-2.5">
        <div className="flex items-start justify-between gap-4 min-w-0">
          <span className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-[1.15] [overflow-wrap:anywhere] min-w-0">{p.title}{p.demo && <span className="ml-2 align-middle [&>span]:text-oink-2 [&>span]:border-white/25"><Demo /></span>}</span>
          <span className="shrink-0 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-oink-2 max-w-[26ch]" title={`Posted by ${p.poster.name}`}><CompanyMark handle={p.poster.handle} logo={p.poster.logo} size={18} /><span className="truncate">{p.poster.name}</span></span>
        </div>
        {p.objective && <span className="text-[13px] text-oink-2 max-w-[70ch] leading-[1.45]">{p.objective}</span>}
        {(posted || due) && <span className="text-[12.5px] text-oink-2">{[posted, due].filter(Boolean).join(" - ")}</span>}
      </div>
      <div className="flex gap-[3px]" role="img" aria-label={`${p.closed} of ${of} steps finished${hidden ? `; ${hidden} not shown to you` : ""}`}>
        {p.steps.map((s, i) => <span key={i} className="flex-1 h-2 rounded-[2px]" style={{ background: tone(s) }} />)}
      </div>
      <div className="flex items-end justify-between gap-3">
        <span className="grid gap-0.5">
          {p.money ? <span className="font-mono text-[17.5px] font-bold">{fmt(p.money.total, p.money.currency)}</span> : <span className="text-[13px] font-semibold">Not priced for you</span>}
          {/* the figure stands alone; a caption only where something is genuinely partial: hidden steps, or money in another currency too */}
          {(hidden > 0 || !!p.money?.more) && <span className="text-[11.5px] text-oink-2">{hidden ? `for the ${of - hidden} steps you can open` : ""}{p.money?.more ? `${hidden ? ", " : ""}plus ${p.money.more} more ${p.money.more === 1 ? "currency" : "currencies"}` : ""}</span>}
        </span>
        <span className="grid gap-0.5 justify-items-end">
          <span className="font-mono text-[17.5px] font-bold">{pct}%</span>
          <span className="text-[11.5px] text-oink-2">{p.closed} of {of} steps finished</span>
        </span>
      </div>
    </div>
  );
  return p.opens ? <Link href={`/projects/${p.code}`} className={clsx("block hover:opacity-95", !flush && "h-full")} aria-label={`Project ${p.title}`}>{body}</Link> : <div className={flush ? undefined : "h-full"}>{body}</div>;
}
