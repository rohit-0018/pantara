// "Your Pantara" (client call 2026-11-07): the first thing on Home once a company has started, one tile per place, each with its figure and
// a door. A tile that has nothing yet says what it is for instead of a nought. The work in your hands and the credits left are not repeated
// here: the account strip at the head of Home says both (2026-11-23). The tiles are flat panels in their place's colour (home-depth.css).
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Overview as Data } from "../overview";
import { OVERVIEW_DAYS } from "../overview";
import { MonthSpark } from "@/ui/Charts";

const money = (xs: { currency: string; minor: bigint }[]) => (xs.length ? xs.slice(0, 2).map((x) => fmt(x.minor, x.currency)).join(" + ") + (xs.length > 2 ? ` + ${xs.length - 2} more` : "") : null);
const n = (v: number, one: string, many: string) => `${v.toLocaleString("en-GB")} ${v === 1 ? one : many}`;

type Tile = { lead?: boolean; fill?: string; href: string; label: string; figure: string; sub: string; tone?: "warn"; wide?: boolean; tint?: string; spark?: { values: number[]; label: string } };

function Card({ t, i }: { t: Tile; i: number }) {
  // the panel, its tint and its ring come from home-depth.css; a warn tile wears the held room there
  return (
    <Link href={t.href} data-tone={t.tone} className={`overview-tile arrive group relative grid content-between gap-2.5 min-h-[120px] rounded-[20px] p-4 min-w-0 text-ink ${t.fill ?? ""} ${t.wide ? `col-span-2 overview-lead${t.spark?.values.some((v) => v > 0) ? " lg:row-span-2" : ""}` : ""}`} style={{ "--delay": `${i * 45}ms`, "--tint": t.tint ?? "var(--color-ink-3)" } as React.CSSProperties}>
      <span className="flex items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] opacity-75"><span>{t.label}</span><span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></span>
      <span className="grid gap-1 min-w-0">
        <b className={`overview-fig font-display font-[800] text-[clamp(28px,3.1vw,42px)] ${t.wide ? "lg:text-[clamp(44px,4.4vw,64px)]" : ""} leading-[1.02] tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]`}>{t.figure}</b>
        <span className="text-[13px] leading-[1.35] opacity-80">{t.sub}</span>
      </span>
      {t.spark?.values.some((v) => v > 0) && <span aria-hidden className="block w-full -mb-1"><MonthSpark values={t.spark.values} hue="var(--color-brand)" label={t.spark.label} width="fill" height={t.wide ? 80 : 44} /></span>}
    </Link>
  );
}

// Short words on every tile (user 2026-11-24: "no need long sentences"), and Projects counts the active ones, those with work still in play.
export function Overview({ o, active }: { o: Data; /** projects with a job still open, taken or delivered (projects/queries ongoingProjects) */ active: number }) {
  const earned = money(o.earned); const worth = money(o.openWorth); const owes = money(o.owedToPantara);
  const all = ([
    { href: "/money", label: "Earned", figure: earned ?? "Nothing yet", sub: earned ? `Last ${OVERVIEW_DAYS} days` : "Paid once both sides tick", tint: "var(--color-verified)", lead: !!earned },
    owes ? { href: "/money#owed", label: "Owed to Pantara", figure: owes, sub: o.overdueToPantara ? "Overdue: posting paused" : "Fees on outside work", tone: o.overdueToPantara ? "warn" : undefined, tint: "var(--color-held)" } : null,
    { href: "/work?side=issued", tint: "var(--color-open)", lead: !earned, label: "Open on the Market", figure: n(o.open, "job", "jobs"), sub: worth ? `Worth ${worth}` : "Post a job", spark: { values: o.daily.looks, label: `Other companies opening your jobs, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/projects", tint: "var(--color-d-pr)", label: "Active projects", figure: active ? n(active, "project", "projects") : "None", sub: active ? `${n(o.projectViews, "view", "views")} · ${n(o.projectOffers, "offer", "offers")} this week` : "Start one" },
    { href: "/record", tint: "var(--color-verified)", label: "Record views", figure: o.recordViews.toLocaleString("en-GB"), sub: `Last ${OVERVIEW_DAYS} days`, spark: { values: o.daily.views, label: `Record views, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/wire", tint: "var(--color-d-cm)", label: "On the Wire", figure: n(o.posts, "post", "posts"), sub: o.posts ? `${n(o.likes, "like", "likes")} · ${n(o.replies, "reply", "replies")}` : "Post an update", spark: { values: o.daily.posts, label: `Your Wire posts, a day over ${OVERVIEW_DAYS} days` } },
    { href: "/societies", tint: "var(--color-d-gr)", label: "Societies", figure: o.societies ? n(o.societyMembers, "member", "members") : "None run", sub: o.societies ? `In ${n(o.societies, "society", "societies")} you run` : "Start one" },
    { href: "/notifications", tint: "var(--color-brand)", label: "Notifications", figure: o.unread ? n(o.unread, "unread", "unread") : "All read", sub: o.unread ? "Waiting" : "Nothing new" },
  ] as (Tile | null)[]).filter((t): t is Tile => !!t);
  const lead = all.filter((t) => t.lead).map((t) => ({ ...t, wide: true })), rest = all.filter((t) => !t.lead);
  // the last row is always full, never a half-empty row of tiles (user 2026-11-16)
  const cells = lead.reduce((c, t) => c + (t.spark?.values.some((v) => v > 0) ? 4 : 2), 0) + rest.length, r = cells % 4, last = rest.length - 1;
  const fill = (i: number) => [i === last && rest.length % 2 ? "col-span-2" : "", r === 1 && i === last ? "lg:col-span-4" : r === 2 && i >= last - 1 ? "lg:col-span-2" : r === 3 && i === last ? "lg:col-span-2" : rest.length % 2 && i === last ? "lg:col-span-1" : ""].join(" ").trim();
  const tiles = [...lead, ...rest.map((t, i) => ({ ...t, fill: fill(i) }))];
  return (
    <section aria-labelledby="overview-h" className="grid gap-4 min-w-0">
      {/* the heading alone (user 2026-11-24: "<company>, as of now" went) */}
      <h2 id="overview-h" className="font-display font-[800] text-[clamp(26px,3.4vw,40px)] tracking-[-0.03em] leading-none">Your Pantara</h2>
      <div className="overview-grid grid grid-cols-2 lg:grid-cols-4 gap-3">{tiles.map((t, i) => <Card key={t.label} t={t} i={i} />)}</div>
    </section>
  );
}
