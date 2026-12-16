// Who does each job, and why (Checklist 29: "Every brick says who does it, and why. The doer is Pantara AI, a person or the owner,
// following items 17–23 … Jobs only the owner can do are never posted. Legal or regulated documents become 'AI drafts, then a
// professional checks and signs'."). Pure; the reason comes from the same checks as Pantara AI's switch (core/engine/cut aiReason).
import { aiReason, rowFacts } from "@/core/engine/cut";
import type { PlanCard } from "@/core/agent/turns";

export type Doer = NonNullable<PlanCard["doer"]>;
/** A licence kind as people say it: "SRA", "FCA", "audit firm" (as authz.jobNeeds and the post sheet say it). */
export const licenceName = (kind: string) => (kind.length <= 4 ? kind.toUpperCase() : kind.replace(/-/g, " "));

type Row = { seq: number; title: string; fieldId: string; typeCode?: string | null; scope?: string | null; workTitle?: string | null; by?: "market" | "ai" | "you"; ai?: unknown; dependsOn: number[] };

/** Pure: the doer of one row of a plan, and why, in the plan's context (a solicitor's sign-off names the drafts it signs). */
export function doerOf(r: Row, rows: Row[], o: { licence?: string | null; aiMode?: "full" | "preview" | null } = {}): Doer {
  const facts = (x: Row) => rowFacts({ typeCode: x.typeCode, ai: x.ai as { kind?: unknown } | undefined, scope: x.scope, workTitle: x.workTitle });
  const reason = aiReason(r.fieldId, r.title, facts(r));
  if (r.by === "you") return { who: "owner", label: "You", why: reason.owner ? `${reason.why} It is on your to-do list and never posted to the Market; Pantara AI gets the forms and links ready.` : "You chose to do it yourself, so it is on your to-do list and never posted to the Market." };
  if (r.fieldId === "CP") return { who: "investors", label: "Investors", why: "Investors fund it in the Capital tab; their money never passes through Pantara." };
  const mode = r.ai ? o.aiMode ?? reason.mode : null; // a row the cut never marked for Pantara AI goes to the market, whatever its words
  if (mode === "full" && r.by === "ai") {
    const signs = reason.draft ? rows.find((x) => x.dependsOn.includes(r.seq) && x.fieldId === "LE") : undefined;
    return { who: "ai", label: reason.draft ? "Pantara AI drafts it" : "Pantara AI", why: reason.draft ? `A legal document: Pantara AI drafts it, then a solicitor checks and signs it${signs ? ` (job ${signs.seq})` : ""}.` : reason.why };
  }
  if (mode === "preview") return { who: "market", label: "A developer on the Market", why: reason.why };
  if (o.licence) {
    const drafts = rows.filter((x) => r.dependsOn.includes(x.seq) && x.ai && aiReason(x.fieldId, x.title, facts(x)).draft).map((x) => x.seq);
    return { who: "professional", label: "A licensed professional", why: drafts.length
      ? `A solicitor checks and signs what Pantara AI drafted (job${drafts.length === 1 ? "" : "s"} ${drafts.join(", ")}); only a company with a confirmed ${licenceName(o.licence)} licence can take it.`
      : `${reason.mode === null && !reason.owner ? `${reason.why} ` : ""}Only a company with a confirmed ${licenceName(o.licence)} licence can take it.` };
  }
  if (mode === "full") return { who: "market", label: "A person on the Market", why: "You put it on the Market; Pantara AI could make it for credits instead." };
  return { who: "market", label: "A person on the Market", why: reason.mode === null ? reason.why : "It needs a person: Pantara AI does not make it in this plan." };
}
