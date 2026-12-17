// projects.setRule / switchRule / removeRule / undoRuleChange / putOffRuleWork: a project's Rules (Checklist items 7, 8, 10, 15). The owner
// sets anything; a manager sets Rules whose work costs no more than the owner lets managers set, and never one that starts work by itself
// (item 10: only if the owner switches this on). Every change is an event on the project, on its Activity and beside the Rules, and the
// owner can undo it. Members and viewers cannot set them. Posting the work is the Studio's (studio.postRuleWork), which composes the Market.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES } from "@/core/money";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { withinManagerLimit } from "./pots";
import { markSwitchedOn } from "@/core/switch-credits";
import { recordTerms, ruleTerms, ruleTick, UNTICKED } from "@/core/job-terms";
import { bareHost, listWords, missingForWork, ruleWords, workCost, WATCHES, ACTIONS } from "../rules";
import { roleIn } from "../role-queries";

const Minor = z.union([z.bigint(), z.string().regex(/^\d{1,15}$/), z.number().int().nonnegative()]).transform((v) => BigInt(v));
export const SetRuleInput = z.object({
  projectId: z.string().uuid(),
  /** the Rule to change; none: a new Rule */ ruleId: z.string().uuid().nullish(),
  watch: z.enum(WATCHES as [string, ...string[]]),
  host: z.string().trim().min(3).max(253),
  line: z.coerce.number().int().min(0).max(1000),
  action: z.enum(ACTIONS as [string, ...string[]]),
  work: z.object({
    title: z.string().trim().max(160).nullish(), brief: z.string().trim().max(4000).nullish(), fieldId: z.string().trim().max(8).nullish(),
    criteria: z.array(z.string().trim().max(300)).max(20).default([]), priceMinor: Minor.nullish(), currency: z.enum(CURRENCIES).default("GBP"),
    days: z.coerce.number().int().min(1).max(365).nullish(),
  }).default({}),
  /** the owner ticked that they checked the work's terms: needed for a Rule that starts work by itself, which then posts under this tick (Checklist 54) */
  confirmed: z.boolean().optional(),
});
const RuleIdInput = z.object({ ruleId: z.string().uuid() });
const SwitchInput = z.object({ ruleId: z.string().uuid(), on: z.boolean(), /** the tick, for a Rule that starts work by itself (Checklist 54) */ confirmed: z.boolean().optional() });
const UndoInput = z.object({ projectId: z.string().uuid(), eventId: z.string().uuid() });

type RuleRow = { id: string; watch: string; host: string; line: number; action: string; active: boolean; work_title: string | null; work_brief: string | null; work_field_id: string | null; work_criteria: string[]; work_price_minor: string | null; currency: string; work_days: number | null };
const snap = (r: Omit<RuleRow, "work_price_minor" | "work_criteria"> & { work_price_minor: string | bigint | null; work_criteria: unknown }): RuleRow => ({
  id: r.id, watch: r.watch, host: r.host, line: r.line, action: r.action, active: r.active, work_title: r.work_title, work_brief: r.work_brief, work_field_id: r.work_field_id,
  work_criteria: Array.isArray(r.work_criteria) ? (r.work_criteria as string[]) : [], work_price_minor: r.work_price_minor === null ? null : String(r.work_price_minor), currency: r.currency, work_days: r.work_days,
});
const valuesOf = (b: RuleRow) => ({ watch: b.watch, host: b.host, line: b.line, action: b.action, active: b.active, work_title: b.work_title, work_brief: b.work_brief, work_field_id: b.work_field_id,
  work_criteria: JSON.stringify(b.work_criteria), work_price_minor: b.work_price_minor, currency: b.currency, work_days: b.work_days, updated_at: new Date() });

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id }); // an owner or a manager of the project's company (item 15)
  const r = await roleIn(p.id, actor, tx); // named members and viewers do not run the project (Checklist 96)
  may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  return p;
}

/** What a manager may not do to a Rule: make it start work by itself (the owner's switch, item 10), or give it work above their limit. */
async function managerMay(tx: Tx, actor: Actor, companyId: string, r: { action: string; work_price_minor: string | bigint | null; currency: string }) {
  if (actor.role === "owner") return;
  if (r.action === "start") throw new Refused("Only an owner lets a Rule start work without asking. Pick Tell me or Suggest the work.", "owner-only");
  if (r.work_price_minor !== null) await withinManagerLimit(tx, actor, companyId, [workCost(BigInt(r.work_price_minor))], r.currency, "Rules");
}

const workOf = (r: { work_title: string | null; work_brief: string | null; work_criteria: unknown; work_price_minor: string | bigint | null; currency: string; work_days: number | null }) =>
  ({ title: r.work_title, brief: r.work_brief, criteria: Array.isArray(r.work_criteria) ? (r.work_criteria as string[]) : [], priceMinor: r.work_price_minor === null ? null : BigInt(r.work_price_minor), currency: r.currency, days: r.work_days });

/** A Rule that starts work by itself posts under the owner's tick on its work (Checklist 54): kept when the work is as it was ticked, asked
 *  for again when it changed, and recorded with the Rule so each job it posts points at it. */
async function tickRule(tx: Tx, actor: Actor, companyId: string, ruleId: string, work: Parameters<typeof ruleTerms>[0], ticked: boolean) {
  const terms = ruleTerms(work);
  if (await ruleTick(tx, ruleId, terms)) return;
  if (!ticked) throw new Refused(`${UNTICKED} A Rule that starts work posts it under this tick.`, "unconfirmed");
  await recordTerms(tx, { companyId, kind: "rule", ruleId, byPersonId: actor.personId, terms });
}

export const setRule = defineAct({
  name: "projects.setRule",
  input: SetRuleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const host = bareHost(input.host);
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) throw new Refused("Name the website the weekly checks read, such as cafe.co.uk.", "input");
    if (input.watch === "ai_mentions" && input.line > 100) throw new Refused("A share of answers is at most 100%.", "input");
    const w = input.work, criteria = w.criteria.filter(Boolean);
    const work = { title: w.title || null, brief: w.brief || null, fieldId: w.fieldId || null, criteria, priceMinor: w.priceMinor ?? null, currency: w.currency, days: w.days ?? null };
    if (input.action !== "tell") { // the work must be ready before it can reach anyone (item 50): nothing is posted half-written
      const missing = missingForWork(work);
      if (missing.length) throw new Refused(`To ${input.action === "start" ? "start" : "suggest"} the work, it needs ${listWords(missing)}.`, "not-ready");
    }
    if (work.fieldId) {
      const field = await tx.selectFrom("fields").select("id").where("id", "=", work.fieldId).executeTakeFirst();
      if (!field) throw new Refused("Pick a field of work from the list.", "input");
    }
    const values = { watch: input.watch, host, line: input.line, action: input.action, work_title: work.title, work_brief: work.brief, work_field_id: work.fieldId, work_criteria: JSON.stringify(criteria),
      work_price_minor: work.priceMinor?.toString() ?? null, currency: work.currency, work_days: work.days, updated_at: new Date() };
    await managerMay(tx, actor, p.company_id, values);
    const before = input.ruleId ? await tx.selectFrom("project_rules").selectAll().where("id", "=", input.ruleId).where("project_id", "=", p.id).forUpdate().executeTakeFirst() : null;
    if (input.ruleId && !before) throw new Refused("No such Rule.", "not-found");
    if (before) await managerMay(tx, actor, p.company_id, before); // nor change one the owner set to start work
    const id = before?.id ?? uuidv7();
    // a changed line is judged afresh on the next check
    if (before) await tx.updateTable("project_rules").set({ ...values, ...(before.line !== input.line || before.watch !== input.watch || before.host !== host ? { state: "unknown" } : {}) }).where("id", "=", id).execute();
    else await tx.insertInto("project_rules").values({ id, project_id: p.id, company_id: p.company_id, created_by: actor.personId, ...values }).execute();
    if (input.action === "start") await tickRule(tx, actor, p.company_id, id, work, !!input.confirmed);
    if (!before) await markSwitchedOn(tx, p.company_id, "rule", actor.personId); // its credits line was shown once, before (Checklist 43.1)
    const after = snap({ id, active: before?.active ?? true, ...values, work_criteria: criteria });
    const says = ruleWords(after);
    await emit({ name: "rule.set", subjectType: "project", subjectId: p.id, data: { ruleId: id, name: says, before: before ? snap(before) : null, after } });
    return did(`Rule ${before ? "changed" : "set"}: ${says}. It is read on each weekly check.`, { href: `/projects/${p.code}#rules`, shows: { ruleId: id } });
  },
});

/** A Rule is a switch (item 8): off, it is not read and does nothing; on again, it is read on the next check. */
export const switchRule = defineAct({
  name: "projects.switchRule",
  input: SwitchInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await tx.selectFrom("project_rules").selectAll().where("id", "=", input.ruleId).executeTakeFirst();
    if (!r) throw new Refused("No such Rule.", "not-found");
    const p = await ownProject(tx, actor, r.project_id);
    await managerMay(tx, actor, p.company_id, r);
    if (r.active === input.on) return did(input.on ? "That Rule is on already." : "That Rule is off already.", { href: `/projects/${p.code}#rules` });
    if (input.on && r.action === "start") await tickRule(tx, actor, p.company_id, r.id, workOf(r), !!input.confirmed);
    await tx.updateTable("project_rules").set({ active: input.on, updated_at: new Date(), ...(input.on && { state: "unknown" }) }).where("id", "=", r.id).execute();
    if (input.on) await markSwitchedOn(tx, p.company_id, "rule", actor.personId);
    const says = ruleWords(r);
    await emit({ name: "rule.set", subjectType: "project", subjectId: p.id, data: { ruleId: r.id, name: says, switched: input.on ? "on" : "off", before: snap(r), after: snap({ ...r, active: input.on }) } });
    return did(input.on ? `Rule on: ${says}. It is read on the next weekly check.` : `Rule off: ${says}. It is not read until you switch it on.`, { href: `/projects/${p.code}#rules` });
  },
});

export const removeRule = defineAct({
  name: "projects.removeRule",
  input: RuleIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await tx.selectFrom("project_rules").selectAll().where("id", "=", input.ruleId).executeTakeFirst();
    if (!r) throw new Refused("No such Rule.", "not-found");
    const p = await ownProject(tx, actor, r.project_id);
    await managerMay(tx, actor, p.company_id, r);
    await tx.deleteFrom("project_rules").where("id", "=", r.id).execute();
    await emit({ name: "rule.removed", subjectType: "project", subjectId: p.id, data: { ruleId: r.id, name: ruleWords(r), before: snap(r), after: null } });
    return did(`Rule removed: ${ruleWords(r)}.`, { href: `/projects/${p.code}#rules` });
  },
});

/** The work a Rule suggested, put off: it leaves the to-do list until the line is crossed again. */
export const putOffRuleWork = defineAct({
  name: "projects.putOffRuleWork",
  input: RuleIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await tx.selectFrom("project_rules").selectAll().where("id", "=", input.ruleId).forUpdate().executeTakeFirst();
    if (!r) throw new Refused("No such Rule.", "not-found");
    const p = await ownProject(tx, actor, r.project_id);
    if (!r.waiting) return did("Nothing from that Rule is on your to-do list.", { href: `/projects/${p.code}#rules` });
    await tx.updateTable("project_rules").set({ waiting: false, held_why: null, updated_at: new Date() }).where("id", "=", r.id).execute();
    await emit({ name: "rule.put_off", subjectType: "project", subjectId: p.id, data: { ruleId: r.id, name: ruleWords(r), work: r.work_title } });
    return did(`"${r.work_title ?? "The work"}" is off your to-do list. The Rule suggests it again the next time its line is crossed.`, { href: `/projects/${p.code}#rules` });
  },
});

/** The owner undoes a change to a Rule (item 15): it goes back to what it was before that change, or away if the change made it. */
export const undoRuleChange = defineAct({
  name: "projects.undoRuleChange",
  input: UndoInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    if (actor.role !== "owner") throw new Refused("Only an owner can undo a change to a Rule.", "forbidden");
    const e = await tx.selectFrom("events").select(["id", "name", "data"]).where("id", "=", input.eventId).where("subject_type", "=", "project").where("subject_id", "=", p.id).where("name", "in", ["rule.set", "rule.removed"]).executeTakeFirst();
    if (!e) throw new Refused("That change is not one that can be undone here.", "not-found");
    const done = await tx.selectFrom("events").select("id").where("subject_id", "=", p.id).where("name", "=", "rule.undone").where(({ eb: x, ref }) => x(ref("data"), "@>", JSON.stringify({ eventId: e.id }) as never)).executeTakeFirst();
    if (done) throw new Refused("That change is undone already.", "done");
    const d = e.data as { ruleId: string; name: string; before: RuleRow | null; after: RuleRow | null };
    const later = await tx.selectFrom("events").select("id").where("subject_type", "=", "project").where("subject_id", "=", p.id).where("name", "in", ["rule.set", "rule.removed", "rule.undone"])
      .where(({ eb: x, ref }) => x(ref("data"), "@>", JSON.stringify({ ruleId: d.ruleId }) as never)).where("id", ">", e.id).executeTakeFirst();
    if (later) throw new Refused("The Rule changed again since. Undo the newest change first.", "stale");
    const now = await tx.selectFrom("project_rules").selectAll().where("id", "=", d.ruleId).forUpdate().executeTakeFirst();
    if (d.before) {
      const values = { ...valuesOf(d.before), state: "unknown" };
      if (now) await tx.updateTable("project_rules").set(values).where("id", "=", d.ruleId).execute();
      else await tx.insertInto("project_rules").values({ id: d.ruleId, project_id: p.id, company_id: p.company_id, created_by: actor.personId, ...values }).execute();
    } else if (now) await tx.deleteFrom("project_rules").where("id", "=", d.ruleId).execute();
    await emit({ name: "rule.undone", subjectType: "project", subjectId: p.id, data: { eventId: e.id, ruleId: d.ruleId, name: d.name, before: now ? snap(now) : null, after: d.before } });
    return did(d.before ? `The Rule is back to what it was: ${ruleWords(d.before)}.` : `The Rule is taken away again: ${d.name}.`, { href: `/projects/${p.code}#rules` });
  },
});
