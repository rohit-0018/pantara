"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { decompose, savePlan, postPlan, deletePlan } from "@/modules/studio/acts/plan";
import { deadlineIn } from "@/modules/jobs/form";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function decomposeAction(_: Outcome | null, d: FormData): Promise<Outcome> { return decompose({ objective: str(d, "objective") }); }

/** The editor posts rows as row.<seq>.<field>; a row with an empty title is dropped (that is how "delete" works). */
export async function savePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const seqs = [...new Set([...d.keys()].map((k) => /^row\.(\d+)\./.exec(k)?.[1]).filter((x): x is string => !!x))].map(Number).sort((a, b) => a - b);
  const rows = seqs.map((seq) => {
    const g = (k: string) => opt(d, `row.${seq}.${k}`);
    const price = g("price"); const minor = price ? toMinor(price) : null;
    return { seq, title: g("title") ?? "", fieldId: g("fieldId") ?? "", typeCode: g("typeCode") ?? null, price: minor === null ? null : minor.toString(), currency: g("currency") ?? "GBP", scope: g("scope") ?? null, phase: (["ground", "build", "verify", "ship"] as const).find((x) => x === g("phase")) ?? null, criteria: (g("criteria") ?? "").split("\n").map((s) => s.trim()).filter(Boolean), dependsOn: (g("dependsOn") ?? "").split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0) };
  }).filter((r) => r.title.trim());
  return savePlan({ planId: str(d, "planId"), rows });
}
export async function postPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  const seqs = d.getAll("seqs").map(Number).filter((n) => Number.isInteger(n));
  return postPlan({ planId: str(d, "planId"), seqs: seqs.length ? seqs : undefined, title: opt(d, "title"), deadline: await deadlineIn(d), hold: opt(d, "hold"), visibility: opt(d, "visibility") });
}
export async function deletePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { return deletePlan({ planId: str(d, "planId") }); }
