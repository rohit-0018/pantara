import { NOW } from "./taxonomy";
import { JOINED } from "./joined";
import { BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { standingOf } from "./standing";
import { neighbours, other, mutuals } from "./network";
import { totalGbp } from "./fmt";
import type { Brick, Member } from "./types";

/* Market objective 7. Matching runs on consideration structure, standing,
   category, counterparty history and shared connections. Nothing else. */

export type Autonomy = "manual" | "assisted" | "automatic";

export interface MatchReason { label: string; detail: string; rows: string[] }
export interface Match { brick: Brick; score: number; reasons: MatchReason[] }

export function matchesFor(handle: string, autonomy: Autonomy = "assisted", limit = 24): Match[] {
  const me = MEMBER_BY_HANDLE[handle];
  if (!me) return [];
  const mine = standingOf(handle);
  const history = new Map<string, number>();
  for (const b of BRICKS) if (b.holder === handle) history.set(b.issuer, (history.get(b.issuer) ?? 0) + 1);
  const near = new Set(neighbours(handle).map((e) => other(e, handle)));

  const out: Match[] = [];
  for (const b of BRICKS) {
    /* ⛔ ROUND THREE §15 · "MATCHED TO YOU" RECOMMENDED JOBS WHOSE DATE HAD
       GONE. There was no deadline test here at all, and `/market/soon`'s own
       Overdue column proves the product knows seven open listings are past
       theirs — so the lens whose entire promise is "what fits what you have
       already finished" was allowed to offer work nobody can start. A match is
       a recommendation, and recommending an expired job is worse than
       recommending nothing. */
    if (b.state !== "open" || b.issuer === handle || b.deadline < NOW) continue;
    const reasons: MatchReason[] = [];
    let score = 0;

    if (me.domains.includes(b.domain)) {
      score += 30;
      /* ─── ROUND 22 · E2 · THE SENTENCE WAS TRUE OF NOBODY ─────────────────
         ⛔ **"You declared {domain} at onboarding" — about a field onboarding
         COULD NOT WRITE.** *Driven for this round's §⓪: 8 questions asked, 0 of
         them reaching any of the 40 fields.* **A sentence the product said with
         confidence about an act that had never once happened.**
         ✅ It happens now — `/api/join` writes `members.domains` — **and it is
         still not true of the 65 members the platform invented, who never saw
         a door.** *So the claim names the act only for somebody who performed
         it, and names the record for everybody else.* */
      reasons.push({
        label: "Category",
        detail: JOINED.has(handle)
          ? `You declared ${b.domain} at onboarding`
          : `${b.domain} is on your record`,
        rows: [`member.domains[${handle}]`],
      });
    }
    const done = BRICKS.filter(
      (x) => x.holder === handle && x.domain === b.domain && (x.state === "verified" || x.state === "settled"),
    );
    if (done.length) {
      score += Math.min(34, done.length * 7);
      reasons.push({
        label: "Completed work",
        detail: `${done.length} verified ${b.domain} ${done.length === 1 ? "delivery" : "deliveries"}`,
        rows: done.slice(0, 4).map((x) => x.code),
      });
    }
    const prior = history.get(b.issuer) ?? 0;
    if (prior) {
      score += Math.min(18, prior * 6);
      reasons.push({
        label: "Counterparty history",
        detail: `${prior} prior ${prior === 1 ? "brick" : "bricks"} for ${b.issuer}`,
        rows: BRICKS.filter((x) => x.holder === handle && x.issuer === b.issuer).slice(0, 3).map((x) => x.code),
      });
    }
    const shared = near.has(b.issuer) ? [] : mutuals(handle, b.issuer);
    if (near.has(b.issuer)) {
      score += 14;
      reasons.push({ label: "Connection", detail: `Direct edge — you have both been on a confirmed brick`, rows: [] });
    } else if (shared.length) {
      score += Math.min(12, shared.length * 4);
      reasons.push({ label: "Connection", detail: `${shared.length} shared counterparties`, rows: shared.slice(0, 4) });
    }
    /* Consideration structure — does the price shape match what this member has accepted before? */
    const myKinds = new Set(
      BRICKS.filter((x) => x.holder === handle).flatMap((x) => x.consideration.map((p) => p.kind)),
    );
    const kinds = b.consideration.map((p) => p.kind);
    if (kinds.every((k) => myKinds.has(k)) && myKinds.size) {
      score += 12;
      reasons.push({
        label: "Consideration",
        detail: `${kinds.join(" + ")} — a structure you have settled before`,
        rows: [],
      });
    } else if (kinds.some((k) => k !== "cash")) {
      score -= 6;
      reasons.push({ label: "Consideration", detail: `${kinds.join(" + ")} — you have not settled this structure`, rows: [] });
    }
    /* Standing bar on the issuer's side, if the brick sits in a society with one. */
    if (mine.score && mine.score >= 70) score += 6;

    if (score <= 0) continue;
    out.push({ brick: b, score, reasons });
  }

  const ranked = out.sort((a, z) => z.score - a.score);
  if (autonomy === "manual") return ranked.slice(0, limit);
  if (autonomy === "assisted") return ranked.filter((m) => m.reasons.length >= 2).slice(0, limit);
  return ranked.filter((m) => m.score >= 55).slice(0, limit);
}

/** Search on intent — ranks on completion and verification rows, never on profile text. */
export function searchMembers(query: string, limit = 12) {
  const q = query.toLowerCase();
  const scored = Object.values(MEMBER_BY_HANDLE)
    .filter((m: Member) => m.handle !== "pantara" && !m.removed)
    .map((m) => {
      const s = standingOf(m.handle);
      const done = BRICKS.filter((b) => b.holder === m.handle && (b.state === "verified" || b.state === "settled"));
      const domainHit = m.domains.some((d) => q.includes(d.toLowerCase()));
      const workHit = done.filter((b) => q.split(/\s+/).some((w) => w.length > 3 && b.title.toLowerCase().includes(w)));
      const score = workHit.length * 12 + (domainHit ? 20 : 0) + s.delivered * 1.4 + s.distinctCounterparties * 2;
      return { member: m, standing: s, score, evidence: workHit.slice(0, 3), delivered: done.length };
    })
    .filter((x) => x.score > 0)
    .sort((a, z) => z.score - a.score);
  return scored.slice(0, limit);
}

export { totalGbp };
