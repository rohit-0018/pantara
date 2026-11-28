// The classifier's items checked against the answer before anything counts (GEO spec §32 layer 3): the evidence quote must be in the
// answer; tone only where the brand is named; a rank within the brands ranked; a brand the rules found by name but the classifier calls
// absent is flagged, not trusted. An invalid item is kept for inspection and counts in no figure.
import type { AssessItem, AssessClaim } from "@/core/ports/engine";

export type Checked = AssessItem & { valid: boolean; flags: string[] };
const norm = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

export function validateAssessment(answer: string, items: AssessItem[], brandIds: string[], namedByRules: Set<string>): Checked[] {
  const text = norm(answer);
  // a rank counts among everything the answer recommends, tracked or not (an untracked brand can sit between two tracked ones): the cap is
  // the answer's own list items, or the tracked brands ranked when it has no list (live check 2026-11-28: Bean & Co correctly third)
  const listed = (answer.match(/^\s*(?:\d+[.)]|[-*•])\s+\S/gm) ?? []).length;
  const ranked = Math.max(listed, items.filter((i) => i.present && i.rank !== null).length);
  return brandIds.map((id) => {
    const i = items.find((x) => x.brandId === id);
    if (!i) return { brandId: id, present: namedByRules.has(id), rank: null, strength: "not_applicable", brandTone: "uncertain", recTone: "uncertain", evidence: "", valid: false, flags: ["missing"] } as Checked;
    const flags: string[] = [];
    if (i.present && !i.evidence.trim()) flags.push("no-evidence");
    if (i.evidence.trim() && !text.includes(norm(i.evidence))) flags.push("evidence-not-in-answer");
    if (!i.present && (i.brandTone !== "not_applicable" || i.recTone !== "not_applicable")) flags.push("tone-when-absent");
    if (!i.present && i.strength !== "not_applicable" && i.strength !== "not_recommended") flags.push("strength-when-absent");
    if (i.rank !== null && (i.rank < 1 || i.rank > Math.max(1, ranked))) flags.push("rank-out-of-range");
    if (!i.present && namedByRules.has(id)) flags.push("rules-found-name");
    return { ...i, valid: flags.length === 0, flags };
  });
}

/** Positively recommended: the top pick, a strong recommendation, or an option among others (spec §15.3). */
export const RECOMMENDED = new Set(["primary_recommendation", "strong_recommendation", "alternative"]);

export type CheckedClaim = AssessClaim & { valid: boolean };
/** A claim counts only when its quote is in the answer; without a fact sheet nothing can be accurate or wrong, so such a verdict becomes
 *  cannot_verify (GEO spec §21: never mark a claim correct or incorrect without a fact that says so). */
export function validateClaims(answer: string, claims: AssessClaim[], hasFacts: boolean): CheckedClaim[] {
  const text = norm(answer);
  return claims.map((c) => {
    const accuracy = !hasFacts && !["subjective", "cannot_verify"].includes(c.accuracy) ? "cannot_verify" : c.accuracy;
    return { ...c, accuracy, valid: !!c.evidence.trim() && text.includes(norm(c.evidence)) };
  });
}

