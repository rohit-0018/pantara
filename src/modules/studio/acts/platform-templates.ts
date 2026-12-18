// Templates are data an operator keeps, not code (Checklist 32: "adding a new industry should need no developer time"). On /ops/templates an
// operator makes a platform template from a plan cut in their own Studio (the jobs as researched, with their prices), and changes any platform
// template's title, match words, jobs and questions. Once changed, a release's system seed never writes over it (cut_templates.edited_at).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import type { Tx } from "@/core/db/client";
import { questionsOf } from "@/core/engine/tailor";
import { isFixedFee } from "@/core/engine/cut";
import { questionsFromText } from "../template-text";
import type { TemplateRow } from "../template-row";
import { matchWords } from "./templates";
import type { PlanRow } from "../schema";

const PHASES = ["ground", "build", "verify", "ship"] as const;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const pounds = z.string().trim().regex(/^(\d{1,9}(\.\d{1,2})?)?$/, "A price is a number, like 1200 or 49.99.").optional();

async function openFields(tx: Tx): Promise<{ fields: Set<string>; types: Map<string, string> }> {
  const [f, t] = await Promise.all([
    tx.selectFrom("fields").select("id").where("open", "=", true).execute(),
    tx.selectFrom("job_types").select(["code", "field_id"]).where("active", "=", true).execute(),
  ]);
  return { fields: new Set(f.map((x) => x.id)), types: new Map(t.map((x) => [x.code, x.field_id])) };
}

export const TemplateFromPlanInput = z.object({
  planId: z.string().uuid(),
  title: z.string().trim().min(6, "Name the business in a few words, as a founder would say it.").max(120),
});

/** studio.templateFromPlan — an operator makes a platform template from one of their own company's plans: every job as cut, its price as
 *  the template's estimate. It is offered on the Studio's Templates row at once; its questions are added on its page. */
export const templateFromPlan = defineAct({
  name: "studio.templateFromPlan",
  input: TemplateFromPlanInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const p = await tx.selectFrom("studio_plans").select(["id", "objective", "rows", "company_id"]).where("id", "=", input.planId).executeTakeFirst();
    // the operator's own plans only: another company's plan is theirs, and a template is read by everyone
    if (!p || !actor.companyId || p.company_id !== actor.companyId) throw new Refused("No such plan in your own Studio. Cut the business in your Studio first, then paste its link here.", "not-found");
    const label = `starter-${slug(input.title)}`;
    if (await tx.selectFrom("cut_templates").select("label").where("label", "=", label).executeTakeFirst()) throw new Refused(`A template called "${input.title}" exists already: change that one, or name this one differently.`, "label-taken");
    const rows = ((p.rows ?? []) as PlanRow[]).filter((r) => r.title?.trim() && !r.gate);
    if (rows.length < 3) throw new Refused("A template needs at least three jobs; this plan has fewer.", "too-few");
    // a template's estimates are pounds (template-row), and there is no exchange rate here, so another currency's price is left off (QA 17 Dec E3)
    const foreign = rows.filter((r) => r.price != null && r.by !== "you" && (r.currency ?? "GBP") !== "GBP");
    // stored as the cut reads a template (template-row): a price in whole units with the page it rests on, Pantara AI's marking as its kind
    const cut: TemplateRow[] = rows.map((r) => ({ seq: r.seq, typeCode: r.typeCode ?? "GAP", field: r.fieldId, title: r.title.trim(), dependsOn: (r.dependsOn ?? []).filter((d) => rows.some((x) => x.seq === d)),
      ...(r.typeCode ? {} : { gap: true }), ...(r.scope ? { scope: r.scope } : {}), ...(r.criteria?.length ? { criteria: r.criteria } : {}), ...(r.phase ? { phase: r.phase } : {}),
      ...(r.ai ? { aiKind: r.ai.kind, aiWhat: r.ai.what ?? null, aiHours: r.ai.aiHours ?? null, marketWeeks: r.ai.marketWeeks ?? null } : {}), ...(r.optional ? { optional: true } : {}),
      ...(r.price != null && r.by !== "you" && (r.currency ?? "GBP") === "GBP" ? { estimate: Number(r.price) / 100, ...(r.priceSource && /^https?:\/\//.test(r.priceSource) ? { estimateSource: r.priceSource } : {}) } : {}) }));
    const tally = new Map<string, number>();
    for (const r of cut) tally.set(r.field, (tally.get(r.field) ?? 0) + 1);
    const field = [...tally].sort((a, z) => z[1] - a[1])[0]![0];
    await tx.insertInto("cut_templates").values({ label, title: input.title, field_id: field, matches: matchWords(`${input.title} ${p.objective.split("\n")[0]}`), rows: JSON.stringify(cut), questions: "[]",
      confidence: "0.8", source: "platform", company_id: null, edited_at: new Date(), edited_by: actor.personId }).execute();
    await audit(tx, actor, "studio.templateFromPlan", "studio_plan", p.id, null, { label, jobs: cut.length });
    await emit({ name: "studio.template_made", subjectType: "studio_plan", subjectId: p.id, data: { label, jobs: cut.length } });
    const unpriced = foreign.length ? ` ${foreign.length} job${foreign.length === 1 ? " was" : "s were"} priced in ${[...new Set(foreign.map((r) => r.currency))].join(" and ")}, not pounds, so ${foreign.length === 1 ? "it has" : "they have"} no estimate: price ${foreign.length === 1 ? "it" : "them"} on its page.` : "";
    return did(`Made the template "${input.title}" with ${cut.length} jobs.${unpriced} It is on the Studio's Templates row now; add its questions next.`, { href: `/ops/templates/${label}`, shows: { label } });
  },
});

const RowEdit = z.object({ seq: z.coerce.number().int().min(1).max(99), title: z.string().trim().max(160), phase: z.enum(PHASES).optional().or(z.literal("")), price: pounds, scope: z.string().trim().max(600).optional(), remove: z.boolean().optional() });
const RowAdd = z.object({ title: z.string().trim().max(160).optional(), field: z.string().trim().max(4).optional(), typeCode: z.string().trim().max(24).optional(), phase: z.enum(PHASES).optional().or(z.literal("")), price: pounds });

export const EditTemplateInput = z.object({
  label: z.string().trim().min(1).max(80),
  title: z.string().trim().min(6, "Name the business in a few words.").max(120),
  matches: z.string().trim().max(600).optional(),
  rows: z.array(RowEdit).max(60),
  add: RowAdd.optional(),
  questions: z.string().max(20000).optional(),
});

/** studio.editTemplate — an operator changes a platform template: its title and match words, each job's title, phase, price and scope, a job
 *  removed or one added, and its questions as plain lines (template-text). Kept as edited, so the system seed never writes over it. */
export const editTemplate = defineAct({
  name: "studio.editTemplate",
  input: EditTemplateInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const t = await tx.selectFrom("cut_templates").select(["label", "rows", "questions", "company_id"]).where("label", "=", input.label).forUpdate().executeTakeFirst();
    if (!t || t.company_id) throw new Refused("No such platform template.", "not-found");
    const { fields, types } = await openFields(tx);
    const was = (t.rows ?? []) as TemplateRow[];
    const edits = new Map(input.rows.map((r) => [r.seq, r]));
    const gone = new Set(input.rows.filter((r) => r.remove).map((r) => r.seq));
    const priced = (r: TemplateRow, price: string | undefined): TemplateRow => {
      if (price === undefined) return r;
      const { estimate: was, estimateSource: from, ...rest } = r;
      if (price === "") return rest;
      // an unchanged price keeps the page it rests on; a new one is the operator's own
      return { ...rest, estimate: Number(price), ...(from && was === Number(price) ? { estimateSource: from } : {}) };
    };
    let rows: TemplateRow[] = was.filter((r) => !gone.has(r.seq)).map((r) => {
      const e = edits.get(r.seq);
      if (!e) return r;
      if (!e.title) throw new Refused(`Job ${r.seq} needs a title; tick Remove to take it out.`, "title");
      const next = { ...r, title: e.title, ...(e.phase ? { phase: e.phase } : {}), ...(e.scope !== undefined ? (e.scope ? { scope: e.scope } : { scope: undefined }) : {}) };
      return priced(next, isFixedFee(r.estimateSource) && Number(e.price) === r.estimate ? undefined : e.price);
    }).map((r) => ({ ...r, dependsOn: r.dependsOn.filter((d) => !gone.has(d)) }));
    const a = input.add, addTitle = a?.title;
    if (a && addTitle) {
      if (!a.field || !fields.has(a.field)) throw new Refused("Pick the field the new job is in.", "field");
      const type = a.typeCode && types.get(a.typeCode) === a.field ? a.typeCode : null;
      if (a.typeCode && !type) throw new Refused(`${a.typeCode} is not a job type in that field; leave it empty to add the job without one.`, "type");
      const seq = Math.max(0, ...rows.map((r) => r.seq).filter((s) => s < 100)) + 1;
      if (seq > 99) throw new Refused("A template holds 99 jobs at most.", "too-many");
      rows.push(priced({ seq, title: addTitle, field: a.field, typeCode: type ?? "GAP", dependsOn: [], ...(type ? {} : { gap: true }), ...(a.phase ? { phase: a.phase } : {}) }, a.price));
    }
    if (rows.length < 3) throw new Refused("A template needs at least three jobs.", "too-few");
    rows = rows.sort((a, z) => a.seq - z.seq);
    const before = questionsOf(t.questions);
    let questions = before;
    if (input.questions !== undefined) {
      const read = questionsFromText(input.questions, rows, before, fields);
      if ("problem" in read) throw new Refused(`Questions, line ${read.problem.line}: ${read.problem.says}`, "questions");
      questions = read.questions;
    } else {
      // no questions sent: a removed job comes out of the drops that named it
      questions = before.map((q) => ({ ...q, options: q.options.map((o) => (o.drop ? { ...o, drop: o.drop.filter((d) => !gone.has(d)) } : o)) }));
    }
    const matches = input.matches !== undefined ? [...new Set(input.matches.toLowerCase().split(/[,\n]/).map((w) => w.trim()).filter((w) => w.length > 2))].slice(0, 24) : undefined;
    await tx.updateTable("cut_templates").set({ title: input.title, rows: JSON.stringify(rows), questions: JSON.stringify(questions), ...(matches ? { matches } : {}), edited_at: new Date(), edited_by: actor.personId })
      .where("label", "=", t.label).execute();
    await audit(tx, actor, "studio.editTemplate", "person", actor.personId, null, { label: t.label, jobs: rows.length, questions: questions.length, removed: [...gone] });
    await emit({ name: "studio.template_edited", subjectType: "person", subjectId: actor.personId, data: { label: t.label, jobs: rows.length, questions: questions.length } });
    return did(`Saved "${input.title}": ${rows.length} jobs, ${questions.length} question${questions.length === 1 ? "" : "s"}. The Studio uses it from the next plan.`, { href: `/ops/templates/${t.label}` });
  },
});
