// A company's own trades (client call 2026-10-19, item 34: "after the user says, okay, I'm happy with this, let's send off, that's saved
// as a template. So … the system kind of evolves over time"). A plan the company posted, or chose to keep, becomes a template only it
// is offered: its rows as they were sent, with no prices (prices come from settled work), matched by the words of its objective.
// Another company never sees it, by name or by cut.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { CutRow } from "@/core/ports/engine";
import type { PlanRow } from "../schema";

export const OWN_TEMPLATES_MAX = 40;

// words that say nothing about the trade: a template matched on them would cut any sentence
const STOP = new Set("about after again also and any are because been before being both but can could did does doing done each from have having her here how into its just more most need needs only other our out over own same should some such than that the their them then there these they this those through under until very want wants was we were what when where which while who will with would you your".split(" "));

/** The words a template is matched by: the objective's own words of four letters or more, without the plain ones, at most twelve. */
export function matchWords(objective: string): string[] {
  const words = objective.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? [];
  return [...new Set(words.filter((w) => !STOP.has(w)))].slice(0, 12);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

/** Writes (or rewrites, by its title) this company's template from a plan's rows. Rows with no job type are kept as gaps. */
export async function keepAsTemplate(tx: Tx, actor: Actor, plan: { objective: string; rows: unknown }, title: string): Promise<{ label: string; rows: number } | null> {
  const rows = (plan.rows as PlanRow[]).filter((r) => r.title?.trim());
  if (!rows.length) return null; // a plan of general jobs is a trade too: its rows come back as general jobs in their fields (2026-11-07, any kind of work)
  const co = await tx.selectFrom("companies").select("handle").where("id", "=", actor.companyId!).executeTakeFirstOrThrow();
  const label = `${co.handle}-${slug(title) || "trade"}`.slice(0, 80);
  // the field the most rows are in names the trade's colour
  const tally = new Map<string, number>();
  for (const r of rows) tally.set(r.fieldId, (tally.get(r.fieldId) ?? 0) + 1);
  const field = [...tally].sort((a, z) => z[1] - a[1])[0]![0];
  const cut: CutRow[] = rows.map((r) => ({ seq: r.seq, typeCode: r.typeCode ?? "GAP", field: r.fieldId, title: r.title, dependsOn: r.dependsOn ?? [],
    ...(r.typeCode ? {} : { gap: true }), ...(r.scope ? { scope: r.scope } : {}), ...(r.criteria?.length ? { criteria: r.criteria } : {}), ...(r.phase ? { phase: r.phase } : {}) }));
  const existing = await tx.selectFrom("cut_templates").select(["label", "company_id"]).where("label", "=", label).executeTakeFirst();
  if (existing && existing.company_id !== actor.companyId) throw new Refused("That name is taken; give the trade another title.", "label-taken");
  if (!existing) {
    const n = await tx.selectFrom("cut_templates").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", actor.companyId!).executeTakeFirstOrThrow();
    if (Number(n.n) >= OWN_TEMPLATES_MAX) throw new Refused(`You keep ${OWN_TEMPLATES_MAX} trades already; remove one in the Studio first.`, "too-many");
  }
  const values = { title, field_id: field, matches: matchWords(`${title} ${plan.objective}`), rows: JSON.stringify(cut), questions: "[]", confidence: "0.6" };
  if (existing) await tx.updateTable("cut_templates").set(values).where("label", "=", label).execute();
  else await tx.insertInto("cut_templates").values({ label, ...values, source: co.handle, company_id: actor.companyId! }).execute();
  return { label, rows: cut.length };
}

export const SaveTemplateInput = z.object({ planId: z.string().uuid(), title: z.string().trim().min(6, "Name the trade in a few words.").max(160) });

/** studio.saveAsTemplate — keep a plan as this company's own trade, without posting it. */
export const saveAsTemplate = defineAct({
  name: "studio.saveAsTemplate",
  input: SaveTemplateInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const p = await tx.selectFrom("studio_plans").select(["id", "objective", "rows", "company_id"]).where("id", "=", input.planId).executeTakeFirst();
    if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
    const kept = await keepAsTemplate(tx, actor, p, input.title);
    if (!kept) throw new Refused("This plan has no rows, so there is nothing to cut again from it.", "nothing");
    await emit({ name: "studio.template_kept", subjectType: "studio_plan", subjectId: p.id, data: { label: kept.label, rows: kept.rows } });
    return did(`Kept as your trade "${input.title}": the Studio offers it to your company next time, and to nobody else.`, { href: `/studio/${p.id}`, shows: kept });
  },
});

/** studio.deleteTemplate — a company removes one of its own trades; the platform's are not anyone's to remove. */
export const deleteTemplate = defineAct({
  name: "studio.deleteTemplate",
  input: z.object({ label: z.string().trim().min(1).max(80) }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const t = await tx.selectFrom("cut_templates").select(["label", "title", "company_id"]).where("label", "=", input.label).executeTakeFirst();
    if (!t || t.company_id !== actor.companyId) throw new Refused("No such trade of yours.", "not-found");
    await tx.updateTable("studio_plans").set({ template_label: null }).where("template_label", "=", t.label).execute();
    await tx.deleteFrom("cut_templates").where("label", "=", t.label).execute();
    await emit({ name: "studio.template_removed", subjectType: "company", subjectId: actor.companyId!, data: { label: t.label } });
    return did(`Removed "${t.title}". Plans cut from it are kept.`, { href: "/studio" });
  },
});
