// vouches.addClaim / removeClaim / proveClaim / checkClaim / reportClaim — Checklist 84, 85 (design/56). A claim is a line on a card or a
// company page. It arrives "Said by them" (typed or imported alike); a job both sides confirmed proves it on Pantara; a work email at the
// company's own domain or a register checks it officially; people with a checkable link confirm it (acts/vouch.ts).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify, notifyCompany } from "@/core/notify";
import { fileReport } from "@/core/reports";
import { worksAt, siteDomain } from "@/core/work-email";
import { registerOnly, MARK_WORDS } from "@/core/claims";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { AddClaimInput, ClaimIdInput, ProveClaimInput, CheckClaimInput, ReportClaimInput } from "../schema";

/** The claim, locked, and whether this actor may change it: their own line, or a company page line by an owner of that company. */
async function ownClaim(tx: Tx, actor: Actor, claimId: string) {
  const c = await tx.selectFrom("claims").selectAll().where("id", "=", claimId).forUpdate().executeTakeFirst();
  if (!c || c.state === "removed") throw new Refused("That line is not there any more.", "not-found");
  if (c.person_id ? c.person_id !== actor.personId : c.company_id !== actor.companyId) throw new Refused("That line is not yours to change.", "not-yours");
  if (!c.person_id) may(actor, "company.record", null);
  return c;
}

export const addClaim = defineAct({
  name: "vouches.addClaim",
  input: AddClaimInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, input.on === "company" ? "company.record" : "person.self", null);
    const companyId = actor.companyId!;
    const personId = input.on === "company" ? null : actor.personId;
    // a line naming a company on Pantara points at it, so people there can be asked and the line can be checked against it
    const named = input.orgName ? await tx.selectFrom("companies").select(["id", "website"]).where((eb) => eb(eb.fn("lower", ["name"]), "=", input.orgName!.toLowerCase())).where("state", "=", "active").where("demo", "=", false).limit(2).execute() : [];
    const org = named.length === 1 ? named[0]! : null; // two companies of one name: neither is the one meant (QA 18 Dec E-TR2)
    // a work email at the company's own domain checks a role held now officially (item 84): only a line still true, by its own person
    const me = await tx.selectFrom("persons").select(["email", "verified_at"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    const domain = org ? siteDomain(org.website) : null; // the company's own site, never the typed domain (QA 18 Dec E-TR2)
    const byEmail = !!personId && !input.toYear && ["role", "work"].includes(input.kind) && !!me.verified_at && worksAt(me.email, domain);
    const id = uuidv7();
    await tx.insertInto("claims").values({
      id, company_id: companyId, person_id: personId, card: input.on === "company" ? "company" : input.card, kind: input.kind, line: input.line,
      org_name: input.orgName ?? null, org_company_id: org?.id ?? null, org_domain: input.orgDomain ?? null, from_year: input.fromYear ?? null, to_year: input.toYear ?? null,
      source: input.importedFrom ? "imported" : "said", imported_from: input.importedFrom ?? null, created_by_person_id: actor.personId,
      ...(byEmail ? { official_by: "work_email", official_ref: domain, official_at: new Date() } : {}),
    }).execute();
    await emit({ name: "claim.added", subjectType: "claim", subjectId: id, data: { companyId, personId, imported: !!input.importedFrom, official: byEmail ? "work_email" : null } });
    const said = byEmail ? `Added, and ${MARK_WORDS.official.toLowerCase()}: your confirmed email is at ${domain}.`
      : registerOnly(input.kind) ? "Added as said by you. Only the register can mark a licence or a directorship; Pantara checks it and the mark shows once it is found."
      : "Added as said by you, in grey. Ask someone who knows it to confirm it, or point it at a job both sides confirmed.";
    return did(said, { href: "/vouches#lines", shows: { claimId: id } });
  },
});

export const removeClaim = defineAct({
  name: "vouches.removeClaim",
  input: ClaimIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await ownClaim(tx, actor, input.claimId);
    if (c.state === "false") throw new Refused("This line was proven false after a report was upheld; it stays off your card and cannot be changed.", "proven-false");
    await tx.updateTable("claims").set({ state: "removed", updated_at: new Date() }).where("id", "=", c.id).execute();
    await tx.updateTable("vouch_asks").set({ state: "withdrawn", decided_at: new Date() }).where("claim_id", "=", c.id).where("state", "=", "open").execute();
    await emit({ name: "claim.removed", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id } });
    return did("Removed from your card. Anyone who confirmed it keeps nothing for it.", { href: "/vouches#lines" });
  },
});

/** Point a line at a job both sides confirmed: Proven on Pantara (item 84). The company the line sits on did the job or paid for it. */
export const proveClaim = defineAct({
  name: "vouches.proveClaim",
  input: ProveClaimInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await ownClaim(tx, actor, input.claimId);
    if (registerOnly(c.kind)) throw new Refused("Only the register can mark a licence or a directorship; a job can't stand in for it.", "register-only");
    const j = await tx.selectFrom("jobs").select(["id", "code", "state", "company_id", "holder_company_id", "decided_by_operator"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!j || !["confirmed", "paid"].includes(j.state) || j.decided_by_operator) throw new Refused("Pick a job both sides confirmed: only that is a receipt.", "not-confirmed");
    if (j.company_id !== c.company_id && j.holder_company_id !== c.company_id) throw new Refused("That job is not one your company did or paid for.", "not-yours");
    await tx.updateTable("claims").set({ receipt_job_id: j.id, updated_at: new Date() }).where("id", "=", c.id).execute();
    await emit({ name: "claim.proven", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id, jobId: j.id, code: j.code } });
    return did(`Proven on Pantara by ${j.code}.`, { href: "/vouches#lines" });
  },
});

/** An operator checks a line against a register (licence, directorship, company) or proof of a closed raise (item 84, 85). Not found, any
 *  official mark it had comes off, and its owner is told what to send. */
export const checkClaim = defineAct({
  name: "vouches.checkClaim",
  input: CheckClaimInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const c = await tx.selectFrom("claims").selectAll().where("id", "=", input.claimId).forUpdate().executeTakeFirst();
    if (!c || c.state !== "live") throw new Refused("That line is not live.", "not-found");
    if (input.by === "raise" && c.kind !== "investment") throw new Refused("Proof of a closed raise marks a raise line only.", "not-a-raise");
    await tx.updateTable("claims").set(input.found ? { official_by: input.by, official_ref: input.ref, official_at: new Date(), official_person_id: actor.personId, updated_at: new Date() }
      : { official_by: null, official_ref: null, official_at: null, official_person_id: null, updated_at: new Date() }).where("id", "=", c.id).execute();
    const ev = await emit({ name: "claim.checked", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id, found: input.found, by: input.by } });
    const n = { category: "system" as const, kind: "claim.checked", eventId: ev.id, href: "/vouches#lines",
      title: input.found ? `Checked officially: "${c.line.slice(0, 60)}"` : `Not found in the register: "${c.line.slice(0, 60)}"`,
      body: input.found ? `Pantara found it (${input.ref}). It shows as checked officially.` : `Pantara could not find it (${input.ref}). It shows as said by you. Write to Pantara from Help with the register entry.` };
    if (c.person_id) await notify(tx, { ...n, personId: c.person_id, companyId: c.company_id }); else await notifyCompany(tx, c.company_id, n);
    return did(input.found ? "Marked checked officially; its owner is told." : "Left as said by them; its owner is told what to send.", { href: "/ops/claims" });
  },
});

/** Anyone signed in can report a line as false; Pantara decides it in the one moderation queue. Upheld, the line is proven false and every
 *  person who confirmed it loses what it gave (vouches/events.ts). */
export const reportClaim = defineAct({
  name: "vouches.reportClaim",
  input: ReportClaimInput,
  requires: "company",
  rate: { gate: "reports", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("claims").select(["id", "company_id", "person_id", "state", "line"]).where("id", "=", input.claimId).forUpdate().executeTakeFirst(); // waits on a vouch being taken back (QA 18 Dec E-TR1)
    if (!c || c.state !== "live") throw new Refused("That line is not there any more.", "not-found");
    if (c.company_id === actor.companyId) throw new Refused("That line is on your own record: change it or remove it instead.", "own");
    const id = await fileReport(tx, actor, "claim", c.id, input.reason, { line: `The line: "${c.line}"` }, c.company_id); // the queue reads the line itself
    await emit({ name: "claim.reported", subjectType: "claim", subjectId: c.id, data: { reportId: id } });
    return did("Reported. Pantara checks it; if it is false, the line comes off and whoever confirmed it loses what it gave.", { shows: { reportId: id } });
  },
});
