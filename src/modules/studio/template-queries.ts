// The platform templates as the Studio's start screen offers them (Kirill 2026-11-22): every template in an open field, with an estimate of
// what it costs and how long it runs from the settled work there is (the anonymous figures /prices prints), and whether a model will cut it.
import { db } from "@/core/db/client";
import { env } from "@/core/env";
import { engine } from "@/core/ports/engine";
import { questionsOf } from "@/core/engine/tailor";
import { fits, clears } from "@/core/engine/rules";
import type { CutTemplate } from "@/core/ports/engine";
import { typicalPrices } from "@/modules/prices/queries";
import { fieldHues } from "./studio-queries";
import { toCard, byOrder, type TemplateCard } from "./ui/templates/shape";

/** Platform templates only: a company's own trades are offered among the suggestions, by their own short titles. */
export async function templateCards(currency = "GBP"): Promise<TemplateCard[]> {
  const [rows, hues, typical, types] = await Promise.all([
    db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
      .select(["cut_templates.label", "cut_templates.title", "cut_templates.field_id", "cut_templates.rows", "cut_templates.questions", "cut_templates.confidence"])
      .where("f.open", "=", true).where("cut_templates.source", "=", "platform").where("cut_templates.company_id", "is", null).limit(100).execute(),
    fieldHues(), typicalPrices(),
    db().selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id"]).where("f.open", "=", true).where("job_types.active", "=", true).execute(),
  ]);
  const open = { fields: new Set(types.map((t) => t.field_id)), types: new Set(types.map((t) => t.code)) }; // what can be posted today: the coverage
  const flat = Object.fromEntries(Object.entries(hues).map(([id, h]) => [id, { name: h.name, solid: h.hue.solid, deep: h.hue.deep }]));
  return rows.map((t) => toCard(t, flat, (field) => typical.get(`${field}:${currency}`), currency, questionsOf(t.questions), open)).sort(byOrder);
}

const GENERIC = new Set(["starter", "open", "start", "build", "launch", "organise", "renovate", "run", "business", "product", "online", "local"]);
/** A template's words for a match: its own matches, the parts of its label and the words of its title (a starter's matches are its label). */
const termsOf = (t: { label: string; title: string; matches: string[] }) =>
  [...new Set([...t.matches, ...t.label.split("-"), ...(t.title.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? [])].filter((w) => w.length > 2 && !GENERIC.has(w)))];

export type FittingTemplate = { label: string; title: string; jobs: number; questions: number };
/** The written-up templates that fit an objective, best first (client call 2026-11-24, 01:15:39: offer one when it exists, never force it). */
export async function fittingTemplates(objective: string, companyId: string): Promise<FittingTemplate[]> {
  const rows = await db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
    .select(["cut_templates.label", "cut_templates.title", "cut_templates.matches", "cut_templates.rows", "cut_templates.questions", "cut_templates.confidence", "cut_templates.field_id", "cut_templates.source"])
    .where("f.open", "=", true).where((eb) => eb.or([eb("cut_templates.source", "=", "platform"), eb("cut_templates.company_id", "=", companyId)])).execute();
  return fitting(objective, rows.map((t) => ({ label: t.label, title: t.title, field: t.field_id, matches: t.matches, rows: (Array.isArray(t.rows) ? t.rows : []) as CutTemplate["rows"], source: t.source, confidence: Number(t.confidence), questions: questionsOf(t.questions) })));
}

/** Offered only, never cut from these words: a pick still cuts by the template's exact title (rules cutFromNamedTemplate). */
export function fitting(objective: string, templates: CutTemplate[]): FittingTemplate[] {
  return fits(objective, templates.map((t) => ({ ...t, matches: termsOf(t) }))).filter((h) => clears(h, "strong") && h.t.rows.length > 0).slice(0, 3)
    .map((h) => ({ label: h.t.label, title: h.t.title, jobs: h.t.rows.length, questions: h.t.questions?.length ?? 0 }));
}

/** A model cuts the work here (its key is set), so a template's answers can shape the jobs; else Pantara's own rules build it as written. */
export async function aiCuts(): Promise<boolean> {
  return (await engine()).name === "claude" && !!env().ANTHROPIC_API_KEY;
}
