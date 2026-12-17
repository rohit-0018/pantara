// projects.setBriefs / projects.setAlert: the owner's switches for a project's briefs and alerts (Checklist 38, 43). The weekly brief is on
// and the daily brief off until the owner says otherwise; each alert keeps its default (briefs.ts ALERTS) until switched. Owner only: the
// briefs and alerts are told to the owner. Every change is an event on the project, on its Activity.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { CURRENCIES } from "@/core/money";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { ALERTS, ALERT_KINDS } from "../briefs";
import { markSwitchedOn } from "@/core/switch-credits";

const Minor = z.union([z.bigint(), z.string().regex(/^\d{1,15}$/), z.number().int().nonnegative()]).transform((v) => BigInt(v));
export const SetBriefsInput = z.object({ projectId: z.string().uuid(), weekly: z.boolean().optional(), daily: z.boolean().optional() })
  .refine((i) => i.weekly !== undefined || i.daily !== undefined, "Say which brief to switch.");
export const SetAlertInput = z.object({ projectId: z.string().uuid(), kind: z.enum(ALERT_KINDS), on: z.boolean(), thresholdMinor: Minor.nullish(), currency: z.enum(CURRENCIES).nullish() });

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found"); // another company's project is never told apart from none
  may(actor, "project.alerts", { companyId: p.company_id });
  return p;
}

export const setBriefs = defineAct({
  name: "projects.setBriefs",
  input: SetBriefsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const now = await tx.selectFrom("project_brief_settings").select(["weekly", "daily"]).where("project_id", "=", p.id).forUpdate().executeTakeFirst();
    const next = { weekly: input.weekly ?? now?.weekly ?? true, daily: input.daily ?? now?.daily ?? false };
    await tx.insertInto("project_brief_settings").values({ project_id: p.id, company_id: p.company_id, ...next, updated_by: actor.personId })
      .onConflict((oc) => oc.column("project_id").doUpdateSet({ ...next, updated_by: actor.personId, updated_at: new Date() })).execute();
    await emit({ name: "project.briefs_set", subjectType: "project", subjectId: p.id, data: { code: p.code, ...next } });
    if (input.daily) await markSwitchedOn(tx, p.company_id, "daily_brief", actor.personId);
    const which = input.daily !== undefined ? `The daily brief is ${next.daily ? "on: it comes each morning with what changed and anything urgent" : "off"}` : `The weekly brief is ${next.weekly ? "on: it comes on Monday mornings" : "off"}`;
    return did(`${which}.`, { shows: next });
  },
});

export const setAlert = defineAct({
  name: "projects.setAlert",
  input: SetAlertInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const a = ALERTS[input.kind];
    if (input.kind === "cash_low" && input.on && (!input.thresholdMinor || !input.currency)) throw new Refused("Say the line: the amount and its currency.", "threshold");
    const threshold = input.kind === "cash_low" ? input.thresholdMinor ?? null : null, currency = input.kind === "cash_low" ? input.currency ?? null : null;
    await tx.insertInto("project_alert_settings").values({ project_id: p.id, company_id: p.company_id, kind: input.kind, on: input.on, threshold_minor: threshold?.toString() ?? null, currency, updated_by: actor.personId })
      .onConflict((oc) => oc.columns(["project_id", "kind"]).doUpdateSet({ on: input.on, threshold_minor: threshold?.toString() ?? null, currency, updated_by: actor.personId, updated_at: new Date() })).execute();
    await emit({ name: "project.alert_set", subjectType: "project", subjectId: p.id, data: { code: p.code, kind: input.kind, on: input.on } });
    const waits = input.on && a.needs ? ` Nothing is read for it yet: ${a.needs}.` : "";
    return did(`${a.label}: ${input.on ? "on" : "off"}.${waits}`, { shows: { kind: input.kind, on: input.on } });
  },
});
