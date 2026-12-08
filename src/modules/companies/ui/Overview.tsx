// "Your Pantara" (client call 2026-11-07): the first thing on Home, one tile per place, each with its figure and a door. What runs a company's
// week only (user 2026-11-27: the inbox, notifications, the Wire and societies went: each has its own place in the rail). Kirill 2026-11-27:
// "I'm not sure if record views is relevant ... imagine a new user comes on and gets onboarded: what info would be useful for them to see".
// So no record views: the work open in the company's own fields takes that tile, and a fresh company (no job yet, nothing confirmed) sees
// what it can do now, with real figures, instead of a row of noughts: the work in its fields, posting, the Studio and its credits. The
// money and work tiles wait until there is something in them. The tiles are flat panels in their place's colour (home-depth.css). Once the
// grid is seen (ui/motion Reveal: on screen, the split parted) each figure counts up, a split grows part by part and a ring sweeps round.
import Link from "next/link";
import { CountFigure, Reveal } from "@/ui/motion";
import { fmt } from "@/core/money";
import type { Overview as Data } from "../overview";
import { OVERVIEW_DAYS } from "../overview";

const money = (xs: { currency: string; minor: bigint }[]) => (xs.length ? xs.slice(0, 2).map((x) => fmt(x.minor, x.currency)).join(" + ") + (xs.length > 2 ? ` + ${xs.length - 2} more` : "") : null);
const n = (v: number, one: string, many: string) => `${v.toLocaleString("en-GB")} ${v === 1 ? one : many}`;

/** A field's share of a split: its jobs and, when known, what they are worth. */
export type Part = { id: string; name: string; solid: string; n: number; worth?: { currency: string; minor: bigint }[] };
/** The work open on the Market in the company's own fields (its worked and wanted fields and the sectors picked when joining), as the
 *  Market counts it (marketFieldCounts), and the Market's address that lists exactly those jobs. `picked`: the company has fields at all. */
export type InFields = { n: number; parts: Part[]; href: string; picked: boolean };

type Chart = { kind: "fields"; parts: Part[]; label: string } | { kind: "ring"; ratio: number; label: string };
type Tile = { lead?: boolean; href: string; label: string; figure: string; sub: string; tone?: "warn"; tint?: string; chart?: Chart };

const drawn = (c?: Chart) => !!c && (c.kind === "ring" || c.parts.length > 0);
const names = (ps: Part[]) => (ps.length === 0 ? "" : ps.length <= 2 ? ps.map((p) => p.name).join(" and ") : `${ps[0]!.name}, ${ps[1]!.name} and ${ps.length - 2} more`);

function Ring({ c }: { c: Extract<Chart, { kind: "ring" }> }) {
  const r = 17, L = 2 * Math.PI * r;
  return (
    <svg aria-hidden data-chart={c.label} data-kind="ring" width="46" height="46" viewBox="0 0 46 46" className="absolute right-4 bottom-4 -rotate-90">
      <circle cx="23" cy="23" r={r} fill="none" stroke="color-mix(in srgb, currentColor 14%, transparent)" strokeWidth="6" />
      <circle className="ring-draw" cx="23" cy="23" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${Math.max(0.02, Math.min(1, c.ratio)) * L} ${L}`} style={{ "--len": L } as React.CSSProperties} />
    </svg>
  );
}

const worthOf = (w: Part["worth"]) => (w?.length ? `, ${w.map((x) => fmt(x.minor, x.currency)).join(" + ")}` : "");

/** What a set of jobs is: one bar split by field, each part as wide as its share and in its field's colour, a 2px gap between parts; under
 *  it the fields by name with their counts (a small square key each), the first three and how many more. Each part names its field. */
function Fields({ c }: { c: Extract<Chart, { kind: "fields" }> }) {
  const total = c.parts.reduce((t, p) => t + p.n, 0), shown = c.parts.slice(0, 3), more = c.parts.length - shown.length;
  return (
    <span aria-hidden data-chart={c.label} data-kind="fields" className="grid gap-2 w-full">
      {/* a part under the pointer widens, stands taller, wears a ring and names its field (globals .split-seg, user 2026-12-01) */}
      <span className="split-bar gap-[2px] h-3.5 w-full" style={{ "--sum": total } as React.CSSProperties}>
        {c.parts.map((p, i) => (
          <span key={p.id} data-tip={`${p.name} · ${p.n} ${p.n === 1 ? "job" : "jobs"}${worthOf(p.worth)}`} className="split-seg grow-x first:rounded-l-full last:rounded-r-full"
            style={{ "--g": p.n, "--seg": p.solid, "--i": i } as React.CSSProperties} />
        ))}
      </span>
      <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
        {shown.map((p) => <span key={p.id} className="inline-flex items-center gap-1.5 min-w-0"><span className="size-2 shrink-0 rounded-[2px]" style={{ background: p.solid }} /><span className="truncate">{p.name}</span><b className="font-semibold text-ink tabular-nums">{p.n}</b></span>)}
        {more > 0 && <span className="text-ink-3">+{more} more {more === 1 ? "field" : "fields"}</span>}
      </span>
      <span className="sr-only">{total} jobs</span>
    </span>
  );
}

const LG: Record<number, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4" };

/** How wide each tile is so the last row is always full (user 2026-11-16), on a phone (two columns) and from lg (four). A lead tile is two
 *  wide, and two tall from lg when it draws a split and three or more tiles stand beside it; the tiles in the last row that is short widen to
 *  close it. Returned in the tiles' order: the lead's spans, then each other tile's. */
export function spans(lead: { tall: boolean } | null, rest: number) {
  const wide = Array<number>(rest).fill(1);
  const closeLast = (from: number) => { // the tiles from `from` run in rows of four; a short last row widens to four
    const m = rest - from; if (m <= 0) return; const k = m % 4;
    if (k === 1) wide[rest - 1] = 4; else if (k === 2) { wide[rest - 2] = 2; wide[rest - 1] = 2; } else if (k === 3) wide[rest - 1] = 2;
  };
  const tall = !!lead?.tall && rest >= 3;
  let leadLg = 2;
  if (!lead) closeLast(0);
  else if (tall) { if (rest === 3) wide[2] = 2; closeLast(4); } // two rows of two beside the lead, then rows of four
  else if (rest === 0) leadLg = 4;
  else { if (rest === 1) wide[0] = 2; closeLast(2); } // one row of two beside the lead, then rows of four
  const odd = rest % 2 === 1;
  return {
    lead: lead ? `col-span-2 ${LG[leadLg]}${tall ? " lg:row-span-2" : ""}` : "",
    rest: wide.map((w, i) => `${odd && i === rest - 1 ? "col-span-2" : ""} ${LG[w]}`.trim()),
  };
}

function Card({ t, i, cls, tall }: { t: Tile; i: number; cls: string; tall: boolean }) {
  // the panel, its tint and its ring come from home-depth.css; a warn tile wears the held room there
  return (
    <Link href={t.href} data-tone={t.tone} className={`overview-tile arrive group relative grid content-between gap-2.5 min-h-[120px] rounded-[20px] p-4 min-w-0 text-ink ${t.lead ? "overview-lead" : ""} ${cls}`} style={{ "--delay": `${i * 45}ms`, "--tint": t.tint ?? "var(--color-ink-3)" } as React.CSSProperties}>
      <span className="flex items-center justify-between gap-2 text-[13px] font-semibold opacity-75"><span>{t.label}</span><span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></span>
      <span className={`grid gap-1 min-w-0 ${t.chart?.kind === "ring" ? "pr-14" : ""}`}>
        <b className={`overview-fig font-display font-[800] text-[clamp(28px,3.1vw,42px)] ${tall ? "lg:text-[clamp(44px,4.4vw,64px)]" : ""} leading-[1.02] tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]`}><CountFigure text={t.figure} /></b>
        <span className="text-[13px] leading-[1.35] opacity-80">{t.sub}</span>
      </span>
      {drawn(t.chart) && (t.chart!.kind === "ring" ? <Ring c={t.chart!} /> : <Fields c={t.chart!} />)}
    </Link>
  );
}

const creditsTile = (credits: { left: number; monthly: number }, sub?: string): Tile => ({
  href: "/premium#credits", tint: "var(--color-gold)", label: "Credits left", figure: credits.left.toLocaleString("en-GB"),
  sub: sub ?? (credits.monthly > 0 ? `${credits.monthly.toLocaleString("en-GB")} a month` : "Top up any time"),
  chart: { kind: "ring", ratio: credits.monthly > 0 ? Math.min(1, credits.left / Math.max(credits.left, credits.monthly)) : 1, label: "Credits left this month" },
});

/** The work in the company's fields: a door to exactly those jobs; with no fields yet, to where they are set. */
function fieldsTile(f: InFields, lead: boolean): Tile {
  if (!f.picked) return { lead, href: "/settings#company", tint: "var(--color-d-in)", label: "Work in your fields", figure: "Pick your fields", sub: "To see the work that fits you" };
  if (f.n === 0) return { lead, href: "/market", tint: "var(--color-d-in)", label: "Work in your fields", figure: "None open", sub: "Browse every open job" };
  return { lead, href: f.href, tint: "var(--color-d-in)", label: "Work in your fields", figure: n(f.n, "job", "jobs"), sub: `In ${names(f.parts)}`,
    chart: lead ? { kind: "fields", parts: f.parts, label: "Work open in your fields, by field" } : undefined };
}

// Short words on every tile (user 2026-11-24: "no need long sentences"), and Projects counts the active ones, those with work still in play.
export function Overview({ o, active, credits, coming = [], inFields = null, start }: { /** null: a fresh company, nothing posted or taken yet */ o: Data | null;
  /** projects with a job still open, taken or delivered (projects/queries ongoingProjects) */ active: number;
  /** the credits left this month (user 2026-11-25: a Your Pantara tile, no longer a figure in the head) */ credits?: { left: number; monthly: number } | null;
  /** the price of work this company delivered or had ticked and is not paid for yet (jobs/queries workFigures.owed) */ coming?: { currency: string; minor: bigint }[];
  inFields?: InFields | null;
  /** a fresh company: whether it may post, and how many companies on Pantara have a confirmed record (pulse withRecord) */ start?: { canPost: boolean; companies: number } }) {
  const all: Tile[] = o ? started(o, active, credits, coming, inFields) : [
    ...(inFields ? [fieldsTile(inFields, true)] : []),
    ...(start?.canPost ? [
      { href: "/jobs/new", tint: "var(--color-brand)", label: "Post a job", figure: start.companies > 0 ? n(start.companies, "company", "companies") : "Your first", sub: start.companies > 0 ? "With a record to take it" : "Your price, your date" },
      { href: "/studio?new=1", tint: "var(--color-d-pr)", label: "Plan it in the Studio", figure: "Describe it", sub: "Pantara AI turns it into jobs" },
    ] : []),
    ...(credits ? [creditsTile(credits, start?.canPost ? "For the Studio and Pantara AI" : undefined)] : []),
  ];
  const lead = all.find((t) => t.lead) ?? null, rest = all.filter((t) => t !== lead);
  const tall = !!lead && drawn(lead.chart) && lead.chart!.kind !== "ring";
  const s = spans(lead ? { tall } : null, rest.length);
  const tiles = [...(lead ? [{ t: lead, cls: s.lead, tall: s.lead.includes("row-span-2") }] : []), ...rest.map((t, i) => ({ t, cls: s.rest[i]!, tall: false }))];
  return (
    <section aria-labelledby="overview-h" className="grid gap-4 min-w-0">
      {/* the heading alone (user 2026-11-24: "<company>, as of now" went) */}
      <h2 id="overview-h" className="font-display font-[800] text-[clamp(26px,3.4vw,40px)] tracking-[-0.03em] leading-none">{o ? "Your Pantara" : "Start here"}</h2>
      <Reveal className="overview-grid grid grid-cols-2 lg:grid-cols-4 gap-3">{tiles.map(({ t, cls, tall: big }, i) => <Card key={t.label} t={t} i={i} cls={cls} tall={big} />)}</Reveal>
    </section>
  );
}

function started(o: Data, active: number, credits: { left: number; monthly: number } | null | undefined, coming: { currency: string; minor: bigint }[], inFields: InFields | null): Tile[] {
  const earned = money(o.earned); const worth = money(o.openWorth); const owes = money(o.owedToPantara); const due = money(coming.filter((c) => c.minor > 0n));
  const looks = o.daily.looks.reduce((t, v) => t + v, 0); // other companies opening its jobs, the thirty days
  return ([
    { href: "/money", label: "Earned", figure: earned ?? "Nothing yet", sub: `Last ${OVERVIEW_DAYS} days`, tint: "var(--color-verified)", lead: !!earned },
    owes ? { href: "/money#owed", label: "Owed to Pantara", figure: owes, sub: o.overdueToPantara ? "Overdue: posting paused" : "Fees on outside work", tone: o.overdueToPantara ? "warn" : undefined, tint: "var(--color-held)" } : null,
    // the money still to come and the work that earns it (user 2026-11-27: "what data is important enough to be in home")
    { href: "/money", tint: "var(--color-verified)", label: "Coming to you", figure: due ?? "Nothing due", sub: due ? "Delivered, not paid yet" : "Paid once both sides tick" },
    { href: o.late ? "/work?side=held&band=overdue" : o.held ? "/work?side=held" : "/market", tint: "var(--color-brand)", label: "Work in hand", figure: o.held ? n(o.held, "job", "jobs") : "None",
      sub: o.late ? `${o.late} late` : o.held ? "None late" : "Find work", tone: o.late ? "warn" : undefined },
    { href: "/work?side=issued", tint: "var(--color-open)", lead: !earned, label: "Open on the Market", figure: n(o.open, "job", "jobs"), sub: worth ? `Worth ${worth}${looks ? ` · ${looks.toLocaleString("en-GB")} ${looks === 1 ? "open" : "opens"}` : ""}` : "Post a job", chart: { kind: "fields", parts: o.openByField, label: "Your jobs open on the Market, by field" } },
    { href: "/projects", tint: "var(--color-d-pr)", label: "Active projects", figure: active ? n(active, "project", "projects") : "None", sub: active ? `${n(o.projectViews, "view", "views")} · ${n(o.projectOffers, "offer", "offers")} this week` : "Start one" },
    inFields ? fieldsTile(inFields, false) : null,
    credits ? creditsTile(credits) : null,
  ] as (Tile | null)[]).filter((t): t is Tile => !!t);
}
