// The project's figures as cards (Kirill, 2026-11-22): one big figure, one small chart, one short line and one way on each, and behind
// it the rows the figure was made from. Run on the server; the client grid draws what comes out.
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import type { ProjectAnalytics } from "../../analytics-queries";
import { WHO_MAX } from "../../analytics-queries";
import type { CardSpec, Row, Seg, SoonSpec } from "./types";
import { planCards } from "./plan-specs";
import { C, LINK, S, jobRow, pct, short, studioOf, type Fmt } from "./format";

type A = ProjectAnalytics;
const segs = (xs: Seg[]) => xs.filter((x) => x.value > 0);

/** The plan's bricks not posted yet (design/38 #1: a project that is all plan read "No jobs yet"): the market's and the team's, priced or not;
 *  Pantara AI's are said apart, made in credits; capital bricks raise money, not spend it. */
function planned(a: A) {
  const notPosted = (b: { postedJobId: string | null }) => !b.postedJobId;
  const work = [...a.split.market, ...a.split.team, ...a.split.legal].filter(notPosted);
  const ai = a.split.ai.filter(notPosted);
  const byCur = new Map<string, Map<string, { name: string; solid: string; minor: bigint; n: number; fieldId: string }>>();
  for (const b of work) {
    if (b.price === null || b.price === undefined) continue;
    const m = byCur.get(b.currency) ?? new Map(); const f = m.get(b.fieldId) ?? { name: b.fieldName, solid: b.solid, minor: 0n, n: 0, fieldId: b.fieldId };
    f.minor += BigInt(b.price); f.n += 1; m.set(b.fieldId, f); byCur.set(b.currency, m);
  }
  const spend = [...byCur].map(([currency, m]) => { const fields = [...m.values()].sort((x, y) => Number(y.minor - x.minor)); return { currency, total: fields.reduce((t, f) => t + f.minor, 0n), fields }; }).sort((x, y) => Number(y.total - x.total));
  return { work, ai, spend, n: work.length + ai.length };
}

function spend(a: A): CardSpec {
  const [main, ...rest] = a.spend;
  const live = a.jobs.filter((j) => !["withdrawn", "expired", "handed_back"].includes(j.state));
  const plan = planned(a), pm = plan.spend[0];
  if (!main && pm) return { key: "spend", title: "Spend by field", icon: "money", accent: pm.fields[0]!.solid, figure: short(pm.total, pm.currency), unit: "planned",
    line: `Planned, not posted yet · ${S(plan.work.length, "brick")}${plan.ai.length ? ` · ${plan.ai.length} by Pantara AI in credits` : ""}`,
    chart: { kind: "donut", label: `Planned spend in ${pm.currency} by field: ${pm.fields.map((f) => `${f.name} ${pct(Number(f.minor), Number(pm.total))}%`).join(", ")}`, segs: pm.fields.map((f) => ({ label: f.name, value: Number(f.minor), color: f.solid, note: `${pct(Number(f.minor), Number(pm.total))}%` })) },
    action: { label: "Open project", href: `/projects/${a.project.code}` },
    detail: { lead: "The plan's bricks not posted yet, by field, at the prices on the plan. Posted, each counts as its job. Currencies are kept apart.",
      groups: plan.spend.map((sp) => ({ title: `Planned in ${sp.currency} · ${fmt(sp.total, sp.currency)}`, rows: sp.fields.map((f) => ({ label: f.name, sub: S(f.n, "brick"), value: `${fmt(f.minor, sp.currency)} · ${pct(Number(f.minor), Number(sp.total))}%`, color: f.solid })) })),
      moves: [{ label: "Open project", href: `/projects/${a.project.code}` }], proposals: [] } };
  if (!main) return { key: "spend", title: "Spend by field", icon: "money", accent: C.brand, figure: "0", unit: "priced", line: plan.n ? `${S(plan.n, "brick")} planned, none priced yet` : "No live jobs yet", chart: null, action: { label: "Open in the Studio", href: studioOf(a) },
    detail: { lead: "Nothing is priced yet.", groups: [], moves: [{ label: "Open in the Studio", href: studioOf(a) }], proposals: [{ say: "Nothing is priced yet", ask: `Cut ${a.project.title} into priced jobs, with prices from settled work.` }] } };
  const lead = main.fields[0]!;
  return {
    key: "spend", title: "Spend by field", icon: "money", accent: lead.solid, figure: short(main.total, main.currency),
    line: [`${pct(Number(lead.minor), Number(main.total))}% ${lead.name}`, ...rest.map((r) => `+ ${short(r.total, r.currency)}`)].join(" · "),
    chart: { kind: "donut", label: `Spend in ${main.currency} by field: ${main.fields.map((f) => `${f.name} ${pct(Number(f.minor), Number(main.total))}%`).join(", ")}`,
      segs: main.fields.map((f) => ({ label: f.name, value: Number(f.minor), color: f.solid, note: `${pct(Number(f.minor), Number(main.total))}%` })) },
    action: { label: "Field prices", href: `/prices?field=${lead.fieldId}` },
    detail: {
      lead: "Live jobs by field. Currencies are kept apart.",
      groups: [...a.spend.map((s) => ({ title: `In ${s.currency} · ${fmt(s.total, s.currency)}`, rows: s.fields.map((f) => ({ label: f.name, sub: S(f.n, "job"), value: `${fmt(f.minor, s.currency)} · ${pct(Number(f.minor), Number(s.total))}%`, color: f.solid, href: `/prices?field=${f.fieldId}` })) })),
        { title: "Jobs", rows: live.map((j) => jobRow(j)) }],
      moves: [{ label: "Open project", href: `/projects/${a.project.code}` }], proposals: [],
    },
  };
}

function progress(a: A): CardSpec {
  const f = a.figures; const counted = f.total - f.stopped;
  const parts: Seg[] = segs([{ label: "Closed", value: f.closed, color: C.closed, note: S(f.closed, "job") }, { label: "In hand", value: f.held, color: C.held, note: S(f.held, "job") },
    { label: "Ready", value: f.ready, color: C.open, note: S(f.ready, "job") }, { label: "Waiting", value: f.waiting, color: C.wait, note: S(f.waiting, "job") }, { label: "Stopped", value: f.stopped, color: C.stop, note: S(f.stopped, "job") }]);
  const groups = Object.entries(LINK).map(([link, g]) => ({ title: g.title, rows: a.jobs.filter((j) => j.link === link).map((j) => ({ ...jobRow(j), color: g.color })) })).filter((g) => g.rows.length);
  return {
    key: "progress", title: "Progress", icon: "check", accent: C.closed, figure: `${pct(f.closed, counted)}%`, unit: "closed",
    line: f.total === 0 ? (planned(a).n ? `${S(planned(a).n, "brick")} planned, none posted yet${planned(a).ai.length ? ` · ${planned(a).ai.length} by Pantara AI` : ""}` : "No jobs yet") : f.closed === counted && counted > 0 ? "All closed" : `${f.held} in hand · ${f.ready} ready`,
    chart: f.total ? { kind: "bar", segs: parts, label: `Jobs: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}` } : null,
    action: { label: "Open the steps", href: `/projects/${a.project.code}` },
    detail: {
      lead: "Every job by where it stands.", groups,
      moves: [{ label: "Open project", href: `/projects/${a.project.code}` }],
      proposals: f.ready > 0 && f.held === 0 ? [{ say: `${S(f.ready, "job")} ready, nobody on them`, ask: `${S(f.ready, "job")} in ${a.project.title} are open with nobody on them. What would get them taken: a price, a clearer brief, or companies to invite?` }] : [],
    },
  };
}

function timeline(a: A, tz: Fmt): CardSpec {
  const t = a.timeline;
  const live = a.jobs.filter((j) => j.link !== "ended");
  const late = t.late[0];
  const pn = planned(a).n;
  const line = late ? `${t.late.length} late${t.next ? ` · next ${fmtDate(t.next.deadline, tz)}` : ""}` : t.next ? `Next due ${fmtDate(t.next.deadline, tz)}` : t.deep ? "No deadline ahead" : pn ? `${S(pn, "brick")} planned; dates come as they are posted` : "No steps yet";
  const go = late ? { label: "Open the late job", href: `/jobs/${late.code}` } : t.next ? { label: "Open the next job", href: `/jobs/${t.next.code}` } : { label: "Open project", href: `/projects/${a.project.code}` };
  const done = t.deep > 0 && t.steps.every((s) => s.closed === s.total);
  return {
    key: "timeline", title: "Timeline", icon: "arrow", accent: C.open, figure: done ? "Done" : t.deep ? `Step ${t.at}` : "0", unit: done ? S(t.deep, "step") : t.deep ? `of ${t.deep}` : "steps", line,
    chart: t.deep ? { kind: "columns", at: t.at, label: `${S(t.deep, "step")}: ${t.steps.map((s) => `step ${s.step} ${s.closed} of ${s.total} closed`).join(", ")}`, cols: t.steps.map((s) => ({ label: String(s.step), closed: s.closed, held: s.held, rest: s.total - s.closed - s.held })) } : null,
    action: go,
    detail: {
      lead: `Steps in order.${t.last ? ` Last deadline ${fmtDate(t.last, tz)}.` : ""}`,
      groups: [
        ...(t.late.length ? [{ title: "Late", rows: t.late.map((l) => ({ label: l.title, value: `${S(l.days, "day")} late`, color: "var(--color-disputed)", href: `/jobs/${l.code}` })) }] : []),
        ...t.steps.map((s) => ({ title: `Step ${s.step} · ${s.closed} of ${s.total} closed`, rows: live.filter((j) => j.step + 1 === s.step).map((j) => jobRow(j, j.deadline ? fmtDate(j.deadline, tz) : "No deadline")) })),
      ],
      moves: [{ label: "Open project", href: `/projects/${a.project.code}` }],
      proposals: t.late.slice(0, 2).map((l) => ({ say: `${l.title} is ${S(l.days, "day")} late`, ask: `${l.code} "${l.title}" in ${a.project.title} is ${S(l.days, "day")} late. What should I do: chase the holder, move the deadline or post it again?` })),
    },
  };
}

function who(a: A): CardSpec {
  const handles = new Set(a.who.flatMap((f) => f.companies.map((c) => c.handle)));
  const capped = a.who.some((f) => f.companies.length >= WHO_MAX);
  const gaps = a.who.filter((f) => f.companies.length === 0);
  const top = a.who[0];
  const count = (n: number) => `${n}${n >= WHO_MAX ? "+" : ""}`;
  return {
    key: "who", title: "Who can do it", icon: "people", accent: top?.solid ?? C.open, figure: `${handles.size}${capped ? "+" : ""}`, unit: handles.size === 1 && !capped ? "company" : "companies",
    line: !a.who.length ? "No open work to cover" : gaps.length ? `${S(gaps.length, "field")} with nobody yet` : `Across ${S(a.who.length, "field")}`,
    chart: a.who.length ? { kind: "bars", label: `Companies with confirmed work: ${a.who.map((f) => `${f.name} ${count(f.companies.length)}`).join(", ")}`, rows: a.who.map((f) => ({ label: f.name, value: f.companies.length, color: f.solid, note: count(f.companies.length) })) } : null,
    action: top ? { label: "Find companies", href: `/directory?field=${(gaps[0] ?? top).fieldId}` } : { label: "Open in the Studio", href: studioOf(a) },
    detail: {
      lead: "Companies with confirmed work in each field, most first.",
      groups: a.who.map((f) => ({ title: `${f.name} · ${count(f.companies.length)}`, empty: "Nobody here has delivered it yet.", rows: f.companies.slice(0, 6).map((c) => ({ label: c.name, value: `${S(c.n, "delivery", "deliveries")}`, color: f.solid, href: `/record/${c.handle}` })) })),
      moves: a.who.slice(0, 3).map((f) => ({ label: `${f.name} in Companies`, href: `/directory?field=${f.fieldId}` })),
      proposals: gaps.slice(0, 2).map((f) => ({ say: `Nobody listed has delivered ${f.name} yet`, ask: `No company listed in Companies has delivered ${f.name} work yet, and ${a.project.title} needs it. Propose how to cover it: bricks to post wider, what Pantara AI can make, or what my team can do.` })),
    },
  };
}

function price(a: A): CardSpec {
  const p = a.price; const known = p.within + p.above + p.below;
  const off = p.rows.filter((r) => r.band === "above" || r.band === "below");
  const lead = off[0] ?? p.rows[0];
  const scaled = p.rows.filter((r) => r.typical).slice(0, 4).map((r) => {
    const t = r.typical!; const lo = Number(t.p25 < r.price ? t.p25 : r.price), hi = Number(t.p75 > r.price ? t.p75 : r.price);
    const pad = (hi - lo) * 0.18 || lo * 0.1 || 1; const at = (x: bigint) => (Number(x) - (lo - pad)) / (hi - lo + 2 * pad);
    return { label: r.title, lo: at(t.p25), mid: at(t.p50), hi: at(t.p75), at: at(r.price), color: r.solid, note: `${r.title}: ${fmt(r.price, r.currency)} · typical ${fmt(t.p50, r.currency)}` };
  });
  const bits = [p.above && `${p.above} above`, p.below && `${p.below} below`, p.thin && `${p.thin} too few to say`, a.unpriced.length && `${a.unpriced.length} unpriced`].filter(Boolean);
  const BAND = { above: "Above typical", below: "Below typical", within: "In range", thin: "Too few to say" } as const;
  return {
    key: "price", title: "Price vs typical", icon: "chart", accent: C.open, figure: known ? String(p.within) : String(p.rows.length), unit: known ? `of ${known} in range` : p.rows.length === 1 ? "job" : "jobs",
    line: !p.rows.length && !a.unpriced.length ? "Nothing priced yet" : !known && !a.unpriced.length ? "Too few settled jobs to compare" : bits.length ? bits.join(" · ") : "All in the middle half",
    chart: scaled.length ? { kind: "range", rows: scaled, label: `Price against the typical middle half: ${scaled.map((s) => s.note).join("; ")}` } : null,
    action: { label: "Field prices", href: lead ? `/prices?field=${lead.fieldId}` : "/prices" },
    detail: {
      lead: "Each job against the middle half of settled prices in its field.",
      groups: [
        ...(["above", "below", "within", "thin"] as const).map((b) => ({ title: BAND[b], rows: p.rows.filter((r) => r.band === b).map((r): Row => ({ label: r.title, sub: r.typical ? `${r.name} · typical ${fmt(r.typical.p50, r.currency)} from ${S(r.typical.n, "job")}` : r.name,
          value: fmt(r.price, r.currency), tag: r.diffPct !== null && b !== "within" ? `${r.diffPct > 0 ? "+" : ""}${r.diffPct}%` : undefined, color: r.solid, href: `/jobs/${r.code}` })) })),
        { title: "Plan bricks with no price", rows: a.unpriced.map((b) => ({ label: `#${b.seq} ${b.title}`, sub: b.fieldName, value: "No price", color: b.solid, href: `/studio/${b.planId}` })) },
      ].filter((g) => g.rows.length),
      moves: [...new Map(p.rows.map((r) => [r.fieldId, { label: `${r.name} prices`, href: `/prices?field=${r.fieldId}` }])).values()].slice(0, 3),
      proposals: [
        ...off.slice(0, 2).map((r) => ({ say: `${r.title} is ${Math.abs(r.diffPct ?? 0)}% ${r.band}`, ask: `${r.code} "${r.title}" in ${a.project.title} is priced ${Math.abs(r.diffPct ?? 0)}% ${r.band} what ${r.name} work typically settles at. Should I change it, or keep it and say why?` })),
        ...(a.unpriced.length ? [{ say: `${S(a.unpriced.length, "brick")} with no price`, ask: `Price the bricks in ${a.project.title} that have no price yet, from settled work.` }] : []),
      ],
    },
  };
}

/** What the head says under the project's name, and the colour its mark takes (its lead field's). */
export function headOf(a: A) {
  const fields = new Set(a.jobs.filter((j) => j.link !== "ended").map((j) => j.fieldId));
  const pn = planned(a).n;
  const facts = [S(a.jobs.length, "job"), ...(pn ? [`${S(pn, "brick")} planned`] : []), ...(fields.size ? [S(fields.size, "field")] : []), a.plans.length ? (a.plans.length === 1 ? "Plan linked" : `${a.plans.length} plans linked`) : "No plan yet"];
  return { facts, hue: a.spend[0]?.fields[0]?.solid ?? a.jobs[0]?.solid ?? C.brand };
}

/** The eight data cards in the order Kirill read them out: money, progress, time, people, price, then the plan's split, legal and capital. */
export function analyticsCards(a: A, tz: Fmt): CardSpec[] {
  return [spend(a), progress(a), timeline(a, tz), who(a), price(a), ...planCards(a)];
}

/** The cards as a preview for a plan without them (analytics-sample): every one says Sample, and nothing on them leads anywhere or asks the
 *  Studio anything, since the project and the companies in it are not real. The figures, the charts and the rows stay to be read. */
export function asPreview(cards: CardSpec[]): CardSpec[] {
  return cards.map((c) => ({ ...c, sample: true, action: null, detail: { ...c.detail, moves: [], proposals: [], groups: c.detail.groups.map((g) => ({ ...g, rows: g.rows.map(({ href: _href, ...r }) => r) })) } }));
}

export const SOON: SoonSpec[] = [
  { key: "supply", title: "Supply chain", icon: "all", line: "Where each input comes from, and who else relies on it" },
  { key: "verticals", title: "Verticals", icon: "sliders", line: "How work like yours moves across your sector" },
  { key: "competitors", title: "Competitors", icon: "eye", line: "Who else is building this, and what they post" },
];
