// admin.takeReport / decideReport — SPEC §Administration · 4, U3, U5 (one queue with states, owners and decisions)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notify, notifyCompany } from "@/core/notify";
import { SAYS } from "./members";
import { shortRef } from "@/core/ids";
import { setPostRemoved } from "@/core/posts";

export const takeReport = defineAct({
  name: "admin.takeReport",
  input: z.object({ reportId: z.string().uuid() }),
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const r = await tx.selectFrom("reports").select(["id", "state"]).where("id", "=", input.reportId).forUpdate().executeTakeFirst();
    if (!r) throw new Refused("No such report.", "not-found");
    if (r.state !== "open" && r.state !== "appealed") throw new Refused(`Already ${r.state.replaceAll("_", " ")}.`, "not-open"); // words, never the stored code
    await tx.updateTable("reports").set({ state: "in_review", owner_person_id: actor.personId }).where("id", "=", r.id).execute();
    await audit(tx, actor, "admin.takeReport", "report", r.id, null, {});
    return did("Yours to review.", { href: "/ops/reports" });
  },
});

export const decideReport = defineAct({
  name: "admin.decideReport",
  input: z.object({ reportId: z.string().uuid(), decision: z.enum(["upheld", "dismissed"]), reason: z.string().trim().min(3).max(2000) }),
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const r = await tx.selectFrom("reports").selectAll().where("id", "=", input.reportId).forUpdate().executeTakeFirst();
    if (!r) throw new Refused("No such report.", "not-found");
    if (r.state === "decided" || r.state === "appeal_decided") throw new Refused("Already decided.", "already-decided");
    await tx.updateTable("reports").set({ state: r.state === "appealed" ? "appeal_decided" : "decided", decision: input.decision, decision_reason: input.reason, decided_at: r.decision === input.decision && r.decided_at ? r.decided_at : new Date(), owner_person_id: actor.personId }).where("id", "=", r.id).execute(); // the same decision again keeps its date: an upheld report's year runs from when it was first upheld (review W3-close)
    if (input.decision === "upheld" && r.kind === "post") await setPostRemoved(tx, r.subject_id, true);
    // a deceiving raise is taken down (Pantara-Capital-Tab.pdf "Reviews and reports"): an open raise holds nothing, so withdrawing it moves no money
    let takenDown = false;
    if (input.decision === "upheld" && r.kind === "job") {
      const down = await tx.updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", r.subject_id).where("field_id", "=", "CP").where("state", "=", "open").returning(["id", "code"]).executeTakeFirst();
      if (down) { takenDown = true; await emit({ name: "job.taken_down", subjectType: "job", subjectId: down.id, data: { reportId: r.id, code: down.code } }); }
    }
    await audit(tx, actor, "admin.decideReport", "report", r.id, input.reason, { decision: input.decision, kind: r.kind, subjectId: r.subject_id });
    const ev = await emit({ name: "report.decided", subjectType: "report", subjectId: r.id, data: { decision: input.decision, kind: r.kind } });
    await notify(tx, { personId: r.by_person_id, companyId: r.by_company_id, category: "system", kind: "report.decided", title: `Your report was ${input.decision}`, body: input.reason, href: `/help?for=${r.by_company_id}#${shortRef("RP", r.id)}` /* 24 T-4 */, eventId: ev.id });
    let restricted = false;
    if (input.decision === "upheld" && r.kind === "company" && r.subject_company_id) {
      // the decision the operator chose says "the company is restricted": so it is, with the reason on its record (QA row 29)
      restricted = Number((await tx.updateTable("companies").set({ state: "restricted", state_reason: input.reason }).where("id", "=", r.subject_company_id).where("state", "=", "active").executeTakeFirst()).numUpdatedRows) > 0;
    }
    if (input.decision === "upheld" && r.subject_company_id) {
      // a decision with an appeal window is always told (security, never muted with price alerts, 26 N-9); a restriction says so and what it
      // stops (26 N-10); the link opens this company's appeal even for someone on several (26 N-27)
      await notifyCompany(tx, r.subject_company_id, { category: "security", kind: "report.upheld_against", title: r.kind === "post" ? "A post of yours was removed" : takenDown ? "A raise of yours was taken down" : r.kind === "job" ? "A report about your raise was upheld" : restricted ? "A report about your company was upheld: it is restricted" : "A report about your company was upheld", body: `${input.reason.replace(/[.!?]+$/, "")}.${restricted ? ` ${SAYS.restricted}` : ""} You can appeal it from Help (report ${shortRef("RP", r.id)}).`, href: `/help?appeal=${r.id}&for=${r.subject_company_id}#appeal-${r.subject_company_id}`, eventId: ev.id });
      return did(`${input.decision.charAt(0).toUpperCase()}${input.decision.slice(1)}. The reporter and the company it concerns are told why.`, { href: "/ops/reports" });
    }
    return did(`${input.decision.charAt(0).toUpperCase()}${input.decision.slice(1)}. The reporter is told why.`, { href: "/ops/reports" });
  },
});
