import { BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { DOMAINS, DOMAIN_BY_ID, NOW, DAY } from "./taxonomy";
import { mulberry, hash, int, pick, chance } from "./rng";
import { visibilityOf, trendOf, observationsFor, LANGUAGE } from "./geo/observe";
import type { Datapoint } from "./geo/model";
import { proposalFor } from "./geo/analyst";
import { typePrice } from "./consensus";
import type { Proposal } from "./geo/analyst";
import { countersign } from "./geo/clerk";
import { retestFor } from "./geo/retest";
import type { Retest } from "./geo/retest";
import type { Countersignature, Verdict } from "./geo/clerk";
import { PRICE } from "./credits";
import type { DomainId } from "./types";

import { SURFACE_BY_SLUG } from "./surfaces";
/* ⛔ §W · THE TWO HOUSE PLACES.

   ⛔ ROUND NINE SUPERSEDES §AA4 ON THE FLOWS' ARITHMETIC. §AA4 shrank the
   seeded run totals until they fitted "inside the 171 the metering rows account
   for" — and that was the wrong repair, because those 171 credits are already
   fully itemised by two meters (analyst and clerk) that are not this one, and
   `/premium` says so in the product's own words: "Credits a month, for the
   Analyst and the Clerk together". The flows' spend was never in ines's pool.
   It could not have been: if it had, `left` would not still read 189.

   So the totals are no longer written down at all. `runsFor()` generates the
   ledger, `spent` is what those rows add up to, and the tab prints them beside
   the pool they DO come out of — House's, the tier this surface is sold on.
   Two accounts, named, neither pretending to be the other.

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
  /** ⛔ ROUND 12 · G1 · `mentions ÷ eligible observations`, COUNTED.
      This used to be `m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5`
      — a seeded random wearing the word "visibility", on the one tab whose whole
      promise is that a figure walks back to what produced it. `reading` carries
      the numerator, the denominator, the sample and the answers that never came
      back, so nothing on a screen has to restate this number from memory. */
  visibility: number;
  /** the arithmetic behind `visibility`, for any surface that shows the figure */
  reading: Datapoint;
  /** where you sit against the median competitor, in POINTS of share.
      ⛔ Round three found this computed on every market and read by nothing —
      the single quantity the whole tab exists to show, stored in the model while
      the surface recomputed `visibility < MEDIAN` inline beside it. */
  versus: number;
  searches: number;     /* monthly, in the categories you sell in */
  /** ⛔ POINTS OF SHARE against last month's run, measured the same way.
      It was a proportional change drawn from the same stream as the visibility
      beside it — the same fault one table column along — and `/seo` had to
      reconstruct last month's share from it to print anything a reader could
      use. There are two real runs now, thirty days apart. */
  trend: number;
  /** ⛔ AND WHETHER THAT DIFFERENCE IS BIGGER THAN WHAT 160 ANSWERS CAN SEE.
      Seven of the eight markets are `flat` and one `moved`, and the flat ones
      are the finding: a tab that prints every wobble as movement is lying
      quietly, every month, in the column nobody doubts. */
  change: ReturnType<typeof trendOf>;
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
  /** ⛔ ROUND THREE §14 · what closing this gap would cost per monthly search
      recovered, and whether the platform is willing to write work against it.
      `null` when nothing is written. */
  perSearch: number | null;
  /** the sentence the card prints instead of a price list when it refuses */
  tooSmall: string | null;
  /** §AG8 · A WIDE GAP IS A PROJECT, NOT FOUR POSTINGS.
      Entering a market you are invisible in has an order in it: the entry plan
      decides the label and the partnerships, and the coverage work is measured
      against the plan. A narrow gap is two unrelated jobs and stays two bricks. */
  shape: "block" | "solo";
  blockName?: string;
  /** ⛔ ROUND 12 · G7–G11 · what the Analyst proposed and what the Clerk will
      sign, kept apart. `drafts` is what survived; `sig.rows` is the whole
      conversation, refusals included, and the two-column card reads it. */
  proposal: Proposal;
  sig: Countersignature;
}

export interface DraftJob {
  code: string; title: string; domain: DomainId; gbp: number;
  why: string;
  posted: boolean;
  /** §AG8 · draft codes that must close before this one. Empty for a solo job. */
  after?: string[];
  /** ⛔ ROUND 12 · the line anybody can check afterwards, and it is an ACT. */
  criterion: string;
  /** ⛔ `signed` or `narrowed`. A refused line never becomes a draft. */
  verdict: Verdict;
}

const BIZ = { name: "Ostium Hydration", sells: "sports drinks" };
export const BUSINESS = BIZ;

/* ─── ROUND 26 · K5 · THE LABEL NAMES ITS SUBJECT ──────────────────────────
   > # ⛔ **DRIVEN ACROSS ALL 37 ROUTES AS A MEMBER WHO HAS DONE NOTHING: `/evidence/in` SAID "Named you 145" AND `/seo?preview=1` SAID "9 jobs drafted and waiting on you".**
   > *The GEO record is measured about ONE business — `BUSINESS` — the way the
   > rest of the record is generated around one member.* **`/seo` already says
   > so in a banner: "These are a worked example, not your figures." The LABELS
   > went on saying "you", and a reader scanning figures reads the label.**
   ⛔ **THAT IS THE STALE-REFUSAL SHAPE ONE MORE TIME** — a page that states the
   caveat in a bar and contradicts it in every figure under it. *`ROUND-15`'s
   eleventh: when a surface REFUSES, check the refusal is still true — and when
   it refuses in one place and claims in another, the claim is what is read.*
   ⚑ **ONE HELPER, so the two surfaces cannot disagree about whose figures they
   are drawing.** */
/* ⛔ ROUND 31 · P3 · AND ON A FRESH STORE IT NAMES NOBODY. *`who` was
   `BUSINESS.name` for every member who is not House — so a stranger read
   "12,000 searches a month Ostium Hydration misses", about a company they have
   never heard of, in a figure's own label.* **Round 26 `K5`'s comment sits
   directly above this and is about exactly this shape: the label names its
   subject.** ⚑ *`fresh` is passed rather than read, because this is synchronous
   and `isFresh()` is not — and `/seo` already awaits it.* */
export function geoSubject(handle: string, fresh = false): { yours: boolean; who: string; verb: (s: string, pl: string) => string } {
  const yours = isHouse(handle);
  return {
    yours,
    who: yours ? "you" : fresh ? "a business this size" : BUSINESS.name,
    /* "you miss" · "Ostium Systems misses" — the label reads as a sentence
       either way, which a bare name substitution does not. */
    verb: (s, pl) => (yours ? s : pl),
  };
}

const MARKETS: Omit<Market, "visibility" | "versus" | "trend" | "reading" | "change">[] = [
  { id: "uk", name: "United Kingdom", region: "Europe", searches: 412_000 },
  { id: "de", name: "Germany", region: "Europe", searches: 388_000 },
  { id: "us", name: "United States", region: "North America", searches: 1_240_000 },
  { id: "in", name: "India", region: "Asia", searches: 1_980_000 },
  { id: "br", name: "Brazil", region: "South America", searches: 640_000 },
  { id: "ae", name: "United Arab Emirates", region: "Middle East", searches: 96_000 },
  { id: "jp", name: "Japan", region: "Asia", searches: 305_000 },
  { id: "za", name: "South Africa", region: "Africa", searches: 88_000 },
];

/* ⛔ ROUND 12 · G1 · THE LINE THAT WAS HERE, AND WHY IT HAD TO GO FIRST.

       const r = mulberry(hash("mkt" + m.id));
       const vis = m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5;

   Three literals and a draw, under the word "visibility", on the tab whose
   model opens NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT. Every number
   below now comes off `src/lib/geo` — a footprint the business controls, a
   stated weighting, forty governed prompts read against four consumer surfaces,
   and a count. **Open a market, read its hundred and sixty answers, count the
   ones that name you, and you get the figure on the card.**

   ⚑ India still reads 4%, which is his worked example, and it reads 4% because
   6 of 151 answers that came back named the business — not because a branch
   says `0.04`. */
export function markets(): Market[] {
  return MARKETS.map((m) => {
    const reading = visibilityOf(m.id, m.name, BIZ.name);
    const change = trendOf(m.id, m.name, BIZ.name);
    const vis = reading.value ?? 0;
    return {
      ...m,
      visibility: Number(vis.toFixed(3)),
      reading,
      versus: Number((vis - MEDIAN).toFixed(3)),
      trend: change.value ?? 0,
      change,
    };
  }).sort((a, z) => a.visibility - z.visibility);
}

/* ⛔ ROUND 12 · `DOMAIN_FOR` STOOD HERE AND NOTHING READ IT. It mapped four
   domain ids onto themselves — `{ GR: "GR", RS: "RS", DS: "DS", IT: "IT" }` —
   for the six typed draft specs this file used to carry, and it outlived them
   by nothing at all: the Analyst names its own field per footprint row. Removed
   rather than left, because `ROUND-15` found eleven of these and the eleventh
   was the expensive one. */

/** ⛔ §14 · the most this platform will spend to recover one monthly search
    before it declines to write the work at all. `raised` — a policy number, not
    a measurement, stated once so a surface can quote it and a person can argue
    with it. */
export const WORTH_PER_SEARCH = 5;

/** the median competitor's share, stated once and read by the model and the
    surface alike — `/seo` used to hold its own copy of this number */
export const MEDIAN = 0.38;

/** what you never appear in AT ALL: every search in every market where nobody
    finds you. Distinct from `Gap.lost`, which is only the shortfall against the
    median in the markets below it — the two differ by 4.4× and the Doorway was
    printing one under a label naming the other. */
export function unseenSearches(): number {
  return markets().reduce((t, m) => t + Math.round(m.searches * (1 - m.visibility)), 0);
}

/** the searches a market would recover by reaching the median — the quantity the
    tab's whole visualisation is about, stated once so the row and the finding
    cannot disagree about it */
export const shortfall = (m: Market) => Math.max(0, Math.round(m.searches * (MEDIAN - m.visibility)));

/* ⛔ ROUND 12 · G7–G11 · THE DRAFTS ARE NO LONGER TYPED HERE.

   What stood in this function was six literals:

       { t: `Athlete partnerships in ${m.name}, four signed`, gbp: 46_000 }

   Six prices typed into the file whose opening comment reads NOTHING HERE
   INVENTS A FIGURE IT CANNOT POINT AT — and the refusal three sections down
   computed cost-per-search off them, so the tab argued with itself using
   numbers nobody had ever settled.

   `geo/analyst.ts` writes the work now, against the FOOTPRINT rather than the
   percentage, priced at `typePrice(domain, typeCode)` — the median of what that
   registry type has actually settled at. `geo/clerk.ts` countersigns each line
   on four arithmetic checks and returns `signed · narrowed · refused`.
   ⛔ **THEY DO NOT CONFER.** This function calls one and then the other and
   passes nothing between them but the proposal itself.

   ⚑ A REFUSED LINE NEVER BECOMES A DRAFT, and it does not disappear either —
   `sig.rows` keeps the whole conversation, which is what `G11`'s register
   reads. */
export function gaps(): Gap[] {
  const ms = markets();
  const out: Gap[] = [];
  /* ⛔ ROUND THREE §4 · A GAP IS A MARKET BELOW THE MEDIAN, which is what the
     tab has always said it is. The old `ms.slice(0, 4)` took the four worst and
     happened to select exactly the four below the median by the luck of one
     draw; one value the other way and a branch would have INVENTED a shortfall
     for a market that has none. */
  for (const m of ms.filter((x) => x.visibility < MEDIAN)) {
    const r = mulberry(hash("gap" + m.id));
    const lost = shortfall(m);
    const wide = m.visibility < 0.12;

    const proposal = proposalFor(m.id, m.name, LANGUAGE[m.id] ?? "en-GB", MEDIAN, typePrice);
    if (!proposal) continue;

    /* the Clerk reads the same observations the figure came from, and counts
       them itself rather than being told */
    const eligible = observationsFor(m.id, m.name, BIZ.name).filter((o) => o.status === "ok");
    const sig = countersign(proposal, {
      shortfall: lost,
      distinctPrompts: new Set(eligible.map((o) => o.promptVersionId)).size,
      ceiling: WORTH_PER_SEARCH,
    });

    const kept = sig.rows.filter((row) => row.verdict !== "refused");
    /* ⛔ ROUND THREE §8 · A BRICK CANNOT BE IN THE MARKET BEFORE WHAT IT WAITS
       ON IS. `posted` used to roll per brick with no reference to `after`, so
       three bricks sat in the market waiting on a brick that was still a draft
       — eighteen pixels under a header saying "4 bricks in order". A project is
       posted in its own order: the first `reached` are in the market and the
       rest are waiting. */
    const shape: Gap["shape"] = kept.length >= 3 ? "block" : "solo";
    /* ⛔ ROUND 12 · NOTHING HERE IS POSTED, BECAUSE HE HAS SIGNED NOTHING.
       These drafts used to arrive with `posted` already true on some of them —
       a seeded record in which the Analyst had put four jobs into the market on
       its own. **That contradicts the ruling this whole round is built on: no
       tier buys autonomy, and a machine does not post.** The one line that IS
       in the market is `GR-9001`, and it is there because he signed it.

       ⛔ AND THE TWO DRAWS ARE STILL TAKEN. `ROUND-17` §⑥: a retired draw is
       consumed, never removed — deleting these two would shift every later draw
       on the `gap<market>` stream and re-roll `found` and `auto` on all four
       gaps, for a change that is supposed to mean the opposite of a change. */
    void int(r, 0, Math.max(0, kept.length - 1));

    const drafts: DraftJob[] = kept.map((row, i) => ({
      code: row.brick.code,
      title: row.brick.title,
      domain: row.brick.domain,
      gbp: row.brick.price.gbp,
      why: row.brick.why,
      criterion: row.changed ? row.changed.now : row.brick.criterion,
      verdict: row.verdict,
      posted: (void chance(r, 0.25), false),
      after: row.brick.after.filter((code) => kept.some((k) => k.brick.code === code)),
    }));

    /* ⛔ §14 · THE SAME TEST RUNS ON THE RECOMMENDATION AS ON THE READING.
       There was a floor on READING — a market under a thousand monthly searches
       is left unread — and none at all on RECOMMENDING, so an 880-search gap
       once carried £18,000 of work, the same £18,000 the United States carried
       at 28× the volume. `WORTH_PER_SEARCH` is the ceiling and the Clerk has
       already applied it; this reads its answer rather than recomputing it. */
    const worth = sig.perSearch === null || sig.perSearch <= WORTH_PER_SEARCH;

    out.push({
      id: `gap-${m.id}`,
      market: m.name,
      perSearch: sig.perSearch,
      tooSmall: worth ? null
        : `Closing this would recover ${lost.toLocaleString("en-GB")} searches a month, and the work to close it prices at ${
            new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(sig.totalGbp)
          } — £${sig.perSearch!.toFixed(2)} per monthly search. Nothing is written against a gap that costs more than £${WORTH_PER_SEARCH} a search to close. The measurement stands; the work does not.`,
      headline: wide
        ? `${BIZ.name} is invisible in ${m.name}`
        : `${BIZ.name} is behind the median in ${m.name}`,
      measure: `${Math.round(m.visibility * 100)}% of ${m.searches.toLocaleString("en-GB")} monthly searches, against a median of ${Math.round(MEDIAN * 100)}%`,
      severity: wide ? "wide" : m.visibility < 0.25 ? "open" : "narrow",
      lost,
      found: NOW - int(r, 1, 26) * DAY,
      auto: m.id === "in" ? true : chance(r, 0.5),
      shape,
      blockName: shape === "block" ? proposal.blockName : undefined,
      drafts: worth ? drafts : [],
      proposal,
      sig,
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
  /* ⛔ ROUND NINE §⑬ · A SCHEDULE IS NOT AN ONBOARDING FUNCTION, and
     `SURFACE_HUE.onboarding` is Confirm green verbatim — so this step painted
     the canvas's first card, and the edge leaving it, in the colour SYSTEM-9 §②
     reserves for "both parties ticked". A clock is the flow's OWN function and
     wears the tab's own Amethyst. Confirm green leaves this canvas.
     ⚑ The wider fault stays open and is not mine to close here: `palette.ts:69`
     gives the onboarding SURFACE the confirm hue, name and all, which is why
     this was reachable at all. Named in ROUND-9.md as §S8. */
  { kind: "trigger-schedule", name: "Every morning", what: "At a time you set, whether or not anything happened.", surface: "flows", role: "when", cost: 0 },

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
  { kind: "hold-for-approval", name: "Hold for you", what: "Nothing after this runs until you say so.", surface: "hold", role: "do", cost: 0 },
];

export const STEP_BY_KIND = Object.fromEntries(STEPS.map((b) => [b.kind, b])) as Record<StepKind, StepSpec>;

/* A surface id is a slug and a slug is not a sentence. The step's own aria-label
   and its inspector both say where it reaches in the words the rail uses, so
   "reads from seo" does not get read out loud to anybody. */
export const SURFACE_NAME: Record<string, string> = {
  seo: "SEO & GEO", market: "the Market", inbox: "the Inbox", analyst: "the Analyst",
  /* ⛔ ROUND 29 · N3 · READ FROM `SURFACES`, NOT TYPED AGAIN. *This map said
     "the Workshop" while `SURFACES` — the list `/make`'s own page draws from —
     said "Pantara Studio". Two homes for one name, and this was the stale one.* */
  network: "the Network", make: SURFACE_BY_SLUG.make?.name ?? "Pantara Studio",
  flows: "Pantara Flows", trust: "Trust & Safety",
  clerk: "the Clerk", money: "Money", work: "My Work", record: "your record",
  hold: "nothing — it stops here", onboarding: "your setup",
};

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

/* ⛔ R2-14 · WHAT A STEP DID, KEYED ON THE STEP AND NOT ON ITS KIND.
   The old version keyed the line on the STEP KIND, so both flows shared one
   answer and the reply flow — whose Analyst step asks "Are they on Pantara, and
   what have they finished?" — printed the india flow's answer about athlete
   partnerships, live, on the rendered page. Five of the thirteen kinds fell
   through to "Added to tomorrow's brief." Keying on the node means a step's own
   `note` is what it answers.

   ⛔ AND EVERY LINE IS A DOOR. A run that has already happened should be the
   fastest route into the work it produced; before this, the tab drew fifteen
   anchors and the run — the only thing on the page that produces anything —
   contributed none of them. Each href is a real route with a real parameter
   (`walk` rule 19 drives every one of them with junk to prove the route holds). */
export interface Trace { node: string; line: string; cost: number; href: string | null; door: string | null }

export function traceFor(flow: Flow): Trace[] {
  const r = mulberry(hash("run" + flow.id));
  return flow.nodes.map((n) => {
    const b = STEP_BY_KIND[n.kind];
    const q = n.note ? encodeURIComponent(n.note) : "";
    switch (n.kind) {
      case "trigger-schedule":
        return { node: n.id, cost: b.cost, line: `Fired at ${n.note?.split(",")[0] ?? "07:00"}.`, href: null, door: null };
      case "trigger-message":
        return { node: n.id, cost: b.cost, line: `${int(r, 2, 9)} messages mentioned distribution.`, href: "/inbox?open=unread", door: "the messages" };
      case "trigger-figure":
        return { node: n.id, cost: b.cost, line: "A figure you set a line under crossed it.", href: "/seo?preview=1", door: "the figures" };
      case "trigger-job":
        return { node: n.id, cost: b.cost, line: "Something opened in a field you named.", href: "/market?s=open", door: "the market" };
      case "read-seo": {
        /* ⛔ ROUND 12 · G1 · THIS WAS A LITERAL — "India read at 4% of 1,980k
           searches. Down 1 point." — sitting eighteen lines below a model that
           opens NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT, and it would
           have become a lie the moment the reading moved. It reads the worst
           market and says what the scan actually counted. */
        const w = markets()[0];
        const mv = w.change.mark === "moved"
          ? `${w.trend >= 0 ? "Up" : "Down"} ${Math.abs(w.trend * 100).toFixed(1)} points on last month.`
          : "Flat on last month.";
        return {
          node: n.id, cost: b.cost,
          line: `${w.name} read at ${Math.round(w.visibility * 100)}% — ${w.reading.numerator} of ${w.reading.denominator} answers named you. ${mv}`,
          href: "/seo?preview=1", door: "the reading",
        };
      }
      case "ask-analyst":
        return {
          node: n.id, cost: b.cost,
          line: n.note === "What would close this gap fastest?"
            ? "Named athlete partnerships and answer-engine coverage, in that order."
            : "Two of them are on Pantara, with four settled pieces of work between them.",
          href: q ? `/analyst?q=${q}` : "/analyst", door: "the answer",
        };
      case "find-people":
        return { node: n.id, cost: b.cost, line: `${int(r, 3, 11)} people with confirmed work in Growth in that market.`, href: "/network?m=fields", door: "the people" };
      case "hold-for-approval":
        return { node: n.id, cost: b.cost, line: "Waiting on you. Nothing below this has run.", href: null, door: null };
      case "post-job":
        return { node: n.id, cost: b.cost, line: "4 jobs drafted at the median for their type. None posted without you.", href: "/market?s=open&sort=opens", door: "the drafts" };
      case "post-block":
        return { node: n.id, cost: b.cost, line: "Four jobs with the order between them kept, as one project.", href: "/make?t=make", door: "the project" };
      case "draft-reply":
        return { node: n.id, cost: b.cost, line: `${int(r, 1, 5)} replies written, none sent.`, href: "/inbox?open=derived", door: "the drafts" };
      case "send-intro":
        return { node: n.id, cost: b.cost, line: "One introduction offered, at the price the consent row sets.", href: "/network?m=reach", door: "the introduction" };
      case "add-brief":
        return { node: n.id, cost: b.cost, line: "Added to tomorrow's brief.", href: "/inbox?open=derived", door: "the brief" };
    }
  });
}

/* ── W2b · THE RUN LEDGER ─────────────────────────────────────────────────

   ⛔ ROUND THREE §B1 · NOTHING A RUN PRODUCED SURVIVED THE STOP BUTTON, AND
   THE 85 RUNS THIS TAB COUNTED WERE READABLE NOWHERE IN THE PRODUCT.

   `step` was the only record a run had, and Stop set it to -1: measured, every
   trace line, the spend and the lit path all vanished on one press, and there
   was no row, no log and no undo. Meanwhile the surface printed "85 runs so
   far" and the copy beside it promised that removing a hold "is logged". There
   was no log in this repo — `grep -rn "flowRun\|runLog\|RUNS" src/lib/`
   returned one dead price constant.

   So a run is written BEFORE it runs, and the row is the thing that animates.
   The record and the animation are the same object, which is precisely why Stop
   can no longer erase anything: it writes an outcome onto a row that is already
   there.

   ⛔ AND THE FIGURES BECOME DERIVED. `runs` and `spent` were seeded literals —
   24 runs at 17 credits a run beside a claimed spend of 62, which is not what 24
   runs of that flow costs by a factor of six. Both now come off this ledger, so
   the Doorway's totals are the sum of rows a person can read and count. */

export interface RunSegment {
  node: string; kind: StepKind; name: string; surface: string;
  /** what starts it, what it reads, what it does — and in a preview only the
      first two produced anything a door could open onto */
  role: "when" | "read" | "do";
  cost: number;
  /** false for the steps below a hold or a stop: drawn, at half weight, because
      they are part of the flow and they did not happen */
  ran: boolean;
  line: string; href: string | null; door: string | null;
}

export interface FlowRun {
  n: number;                 /* #24 — the run's number, which never moves */
  at: number;
  by: "schedule" | "message" | "hand";
  segments: RunSegment[];
  spent: number;
  reached: number;
  /* `running` is the live row's outcome while it is being written. A run that
     has an outcome the moment it starts is the shape that let Stop erase one. */
  outcome: "running" | "finished" | "released" | "held" | "stopped";
  /** true for a run watched from a preview: half weight, out of every total */
  preview?: boolean;
}

/* the gap between two fires: a schedule is exact, a message is not */
function cadence(flow: Flow, r: () => number): number {
  const first = flow.nodes[0]?.kind;
  if (first === "trigger-schedule") return DAY;
  return Math.round((6 + r() * 12) * 3600_000);
}

/* ⛔ A SCHEDULED RUN FIRES AT ITS SCHEDULED HOUR. The seeded `lastRun` was a
   round offset from NOW, so the first row of the ledger read 04:00 while the
   step it opens on read "Fired at 07:00." — two times for one event, twelve
   pixels apart, which is exactly the class of fault this whole tab was full of.
   The hour comes off the trigger step's own note, so changing the note changes
   the sheet. */
function scheduledAt(flow: Flow, at: number): number {
  const n0 = flow.nodes[0];
  if (n0?.kind !== "trigger-schedule") return at;
  const m = /(\d{1,2}):(\d{2})/.exec(n0.note ?? "");
  if (!m) return at;
  const d = new Date(at);
  d.setUTCHours(Number(m[1]), Number(m[2]), 0, 0);
  /* never move a run into the future — measured against NOW and not against the
     unsnapped time, because a run seeded at 04:00 today really did fire at 07:00
     today; comparing against `at` pushed it back a whole day and the Doorway
     chip then said "last ran 5h ago" beside a sheet whose newest row said 1d */
  return d.getTime() > NOW ? d.getTime() - DAY : d.getTime();
}

const LEDGER: Record<string, FlowRun[]> = {};

export function runsFor(flow: Flow): FlowRun[] {
  if (LEDGER[flow.id]) return LEDGER[flow.id];
  const r = mulberry(hash("ledger" + flow.id));
  const trace = traceFor(flow);
  /* the ledger counts steps in the order the RUN reaches them, which after §B14
     is wave order and not array order — otherwise a row could say "4 of 6" and
     mean a different four than the canvas lights */
  const order = wavesOf(flow.nodes, flow.edges).waves.flat();
  const rank = new Map(order.map((id, i) => [id, i]));
  const holdAt = order.findIndex((id) => flow.nodes.find((n) => n.id === id)?.kind === "hold-for-approval");
  const first = flow.nodes[0]?.kind;
  const by: FlowRun["by"] = first === "trigger-schedule" ? "schedule" : first === "trigger-message" ? "message" : "hand";

  const out: FlowRun[] = [];
  let at = flow.lastRun;
  for (let k = 0; k < flow.runs; k++) {
    const roll = r();
    let reached: number, outcome: FlowRun["outcome"];
    if (holdAt >= 0) {
      /* the newest run of a held flow is the one still waiting on you — which is
         what the canvas has always shown and never written down */
      if (k === 0) { reached = holdAt + 1; outcome = "held"; }
      else if (roll < 0.7) { reached = order.length; outcome = "released"; }
      else if (roll < 0.87) { reached = holdAt + 1; outcome = "held"; }
      else { reached = 2 + int(r, 0, Math.max(0, holdAt - 2)); outcome = "stopped"; }
    } else {
      if (roll < 0.87) { reached = order.length; outcome = "finished"; }
      else { reached = 1 + int(r, 1, Math.max(1, order.length - 1)); outcome = "stopped"; }
    }
    const segments: RunSegment[] = order.map((id) => {
      const n = flow.nodes.find((x) => x.id === id)!;
      const b = STEP_BY_KIND[n.kind];
      const t = trace.find((x) => x.node === id)!;
      return {
        node: n.id, kind: n.kind, name: b.name, surface: b.surface, role: b.role, cost: b.cost,
        ran: (rank.get(id) ?? 0) < reached, line: t.line, href: t.href, door: t.door,
      };
    });
    out.push({
      n: flow.runs - k, at: scheduledAt(flow, at), by: k > 0 && chance(r, 0.08) ? "hand" : by,
      segments, reached, outcome,
      spent: segments.filter((s) => s.ran).reduce((t, s) => t + s.cost, 0),
    });
    at -= cadence(flow, r);
  }
  LEDGER[flow.id] = out;
  return out;
}

/* ⛔ THE FIGURES ARE THE ROWS. `runs` stays as the generator's input — it is how
   many times this flow has fired — and `spent` is replaced by what the ledger
   actually adds up to, so the Doorway cannot assert a total no row supports. */
for (const f of FLOWS) {
  const l = runsFor(f);
  f.spent = l.reduce((t, x) => t + x.spent, 0);
  /* and the same for the time: `lastRun` seeded a round offset from NOW, and
     once the sheet snapped a scheduled run to its scheduled hour the chip and
     the newest row disagreed. The ledger is the record; the chip reads it. */
  if (l[0]) f.lastRun = l[0].at;
}

/* ── W2d · THE DAY RULE ───────────────────────────────────────────────────

   ⛔ THE TAB IS CALLED "WHAT IS RUNNING WITHOUT YOU" AND SHOWED NOTHING
   RUNNING. `house.ts` says the india flow fires at 07:00 every day and both
   flows carry a `lastRun`; those facts were in the seed and on no screen, spent
   instead on the string "07:00, every day" inside a card below the fold. */

export interface DayMark {
  at: number; minute: number; flow: string; flowName: string;
  runN: number; spent: number; reached: number; steps: number; outcome: FlowRun["outcome"];
  /** the surface that took the most of this run's money — the one fact a 4px
      stem has room to carry, computed from the run's own segments rather than
      guessed from the flow's name */
  surface: string;
}

export interface Day {
  /** minutes past midnight, 0–1440 */
  nowMinute: number;
  nowLabel: string;
  marks: DayMark[];
  /** the next scheduled fire, if anything on this account is on a clock */
  next: { minute: number; tomorrow: boolean; flow: string; flowName: string; cost: number } | null;
}

export function dayOf(now = NOW): Day {
  const start = new Date(now); start.setUTCHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const minute = (at: number) => Math.round((at - t0) / 60_000);

  const marks: DayMark[] = [];
  for (const f of FLOWS) {
    for (const r of runsFor(f)) {
      if (r.at < t0 || r.at >= t0 + DAY) continue;
      const bySurface = new Map<string, number>();
      for (const sg of r.segments) if (sg.ran) bySurface.set(sg.surface, (bySurface.get(sg.surface) ?? 0) + sg.cost);
      const surface = [...bySurface.entries()].sort((a, z) => z[1] - a[1])[0]?.[0] ?? "flows";
      marks.push({
        at: r.at, minute: minute(r.at), flow: f.id, flowName: f.name,
        runN: r.n, spent: r.spent, reached: r.reached, steps: r.segments.length, outcome: r.outcome,
        surface,
      });
    }
  }
  marks.sort((a, z) => a.minute - z.minute);

  /* the next fire belongs to a flow that is ON and on a clock. A flow woken by
     a message has no next: saying otherwise would be the tab inventing a figure
     it cannot point at, which is the one rule this file opens with. */
  let next: Day["next"] = null;
  for (const f of FLOWS) {
    if (!f.on) continue;
    const n0 = f.nodes[0];
    if (n0?.kind !== "trigger-schedule") continue;
    const m = /(\d{1,2}):(\d{2})/.exec(n0.note ?? "");
    if (!m) continue;
    const at = Number(m[1]) * 60 + Number(m[2]);
    const tomorrow = at <= minute(now);
    const cand = { minute: at, tomorrow, flow: f.id, flowName: f.name, cost: flowCost(f) };
    const rank = (x: typeof cand) => (x.tomorrow ? 1440 : 0) + x.minute;
    if (!next || rank(cand) < rank(next)) next = cand;
  }

  return {
    nowMinute: minute(now),
    nowLabel: new Date(now).toISOString().slice(11, 16),
    marks, next,
  };
}

/* ⛔ §B14 · THE RUN WALKS THE EDGES, IN WAVES — IT DID NOT BEFORE.

   `house.ts` gives the india flow `n2→n3` AND `n2→n4`: a fan-out, two branches,
   rejoining at `n5`. The canvas drew it, and the EDGE lighting agreed with it —
   measured, both branch tokens lit in the same frame at 1500ms. The NODE
   sequencer did not: it was `nodes.map(n => n.id)` walked by one integer, so n3
   and n4 fired 720ms apart. The drawing said "and", the run said "and then",
   on the same screen at the same moment.

   Kahn's algorithm over the declared edges. A wave is every step whose inputs
   have all arrived, so a fan-out fires two steps together and a fan-in waits for
   both. And anything the edges never reach falls out of it for free — which is
   the orphan a member makes the first time they press Add a step.

   ⛔ THE ORPHAN IS A FINDING, NOT A CRASH. R2-5: adding a step gave `nodes 6→7,
   edges 6→6` — a card with no connector, no price in the bar and no ground,
   parked at x 1200 on a 1360 surface, and a second add landed on top of the
   first. A step nothing runs into cannot run, and the canvas now says so on the
   step rather than leaving it to be discovered. */
export function wavesOf(nodes: FlowNode[], edges: FlowEdge[]): { waves: string[][]; orphans: string[] } {
  const has = new Set(nodes.map((n) => n.id));
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  const out = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    if (!has.has(e.from) || !has.has(e.to)) continue;
    indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1);
    out.get(e.from)!.push(e.to);
  }

  /* the run STARTS at the triggers. A step with no inputs that is not a trigger
     is an orphan, not a second beginning — which is the distinction that makes
     `Add a step` legible instead of silently prepending a step to the run. */
  let layer = nodes
    .filter((n) => (indeg.get(n.id) ?? 0) === 0 && STEP_BY_KIND[n.kind]?.role === "when")
    .map((n) => n.id);
  if (!layer.length && nodes[0]) layer = [nodes[0].id];

  const seen = new Set(layer);
  const waves: string[][] = [];
  let guard = nodes.length + 2;
  while (layer.length && guard-- > 0) {
    waves.push(layer);
    const next: string[] = [];
    for (const id of layer) {
      for (const to of out.get(id) ?? []) {
        indeg.set(to, (indeg.get(to) ?? 1) - 1);
        if ((indeg.get(to) ?? 0) <= 0 && !seen.has(to)) { seen.add(to); next.push(to); }
      }
    }
    layer = next;
  }
  return { waves, orphans: nodes.filter((n) => !seen.has(n.id)).map((n) => n.id) };
}

/* ─── ROUND 12 · G12 · NOTHING POSTS WITHOUT A HOLD ─────────────────────────

   ⛔ HIS RULING, 20 SEPTEMBER: **DRAFT FOR SIGNATURE. NEVER AUTO-POST. NO TIER
   BUYS AUTONOMY.** *If a scan is wrong and the brick posts itself, the cost
   lands on the stranger who spent two hours reading it and pricing a bid.*
   "On your behalf" is a spam cannon; "for your signature" is the product — the
   same mechanism, the opposite trust outcome.

   `BRIEF-12` G12 asks for it as a graph rule rather than a promise, and names
   the scan: *a flow may not wire "post a job" downstream of a scan without a
   hold-for-you step between them.* ⚑ **THIS IS BROADER THAN THAT LINE ON
   PURPOSE.** His ruling is about auto-posting, not about scans: a flow that
   posts off a schedule, or off a message arriving, is the same cannon pointed
   the same way. **Any posting step reachable from any trigger without a hold in
   between is a violation.**

   ⛔ AND IT IS STATED ONCE. `npm run geo` runs it over the seeded flows and
   `FlowCanvas` runs it over the one a member is building, so the gate and the
   canvas cannot disagree about what is allowed. */
export const POSTS: StepKind[] = ["post-job", "post-block", "send-intro"];

/** ⛔ ROUND 12 · THE ONE LINE OF THIS MARKET'S SCAN THAT IS ALREADY IN THE
    MARKET, because he signed it. Without this the tab would print the same job
    twice — once as a draft waiting on him and once as a brick he has already
    posted — which is the class of fault this round keeps finding. */
/* ⛔ ROUND 12 · G16–G18 · THE RETESTS THE RECORD CAN ACTUALLY SHOW.
   A retest reads the world thirty days after work closed, so it exists for a
   scan-written brick that SETTLED and for nothing else. `G18`: the held-out set
   is disclosed only after settlement, and `disclosed` carries that. */
export function retests(): Retest[] {
  return BRICKS
    .filter((b) => b.origin?.kind === "scan")
    .map((b) => retestFor({
      market: b.origin!.market,
      marketName: b.origin!.marketName,
      brand: BIZ.name,
      brick: b.code,
      issuer: b.issuer,
      settledAt: b.settledAt ?? b.postedAt,
      settled: b.state === "settled",
    }))
    .filter((r) => r.disclosed);
}

export function signedScanBrick(market: string) {
  return BRICKS.find((b) => b.origin?.kind === "scan" && b.origin.market === market) ?? null;
}

export function unheld(nodes: FlowNode[], edges: FlowEdge[]): string[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) if (byId.has(e.from) && byId.has(e.to)) out.get(e.from)!.push(e.to);

  const bad = new Set<string>();
  const starts = nodes.filter((n) => STEP_BY_KIND[n.kind]?.role === "when");
  for (const start of starts) {
    /* walk forwards, and a hold STOPS the walk — everything past it is held */
    const seen = new Set([start.id]);
    const queue = [start.id];
    while (queue.length) {
      const id = queue.shift()!;
      for (const to of out.get(id) ?? []) {
        if (seen.has(to)) continue;
        seen.add(to);
        const kind = byId.get(to)!.kind;
        if (kind === "hold-for-approval") continue;   /* held from here on */
        if (POSTS.includes(kind)) bad.add(to);
        queue.push(to);
      }
    }
  }
  return [...bad];
}

export function flowCost(flow: Flow): number {
  return flow.nodes.reduce((t, n) => t + STEP_BY_KIND[n.kind].cost, 0);
}

export function isHouse(handle: string): boolean {
  return MEMBER_BY_HANDLE[handle]?.tier === "house";
}

/* §AA4 · the switcher files the Clerk under OPERATOR and Premium's Operator card
   sells it by name, and /clerk loaded for a Standard account with no gate at
   all — full document, working tabs, a live Sign button. The mechanism existed
   for House and was simply never applied to what Operator is sold on. */
export function isOperator(handle: string): boolean {
  const t = MEMBER_BY_HANDLE[handle]?.tier;
  return t === "operator" || t === "house";
}

/* ⛔ ROUND 9V · V-F3 · THE CLOSE — the index's signature moment reads from here.
   The product's whole argument in one sentence is on the index's own headline:
   a job closes only when both sides tick it. That sentence has never been
   DRAWN anywhere, and the record has had the evidence for it since the first
   seed — `approvals` stores the holder's tick and the issuer's tick separately,
   with their own timestamps, and until `/pair` landed yesterday no surface had
   ever shown the two apart.

   A close is four beats and every one of them is a real column on the row:
   the holder ticks · the issuer ticks · both marks seal · the money releases.
   Nothing here is invented and nothing is averaged. */
export type Close = {
  code: string;
  title: string;
  domain: DomainId;
  gbp: number;
  holder: string;
  issuer: string;
  /** the holder's tick, the issuer's tick, and the release — real ms */
  ticked: number;
  accepted: number;
  paid: number;
  /** hours between the two ticks: how long the other side took to agree */
  gapHours: number;
};

export function closes(n = 8): Close[] {
  return BRICKS
    .filter((b) => b.state === "settled" && b.settledAt && b.approvals.holder && b.approvals.issuer && b.holder)
    .sort((a, z) => z.settledAt! - a.settledAt!)
    .slice(0, n)
    .map((b) => ({
      code: b.code, title: b.title, domain: b.domain,
      gbp: b.consideration.reduce((t, p) => t + p.gbp, 0),
      holder: b.holder!, issuer: b.issuer,
      ticked: b.approvals.holder!, accepted: b.approvals.issuer!, paid: b.settledAt!,
      gapHours: Math.max(1, Math.round((b.approvals.issuer! - b.approvals.holder!) / 3_600_000)),
    }));
}
