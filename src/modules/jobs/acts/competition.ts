// jobs.enter / withdrawEntry / pickWinner: a competition (client call 2026-11-07, 20:25; 0081). Companies that may take the job enter it
// until its deadline; the poster reads every entry and picks one. The pick makes the winner the job's holder with the work delivered and the
// poster's side confirmed; the winner confirms and the prize, held since posting with Pantara's fee on top, is released as any job settles.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { trustOf } from "@/core/trust";
import { fmt } from "@/core/money";
import { otherSideOf, bothSidesWords } from "../hold-gate";
import { canReach, pastDeadline } from "../reach";

const Link = z.string().trim().max(300).url().refine((u) => /^https?:\/\//i.test(u), "Links must start with http:// or https://");
export const EnterInput = z.object({ jobId: z.string().uuid(), body: z.string().trim().min(20, "Say what you made and how it meets the brief, in a few sentences.").max(4000), link: Link.optional().or(z.literal("")).transform((v) => v || undefined) });
export const EntryIdInput = z.object({ entryId: z.string().uuid() });
export const PickInput = z.object({ jobId: z.string().uuid(), entryId: z.string().uuid() });

export const enter = defineAct({
  name: "jobs.enter",
  input: EnterInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each entry notifies the poster
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").selectAll("jobs").select("f.requires_licence_kind").where("jobs.id", "=", input.jobId).forUpdate("jobs").executeTakeFirst();
    if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found");
    if (job.kind !== "competition") throw new Refused("This job is taken with Accept; only a competition takes entries.", "not-competition");
    if (job.state !== "open") throw new Refused("This competition has its winner, or is closed.", "closed");
    if (pastDeadline(job.deadline)) throw new Refused("Entries closed at the deadline. The poster is picking the winner.", "past-deadline");
    // whoever may enter may win: the same checks as taking a job, made now so the pick never lands on a company that could not hold it
    const trust = await trustOf(tx, actor.personId, actor.companyId);
    may(actor, "job.accept", { companyId: job.company_id, fieldId: job.field_id, identityPassed: trust.identityPassed, investorPassed: trust.investorPassed, requiresLicence: job.requires_licence_kind, hasLicence: job.requires_licence_kind ? trust.licences.includes(job.requires_licence_kind) : true });
    const posterSide = await otherSideOf(tx, actor.personId, job.company_id);
    if (posterSide) throw new Refused(bothSidesWords(posterSide), "both-sides");
    const was = await tx.selectFrom("competition_entries").select(["id", "state"]).where("job_id", "=", job.id).where("company_id", "=", actor.companyId!).executeTakeFirst();
    const id = was?.id ?? uuidv7();
    if (was) await tx.updateTable("competition_entries").set({ body: input.body, link: input.link ?? null, state: "in", person_id: actor.personId, updated_at: new Date() }).where("id", "=", id).execute();
    else await tx.insertInto("competition_entries").values({ id, job_id: job.id, company_id: actor.companyId!, person_id: actor.personId, body: input.body, link: input.link ?? null }).execute();
    const ev = await emit({ name: "job.entered", subjectType: "job", subjectId: job.id, data: { code: job.code, entryId: id, again: !!was } });
    if (!was) await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.entered", title: `${actor.companyName ?? "A company"} entered ${job.code}`, body: job.title, href: `/jobs/${job.code}#entries`, eventId: ev.id });
    return did(was ? "Your entry is updated. You can change it until the deadline." : "Entered. The poster reads every entry after the deadline and picks the winner; you can change yours until then.", { href: `/jobs/${job.code}#entries`, shows: { entryId: id } });
  },
});

export const withdrawEntry = defineAct({
  name: "jobs.withdrawEntry",
  input: EntryIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const e = await tx.selectFrom("competition_entries as e").innerJoin("jobs as j", "j.id", "e.job_id").select(["e.id", "e.state", "e.company_id", "j.id as job_id", "j.code", "j.state as job_state"]).where("e.id", "=", input.entryId).forUpdate("e").executeTakeFirst();
    if (!e || e.company_id !== actor.companyId) throw new Refused("No such entry of yours.", "not-found");
    may(actor, "company.act", null);
    if (e.state !== "in") throw new Refused(e.state === "won" ? "This entry won; the prize is settled through the job." : "Already withdrawn.", "not-in");
    if (e.job_state !== "open") throw new Refused("The winner is picked; entries stay as they were.", "closed");
    await tx.updateTable("competition_entries").set({ state: "withdrawn", updated_at: new Date() }).where("id", "=", e.id).execute();
    await emit({ name: "job.entry_withdrawn", subjectType: "job", subjectId: e.job_id, data: { code: e.code, entryId: e.id } });
    return did("Your entry is withdrawn. Enter again any time before the deadline.", { href: `/jobs/${e.code}#entries` });
  },
});

export const pickWinner = defineAct({
  name: "jobs.pickWinner",
  input: PickInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.kind !== "competition") throw new Refused("Only a competition has a winner to pick.", "not-competition");
    if (job.state !== "open" || job.holder_company_id) throw new Refused("The winner is already picked.", "already-held");
    const entry = await tx.selectFrom("competition_entries as e").innerJoin("companies as c", "c.id", "e.company_id").select(["e.id", "e.company_id", "e.state", "c.name", "c.state as company_state"]).where("e.id", "=", input.entryId).where("e.job_id", "=", job.id).forUpdate("e").executeTakeFirst();
    if (!entry || entry.state !== "in") throw new Refused("That entry is not in this competition.", "not-found");
    if (!["active", "restricted"].includes(entry.company_state)) throw new Refused(`${entry.name} can no longer act on Pantara, so it cannot receive the prize. Pick another entry.`, "winner-inactive");
    // the prize is paid in before anybody is told they won: a pick never promises money that is not there
    const hold = await tx.selectFrom("holds").select("state").where("job_id", "=", job.id).executeTakeFirst();
    if (!hold || hold.state !== "held") throw new Refused(`Pay the prize in first (${fmt(BigInt(job.price), job.currency)} and Pantara's fee, on Money). Then pick the winner.`, "not-funded", { href: "/money#fund" });
    const otherSide = await otherSideOf(tx, actor.personId, entry.company_id);
    if (otherSide) throw new Refused(bothSidesWords(otherSide), "both-sides");
    const now = new Date();
    await tx.updateTable("jobs").set({ holder_company_id: entry.company_id, state: "delivered", accepted_at: now, delivered_at: now }).where("id", "=", job.id).execute();
    await tx.updateTable("competition_entries").set({ state: "won", updated_at: now }).where("id", "=", entry.id).execute();
    // the job room, as at acceptance: poster and winner
    const roomId = uuidv7();
    await tx.insertInto("conversations").values({ id: roomId, kind: "job", job_id: job.id, title: `${job.code} · ${job.title}`, created_at: now }).execute();
    await tx.insertInto("conversation_members").values([{ conversation_id: roomId, company_id: job.company_id }, { conversation_id: roomId, company_id: entry.company_id }]).execute();
    await emit({ name: "job.accepted", subjectType: "job", subjectId: job.id, data: { code: job.code, holderCompanyId: entry.company_id, posterCompanyId: job.company_id, price: job.price.toString(), currency: job.currency, hold: "on_post", competition: true } });
    await emit({ name: "job.delivered", subjectType: "job", subjectId: job.id, data: { code: job.code, competition: true } });
    // picking is the poster's confirmation: every criterion ticked by this person, now
    const criteria = (job.criteria as unknown[]) ?? [];
    if (criteria.length) await tx.insertInto("criterion_ticks").values(criteria.map((_, i) => ({ job_id: job.id, criterion: i, by_company_id: actor.companyId!, by_person_id: actor.personId }))).onConflict((oc) => oc.doNothing()).execute();
    await tx.insertInto("confirmations").values({ job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, note: "Picked as the winner" }).execute();
    const ev = await emit({ name: "job.winner_picked", subjectType: "job", subjectId: job.id, data: { code: job.code, entryId: entry.id, winnerCompanyId: entry.company_id } });
    await notifyCompany(tx, entry.company_id, { names: [actor.companyName], category: "jobs", kind: "job.won", title: `You won ${job.code}: ${fmt(BigInt(job.price), job.currency)}`, body: "Confirm on the job and the prize is released to you.", href: `/jobs/${job.code}`, eventId: ev.id });
    const others = await tx.selectFrom("competition_entries").select("company_id").where("job_id", "=", job.id).where("state", "=", "in").execute();
    for (const o of others) await notifyCompany(tx, o.company_id, { category: "jobs", kind: "job.competition_closed", title: `${job.code} has its winner · ${job.title.slice(0, 40)}`, body: "Thank you for entering. Another entry was picked.", href: `/jobs/${job.code}`, eventId: ev.id });
    return did(`${entry.name} wins ${job.code}. Your side is confirmed; when they confirm, the prize is released to them.`, { href: `/jobs/${job.code}` });
  },
});
