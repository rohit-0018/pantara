// One job drafted from a member's description (SPEC §The assistant · 7): title, field, type, scope and the "done" criteria, saved as a
// draft the member edits on the posting form. The model drafts when one is configured; these rules are the floor, and they refuse in
// words rather than guess a field.
import type { DraftRequest, DraftResult, JobDraft } from "../ports/engine";
import { LIMITS } from "./cut";

const STOP = new Set(["a", "an", "the", "of", "for", "to", "and", "or", "our", "my", "we", "us", "in", "on", "with", "from", "by", "at", "it", "its", "this", "that", "job", "draft", "please", "need", "want", "new", "some", "into", "as", "be", "is", "are"]);
const stem = (w: string) => w.replace(/(ing|ed)$/, "").replace(/s$/, ""); // "bridges" and "bridge" meet; nothing cleverer
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z][a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map(stem));
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The poster publishes the draft as their own words: a drafter that slipped into "the member's contract" is put back in the poster's
 *  voice ("our contract"), and "the member" becomes "the poster", which reads in any sentence (verify-CD COULD-6). */
export const posterVoice = (s: string) => s.replace(/\bthe member's\b/gi, (m) => (m[0] === "T" ? "Our" : "our")).replace(/\bthe member\b/gi, (m) => (m[0] === "T" ? "The poster" : "the poster"));

/** Pure: whatever came back → a draft in the registry's terms, or null. A field must be open, a type must belong to it, two to five checks. */
export function normaliseDraft(input: unknown, req: Pick<DraftRequest, "fields" | "types">): JobDraft | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const field = req.fields.find((f) => f.id === clean(o.fieldId, 8).toUpperCase());
  const title = posterVoice(clean(o.title, LIMITS.title)).replace(/[.?!]+$/, "");
  if (!field || title.length < 3) return null;
  const type = req.types.find((t) => t.code === clean(o.typeCode, 40) && t.field === field.id);
  const criteria = Array.isArray(o.criteria) ? [...new Set(o.criteria.map((c) => posterVoice(clean(c, LIMITS.criterion))).filter((c) => c.length >= 3))].slice(0, LIMITS.criteria) : [];
  if (criteria.length < 2) return null; // a job with one check or none is not drafted, whoever drafted it
  return { title: cap(title), fieldId: field.id, ...(type ? { typeCode: type.code } : {}), description: posterVoice(clean(o.description, 4000)), criteria };
}

/** The floor: the field whose name, description and job types share the most words with the brief, and checks drawn from the brief's
 *  own parts. No clear field, no draft: a guess would put the job in front of the wrong suppliers. */
export function draftByRules(req: DraftRequest): DraftResult {
  const usage = { inputTokens: 0, outputTokens: 0, model: "rules" };
  const brief = clean(req.brief, 2000).replace(/[.?!]+$/, "");
  const w = words(brief);
  const hits = (s: string | null | undefined) => [...words(s ?? "")].filter((x) => w.has(x)).length;
  const scored = req.fields
    // the field's own name weighs most; its job types count by the best one, so a field with many types does not win on numbers
    .map((f) => ({ f, n: hits(f.name) * 3 + hits(f.gloss) + Math.max(0, ...req.types.filter((t) => t.field === f.id).map((t) => hits(t.name))) }))
    .filter((s) => s.n > 0).sort((a, b) => b.n - a.n);
  const names = req.fields.slice(0, 6).map((f) => f.name).join(", ");
  if (!scored.length) return { outcome: "refused", reason: `I cannot tell which field of work that is from its words, and I will not guess one. Say the field (${names}…) or what is delivered, and ask again; or post it yourself on Post a job.`, usage };
  if (scored[1] && scored[1].n === scored[0]!.n) return { outcome: "refused", reason: `That reads as ${scored[0]!.f.name} as much as ${scored[1].f.name}, and I will not pick one for you. Name the field, or say more about what is delivered, and ask again.`, usage };
  const field = scored[0]!.f;
  const type = req.types.filter((t) => t.field === field.id).map((t) => ({ t, n: hits(t.name) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.t;
  // the brief's own parts become the checks: "an audit, a fuzz suite and a report" is three things to hand over
  const parts = [...new Set(brief.split(/\s*(?:,|;|\band then\b|\bthen\b|\band\b)\s*/i).map((p) => p.trim()).filter((p) => p.length >= 3))].slice(0, LIMITS.criteria - 1);
  const criteria = [...parts.map((p) => `Handed over: ${p}`), "Reviewed by the poster against this list with nothing left open"];
  return { outcome: "answered", by: "rules", draft: { title: cap(brief).slice(0, LIMITS.title), fieldId: field.id, ...(type ? { typeCode: type.code } : {}), description: brief, criteria }, usage };
}
