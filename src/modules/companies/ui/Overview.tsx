// "Your Pantara" (client call 2026-11-07): the first thing on Home once a company has started, one tile per place, each with its figure and
// a door. A tile that has nothing yet says what it is for instead of a nought. The credits left are a tile here since the head lost its
// figures (2026-11-25), and so are the work in hand and the money coming (2026-11-27). What runs a company's week only (user 2026-11-27:
// the inbox, notifications, the Wire and societies went: each has its own place in the rail). The tiles are flat panels in their place's
// colour (home-depth.css).
import Link from "next/link";
import { fmt } from "@/core/money";
import type { Overview as Data } from "../overview";
import { OVERVIEW_DAYS } from "../overview";
import { MonthSpark } from "@/ui/Charts";

const money = (xs: { currency: string; minor: bigint }[]) => (xs.length ? xs.slice(0, 2).map((x) => fmt(x.minor, x.currency)).join(" + ") + (xs.length > 2 ? ` + ${xs.length - 2} more` : "") : null);
const n = (v: number, one: string, many: string) => `${v.toLocaleString("en-GB")} ${v === 1 ? one : many}`;

// each tile draws its figure its own way (user 2026-11-25: "switch up the diagrams, different to the data displayed"): days as bars, a
// trend as an area, activity as a strip of ticks, a share as a ring
// each tile's chart says what its figure is (user 2026-11-26: "make better ones, more suitable"): the jobs open split by field, the record's
// views as an area, the credits as a ring
type Part = Data["openByField"][number];
type Chart = { kind: "area"; values: number[]; label: string } | { kind: "fields"; parts: Part[]; label: string } | { kind: "ring"; ratio: number; label: string };
type Tile = { lead?: boolean; fill?: string; href: string; label: string; figure: string; sub: string; tone?: "warn"; wide?: boolean; tint?: string; chart?: Chart };

const drawn = (c?: Chart) => !!c && (c.kind === "ring" || (c.kind === "fields" ? c.parts.length > 0 : c.values.some((v) => v > 0)));

function TileChart({ c, big }: { c: Chart; big: boolean }) {
  const h = big ? 80 : 44;
  if (c.kind === "area") return <span aria-hidden data-chart={c.label} data-kind="area" className="block w-full -mb-1"><MonthSpark values={c.values} hue="var(--color-brand)" label={c.label} width="fill" height={h} /></span>;
  if (c.kind === "ring") {
    const r = 17, L = 2 * Math.PI * r;
    return (
      <svg aria-hidden data-chart={c.label} data-kind="ring" width="46" height="46" viewBox="0 0 46 46" className="absolute right-4 bottom-4 -rotate-90">
        <circle cx="23" cy="23" r={r} fill="none" stroke="color-mix(in srgb, currentColor 14%, transparent)" strokeWidth="6" />
        <circle className="ring-draw" cx="23" cy="23" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${Math.max(0.02, Math.min(1, c.ratio)) * L} ${L}`} style={{ "--len": L } as React.CSSProperties} />
      </svg>
    );
  }
  return <Fields c={c} />;
}

const worthOf = (w: Part["worth"]) => w.map((x) => fmt(x.minor, x.currency)).join(" + ");

/** What the jobs open are: one bar split by field, each part as wide as its share of the jobs and in its field's colour, a 2px gap between
 *  parts; under it the fields by name with their counts, the first three and how many more. Each part names its field, jobs and worth. */
function Fields({ c }: { c: Extract<Chart, { kind: "fields" }> }) {
  const total = c.parts.reduce((t, p) => t + p.n, 0), shown = c.parts.slice(0, 3), more = c.parts.length - shown.length;
  return (
    <span aria-hidden data-chart={c.label} data-kind="fields" className="grid gap-2 w-full">
      <span className="flex gap-[2px] h-3.5 w-full">
        {c.parts.map((p, i) => (
          <span key={p.id} title={`${p.name}: ${p.n} ${p.n === 1 ? "job" : "jobs"}, ${worthOf(p.worth)}`} className="grow-x h-full first:rounded-l-full last:rounded-r-full transition-opacity hover:opacity-80"
            style={{ flexGrow: p.n, flexBasis: 0, background: p.solid, "--delay": `${i * 60}ms` } as React.CSSProperties} />
        ))}
      </span>
      <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
        {shown.map((p) => <span key={p.id} className="inline-flex items-center gap-1.5 min-w-0"><span className="size-2 shrink-0 rounded-full" style={{ background: p.solid }} /><span className="truncate">{p.name}</span><b className="font-semibold text-ink tabular-nums">{p.n}</b></span>)}
        {more > 0 && <span className="text-ink-3">+{more} more {more === 1 ? "field" : "fields"}</span>}
      </span>
      <span className="sr-only">{total} jobs</span>
    </span>
  );
}

function Card({ t, i }: { t: Tile; i: number }) {
  // the panel, its tint and its ring come from home-depth.css; a warn tile wears the held room there
  return (
    <Link href={t.href} data-tone={t.tone} className={`overview-tile arrive group relative grid content-between gap-2.5 min-h-[120px] rounded-[20px] p-4 min-w-0 text-ink ${t.fill ?? ""} ${t.wide ? `col-span-2 overview-lead${drawn(t.chart) && t.chart!.kind !== "ring" ? " lg:row-span-2" : ""}` : ""}`} style={{ "--delay": `${i * 45}ms`, "--tint": t.tint ?? "var(--color-ink-3)" } as React.CSSProperties}>
      <span className="flex items-center justify-between gap-2 text-[13px] font-semibold opacity-75"><span>{t.label}</span><span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></span>
      <span className="grid gap-1 min-w-0">
        <b className={`overview-fig font-display font-[800] text-[clamp(28px,3.1vw,42px)] ${t.wide ? "lg:text-[clamp(44px,4.4vw,64px)]" : ""} leading-[1.02] tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]`}>{t.figure}</b>
        <span className="text-[13px] leading-[1.35] opacity-80">{t.sub}</span>
      </span>
      {drawn(t.chart) && <TileChart c={t.chart!} big={!!t.wide} />}
    </Link>
  );
}

// Short words on every tile (user 2026-11-24: "no need long sentences"), and Projects counts the active ones, those with work still in play.
export function Overview({ o, active, credits, coming = [] }: { o: Data; /** projects with a job still open, taken or delivered (projects/queries ongoingProjects) */ active: number;
  /** the credits left this month (user 2026-11-25: a Your Pantara tile, no longer a figure in the head) */ credits?: { left: number; monthly: number } | null;
  /** the price of work this company delivered or had ticked and is not paid for yet (jobs/queries workFigures.owed) */ coming?: { currency: string; minor: bigint }[] }) {
  const earned = money(o.earned); const worth = money(o.openWorth); const owes = money(o.owedToPantara); const due = money(coming.filter((c) => c.minor > 0n));
  const looks = o.daily.looks.reduce((t, v) => t + v, 0); // other companies opening its jobs, the thirty days
  const all = ([
    { href: "/money", label: "Earned", figure: earned ?? "Nothing yet", sub: earned ? `Last ${OVERVIEW_DAYS} days` : "Paid once both sides tick", tint: "var(--color-verified)", lead: !!earned },
    owes ? { href: "/money#owed", label: "Owed to Pantara", figure: owes, sub: o.overdueToPantara ? "Overdue: posting paused" : "Fees on outside work", tone: o.overdueToPantara ? "warn" : undefined, tint: "var(--color-held)" } : null,
    // the money still to come and the work that earns it (user 2026-11-27: "what data is important enough to be in home")
    { href: "/money", tint: "var(--color-verified)", label: "Coming to you", figure: due ?? "Nothing due", sub: due ? "Delivered, not paid yet" : "Paid once both sides tick" },
    { href: o.late ? "/work?side=held&band=overdue" : o.held ? "/work?side=held" : "/market", tint: "var(--color-brand)", label: "Work in hand", figure: o.held ? n(o.held, "job", "jobs") : "None",
      sub: o.late ? `${o.late} late` : o.held ? "None late" : "Find work", tone: o.late ? "warn" : undefined },
    { href: "/work?side=issued", tint: "var(--color-open)", lead: !earned, label: "Open on the Market", figure: n(o.open, "job", "jobs"), sub: worth ? `Worth ${worth}${looks ? ` · ${looks.toLocaleString("en-GB")} ${looks === 1 ? "open" : "opens"}` : ""}` : "Post a job", chart: { kind: "fields", parts: o.openByField, label: "Your jobs open on the Market, by field" } },
    { href: "/projects", tint: "var(--color-d-pr)", label: "Active projects", figure: active ? n(active, "project", "projects") : "None", sub: active ? `${n(o.projectViews, "view", "views")} · ${n(o.projectOffers, "offer", "offers")} this week` : "Start one" },
    { href: "/record", tint: "var(--color-verified)", label: "Record views", figure: o.recordViews.toLocaleString("en-GB"), sub: `Last ${OVERVIEW_DAYS} days`, chart: { kind: "area", values: o.daily.views, label: `Record views, a day over ${OVERVIEW_DAYS} days` } },
    credits ? { href: "/premium#credits", tint: "var(--color-gold)", label: "Credits left", figure: credits.left.toLocaleString("en-GB"), sub: credits.monthly > 0 ? `${credits.monthly.toLocaleString("en-GB")} a month` : "Top up any time",
      chart: { kind: "ring", ratio: credits.monthly > 0 ? Math.min(1, credits.left / Math.max(credits.left, credits.monthly)) : 1, label: "Credits left this month" } } : null,
  ] as (Tile | null)[]).filter((t): t is Tile => !!t);
  const lead = all.filter((t) => t.lead).map((t) => ({ ...t, wide: true })), rest = all.filter((t) => !t.lead);
  // the last row is always full, never a half-empty row of tiles (user 2026-11-16)
  const cells = lead.reduce((c, t) => c + (drawn(t.chart) && t.chart!.kind !== "ring" ? 4 : 2), 0) + rest.length, r = cells % 4, last = rest.length - 1;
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
