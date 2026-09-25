import { BRICKS, BLOCKS, MEMBER_BY_HANDLE, MEMBERSHIPS, APPROVALS } from "./seed";
/* ⛔ ROUND 39 · N2 · ALIASED, BECAUSE `confirmed` ALREADY MEANS SOMETHING ELSE
   IN THIS FILE. *Line ~230 counts CONFIRMED DELIVERIES for the newcomer cap; a
   bare import is shadowed inside that same function, and the gate would have
   compared a registration list against a number.* **It is `BRIEF-39`'s
   "credentials names three unrelated things" trap in miniature, and the
   compiler only caught it because the shadow happened to be a `Number`.** */
import { confirmed as confirmedRegistrations, declared, NOT_CONFIRMED } from "./registrations";
import { NOW, DAY, DOMAIN_BY_ID } from "./taxonomy";
import type { Brick } from "./types";

/* ── H2 · ESCALATION, AND WHY IT IS PROTECTION ─────────────────────────────
   There is no third party to appeal to any more, because there is no third
   party. A job closes when both sides tick it. When they disagree, what happens
   next is decided by two conditions, and BOTH must hold:

     1. the person escalating is on Operator or above, and
     2. a Clerk contract was signed on this job

   That is the product reason to pay: Operator is protection, and it only works
   if there is a document to protect. Without both, there is no arbitration —
   there is a report, and the report is honest that Pantara will record it,
   restrict a member if the pattern justifies it, and nothing else.

   Neither of those is a punishment. A job with no contract was never a job
   Pantara could adjudicate; saying so plainly is better than implying it could. */

export type Tier = "standard" | "operator" | "house";
export const PAID: Tier[] = ["operator", "house"];

export type Gate = {
  /** May this person escalate this job to Pantara? */
  may: boolean;
  tierOk: boolean;
  contractOk: boolean;
  /** The one thing missing, or null when both hold. */
  missing: "tier" | "contract" | "both" | null;
  tier: Tier;
  /** What happens instead when they cannot escalate. */
  fallback: "report";
};

export function underContract(b: Brick): boolean {
  return APPROVALS.some((a) => a.brick === b.code && a.underContract);
}

export function gateFor(handle: string, b: Brick): Gate {
  const tier = (MEMBER_BY_HANDLE[handle]?.tier ?? "standard") as Tier;
  const tierOk = PAID.includes(tier);
  const contractOk = underContract(b);
  return {
    may: tierOk && contractOk,
    tierOk, contractOk,
    missing: tierOk && contractOk ? null : !tierOk && !contractOk ? "both" : !tierOk ? "tier" : "contract",
    tier,
    fallback: "report",
  };
}

/* ── What a job is waiting on ──────────────────────────────────────────────
   A job in `delivered` has one tick. Whose is it, and whose is missing? */
export type Waiting = {
  holderTicked: boolean;
  issuerTicked: boolean;
  /** Whose tick closes it. Null once both have. */
  waitingOn: "issuer" | "holder" | null;
  closed: boolean;
};

export function waitingOn(b: Brick): Waiting {
  const holderTicked = !!b.approvals.holder;
  const issuerTicked = !!b.approvals.issuer;
  return {
    holderTicked, issuerTicked,
    waitingOn: holderTicked && issuerTicked ? null : holderTicked ? "issuer" : "holder",
    closed: holderTicked && issuerTicked,
  };
}

/* ── O1 · THE OVERDUE RULE ─────────────────────────────────────────────────
   His example, and a real marketplace would enforce it: you cannot take on more
   work while something you hold is past its date. It is not a punishment either
   — it is the market refusing to let one person's backlog become several other
   people's problem. Clearing an overdue job lifts it immediately. */
export function overdueHeldBy(handle: string): Brick[] {
  return BRICKS.filter((b) =>
    b.holder === handle &&
    (b.state === "held" || b.state === "delivered") &&
    b.deadline < NOW);
}

export type TakeBlock = { blocked: boolean; overdue: Brick[]; worstDays: number };

export function canTakeWork(handle: string): TakeBlock {
  const overdue = overdueHeldBy(handle).sort((a, z) => a.deadline - z.deadline);
  return {
    blocked: overdue.length > 0,
    overdue,
    worstDays: overdue.length ? Math.floor((NOW - overdue[0].deadline) / DAY) : 0,
  };
}

/* ── O1 · THE LOGICAL SCAN ─────────────────────────────────────────────────
   Rules a real marketplace would enforce and this one did not. Each is refused
   AT THE POINT OF ACTION, with its reason and what clears it — a control that
   is simply missing teaches nothing. */

export type Refusal = { rule: string; why: string; clears: string; href?: string };

/* ⛔ WHAT SATISFIES EACH REQUIREMENT, IN ONE PLACE. The credentials on a member
   row are free text a registry issued — "SRA SPECIMEN-0001", "CREST SPECIMEN"
   — so the match is on the ISSUER rather than on the string, and it lives here
   beside the rule that reads it rather than in three call sites.
   ⚑ ROUND 25 · J2 · THIS COMMENT USED TO ILLUSTRATE ITSELF WITH TWO REAL-SHAPED
   REGISTRATIONS, which are the strings that row deleted. *`ROUND-17`: when a
   rule is retracted, grep for its reason.* **The matcher is unchanged — it
   always matched the issuer — and `npm run credentials` fails on the shape
   wherever it appears, a comment included.** */
const CREDENTIAL_MEETS: Record<string, RegExp> = {
  sra: /^SRA\b/i,
  fca: /^FCA\b/i,
  /* ⛔ ROUND 39 · N2 · THIS WAS `/CREST|audit/i` AND IT WAS NOT ANCHORED.
     *Its two siblings are `^SRA\b` and `^FCA\b`; this one matched ANYWHERE in
     free text, so a member typing "I have audited books for ten years" cleared
     the gate on one of the exactly two licensed fields with takeable work.*
     ⛑ **The looser case is the worse one, and a reader caught it** —
     `BRIEF-39` names it as a trap and says to derive all three before touching
     any. **Derived, and now all three are the same shape.**
     ⚑ *`CREST SPECIMEN` — the string the fixture deals — still matches.* */
  "audit-firm": /^(CREST|AUDIT)\b/i,
};
const CREDENTIAL_NAME: Record<string, string> = {
  sra: "an SRA number",
  fca: "an FCA registration",
  "audit-firm": "a registered audit firm",
};

/* ⛔ ONE CAP TABLE, IN ONE PLACE — the same rule as `PRICE_OF`. Every surface
   that names a limit reads it from here, so /premium and the refusal at the
   point of action cannot quote two different numbers.

   §AD4 · BLOCKS ARE THE LIMIT A PLAN ACTUALLY SELLS. A brick is free to post
   and always will be. A BLOCK is a standing commitment: it holds other people's
   work in an order, and that order is a claim on their time. Running one is
   free; running six is what Operator is for. */
/* ⛔ ROUND NINE · FOUR MORE ROWS, BECAUSE FOUR THINGS WERE BEING SOLD FROM
   NOWHERE. `/premium` restated this table by hand and added credits, network
   reach, routes and decomposition depth — four numbers that existed on the
   pricing page and in no other file, so nothing in the tree enforced them and
   nothing could. Credits was the worst of it: the page sold 2,000 and 12,000 a
   month while `creditsOf()` returned a flat 360 to every member at every tier.
   A tier sold and not gated is the fault this product has already had once.

   `reach` is hops, not prose: 1 = the people you have worked with, 2 = one
   introduction out, 3 = two. `depth` is how many jobs one brief can be cut
   into. Both are read, never restated. */
export const CAPS: Record<Tier, {
  open: number; ventures: number; rooms: number; blocks: number;
  credits: number; reach: number; routes: number; depth: number;
}> = {
  standard: { open: 12, ventures: 2, rooms: 3, blocks: 1, credits: 360, reach: 1, routes: 10, depth: 9 },
  operator: { open: 60, ventures: 10, rooms: 15, blocks: 6, credits: 2000, reach: 2, routes: 200, depth: 40 },
  house: { open: Infinity, ventures: Infinity, rooms: 50, blocks: Infinity, credits: 12000, reach: 3, routes: Infinity, depth: Infinity },
};

/** The tier a member is on, defaulted once so no caller has to. */
export function tierOf(handle: string): Tier {
  return (MEMBER_BY_HANDLE[handle]?.tier ?? "standard") as Tier;
}

/** Everything standing between this member and taking this job. */
export function takeRefusals(handle: string, b: Brick): Refusal[] {
  const out: Refusal[] = [];
  const m = MEMBER_BY_HANDLE[handle];
  const tier = (m?.tier ?? "standard") as Tier;

  /* HIS EXAMPLE. One person's backlog must not become several other people's
     problem, and the market is the only thing in a position to stop it. */
  const late = overdueHeldBy(handle);
  if (late.length) {
    out.push({
      rule: `${late.length} overdue`,
      why: `You are holding ${late.length} ${late.length === 1 ? "job past its date" : "jobs past their date"}. Nothing new can be taken until ${late.length === 1 ? "it is" : "they are"} resolved.`,
      clears: "Deliver it, hand it back, or hand it on",
      href: "/work",
    });
  }

  if (b.state !== "open") {
    out.push({ rule: "Not open", why: `This job is ${b.state}. Only an open job can be taken.`, clears: "Nothing — find another" });
  }

  /* A job whose date has already passed cannot honestly be started. */
  if (b.state === "open" && b.deadline < NOW) {
    out.push({
      rule: "Past its date",
      why: "The deadline has already passed, so taking it would put you overdue on the first day.",
      clears: "The issuer has to move the date before anybody can take it",
    });
  }

  if (b.issuer === handle) {
    out.push({ rule: "Your own job", why: "You issued this one. You cannot also hold it.", clears: "Nothing — that is the rule" });
  }

  /* The caps Premium sells are meaningless if nothing enforces them. */
  const open = BRICKS.filter((x) => x.holder === handle && ["held", "delivered"].includes(x.state)).length;
  const cap = CAPS[tier].open;
  if (open >= cap) {
    out.push({
      rule: `${open} of ${cap} held`,
      why: `Your plan allows ${cap} jobs open at once and you are at the cap.`,
      clears: "Finish one, or move up a plan",
      href: "/premium",
    });
  }

  /* ⛔ ROUND 15 · §M7 · A CAP ON HOW MUCH AN UNPROVEN MEMBER MAY HOLD, and it
     is the THIRD rule this round that the record already carried and nothing
     read. `/work` printed the admission in full — *"Not enforced, and the
     reason is structural. Nothing limits how much an unproven member may
     hold."* The structural half was true when it was written: the holds table
     had no per-member constraint. It has one now, in this function, which is
     where every other take rule already lives.

     ⛔ THE CAP IS ON THE RECORD, NOT ON THE TIER, and that distinction is the
     whole objective. A paid plan already caps how many jobs anybody may hold —
     `CAPS.open` — and that is a capacity sold. THIS is different: a member
     nobody has confirmed yet may hold THREE at once, whoever they are paying,
     because the risk being managed is a stranger taking on more than they can
     finish and leaving three issuers waiting. It rises with the record and
     stops mattering at five confirmed deliveries.

     ⚑ Numbers, so a reader can check them: 0 confirmed → 2 · 1–2 → 3 · 3–4 → 5
     · 5 or more → no newcomer cap at all, the plan's cap takes over. */
  const confirmed = BRICKS.filter((x) => x.holder === handle && (x.state === "verified" || x.state === "settled")).length;
  const newcomerCap = confirmed >= 5 ? Infinity : confirmed >= 3 ? 5 : confirmed >= 1 ? 3 : 2;
  if (newcomerCap !== Infinity) {
    const holding = BRICKS.filter((x) => x.holder === handle && ["held", "delivered"].includes(x.state)).length;
    if (holding >= newcomerCap) out.push({
      rule: `${holding} of ${newcomerCap} while new`,
      why: `You have ${confirmed} confirmed ${confirmed === 1 ? "delivery" : "deliveries"}, so you may hold ${newcomerCap} ${newcomerCap === 1 ? "job" : "jobs"} at once. This is not your plan — it is the record, and it rises as the record does.`,
      clears: `Finish one, or reach ${confirmed >= 3 ? 5 : confirmed >= 1 ? 3 : 1} confirmed`,
      href: `/record/${handle}`,
    });
  }

  /* ⛔ ROUND 15 · §M5 · A CATEGORY THAT REQUIRES A CREDENTIAL CHECKS IT, AND
     NOTHING DID. `taxonomy.ts` has carried `requiresCredential` on three
     domains since round one — Security & Audit wants an audit firm, Legal wants
     an SRA number, Compliance wants the FCA — and `grep` across the whole tree
     found NO reader. The manifest said "category access reads them", which was
     simply untrue, and nothing could catch it because a `partial` row's note is
     a claim nobody has to defend.

     ⚑ THE CHECK IS AT THE POINT OF ACTION AND NAMES ITS CLAUSE, which is this
     product's own rule: a control that is merely absent teaches nothing. And
     it is the TAKE that is refused, not the read — an unlicensed member may
     see regulated work and understand why it is not theirs, which is the
     difference between a market and a members' club. */
  const needs = DOMAIN_BY_ID[b.domain]?.requiresCredential;
  if (needs) {
    /* ⛔ ROUND 39 · N2 · THIS READ EVERY STRING ON THE RECORD AND OPENED THE
       WORK ON ANY OF THEM.
       > **HIS RULING, 2026-09-25:** *"a declared number gets recorded but opens
       > nothing until confirmed"* — ***"somebody else must confirm it."***
       *Driven the same day: `pieter` wears `SRA SPECIMEN-0002` and this
       function returned ZERO refusals against an open Legal job, while
       `npm run credentials` said of that very string, in the same tree, that it
       is "invalid on sight and could not belong to anybody".*
       ⛑ **`confirmed()` IS THE ONLY LIST THAT MAY OPEN ANYTHING** and the
       rename in `types.ts` is what made this line impossible to leave alone.
       ⚑ **The refusal now tells the truth about what is on the record** — it
       used to say "no credential at all" to a member who could see one printed
       on their own page, which reads as a bug rather than a rule. */
    const m2 = MEMBER_BY_HANDLE[handle];
    const proven = m2 ? confirmedRegistrations(m2) : [];
    const claimed = m2 ? declared(m2) : [];
    const has = proven.some((c) => CREDENTIAL_MEETS[needs]?.test(c.number));
    if (!has) out.push({
      rule: `${DOMAIN_BY_ID[b.domain].name} is licensed`,
      why: claimed.length
        ? `Work in this field needs ${CREDENTIAL_NAME[needs]} somebody has checked. Your record carries ${claimed.map((c) => c.number).join(", ")}, put there by you and confirmed by nobody.`
        : `Work in this field needs ${CREDENTIAL_NAME[needs]} on your record, and yours carries none.`,
      /* ⛒ `G11`: it says what would lift it, and it no longer points a member
         at something no member in this product can do. */
      clears: claimed.length ? NOT_CONFIRMED.clears : "Put your registration on your record — then somebody other than you has to check it",
      href: `/record/${handle}`,
    });
  }

  /* A room-scoped job is not takeable from outside the room. */
  if (b.society && b.visibility !== "public") {
    const inRoom = MEMBERSHIPS.some((x) => x.handle === handle && x.society === b.society);
    if (!inRoom) out.push({
      rule: "Behind a door",
      why: "This job is scoped to a society you are not in.",
      clears: "Join the room first",
      href: `/society/${b.society}`,
    });
  }

  return out;
}

/** Everything standing between this member and issuing a new job. */
export function issueRefusals(handle: string): Refusal[] {
  const out: Refusal[] = [];
  const tier = (MEMBER_BY_HANDLE[handle]?.tier ?? "standard") as Tier;
  const late = overdueHeldBy(handle);
  if (late.length) out.push({
    rule: `${late.length} overdue`,
    why: "You are overdue on work you hold. Posting more before clearing it is how a backlog spreads.",
    clears: "Deliver it, hand it back, or hand it on",
    href: "/work",
  });
  const mineOpen = BRICKS.filter((b) => b.issuer === handle && b.state === "open").length;
  const cap = CAPS[tier].open;
  if (mineOpen >= cap) out.push({
    rule: `${mineOpen} of ${cap} open`,
    why: `Your plan allows ${cap} jobs open at once.`,
    clears: "Let one fill, or move up a plan",
    href: "/premium",
  });
  return out;
}

/* §AD4 · THE BLOCK LIMIT, REFUSED AT THE POINT OF ACTION.
   A member on the free plan may run one project at a time. The refusal names
   which project is holding the slot, because "you are at your limit" without
   saying what is using it is a sales line rather than a rule. */
export function makeBlockRefusals(handle: string): Refusal[] {
  const out: Refusal[] = [];
  const tier = (MEMBER_BY_HANDLE[handle]?.tier ?? "standard") as Tier;
  const cap = CAPS[tier].blocks;
  const running = BLOCKS.filter((b) => b.owner === handle && b.closedAt === undefined);
  if (running.length >= cap) out.push({
    rule: `${running.length} of ${cap === Infinity ? "no cap" : cap} running`,
    why: `Your plan runs ${cap === 1 ? "one block" : `${cap} blocks`} at a time, and ${
      running.length === 1 ? `${running[0].name} is using ${cap === 1 ? "it" : "a slot"}` : `${running.length} are open`
    }. A block holds other people's work in an order, which is why it is capped and a single brick is not.`,
    clears: "Close a block, or move up a plan",
    href: "/premium",
  });
  const late = overdueHeldBy(handle);
  if (late.length) out.push({
    rule: `${late.length} overdue`,
    why: "You are overdue on work you hold. A block commits several people at once; it cannot be opened on top of a backlog.",
    clears: "Deliver it, hand it back, or hand it on",
    href: "/work",
  });
  return out;
}
