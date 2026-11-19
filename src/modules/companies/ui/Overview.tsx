// "Your Pantara" (client call 2026-11-07): the first thing on Home once a company has started, one tile per place, each with its figure and
// a door. A tile that has nothing yet says what it is for instead of a nought.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Overview as Data } from "../overview";
import { OVERVIEW_DAYS } from "../overview";
import { MonthSpark } from "@/ui/Charts";

const money = (xs: { currency: string; minor: bigint }[]) => (xs.length ? xs.slice(0, 2).map((x) => fmt(x.minor, x.currency)).join(" + ") + (xs.length > 2 ? ` + ${xs.length - 2} more` : "") : null);
const n = (v: number, one: string, many: string) => `${v.toLocaleString("en-GB")} ${v === 1 ? one : many}`;

type Tile = { lead?: boolean; fill?: string; href: string; label: string; figure: string; sub: string; tone?: "warn" | "brand"; wide?: boolean; tint?: string; spark?: { values: number[]; label: string } };

function Card({ t, i }: { t: Tile; i: number }) {
  const tone = t.tone === "warn" ? "bg-held-room text-held-deep" : t.tone === "brand" ? "bg-brand text-paper" : "bg-surface text-ink";
  return (
    <Link href={t.href} className={`overview-tile hoverable arrive group relative grid content-between gap-3 min-h-[128px] rounded-[20px] p-4 min-w-0 ${tone} ${t.fill ?? ""} ${t.wide ? `col-span-2 overview-lead${t.spark?.values.some((v) => v > 0) ? " lg:row-span-2" : ""}` : ""}`} style={{ "--delay": `${i * 45}ms`, "--tint": t.tint ?? "var(--color-ink-3)" } as React.CSSProperties}>
      <span className="flex items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] opacity-75"><span className="flex items-center gap-2"><i aria-hidden className="overview-dot" />{t.label}</span><span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></span>
      <span className="grid gap-1 min-w-0">
        <b className={`overview-fig font-display font-[800] text-[clamp(22px,2.6vw,30px)] ${t.wide ? "lg:text-[clamp(36px,3.6vw,52px)]" : ""} leading-[1.05] tracking-[-0.02em] tabular-nums [overflow-wrap:anywhere]`}>{t.figure}</b>
        <span className="text-[12.5px] leading-[1.35] opacity-80">{t.sub}</span>
      </span>
      {t.spark?.values.some((v) => v > 0) && <span aria-hidden className="block max-w-full overflow-hidden"><MonthSpark values={t.spark.values} hue="var(--color-brand)" label={t.spark.label} width={t.wide ? 320 : 120} height={t.wide ? 64 : 28} /></span>}
    </Link>
  );
}

export function Overview({ o, company }: { o: Data; company: string }) {
  const earned = money(o.earned); const worth = money(o.openWorth); const owes = money(o.owedToPantara);
  const all = ([
    { href: "/money", label: "Earned", figure: earned ?? "Nothing yet", sub: earned ? `Paid to you for work in the last ${OVERVIEW_DAYS} days` : "What you are paid lands here once both sides tick a job", tint: "var(--color-verified)", lead: !!earned },
    owes ? { href: "/money#owed", label: "Owed to Pantara", figure: owes, sub: o.overdueToPantara ? "Overdue: posting is paused until it is paid" : "Fees on work paid outside Pantara", tone: o.overdueToPantara ? "warn" : undefined, tint: "var(--color-held)" } : null,
    { href: "/work?side=held", label: "In your hands", figure: n(o.held, "job", "jobs"), sub: o.late ? `${o.late} past the deadline` : o.held ? "None past its deadline" : "Work you take shows here", tone: o.late ? "warn" : undefined, tint: "var(--color-held)" },
    { href: "/work?side=issued", tint: "var(--color-open)", lead: !earned, label: "Open on the Market", figure: n(o.open, "job", "jobs"), sub: worth ? `Worth ${worth}` : "Post a job, or ask the Studio to plan one", spark: { values: o.daily.looks, label: `Other companies opening your jobs, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/projects", tint: "var(--color-d-pr)", label: "Projects", figure: n(o.projects, "project", "projects"), sub: o.projects ? `${n(o.projectViews, "view", "views")} this week · ${n(o.projectOffers, "offer", "offers")}` : "A project groups the jobs of one goal" },
    { href: "/record", tint: "var(--color-verified)", label: "Record views", figure: o.recordViews.toLocaleString("en-GB"), sub: `People who opened ${company}'s record in ${OVERVIEW_DAYS} days`, spark: { values: o.daily.views, label: `Record views, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/wire", tint: "var(--color-d-cm)", label: "On the Wire", figure: n(o.posts, "post", "posts"), sub: o.posts ? `${n(o.likes, "like", "likes")} · ${n(o.replies, "reply", "replies")} in ${OVERVIEW_DAYS} days` : "Say what you are working on", spark: { values: o.daily.posts, label: `Your Wire posts, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/societies", tint: "var(--color-d-gr)", label: "Societies", figure: o.societies ? n(o.societyMembers, "member", "members") : "None run", sub: o.societies ? `Across the ${n(o.societies, "society", "societies")} you run` : "Start one for the people in your field" },
    { href: "/premium#credits", label: "Credits", figure: o.credits.toLocaleString("en-GB"), sub: "For the Studio, Pantara AI and scans", tone: "brand" },
    { href: "/notifications", tint: "var(--color-brand)", label: "Notifications", figure: o.unread ? n(o.unread, "unread", "unread") : "All read", sub: o.unread ? "Waiting for you" : "Nothing new" },
  ] as (Tile | null)[]).filter((t): t is Tile => !!t);
  const lead = all.filter((t) => t.lead).map((t) => ({ ...t, wide: true })), rest = all.filter((t) => !t.lead);
  // the last row is always full, never a half-empty row of tiles (user 2026-11-16)
  const cells = lead.reduce((c, t) => c + (t.spark?.values.some((v) => v > 0) ? 4 : 2), 0) + rest.length, r = cells % 4, last = rest.length - 1;
  const fill = (i: number) => [i === last && rest.length % 2 ? "col-span-2" : "", r === 1 && i === last ? "lg:col-span-4" : r === 2 && i >= last - 1 ? "lg:col-span-2" : r === 3 && i === last ? "lg:col-span-2" : rest.length % 2 && i === last ? "lg:col-span-1" : ""].join(" ").trim();
  const tiles = [...lead, ...rest.map((t, i) => ({ ...t, fill: fill(i) }))];
  return (
    <section aria-labelledby="overview-h" className="grid gap-4 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="overview-h" className="font-display font-[800] text-[clamp(26px,3.4vw,40px)] tracking-[-0.03em] leading-none">Your Pantara</h2>
        <span className="text-[13px] text-ink-3">{company}, as of now</span>
      </div>
      <div className="overview-grid grid grid-cols-2 lg:grid-cols-4 gap-3">{tiles.map((t, i) => <Card key={t.label} t={t} i={i} />)}</div>
    </section>
  );
}
