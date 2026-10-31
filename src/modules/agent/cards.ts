// The cards a change leaves in the thread, worked out by the server from what is stored now, never from the model's words (design/29 §Job cards).
import type { Actor } from "@/core/session";
import type { Part, PlanCard } from "@/core/agent/turns";
import { planById } from "@/modules/studio/queries";
import { fieldHues, QUIET_HUE } from "@/modules/studio/studio-queries";
import { jobTypes } from "@/modules/jobs/queries";
import { ongoingCards } from "@/modules/assistant/job-cards";

export async function planCardsOf(p: NonNullable<Awaited<ReturnType<typeof planById>>>, seqs: Set<number>): Promise<PlanCard[] | undefined> {
  const [hues, types] = await Promise.all([fieldHues(), jobTypes()]);
  const typeName = new Map(types.map((t) => [t.code, t.name])); const titleOf = new Map(p.rows.map((r) => [r.seq, r.title]));
  const plan = p.rows.filter((r) => seqs.has(r.seq)).map((r): PlanCard => {
    const f = hues[r.fieldId];
    return { planId: p.id, seq: r.seq, title: r.title, price: r.price === null ? null : String(r.price), currency: r.currency, fieldId: r.fieldId, fieldName: f?.name ?? r.fieldId, hue: f?.hue ?? QUIET_HUE, typeName: r.typeCode ? typeName.get(r.typeCode) ?? null : null, typeCode: r.typeCode ?? null,
      scope: r.scope ?? null, criteria: r.criteria, phase: r.phase ?? null, postedJobId: r.postedJobId ?? null,
      after: r.dependsOn.map((d) => ({ seq: d, title: titleOf.get(d) ?? "" })), unlocks: p.rows.filter((x) => x.dependsOn.includes(r.seq)).map((x) => ({ seq: x.seq, title: x.title })) };
  });
  return plan.length ? plan : undefined;
}

const nums = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isInteger) : []);

/** After an act that went through: the rows or jobs it changed, as cards of how they stand now. */
export async function cardsAfter(act: string, input: Record<string, unknown>, shows: unknown, actor: Actor): Promise<Part | null> {
  const name = act.replace(".", "_"); const s = (shows ?? {}) as Record<string, unknown>;
  if (name === "studio_editRows") {
    const p = await planById(String(input.planId), actor.companyId!);
    const plan = p && await planCardsOf(p, new Set([...nums(s.changed), ...nums(s.added)]));
    return plan ? { type: "tool", name: "studio_plan", line: "the changed jobs, as they stand now", rows: plan.length, sources: [], plan } : null;
  }
  const ids = name === "jobs_edit" ? [String(input.jobId)] : undefined;
  const codes = name === "projects_repriceJobs" ? ((s.changed as { code: string }[] | undefined) ?? []).map((c) => c.code) : undefined;
  if (!ids && !codes?.length) return null;
  const jobs = await ongoingCards(actor.companyId!, { ids, codes });
  return jobs.length ? { type: "tool", name: "my_jobs", line: "the changed jobs, as they stand now", rows: jobs.length, sources: [], jobs } : null;
}
