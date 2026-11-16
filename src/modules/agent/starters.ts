// The platform's starter templates for the Studio's Templates row (client call 2026-11-13): each with its job count and how many Pantara AI can make.
import { db } from "@/core/db/client";
import { normaliseCut, PREVIEW_KIND } from "@/core/engine/cut";

export type StarterCard = { label: string; title: string; jobs: number; ai: number };

export async function starterCards(): Promise<StarterCard[]> {
  const [temps, types] = await Promise.all([
    db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").select(["cut_templates.label", "cut_templates.title", "cut_templates.rows"]).where("f.open", "=", true).where("cut_templates.source", "=", "platform").where("cut_templates.label", "like", "starter-%").execute(),
    db().selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id", "job_types.name", "job_types.active"]).where("f.open", "=", true).execute(),
  ]);
  const registry = types.map((t) => ({ code: t.code, field: t.field_id, name: t.name, active: t.active }));
  return temps.map((t) => { const rows = normaliseCut(t.rows, registry); return { label: t.label, title: t.title, jobs: rows.length, ai: rows.filter((r) => r.ai && r.ai.kind !== PREVIEW_KIND).length }; }).filter((c) => c.jobs > 0).sort((a, z) => a.title.localeCompare(z.title));
}
