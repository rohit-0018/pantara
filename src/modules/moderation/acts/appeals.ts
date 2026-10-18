// moderation.reportCompany / appeal; admin.decideAppeal — SPEC §A company record · 10, 11, U5; §Administration · 4, U3, U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import type { Role } from "@/core/session";
import { audit } from "@/core/audit";
import { uuidv7, shortRef } from "@/core/ids";
import { notify } from "@/core/notify";
import { fileReport } from "@/core/reports";
import { changeMemberState } from "@/modules/admin/acts/members";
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
    return did(`Reported with your reason${input.evidence ? " and evidence" : ""}. Follow it from Help; you are told when it is decided.`, { href: "/help", shows: { reportId: id } });
  },
});

export const appeal = defineAct({
  name: "moderation.appeal",
  input: AppealInput,
  // a suspended company's sessions are detached from it and the "company" gate refuses it, yet appealing is its one way back
  // (SPEC §A company record · 11, gap P1-8). So this act alone runs as "verified" and names its company: the one acted as, or a
  // suspended one the person is an owner or manager on. The company gate's other refusals (removed, closed) are kept here.
  requires: "verified",
  rate: { gate: "support.ticket", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    const companyId = input.companyId ?? actor.companyId;
    if (!companyId) throw new Refused("Pick a company first.", "no-company");
    const m = await tx.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.role", "c.state", "c.name"]).where("m.person_id", "=", actor.personId).where("m.company_id", "=", companyId).where("m.removed_at", "is", null).executeTakeFirst();
    if (!m) throw new Refused("You are not on that company.", "not-yours");
    if (companyId !== actor.companyId && m.state !== "suspended") throw new Refused("Switch to that company to appeal for it.", "not-acting");
    if (m.state === "removed" || m.state === "closed") throw new Refused(`${m.name} is ${m.state}; reach support from this page.`, `company-${m.state}`);
    may({ ...actor, companyId, role: m.role as Role }, "company.edit", null);
    if (input.reportId) {
      const r = await tx.selectFrom("reports").select(["id", "state", "kind", "subject_id", "subject_company_id"]).where("id", "=", input.reportId).executeTakeFirst();
      if (!r || r.subject_company_id !== companyId) throw new Refused("No such report.", "not-found"); // only the company it was decided against may appeal
      if (r.state !== "decided") throw new Refused("Only a decided report can be appealed.", "not-decided");
      await tx.updateTable("reports").set({ state: "appealed" }).where("id", "=", r.id).execute();
    }
    const id = uuidv7();
    await tx.insertInto("appeals").values({ id, report_id: input.reportId ?? null, company_id: companyId, by_person_id: actor.personId, about: input.about, body: input.body }).execute();
    await emit({ name: "appeal.filed", subjectType: "appeal", subjectId: id, data: { reportId: input.reportId ?? null, companyId } });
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
    // "upheld · the decision is reversed": whatever the decision did is undone. A removed post comes back; a restriction an upheld
    // company report put on is lifted. An appeal tied to no report is about the company's own state (Help: "a restriction … can be
    // appealed"), so upholding it lifts a restriction or a suspension. The lift goes through the operator's own state change, so the
    // reason is recorded, the owners are told and it is audited exactly as if done by hand (G.md D1).
    let lifts: string[] = []; // the company states this appeal reverses
    if (a.report_id) {
      await tx.updateTable("reports").set({ state: "appeal_decided" }).where("id", "=", a.report_id).execute();
      if (input.decision === "upheld") {
        const r = await tx.selectFrom("reports").select(["kind", "subject_id"]).where("id", "=", a.report_id).executeTakeFirstOrThrow();
        if (r.kind === "post") await tx.updateTable("posts").set({ deleted_at: null }).where("id", "=", r.subject_id).execute();
        if (r.kind === "company") lifts = ["restricted"]; // a report only ever restricts; a suspension since then is a separate decision
      }
    } else if (input.decision === "upheld") {
      lifts = ["restricted", "suspended"];
    }
    let lifted: string | null = null;
    if (lifts.length > 0) {
      const co = await tx.selectFrom("companies").select("state").where("id", "=", a.company_id).executeTakeFirst();
      if (co && lifts.includes(co.state)) {
        lifted = (await changeMemberState({ actor, tx, emit }, a.company_id, "active", input.reason, { appealId: a.id })).name;
      }
    }
    await audit(tx, actor, "admin.decideAppeal", "appeal", a.id, input.reason, { decision: input.decision, reportId: a.report_id });
    const ev = await emit({ name: "appeal.decided", subjectType: "appeal", subjectId: a.id, data: { decision: input.decision } });
    await notify(tx, { personId: a.by_person_id, companyId: a.company_id, category: "system", kind: "appeal.decided", title: `Your appeal was ${input.decision}`, body: input.reason, href: `/help?for=${a.company_id}#${shortRef("AP", a.id)}` /* Help opens that company's cases even while the session acts as another (24 T-4) */, eventId: ev.id });
    return did(lifted ? `Appeal upheld; ${lifted} is active again and they are told why.` : `Appeal ${input.decision}; they are told why.`, { href: "/ops/reports" });
  },
});
