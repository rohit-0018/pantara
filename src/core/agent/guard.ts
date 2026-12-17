// What Pantara AI never does (Checklist Part 5 item 62), checked on the server in one place every AI-initiated act passes through: a tool
// the Studio runs at once (agent/catalogue callTool), a card a person confirms (core/agent/proposals confirmProposal), and the work the
// background starts on its own (a Rule's work, a repeating plan's jobs). A page can hide a button; it cannot get past this. Pure, but for
// `guardYes`, which reads the owner's managers' limit.
//
//   1. Sign anything for the owner.
//   2. Spend or move money beyond the owner's limits.
//   3. File legal or tax documents unless the owner approved that exact document.
//   4. Hire or fire staff.
//   5. Anything else that cannot be undone (deleting data, cancelling a contract or subscription) without the owner's yes.
//
// And from items 55.6 and 58: it never acts on its own when it is not sure, and on its own it only does what is on the allowed list, under
// the limit and inside a pot.
import type { Role, Actor } from "../session";
import { db } from "../db/client";

export type NeverKind = "sign" | "money" | "legal" | "staff" | "irreversible";
export type Sure = "high" | "medium" | "low";

/** Putting the owner's name to something: terms, consent, escrow terms, a vouch, handing the company over. */
export const SIGN = new Set(["accounts.acceptTerms", "accounts.setConsent", "money.escrowTerms", "vouches.confirm", "vouches.confirmClaim", "vouches.recommend", "vouches.answerAsk", "companies.transferOwnership", "records.confirmLicence"]);
/** Taking people on, letting them go, changing what they may do. */
export const STAFF = new Set(["companies.inviteMember", "companies.decideJoinRequest", "companies.removeMember", "companies.changeRole"]);
/** Documents that go to an authority or a formal process in the company's name. A future act named for a filing, tax or VAT is caught by
 *  its name too, so a bookkeeping connector's "fileVatReturn" is held here the day it is added. */
export const LEGAL = new Set(["verification.start", "verification.attachDocument", "records.uploadDocument", "records.declareLicence", "moderation.appeal", "jobs.dispute"]);
const LEGAL_NAME = /^(file|submit)[A-Z]|^(tax|vat)|Tax|Vat|Filing/;
/** What cannot be taken back: deleting data, cancelling a contract or a subscription. */
export const IRREVERSIBLE = new Set([
  "studio.deletePlan", "studio.deleteTemplate", "projects.delete", "projects.removeDocument", "jobs.deleteDraft", "jobs.deleteSearch", "jobs.deleteTemplate",
  "feed.delete", "crm.remove", "crm.removeHandle", "crm.merge", "records.removeDocument", "records.removeImage", "records.revokeCredential", "prices.deleteView",
  "messages.dismiss", "agent.deleteThread", "agent.deleteNote", "agent.deleteFact", "jobs.cancel", "jobs.cancelTogether", "premium.cancel", "premium.cancelInvestor",
]);
/** Acts that spend or move money, or commit it (a job counts against its pot from posting, Checklist 11). */
export const MONEY = new Set([
  "jobs.post", "jobs.postFromTemplate", "jobs.repost", "jobs.accept", "jobs.pickWinner", "jobs.decideCounterOffer", "jobs.confirm", "jobs.handBack", "jobs.takeBack",
  "money.fundHold", "money.fundExtra", "money.addBonus", "money.dropExtra", "money.markSent", "money.unmarkSent", "money.requestPayout", "money.escrowFunded", "money.makePaymentLink",
  "studio.postPlan", "studio.postAfterAi", "studio.postRuleWork", "seo.postProposed",
]);
/** The money moves Pantara AI may make on its own, and only within every limit: a Rule's work and a repeating plan's new jobs, each
 *  switched on by the owner (item 58.2). */
export const ALONE_MONEY = new Set(["studio.postRuleWork", "studio.postPlan"]);

export function neverKindOf(act: string): NeverKind | null {
  if (STAFF.has(act)) return "staff";
  if (SIGN.has(act)) return "sign";
  if (LEGAL.has(act) || LEGAL_NAME.test(act.split(".")[1] ?? "")) return "legal";
  if (IRREVERSIBLE.has(act)) return "irreversible";
  if (MONEY.has(act)) return "money";
  return null;
}

/** Why, in the owner's words. */
export const NEVER_SAYS: Record<NeverKind, { alone: string; yes: string }> = {
  sign: { alone: "Pantara AI never signs anything for you. It is yours to sign, on its own screen.", yes: "Only an owner signs for the company." },
  money: { alone: "Pantara AI never spends or moves money beyond your limits. It asks you first.", yes: "This is above what managers may approve; it waits for an owner's yes." },
  legal: { alone: "Pantara AI never files legal or tax documents unless you approved that exact document.", yes: "A legal or tax document is filed only with an owner's yes to that exact document." },
  staff: { alone: "Pantara AI never takes on or lets go of staff. That is yours, on Team.", yes: "Pantara AI never takes on or lets go of staff. That is yours, on Team." },
  irreversible: { alone: "Pantara AI never does something that cannot be undone without your yes.", yes: "This cannot be undone, so it waits for an owner's yes." },
};
export const UNSURE = "Pantara AI is not sure enough to act on its own, so it asks you first.";
export const NOT_LISTED = "That is not on the list of things Pantara AI does on its own, so it asks you first.";
export const OVER_LIMITS = "It is over your limits or outside a pot, so Pantara AI asks you first.";

export type Mode =
  /** Pantara AI on its own: a tool run at once, or the background. `listed`: the act is on the allowed list (a draft only the company sees,
   *  or work the owner switched on); `within`: under the limit and inside a pot, as the caller checked; `sure`: how sure it is of what it acts on. */
  | { by: "ai"; listed: boolean; within?: boolean; sure?: Sure }
  /** a card drawn for a person to confirm: only what may never be done at all is refused here */
  | { by: "card" }
  /** a person's press on a card: their role, and for money the amount against the managers' limit */
  | { by: "yes"; role: Role | null; overManagers?: boolean };

export type Verdict = { ok: true } | { ok: false; kind: NeverKind | "unsure" | "not-listed" | "over-limits"; says: string };

/** The one check. */
export function guard(act: string, mode: Mode): Verdict {
  const kind = neverKindOf(act);
  if (kind === "staff") return { ok: false, kind, says: NEVER_SAYS.staff[mode.by === "yes" ? "yes" : "alone"] };
  if (mode.by === "card") return { ok: true };
  if (mode.by === "yes") {
    if (mode.role === "owner") return { ok: true }; // the owner's own press is the owner's yes, to that exact input (its hash, proposals.ts)
    if (kind === "sign" || kind === "legal" || kind === "irreversible") return { ok: false, kind, says: NEVER_SAYS[kind].yes };
    if (kind === "money" && mode.overManagers) return { ok: false, kind, says: NEVER_SAYS.money.yes };
    return { ok: true };
  }
  // on its own
  if (kind && !(kind === "money" && ALONE_MONEY.has(act))) return { ok: false, kind, says: NEVER_SAYS[kind].alone };
  if (mode.sure && mode.sure !== "high") return { ok: false, kind: "unsure", says: UNSURE };
  if (!mode.listed) return { ok: false, kind: "not-listed", says: NOT_LISTED };
  if (kind === "money" && mode.within !== true) return { ok: false, kind: "over-limits", says: OVER_LIMITS };
  return { ok: true };
}

/** The money an act's input names, when it names one: a price or an amount in minor units. A job's own price is read by the caller. */
export function amountIn(input: Record<string, unknown>): bigint | null {
  for (const k of ["price", "amount", "amountMinor", "minor"]) {
    const v = input[k];
    if (typeof v === "bigint") return v;
    if ((typeof v === "string" && /^\d{1,15}$/.test(v)) || (typeof v === "number" && Number.isInteger(v) && v >= 0)) return BigInt(v);
  }
  return null;
}

/** A person's press on a card, with the managers' limit read: an owner's yes covers anything but staff; a manager's covers money only up
 *  to what the owner lets managers approve (company_limits, 0 until the owner sets it), and never a signature, a filing or what cannot be
 *  undone. */
export async function guardYes(act: string, input: Record<string, unknown>, actor: Pick<Actor, "role" | "companyId">): Promise<Verdict> {
  const kind = neverKindOf(act);
  if (kind !== "money" || actor.role === "owner" || !actor.companyId) return guard(act, { by: "yes", role: actor.role });
  let amount = amountIn(input), currency = typeof input.currency === "string" ? input.currency : null;
  if (amount === null && typeof input.jobId === "string" && /^[0-9a-f-]{36}$/i.test(input.jobId)) {
    const j = await db().selectFrom("jobs").select(["price", "currency"]).where("id", "=", input.jobId).executeTakeFirst();
    if (j) { amount = BigInt(j.price); currency = j.currency; }
  }
  if (amount === null) return guard(act, { by: "yes", role: actor.role }); // nothing to weigh: the act's own may() decides
  const lim = await db().selectFrom("company_limits").select(["managers_up_to_minor", "currency"]).where("company_id", "=", actor.companyId).executeTakeFirst();
  const up = lim ? BigInt(lim.managers_up_to_minor) : 0n;
  const over = amount > up || (!!currency && !!lim && lim.currency !== currency && amount > 0n);
  return guard(act, { by: "yes", role: actor.role, overManagers: over });
}
