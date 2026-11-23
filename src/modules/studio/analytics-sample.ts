// Business Analytics for a company whose plan does not include it (2026-11-23): the same cards, drawn from one sample project, so the
// screen can be seen and weighed before House and the cards say Sample. Pure: nothing here is read from or written to the database, and
// the figures go through the same functions a real project's do (analytics.ts).
import { spendByField, timelineOf, priceVsTypical, splitOf, workIn, raiseOf, fieldsToCover, unpricedOf, LEGAL_FIELDS, CAPITAL_FIELD, type AJob, type ABrick, type Typical } from "./analytics";
import type { ProjectAnalytics } from "./analytics-queries";

export const SAMPLE_PROJECT = { id: "00000000-0000-4000-8000-000000000000", code: "P-SAMPLE", title: "A neighbourhood café, from lease to opening", state: "running" };

const F = {
  LE: { fieldName: "Legal", solid: "#27408b", deep: "#1a2b5c" }, RS: { fieldName: "Research & Data", solid: "#cc2ba8", deep: "#7d1a67" },
  DS: { fieldName: "Design", solid: "#ff9159", deep: "#a3522b" }, CT: { fieldName: "Construction & Trades", solid: "#a8642e", deep: "#633a19" },
  FE: { fieldName: "Front End", solid: "#8b47e0", deep: "#542a8a" }, GR: { fieldName: "Growth", solid: "#7bc618", deep: "#4a760f" },
  CP: { fieldName: "Capital", solid: "#c79a18", deep: "#775c0e" }, GN: { fieldName: "Other work", solid: "#6b6158", deep: "#3f3933" },
} as const;
type Fid = keyof typeof F;
const DAY = 86_400_000;
const GBP = (pounds: number) => BigInt(pounds * 100);

/** The sample project read as a real one is: its jobs, its plan's bricks, typical prices and who has done the work. */
export function sampleAnalytics(now = new Date()): ProjectAnalytics {
  const at = (days: number) => new Date(now.getTime() + days * DAY);
  const job = (n: number, fieldId: Fid, title: string, pounds: number, state: string, link: string, step: number, due: number | null): AJob =>
    ({ id: `sample-job-${n}`, code: `J-${fieldId}SMPL${n}`, title, state, link, step, price: GBP(pounds), currency: "GBP", deadline: due === null ? null : at(due), fieldId, ...F[fieldId] });
  const jobs: AJob[] = [
    job(1, "LE", "Lease review and signing", 1_800, "confirmed", "done", 1, -20),
    job(2, "RS", "Footfall and competitor study", 1_200, "paid", "done", 1, -24),
    job(3, "DS", "Brand, menu and signage", 2_400, "accepted", "running", 2, 9),
    job(4, "CT", "Kitchen and counter fit-out", 14_500, "accepted", "running", 2, -3),
    job(5, "FE", "Website with online ordering", 3_200, "open", "open", 3, 26),
    job(6, "LE", "Food and alcohol licences", 900, "open", "blocked", 3, 30),
    job(7, "GR", "Opening week campaign", 1_500, "open", "blocked", 4, 44),
  ];
  const brick = (seq: number, fieldId: Fid, title: string, pounds: number | null, o: Partial<ABrick> = {}): ABrick =>
    ({ planId: "sample-plan", seq, title, fieldId, ...F[fieldId], price: pounds === null ? null : String(pounds * 100), currency: "GBP", postedJobId: null, jobState: null, byAi: false, inHouse: false, capital: null, raise: null, ...o });
  const bricks: ABrick[] = [
    ...jobs.map((j, i) => brick(i + 1, j.fieldId as Fid, j.title, Number(j.price / 100n), { postedJobId: j.id, jobState: j.state })),
    brick(8, "DS", "Menu photography and shop window", null, { byAi: true }),
    brick(9, "GR", "Social posts for the first month", null, { byAi: true }),
    brick(10, "GN", "Staff rota, hiring and training", null, { inHouse: true }),
    brick(11, "LE", "Employment contracts for four staff", null),
    brick(12, "CP", "Raise £60k from local investors", null, { capital: { locked: false, why: null }, raise: { minor: String(60_000 * 100), currency: "GBP" } }),
  ];
  const split = splitOf(bricks);
  const typical: Record<string, Typical> = {
    LE: { p25: GBP(900), p50: GBP(1_400), p75: GBP(2_100), n: 14, thin: false }, RS: { p25: GBP(800), p50: GBP(1_100), p75: GBP(1_600), n: 9, thin: false },
    DS: { p25: GBP(1_500), p50: GBP(2_200), p75: GBP(3_000), n: 21, thin: false }, CT: { p25: GBP(9_000), p50: GBP(12_000), p75: GBP(16_000), n: 6, thin: false },
    FE: { p25: GBP(2_000), p50: GBP(2_800), p75: GBP(3_800), n: 17, thin: false }, GR: { p25: GBP(900), p50: GBP(1_300), p75: GBP(1_900), n: 11, thin: false },
  };
  const firms: Record<string, { name: string; handle: string; n: number }[]> = {
    LE: [{ name: "Harbour Legal", handle: "sample-harbour-legal", n: 12 }, { name: "Alfama Counsel", handle: "sample-alfama-counsel", n: 5 }],
    DS: [{ name: "Sable Studio", handle: "sample-sable-studio", n: 9 }, { name: "Tilework Design", handle: "sample-tilework", n: 4 }, { name: "North Signs", handle: "sample-north-signs", n: 2 }],
    CT: [{ name: "Ribeira Fit-out", handle: "sample-ribeira-fitout", n: 3 }],
    FE: [{ name: "Lume Web", handle: "sample-lume-web", n: 7 }, { name: "Order Kit", handle: "sample-order-kit", n: 3 }],
    GR: [], RS: [{ name: "Footfall Lab", handle: "sample-footfall-lab", n: 6 }],
  };
  const capital = workIn(jobs, split.capital, new Set([CAPITAL_FIELD]));
  return {
    project: SAMPLE_PROJECT,
    jobs,
    figures: { ready: 1, waiting: 2, held: 2, closed: 2, stopped: 0, total: jobs.length },
    unseen: 0,
    spend: spendByField(jobs), timeline: timelineOf(jobs, now),
    price: priceVsTypical(jobs, (f, c) => (c === "GBP" ? typical[f] : undefined)), unpriced: unpricedOf(split),
    plans: [{ id: "sample-plan", objective: "Open a neighbourhood café in Lisbon", state: "posted" }], split,
    who: fieldsToCover(jobs, split).map((f) => ({ ...f, companies: firms[f.fieldId] ?? [] })),
    legal: workIn(jobs, split.legal, LEGAL_FIELDS),
    capital: { ...capital, raise: raiseOf(capital.bricks), locked: null },
  };
}
