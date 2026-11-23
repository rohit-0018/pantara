// The three cards read from the project's Studio plan: who does each brick, the legal work, the capital. A project with no plan has no
// rows behind them, so they are drawn from SAMPLE below and tagged Sample; the way on is to plan the project in the Studio.
import { fmt } from "@/core/money";
import type { ProjectAnalytics } from "../../analytics-queries";
import type { CardSpec, Group, Row, Seg } from "./types";
import { C, S, short, studioOf, stateWord, jobRow } from "./format";

type A = ProjectAnalytics;
type B = A["split"]["ai"][number];
const LE = "var(--color-d-le)", CP = "var(--color-d-cp)";
const DONE = new Set(["confirmed", "paid"]);

/** Illustration only, never a figure: the shape of a plan's split so the card can be judged before a plan exists. */
const SAMPLE = {
  split: { ai: ["Brand guidelines", "Landing page copy", "Launch announcement"], team: ["Product roadmap", "Hiring plan"], market: ["Smart contract audit", "Mobile app build", "Market research", "Growth campaign"] },
  legal: ["Company formation", "Terms and privacy policy"],
  capital: { round: "Seed round", raise: 25_000_000n, currency: "GBP" },
};

const brickRow = (b: B): Row => ({ label: `#${b.seq} ${b.title}`, sub: b.fieldName, value: b.capital ? (b.raise ? fmt(BigInt(b.raise.minor), b.raise.currency) : "No target") : b.price ? fmt(BigInt(b.price), b.currency) : "No price", tag: stateWord(b.jobState), color: b.solid, href: `/studio/${b.planId}` });
const sampleRows = (titles: string[], color: string): Row[] => titles.map((t, i) => ({ label: `#${i + 1} ${t}`, sub: "Sample", color }));
/** posted work and bricks not posted yet, as a segmented bar: closed, in hand, open, not posted */
function standing(jobs: A["jobs"], bricks: B[]): Seg[] {
  const n = (f: (s: string) => boolean) => jobs.filter((j) => f(j.state)).length;
  return [
    { label: "Closed", value: n((s) => DONE.has(s)), color: C.closed, note: "" }, { label: "In hand", value: n((s) => s !== "open" && !DONE.has(s)), color: C.held, note: "" },
    { label: "Open", value: n((s) => s === "open"), color: C.open, note: "" }, { label: "Not posted", value: bricks.length, color: C.wait, note: "" },
  ].filter((x) => x.value > 0).map((x) => ({ ...x, note: S(x.value, "job") }));
}

function split(a: A): CardSpec {
  const s = a.split; const plan = a.plans[0];
  if (!plan) {
    const t = SAMPLE.split; const segs: Seg[] = [{ label: "Pantara AI", value: t.ai.length, color: C.brand, note: S(t.ai.length, "brick") }, { label: "Your team", value: t.team.length, color: C.team, note: S(t.team.length, "brick") }, { label: "Suppliers", value: t.market.length, color: C.open, note: S(t.market.length, "brick") }];
    return { key: "split", title: "Team, suppliers, AI", icon: "bolt", accent: C.brand, sample: true, figure: "9", unit: "bricks", line: "4 need a supplier",
      chart: { kind: "donut", segs, label: "Sample split: 3 by Pantara AI, 2 by your team, 4 by suppliers" }, action: { label: "Plan it in the Studio", href: studioOf(a) },
      detail: { lead: "Sample: this project has no Studio plan yet. Plan it and every brick shows here by who does it.", groups: [{ title: "Pantara AI makes", rows: sampleRows(t.ai, C.brand) }, { title: "Your team can do", rows: sampleRows(t.team, C.team) }, { title: "Needs a supplier", rows: sampleRows(t.market, C.open) }],
        moves: [{ label: "Plan it in the Studio", href: studioOf(a) }], proposals: [{ say: "No plan behind this project", ask: `Plan ${a.project.title} as bricks: what Pantara AI can make, what my team can do and what needs a supplier.` }] } };
  }
  const firm = s.market.length + s.legal.length; const total = s.ai.length + s.team.length + firm;
  const segs: Seg[] = [{ label: "Pantara AI", value: s.ai.length, color: C.brand, note: S(s.ai.length, "brick") }, { label: "Your team", value: s.team.length, color: C.team, note: S(s.team.length, "brick") }, { label: "Suppliers", value: firm, color: C.open, note: S(firm, "brick") }].filter((x) => x.value > 0);
  const waiting = [...s.market, ...s.legal].filter((b) => !b.postedJobId);
  const aiLeft = s.ai.filter((b) => !b.postedJobId);
  const groups: Group[] = [{ title: "Pantara AI makes", rows: s.ai.map(brickRow) }, { title: "Your team can do", rows: s.team.map(brickRow) }, { title: "Needs a supplier", rows: s.market.map(brickRow) }, { title: "Legal and licences", rows: s.legal.map(brickRow) }].filter((g) => g.rows.length);
  return {
    key: "split", title: "Team, suppliers, AI", icon: "bolt", accent: C.brand, figure: String(total), unit: total === 1 ? "brick" : "bricks",
    line: total === 0 ? "No work bricks yet" : firm ? `${firm} need a supplier` : "Nothing needs a supplier",
    chart: total ? { kind: "donut", segs, label: `Bricks by who does them: ${segs.map((x) => `${x.label} ${x.value}`).join(", ")}` } : null,
    action: { label: "Open the plan", href: `/studio/${plan.id}` },
    detail: {
      lead: `From ${a.plans.length === 1 ? "the project's plan" : `the project's ${a.plans.length} plans`}: who does each brick. Capital is apart.`, groups,
      moves: a.plans.map((x, i) => ({ label: a.plans.length === 1 ? "Open the plan" : `Open plan ${i + 1}`, href: `/studio/${x.id}` })).concat({ label: "Open in the Studio", href: studioOf(a) }),
      proposals: [
        ...(waiting.length ? [{ say: `${S(waiting.length, "brick")} need a supplier`, ask: `Post the bricks of ${a.project.title} that need a supplier, after a check of their prices.` }] : []),
        ...(aiLeft.length ? [{ say: `${S(aiLeft.length, "brick")} Pantara AI can make`, ask: `Make the bricks of ${a.project.title} that Pantara AI can make, and say what each costs in credits.` }] : []),
      ],
    },
  };
}

function legal(a: A): CardSpec {
  const { jobs, bricks } = a.legal; const n = jobs.length + bricks.length;
  if (!a.plans.length && !jobs.length) {
    return { key: "legal", title: "Legal and licences", icon: "shield", accent: LE, sample: true, figure: "2", unit: "jobs", line: "Done by a licensed firm",
      chart: { kind: "bar", segs: [{ label: "Open", value: 1, color: C.open, note: "1 job" }, { label: "Not posted", value: 1, color: C.wait, note: "1 job" }], label: "Sample: 1 open, 1 not posted" }, action: { label: "Find a firm", href: "/directory?field=LE" },
      detail: { lead: "Sample: no plan and no legal jobs yet. Legal work goes to a firm that holds the licence.", groups: [{ title: "Legal and licences", rows: sampleRows(SAMPLE.legal, LE) }], moves: [{ label: "Legal firms", href: "/directory?field=LE" }, { label: "Compliance firms", href: "/directory?field=CM" }],
        proposals: [{ say: "Legal needs not checked", ask: `Which licences, permits or legal work does ${a.project.title} need? Propose them as bricks.` }] } };
  }
  const segs = standing(jobs, bricks);
  return {
    key: "legal", title: "Legal and licences", icon: "shield", accent: LE, figure: String(n), unit: n === 1 ? "job" : "jobs",
    line: n === 0 ? "None in the plan" : bricks.length ? `${bricks.length} not posted yet` : "Done by a licensed firm",
    chart: n ? { kind: "bar", segs, label: `Legal work: ${segs.map((x) => `${x.label} ${x.value}`).join(", ")}` } : null,
    action: { label: "Find a firm", href: "/directory?field=LE" },
    detail: {
      lead: "Legal and compliance work in this project. It goes to a firm that holds the licence.",
      groups: [{ title: "Posted", rows: jobs.map((j) => jobRow(j)) }, { title: "Not posted yet", rows: bricks.map(brickRow) }].filter((g) => g.rows.length),
      moves: [{ label: "Legal firms", href: "/directory?field=LE" }, { label: "Compliance firms", href: "/directory?field=CM" }],
      proposals: n === 0 ? [{ say: "No legal work in the plan", ask: `Which licences, permits or legal work does ${a.project.title} need? Propose them as bricks.` }]
        : bricks.length ? [{ say: `${S(bricks.length, "legal brick")} not posted`, ask: `Post the legal bricks of ${a.project.title} to firms that hold the licence.` }] : [],
    },
  };
}

function capital(a: A): CardSpec {
  const c = a.capital; const n = c.jobs.length + c.bricks.length; const raise = c.raise[0];
  if (!a.plans.length && !c.jobs.length) {
    const t = SAMPLE.capital;
    return { key: "capital", title: "Capital", icon: "sprout", accent: CP, sample: true, figure: short(t.raise, t.currency), unit: "to raise", line: "Posted in the Capital tab",
      chart: { kind: "bar", segs: [{ label: "Not posted", value: 1, color: C.wait, note: "1 raise" }], label: "Sample: one raise, not posted" }, action: { label: "Plan it in the Studio", href: studioOf(a) },
      detail: { lead: "Sample: no plan and no raise yet. A raise is posted in the Capital tab, not on the Market.", groups: [{ title: "Raises", rows: [{ label: `#1 ${t.round}`, sub: "Sample", value: fmt(t.raise, t.currency), color: CP }] }], moves: [{ label: "Plan it in the Studio", href: studioOf(a) }], proposals: [] } };
  }
  const segs = standing(c.jobs, c.bricks);
  return {
    key: "capital", title: "Capital", icon: "sprout", accent: CP, figure: raise ? short(raise.minor, raise.currency) : String(n), unit: raise ? "to raise" : n === 1 ? "raise" : "raises",
    line: c.locked ? "Locked: investor check first" : n ? `${S(n, "raise")} in the Capital tab` : "No raise in the plan",
    chart: n ? { kind: "bar", segs, label: `Capital: ${segs.map((x) => `${x.label} ${x.value}`).join(", ")}` } : null,
    action: c.locked ? { label: "Get checked", href: "/settings#verification" } : { label: "Open in the Studio", href: studioOf(a) },
    detail: {
      lead: c.locked ? `A raise is posted in the Capital tab. ${c.locked}` : "Raises the project carries. They are posted in the Capital tab, not on the Market.",
      groups: [{ title: "Posted", rows: c.jobs.map((j) => jobRow(j)) }, { title: "Not posted yet", rows: c.bricks.map(brickRow) }, ...(c.raise.length > 1 ? [{ title: "Targets", rows: c.raise.map((r) => ({ label: r.currency, value: fmt(r.minor, r.currency) })) }] : [])].filter((g) => g.rows.length),
      moves: c.locked ? [{ label: "Get checked", href: "/settings#verification" }] : [{ label: "Open in the Studio", href: studioOf(a) }], proposals: [],
    },
  };
}

export const planCards = (a: A): CardSpec[] => [split(a), legal(a), capital(a)];
