// The platform's starter templates for the Studio's Templates row (client call 2026-11-13): each with its job count and how many Pantara AI can make.
import { db } from "@/core/db/client";
import { normaliseCut, PREVIEW_KIND } from "@/core/engine/cut";
import { industryRank } from "@/core/industries";
import { industryTagsOf } from "@/core/industry-reads";

/** `steps`: the jobs the template plans, in order, each saying whether Pantara AI can make it: the details a member reads in the Templates
 *  window before starting one costs any credits (user 2026-11-25). */
export type StarterCard = { label: string; title: string; jobs: number; ai: number; steps: { title: string; ai: boolean; /** ground, build, verify or ship (core/engine/cut PHASES) */ phase?: string }[] };

/** `companyId`: the company's own industry's starters come first, then its bracket's (client checklist, item 74.5), the rest by title. */
export async function starterCards(companyId?: string | null): Promise<StarterCard[]> {
  const [temps, types] = await Promise.all([
    db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").select(["cut_templates.label", "cut_templates.title", "cut_templates.rows", "cut_templates.industry_tags"]).where("f.open", "=", true).where("cut_templates.source", "=", "platform").where("cut_templates.label", "like", "starter-%").execute(),
    db().selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id", "job_types.name", "job_types.active"]).where("f.open", "=", true).execute(),
  ]);
  const registry = types.map((t) => ({ code: t.code, field: t.field_id, name: t.name, active: t.active }));
  const mine = await industryTagsOf(companyId);
  const rank = new Map(temps.map((t) => [t.label, industryRank(t.industry_tags, mine)]));
  return temps.map((t) => {
    const rows = normaliseCut(t.rows, registry); const made = (r: (typeof rows)[number]) => !!r.ai && r.ai.kind !== PREVIEW_KIND;
    return { label: t.label, title: t.title, jobs: rows.length, ai: rows.filter(made).length, steps: rows.map((r) => ({ title: r.title, ai: made(r), ...(r.phase ? { phase: r.phase } : {}) })) };
  }).filter((c) => c.jobs > 0).sort((a, z) => (rank.get(a.label) ?? 2) - (rank.get(z.label) ?? 2) || a.title.localeCompare(z.title));
}
