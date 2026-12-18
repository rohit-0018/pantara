// projects.allowCopy / projects.copyPlan — copy a real business's plan (Checklist Part 5 item 73). The owner allows it on the project page;
// then other founders can start from the finished project: a new project of their own with the same plans and jobs, each priced at what
// it really cost and timed by how long it really took, and, if they choose, the same companies invited to it so they can hire the same
// people. Nothing is posted and nobody is paid: the copy is a draft plan the founder changes and posts like any other.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { createProject } from "./project";

export const AllowCopyInput = z.object({ projectId: z.string().uuid(), allowed: z.boolean() });
export const CopyPlanInput = z.object({ code: z.string().trim().regex(/^P-[A-Z0-9-]{2,20}$/i, "That is not a project's code."), invite: z.boolean().default(true) });

export const allowCopy = defineAct({
  name: "projects.allowCopy",
  input: AllowCopyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").select(["id", "code", "company_id", "copy_allowed"]).where("id", "=", input.projectId).forUpdate().executeTakeFirst();
    if (!p || p.company_id !== actor.companyId) throw new Refused("No such project of yours.", "not-found");
    may(actor, "company.share", null);
    if (p.copy_allowed === input.allowed) return did(input.allowed ? "Other founders can already start from this project." : "This project is already yours alone.", { href: `/projects/${p.code}` });
    await tx.updateTable("projects").set({ copy_allowed: input.allowed, copy_allowed_at: input.allowed ? new Date() : null }).where("id", "=", p.id).execute();
    await emit({ name: input.allowed ? "project.copy_allowed" : "project.copy_stopped", subjectType: "project", subjectId: p.id, data: { code: p.code } });
    return did(input.allowed
      ? "Other founders can now start from this project: its plans, what each job really cost, how long it took, its results and who did it. Your money, messages and documents stay private."
      : "Nobody else can start from this project now. Copies already made stay with the founders who made them.", { href: `/projects/${p.code}` });
  },
});

type Row = Record<string, unknown> & { seq: number; title: string; fieldId: string; typeCode?: string | null; criteria?: string[]; phase?: string | null; dependsOn?: number[]; optional?: boolean; capital?: string | null; postedJobId?: string | null; by?: string; ai?: unknown; doneAt?: string | null; price?: string | null; currency?: string; weeks?: number | null; gate?: { measure: string; pass: string; result?: string | null } };

export const copyPlan = defineAct({
  name: "projects.copyPlan",
  input: CopyPlanInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const src = await tx.selectFrom("projects as p").innerJoin("companies as c", "c.id", "p.company_id").select(["p.id", "p.code", "p.title", "p.company_id", "p.copy_allowed", "p.demo", "c.name", "c.demo as company_demo", "c.state"])
      .where("p.code", "=", input.code.toUpperCase()).executeTakeFirst();
    if (!src || !src.copy_allowed || src.demo || src.company_demo || src.state !== "active") throw new Refused("That project is not open to copying.", "not-found");
    if (src.company_id === actor.companyId) throw new Refused("It is your own project: start a new plan inside it instead.", "own");
    const plans = await tx.selectFrom("studio_plans").select(["id", "title", "rows", "success_measure", "cadence"]).where("project_id", "=", src.id).orderBy("created_at").execute();
    const jobIds = plans.flatMap((p) => ((Array.isArray(p.rows) ? p.rows : []) as Row[]).flatMap((r) => (r.postedJobId ? [r.postedJobId] : [])));
    const jobs = jobIds.length ? await tx.selectFrom("jobs").select(["id", "state", "price", "currency", "accepted_at", "posted_at", "confirmed_at", "holder_company_id"]).where("id", "in", jobIds).execute() : [];
    const finished = jobs.filter((j) => j.state === "confirmed" || j.state === "paid");
    if (!finished.length && !plans.some((p) => ((Array.isArray(p.rows) ? p.rows : []) as Row[]).some((r) => r.doneAt))) throw new Refused("Nothing in that project is finished yet, so there is nothing real to start from.", "not-finished");
    const made = await createProject(tx, actor, { title: src.title, jobIds: [] });
    await tx.updateTable("projects").set({ copied_from: src.id }).where("id", "=", made.id).execute();
    // each plan again, as a draft of the copier's: the real price and time of each finished job, nothing posted, nothing done
    for (const p of plans) {
      const kept = ((Array.isArray(p.rows) ? p.rows : []) as Row[]).filter((r) => !r.capital);
      const seqs = new Set(kept.map((r) => r.seq));
      const rows = kept.map((r) => {
        const j = r.postedJobId ? finished.find((x) => x.id === r.postedJobId) : undefined;
        const took = j?.confirmed_at && (j.accepted_at ?? j.posted_at) ? (new Date(j.confirmed_at as unknown as string).getTime() - new Date((j.accepted_at ?? j.posted_at) as unknown as string).getTime()) / (7 * 86_400_000) : null;
        return {
          // the work only: the owner's reasons, routes, Pantara AI settings, raise and unposted scope stay theirs (QA 18 Dec E-PP5)
          seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode ?? null, criteria: r.criteria ?? [], phase: r.phase ?? null, dependsOn: (r.dependsOn ?? []).filter((d) => seqs.has(d)), ...(r.optional ? { optional: true } : {}),
          ...(r.gate ? { gate: { measure: r.gate.measure, pass: r.gate.pass } } : {}),
          ...(j ? { ...(r.scope ? { scope: r.scope } : {}), price: String(j.price), currency: j.currency, priceFrom: "settled", priceSource: `what it really cost on ${src.title}`.slice(0, 300), ...(took !== null ? { weeks: Math.min(104, Math.max(0.5, Math.round(took * 2) / 2)) } : {}) } : {}),
        };
      });
      await tx.insertInto("studio_plans").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId, project_id: made.id, objective: p.title ?? src.title, title: p.title, rows: JSON.stringify(rows), state: "draft", path: "copy", from_label: src.code, success_measure: p.success_measure, cadence: p.cadence }).execute();
    }
    // the same people: every company that finished a job on it is asked into the new project, once, unless the founder said not to
    let invited = 0;
    if (input.invite) {
      const doers = [...new Set(finished.flatMap((j) => (j.holder_company_id && j.holder_company_id !== actor.companyId ? [j.holder_company_id] : [])))];
      const live = doers.length ? await tx.selectFrom("companies").select(["id", "name"]).where("id", "in", doers).where("state", "=", "active").where("demo", "=", false).execute() : [];
      for (const c of live) {
        const did_ = await tx.insertInto("project_members").values({ project_id: made.id, company_id: c.id, part: `The same work it did on ${src.title}`.slice(0, 200), invited_by: actor.personId }).onConflict((oc) => oc.columns(["project_id", "company_id"]).doNothing()).returning("company_id").executeTakeFirst();
        if (!did_) continue; // asked already
        const ev = await emit({ name: "project.invited", subjectType: "project", subjectId: made.id, data: { companyId: c.id, part: "copied", copiedFrom: src.code } });
        await notifyCompany(tx, c.id, { category: "projects", kind: "project.invited", title: `${actor.companyName ?? "A company"} invites you into ${src.title}`, body: `They started from a plan you worked on and want the same people.`, href: `/projects/${made.code}`, names: [actor.companyName, src.title], eventId: ev.id });
        invited++;
      }
    }
    await emit({ name: "project.created", subjectType: "project", subjectId: made.id, data: { code: made.code, jobs: 0, copiedFrom: src.code } });
    return did(`Project ${made.code} started from ${src.name}'s ${src.title}: ${plans.length} plan${plans.length === 1 ? "" : "s"} with each job priced at what it really cost. Nothing is posted yet.${invited ? ` ${invited} compan${invited === 1 ? "y that" : "ies that"} did the work ${invited === 1 ? "is" : "are"} invited.` : ""}`, { href: `/projects/${made.code}`, shows: { ...made, invited } });
  },
});
