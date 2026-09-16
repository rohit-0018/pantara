import { BRICKS, MEMBER_BY_HANDLE, ME } from "./seed";
import { DOMAINS, DOMAIN_BY_ID, NOW, DAY } from "./taxonomy";
import { mulberry, hash, int, pick, chance } from "./rng";
import { PRICE } from "./credits";
import type { DomainId } from "./types";

/* ⛔ §W · THE TWO HOUSE PLACES.

   §AA4 · the seeded run totals were written without reference to the pool they
   come out of, so /flows claimed 192 spent beside 189 left against a monthly
   allowance of 360 — the flows alone had spent more than the account holds.
   They now sum inside the 171 the metering rows actually account for.

   Both of them do the same unusual thing — they look at your business and write
   jobs — so they share one honesty rule: NOTHING HERE INVENTS A FIGURE IT
   CANNOT POINT AT. A gap names the market, the measure and the number it was
   read from; a draft job names the gap that produced it; a run names every
   step it passed through and what each one did.

   His worked example is the test, and it is seeded literally: a company selling
   sports drinks has no visibility in the Indian market, and the surface creates
   several jobs for marketologists and athletes — either from a conversation
   with the Analyst or on its own. */

/* ── W1 · SEO AND GEO ─────────────────────────────────────────────────── */

export interface Market {
  id: string; name: string; region: string;
  /** share of searches in this market that find you at all, 0–1 */
  visibility: number;
  /** where you sit against the median competitor, −1 … +1 */
  versus: number;
  searches: number;     /* monthly, in the categories you sell in */
  trend: number;        /* proportional change on the previous month */
}

export interface Gap {
  id: string;
  market: string;
  headline: string;
  measure: string;      /* the number it was read from, stated */
  severity: "wide" | "open" | "narrow";
  lost: number;         /* estimated monthly searches you never appear in */
  found: number;        /* when the Analyst found it */
  auto: boolean;        /* found on its own, rather than in a conversation */
  drafts: DraftJob[];
  /** §AG8 · A WIDE GAP IS A PROJECT, NOT FOUR POSTINGS.
      Entering a market you are invisible in has an order in it: the entry plan
      decides the label and the partnerships, and the coverage work is measured
      against the plan. A narrow gap is two unrelated jobs and stays two bricks. */
  shape: "block" | "solo";
  blockName?: string;
}

export interface DraftJob {
  code: string; title: string; domain: DomainId; gbp: number;
  why: string;
  posted: boolean;
  /** §AG8 · draft codes that must close before this one. Empty for a solo job. */
  after?: string[];
}

const BIZ = { name: "Ostium Hydration", sells: "sports drinks" };
export const BUSINESS = BIZ;

const MARKETS: Omit<Market, "visibility" | "versus" | "trend">[] = [
  { id: "uk", name: "United Kingdom", region: "Europe", searches: 412_000 },
  { id: "de", name: "Germany", region: "Europe", searches: 388_000 },
  { id: "us", name: "United States", region: "North America", searches: 1_240_000 },
  { id: "in", name: "India", region: "Asia", searches: 1_980_000 },
  { id: "br", name: "Brazil", region: "South America", searches: 640_000 },
  { id: "ae", name: "United Arab Emirates", region: "Middle East", searches: 96_000 },
  { id: "jp", name: "Japan", region: "Asia", searches: 305_000 },
  { id: "za", name: "South Africa", region: "Africa", searches: 88_000 },
];

export function markets(): Market[] {
  return MARKETS.map((m) => {
    const r = mulberry(hash("mkt" + m.id));
    /* India is the hole in the record, because it is his example */
    const vis = m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5;
    return {
      ...m,
      visibility: Number(vis.toFixed(3)),
      versus: Number((vis - 0.38).toFixed(3)),
      trend: Number(((r() - 0.45) * 0.3).toFixed(3)),
    };
  }).sort((a, z) => a.visibility - z.visibility);
}

const DOMAIN_FOR: Record<string, DomainId> = { GR: "GR", RS: "RS", DS: "DS", IT: "IT" };

export function gaps(): Gap[] {
  const ms = markets();
  const out: Gap[] = [];
  let n = 0;
  for (const m of ms.slice(0, 4)) {
    const r = mulberry(hash("gap" + m.id));
    const lost = Math.round(m.searches * (0.38 - m.visibility > 0 ? 0.38 - m.visibility : 0.04));
    const wide = m.visibility < 0.12;
    const drafts: DraftJob[] = [];
    const specs = wide
      ? [
          { t: `Launch ${BIZ.sells} into ${m.name} — market entry plan`, d: "GR" as DomainId, gbp: 18_000, why: `You appear in ${Math.round(m.visibility * 100)}% of searches here against a median of 38%.` },
          { t: `Athlete partnerships in ${m.name}, four signed`, d: "GR" as DomainId, gbp: 46_000, why: `${m.searches.toLocaleString("en-GB")} monthly searches and no named face in the market.` },
          { t: `Search and answer-engine coverage for ${m.name}`, d: "RS" as DomainId, gbp: 12_500, why: "No answer-engine citation found in the last ninety days." },
          { t: `Localised pack and label for ${m.name}`, d: "DS" as DomainId, gbp: 9_400, why: "Category listings in this market require a localised label." },
        ]
      : [
          { t: `Close the answer-engine gap in ${m.name}`, d: "RS" as DomainId, gbp: 11_200, why: `Visibility ${Math.round(m.visibility * 100)}% against a median of 38%.` },
          { t: `Introductions to three distributors in ${m.name}`, d: "IT" as DomainId, gbp: 6_800, why: "No distributor edge in this market on your record." },
        ];
    for (const [i, s] of specs.entries()) {
      n += 1;
      const code = `DR-${String(n).padStart(4, "0")}`;
      drafts.push({
        code,
        title: s.t, domain: s.d, gbp: s.gbp, why: s.why,
        posted: chance(r, 0.25),
        /* the entry plan comes first; everything else is measured against it,
           and the label waits on the partnerships that decide the market */
        after: !wide || i === 0 ? [] : i === 3 ? [drafts[0].code, drafts[1].code] : [drafts[0].code],
      });
    }
    out.push({
      id: `gap-${m.id}`,
      market: m.name,
      headline: wide
        ? `${BIZ.name} is invisible in ${m.name}`
        : `${BIZ.name} is behind the median in ${m.name}`,
      measure: `${Math.round(m.visibility * 100)}% of ${m.searches.toLocaleString("en-GB")} monthly searches, against a median of 38%`,
      severity: wide ? "wide" : m.visibility < 0.25 ? "open" : "narrow",
      lost,
      found: NOW - int(r, 1, 26) * DAY,
      auto: m.id === "in" ? true : chance(r, 0.5),
      shape: wide ? "block" : "solo",
      blockName: wide ? `Enter ${m.name}` : undefined,
      drafts,
    });
  }
  return out.sort((a, z) => z.lost - a.lost);
}

/* ── W2 · FLOWS ───────────────────────────────────────────────────────── */

export type StepKind =
  | "trigger-figure" | "trigger-job" | "trigger-message" | "trigger-schedule"
  | "read-seo" | "ask-analyst" | "find-people"
  | "post-job" | "post-block" | "draft-reply" | "send-intro" | "add-brief" | "hold-for-approval";

export interface StepSpec {
  kind: StepKind;
  name: string;
  what: string;
  /** the surface this step reaches into — the flow is coloured by where it acts */
  surface: string;
  role: "when" | "read" | "do";
  cost: number;
}

export const STEPS: StepSpec[] = [
  { kind: "trigger-figure", name: "A figure moves", what: "Visibility, demand or a settled median crosses a line you set.", surface: "seo", role: "when", cost: 0 },
  { kind: "trigger-job", name: "A job appears", what: "Something opens in a field, a room or a price band you named.", surface: "market", role: "when", cost: 0 },
  { kind: "trigger-message", name: "A message arrives", what: "From Gmail, Telegram, WhatsApp or X, matching what you said.", surface: "inbox", role: "when", cost: 0 },
  { kind: "trigger-schedule", name: "Every morning", what: "At a time you set, whether or not anything happened.", surface: "onboarding", role: "when", cost: 0 },

  { kind: "read-seo", name: "Read your figures", what: "Pull this month's visibility by market and find what moved.", surface: "seo", role: "read", cost: PRICE.seoScan },
  { kind: "ask-analyst", name: "Ask the Analyst", what: "A question in your own words, answered from the record.", surface: "analyst", role: "read", cost: PRICE.analystQuestion },
  { kind: "find-people", name: "Find people", what: "Ranked on confirmed work in the field, never on profile text.", surface: "network", role: "read", cost: PRICE.search },

  { kind: "post-job", name: "Post a job", what: "Priced from what the same type settled at, into the open market.", surface: "market", role: "do", cost: PRICE.delegatedAction },
  /* §AG8 · WHERE A BLOCK IS THE RIGHT SHAPE, A FLOW MAKES ONE. Four jobs that
     have to happen in an order are not four postings — posting them loose loses
     the order, and the order is the part nobody can reconstruct afterwards. */
  { kind: "post-block", name: "Post a project", what: "Several jobs with the order between them kept, as one block. Counts against your block limit.", surface: "make", role: "do", cost: PRICE.delegatedAction * 2 },
  { kind: "draft-reply", name: "Draft a reply", what: "In Gmail or the Inbox, held for you to send.", surface: "inbox", role: "do", cost: PRICE.inboxSuggestion },
  { kind: "send-intro", name: "Offer an introduction", what: "Only where consent rows allow it, at the price they set.", surface: "network", role: "do", cost: PRICE.delegatedAction },
  { kind: "add-brief", name: "Add to the daily brief", what: "It waits for you rather than interrupting.", surface: "inbox", role: "do", cost: PRICE.inboxDailyBrief },
  { kind: "hold-for-approval", name: "Hold for you", what: "Nothing after this runs until you say so.", surface: "trust", role: "do", cost: 0 },
];

export const STEP_BY_KIND = Object.fromEntries(STEPS.map((b) => [b.kind, b])) as Record<StepKind, StepSpec>;

export interface FlowNode { id: string; kind: StepKind; x: number; y: number; note?: string }
export interface FlowEdge { from: string; to: string }
export interface Flow {
  id: string; name: string; on: boolean;
  nodes: FlowNode[]; edges: FlowEdge[];
  runs: number; lastRun: number; spent: number;
}

/* The flow shipped with the surface is his worked example, wired: the figures
   are read every morning, the Analyst is asked what the gap means, and the jobs
   it proposes are held for a person before anything is posted. */
export const FLOWS: Flow[] = [
  {
    id: "india", name: "Where we are invisible, post the work", on: true,
    nodes: [
      { id: "n1", kind: "trigger-schedule", x: 40, y: 150, note: "07:00, every day" },
      { id: "n2", kind: "read-seo", x: 300, y: 150 },
      { id: "n3", kind: "ask-analyst", x: 560, y: 60, note: "What would close this gap fastest?" },
      { id: "n4", kind: "find-people", x: 560, y: 260, note: "Growth and Research, in that market" },
      { id: "n5", kind: "hold-for-approval", x: 820, y: 150 },
      { id: "n6", kind: "post-job", x: 1070, y: 150, note: "at the median for its type" },
    ],
    edges: [
      { from: "n1", to: "n2" }, { from: "n2", to: "n3" }, { from: "n2", to: "n4" },
      { from: "n3", to: "n5" }, { from: "n4", to: "n5" }, { from: "n5", to: "n6" },
    ],
    runs: 24, lastRun: NOW - 5 * 3600_000, spent: 62,
  },
  {
    id: "reply", name: "Anyone who mentions distribution gets a reply drafted", on: false,
    nodes: [
      { id: "m1", kind: "trigger-message", x: 40, y: 120, note: "Gmail and Telegram" },
      { id: "m2", kind: "ask-analyst", x: 300, y: 120, note: "Are they on Pantara, and what have they finished?" },
      { id: "m3", kind: "draft-reply", x: 560, y: 120 },
      { id: "m4", kind: "add-brief", x: 820, y: 120 },
    ],
    edges: [{ from: "m1", to: "m2" }, { from: "m2", to: "m3" }, { from: "m3", to: "m4" }],
    runs: 61, lastRun: NOW - 40 * 60_000, spent: 41,
  },
];

/* What a run actually did, so "watch them execute" has something true to show. */
export function traceFor(flow: Flow): { node: string; line: string; cost: number }[] {
  const r = mulberry(hash("run" + flow.id));
  return flow.nodes.map((n) => {
    const b = STEP_BY_KIND[n.kind];
    const line =
      n.kind === "trigger-schedule" ? "Fired at 07:00."
      : n.kind === "trigger-message" ? `${int(r, 2, 9)} messages matched.`
      : n.kind === "read-seo" ? "India read at 4% of 1,980k searches. Down 1 point."
      : n.kind === "ask-analyst" ? "Named athlete partnerships and answer-engine coverage, in that order."
      : n.kind === "find-people" ? `${int(r, 3, 11)} people with confirmed work in Growth in that market.`
      : n.kind === "hold-for-approval" ? "Waiting on you. Nothing below this has run."
      : n.kind === "post-job" ? "4 drafts ready. None posted without you."
      : n.kind === "draft-reply" ? `${int(r, 1, 5)} replies written, none sent.`
      : "Added to tomorrow's brief.";
    return { node: n.id, line, cost: b.cost };
  });
}

export function flowCost(flow: Flow): number {
  return flow.nodes.reduce((t, n) => t + STEP_BY_KIND[n.kind].cost, 0);
}

export function isHouse(handle = ME): boolean {
  return MEMBER_BY_HANDLE[handle]?.tier === "house";
}

/* §AA4 · the switcher files the Clerk under OPERATOR and Premium's Operator card
   sells it by name, and /clerk loaded for a Standard account with no gate at
   all — full document, working tabs, a live Sign button. The mechanism existed
   for House and was simply never applied to what Operator is sold on. */
export function isOperator(handle = ME): boolean {
  const t = MEMBER_BY_HANDLE[handle]?.tier;
  return t === "operator" || t === "house";
}
