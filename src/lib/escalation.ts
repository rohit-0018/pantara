import { BRICKS, MEMBER_BY_HANDLE, APPROVALS } from "./seed";
import { NOW, DAY } from "./taxonomy";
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
