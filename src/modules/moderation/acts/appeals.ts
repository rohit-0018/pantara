// moderation.reportCompany / appeal; admin.decideAppeal — SPEC §A company record · 10, 11, U5; §Administration · 4, U3, U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import { fileReport } from "@/core/reports";
import { AppealInput, ReportCompanyInput, DecideAppealInput } from "../schema";

export const reportCompany = defineAct({
  name: "moderation.reportCompany",
  input: ReportCompanyInput,
  requires: "company",
  rate: { gate: "support.ticket", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    if (input.companyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const c = await tx.selectFrom("companies").select("id").where("id", "=", input.companyId).executeTakeFirst();
    if (!c) throw new Refused("No such company.", "not-found");
    const id = await fileReport(tx, actor, "company", c.id, input.reason, input.evidence ? { evidence: input.evidence } : null, c.id);
    await emit({ name: "report.filed", subjectType: "report", subjectId: id, data: { kind: "company", companyId: c.id } });
    return did("Reported with your reason and evidence. Follow it from Help; you are told when it is decided.", { href: "/help", shows: { reportId: id } });
  },
});

export const appeal = defineAct({
  name: "moderation.appeal",
  input: AppealInput,
  requires: "company",
  rate: { gate: "support.ticket", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    if (input.reportId) {
      const r = await tx.selectFrom("reports").select(["id", "state", "kind", "subject_id", "subject_company_id"]).where("id", "=", input.reportId).executeTakeFirst();
      if (!r || r.subject_company_id !== actor.companyId) throw new Refused("No such report.", "not-found"); // only the company it was decided against may appeal
      if (r.state !== "decided") throw new Refused("Only a decided report can be appealed.", "not-decided");
      await tx.updateTable("reports").set({ state: "appealed" }).where("id", "=", r.id).execute();
    }
    const id = uuidv7();
    await tx.insertInto("appeals").values({ id, report_id: input.reportId ?? null, company_id: actor.companyId!, by_person_id: actor.personId, about: input.about, body: input.body }).execute();
    await emit({ name: "appeal.filed", subjectType: "appeal", subjectId: id, data: { reportId: input.reportId ?? null } });
    return did("Your appeal is in the queue; you see where it has got to from Help.", { href: "/help", shows: { appealId: id } });
  },
});

export const decideAppeal = defineAct({
  name: "admin.decideAppeal",
  input: DecideAppealInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const a = await tx.selectFrom("appeals").selectAll().where("id", "=", input.appealId).forUpdate().executeTakeFirst();
    if (!a) throw new Refused("No such appeal.", "not-found");
    if (a.state === "decided") throw new Refused("Already decided.", "already-decided");
    await tx.updateTable("appeals").set({ state: "decided", decision: input.decision, decision_reason: input.reason, decided_at: new Date(), owner_person_id: actor.personId }).where("id", "=", a.id).execute();
    if (a.report_id) {
      await tx.updateTable("reports").set({ state: "appeal_decided" }).where("id", "=", a.report_id).execute();
      // an upheld appeal reverses a post removal
      if (input.decision === "upheld") { const r = await tx.selectFrom("reports").select(["kind", "subject_id"]).where("id", "=", a.report_id).executeTakeFirstOrThrow(); if (r.kind === "post") await tx.updateTable("posts").set({ deleted_at: null }).where("id", "=", r.subject_id).execute(); }
    }
    await audit(tx, actor, "admin.decideAppeal", "appeal", a.id, input.reason, { decision: input.decision, reportId: a.report_id });
    const ev = await emit({ name: "appeal.decided", subjectType: "appeal", subjectId: a.id, data: { decision: input.decision } });
    await notify(tx, { personId: a.by_person_id, companyId: a.company_id, category: "system", kind: "appeal.decided", title: `Your appeal was ${input.decision}`, body: input.reason, href: "/help", eventId: ev.id });
    return did(`Appeal ${input.decision}; they are told why.`, { href: "/ops/reports" });
  },
});
