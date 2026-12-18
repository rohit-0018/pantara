// Bring your own people (Checklist 55): "Already have a lawyer or designer you use? Invite them to do it here." The owner names a supplier
// by email when posting a job, or later from the job; the mail's link lets them join, take that job privately, get paid through Pantara and
// build a record. Once they claim it their company counts as one the owner brought in (routing step 5).
import { z } from "zod";
import "../mail";
import { defineAct, did, type ActContext } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7, token as mintToken } from "@/core/ids";
import { sha256 } from "@/core/secret";
import { queueMail } from "@/core/ports/mailer";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { licenceOf, licenceChecked } from "../route-queries";
import { STATE_LABEL } from "../schema";
import { moveTo } from "./route";
import type { JobRoute } from "../route";

export const SUPPLIER_DAYS = 14;
export const Supplier = z.object({ email: z.string().trim().toLowerCase().email("Write the supplier's whole email address.").max(254), name: z.string().trim().max(120).optional() });
export const InviteSupplierInput = Supplier.extend({ jobId: z.string().uuid() });
export const ClaimSupplierInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{10,200}$/, "That link is cut short or mistyped.") });

/** The invitation itself, for a job its owner may offer: one live invitation per address and job, mailed with its link. */
export async function writeSupplierInvite(tx: Tx, actor: Actor, emit: ActContext<unknown>["emit"], job: { id: string; code: string; title: string }, s: z.infer<typeof Supplier>) {
  const own = await tx.selectFrom("memberships").innerJoin("persons as p", "p.id", "memberships.person_id").select("p.id").where("memberships.company_id", "=", actor.companyId!).where("memberships.removed_at", "is", null).where("p.email", "=", s.email).executeTakeFirst();
  if (own) throw new Refused("That address is on your own team. Offer the job to your team instead.", "own-team", { field: "supplierEmail" });
  const live = await tx.selectFrom("supplier_invites").select("id").where("job_id", "=", job.id).where("email", "=", s.email).where("claimed_at", "is", null).where("withdrawn_at", "is", null).executeTakeFirst();
  if (live) throw new Refused(`${s.email} is already invited to this job.`, "already-invited", { field: "supplierEmail" });
  const raw = mintToken(24);
  const id = uuidv7();
  await tx.insertInto("supplier_invites").values({ id, job_id: job.id, company_id: actor.companyId!, invited_by: actor.personId, email: s.email, name: s.name || null, token_hash: sha256(raw), expires_at: new Date(Date.now() + SUPPLIER_DAYS * 86400_000) }).execute();
  await queueMail(tx, { to: s.email, template: "supplier-invite", data: { inviter: actor.personName ?? actor.email, company: actor.companyName, title: job.title, code: job.code, name: s.name ?? null, token: raw } });
  await emit({ name: "job.supplier_invited", subjectType: "job", subjectId: job.id, data: { code: job.code, inviteId: id } });
  return id;
}

// a supplier is paid through Pantara and builds a record (design/52), which team work never counts for (QA 18 Dec E-RT1)
async function offOwnTeam(tx: Tx, by: Pick<Actor, "personId" | "companyId"> | null, emit: ActContext<unknown>["emit"], job: { id: string; code: string; title: string; company_id: string; route: string | null; route_next: unknown; visibility: string; society_id: string | null }) {
  if (job.route === "team") await moveTo(tx, by, emit, { ...job, route_next: job.route_next as JobRoute[] }, "chosen", job.route_next as JobRoute[], { why: "owner" });
}

/** jobs.inviteSupplier — invite a supplier the owner already uses to do this job here. */
export const inviteSupplier = defineAct({
  name: "jobs.inviteSupplier",
  input: InviteSupplierInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each one sends a mail to an address the member typed
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "state", "holder_company_id", "kind", "field_id", "team_person_id", "route", "route_next", "visibility", "society_id"]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "open" || job.holder_company_id || job.team_person_id) throw new Refused(job.holder_company_id || job.team_person_id ? "Somebody already has this job." : `A ${STATE_LABEL[job.state] ?? job.state} job cannot be offered to anybody.`, "not-open");
    if (job.kind === "competition") throw new Refused("A contest is open to everyone who meets its entry rules: share its page with them instead.", "contest");
    if (job.field_id === "CP") throw new Refused("A raise is read only by checked investors in the Capital tab.", "capital");
    await writeSupplierInvite(tx, actor, emit, job, input);
    await offOwnTeam(tx, actor, emit, job);
    return did(`Invitation sent to ${input.email}. When they join with the link, the job is offered to them privately; the link works for ${SUPPLIER_DAYS} days.`, { href: `/jobs/${job.code}#route` });
  },
});

/** jobs.claimSupplier — the supplier, signed in with a company, takes up the invitation: the job is offered to their company privately
 *  (a field that needs a licence, only once theirs has been checked), and the owner hears they joined. */
export const claimSupplier = defineAct({
  name: "jobs.claimSupplier",
  input: ClaimSupplierInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const inv = await tx.selectFrom("supplier_invites").selectAll().where("token_hash", "=", sha256(input.token)).forUpdate().executeTakeFirst();
    if (!inv || inv.withdrawn_at || new Date(inv.expires_at) <= new Date()) throw new Refused("This invitation link no longer works. Ask whoever invited you for a new one.", "dead-link");
    if (inv.claimed_at) throw new Refused(inv.claimed_company_id === actor.companyId ? "You have taken up this invitation already. The job is on your Requests." : "This invitation has been taken up already.", "claimed");
    if (inv.email.toLowerCase() !== actor.email.toLowerCase()) throw new Refused(`This invitation was sent to a different address. Sign in with the address it went to.`, "wrong-person");
    if (inv.company_id === actor.companyId) throw new Refused("That job is your own company's.", "self");
    const job = await tx.selectFrom("jobs").innerJoin("companies as c", "c.id", "jobs.company_id").select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.holder_company_id", "jobs.team_person_id", "jobs.field_id", "jobs.company_id", "jobs.route", "jobs.route_next", "jobs.visibility", "jobs.society_id", "c.name as company_name"]).where("jobs.id", "=", inv.job_id).forUpdate("jobs").executeTakeFirstOrThrow();
    await tx.updateTable("supplier_invites").set({ claimed_at: new Date(), claimed_company_id: actor.companyId! }).where("id", "=", inv.id).execute();
    const kind = await licenceOf(tx, job.field_id);
    const licensed = await licenceChecked(tx, actor.companyId!, kind);
    const open = job.state === "open" && !job.holder_company_id && !job.team_person_id;
    if (open && licensed) {
      await offOwnTeam(tx, null, emit, job);
      const had = await tx.selectFrom("job_invitations").select("id").where("job_id", "=", job.id).where("company_id", "=", actor.companyId!).where("state", "=", "sent").executeTakeFirst();
      if (!had) await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.id, company_id: actor.companyId!, invited_by: inv.invited_by }).onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", created_at: new Date(), decided_at: null, decided_by: null })).execute();
    }
    const ev = await emit({ name: "job.supplier_joined", subjectType: "job", subjectId: job.id, data: { code: job.code, companyId: actor.companyId, offered: open && licensed } });
    await notifyCompany(tx, inv.company_id, { names: [actor.companyName], category: "jobs", kind: "job.supplier_joined", title: `${actor.companyName ?? "Your supplier"} joined to do ${job.code}`, body: open && licensed ? (job.route === "market" ? "The job is on the Market now; they can take it from there." : "The job is offered to them privately now.") : !licensed ? "The job needs a licence theirs has not had checked yet, so it is not offered to them until it is." : "The job is no longer open, but they are on Pantara now: offer them the next one.", href: `/jobs/${job.code}#route`, eventId: ev.id });
    if (!open) return did(`You are on Pantara now. ${job.code} is no longer open, but ${job.company_name} can offer you their next job directly.`, { href: "/work" });
    if (!licensed) return did(`You are linked to ${job.company_name}. ${job.code} needs a checked ${kind!.length <= 4 ? kind!.toUpperCase() : kind!.replace(/-/g, " ")} licence: add yours to your record, and once it is checked they can offer it to you.`, { href: "/settings#verification" });
    if (job.route === "market") return did(`${job.code} is on the Market now; take it from there. You are paid through Pantara when both sides confirm.`, { href: `/jobs/${job.code}` }); // moved on since the invite (QA 18 Dec E-RT3)
    return did(`${job.code} is offered to you privately. Accept it on the job; you are paid through Pantara when both sides confirm.`, { href: `/jobs/${job.code}` });
  },
});
