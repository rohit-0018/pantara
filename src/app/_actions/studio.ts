"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { decompose, savePlan, postPlan, deletePlan, tailorPlan } from "@/modules/studio/acts/plan";
import { saveAsTemplate, deleteTemplate } from "@/modules/studio/acts/templates";
import { deadlineIn } from "@/modules/jobs/form";
import { splitRow, mergeRows, inLine, dropRow } from "@/modules/studio/reshape";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function decomposeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decompose({ objective: str(d, "objective"), template: str(d, "template") || undefined }); }

/** The editor posts rows as row.<seq>.<field>; a row with an empty title is dropped (that is how "delete" works). */
export async function savePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const seqs = [...new Set([...d.keys()].map((k) => /^row\.(\d+)\./.exec(k)?.[1]).filter((x): x is string => !!x))].map(Number).sort((a, b) => a - b);
  const rows = seqs.map((seq) => {
    const g = (k: string) => opt(d, `row.${seq}.${k}`);
    const price = g("price"); const minor = price ? toMinor(price) : null;
    return { seq, title: g("title") ?? "", fieldId: g("fieldId") ?? "", typeCode: g("typeCode") ?? null, price: minor === null ? null : minor.toString(), currency: g("currency") ?? "GBP", scope: g("scope") ?? null, phase: (["ground", "build", "verify", "ship"] as const).find((x) => x === g("phase")) ?? null, criteria: (g("criteria") ?? "").split("\n").map((s) => s.trim()).filter(Boolean), dependsOn: (g("dependsOn") ?? "").split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0) };
  }).filter((r) => r.title.trim());
  // Split and Merge are the same save with the plan reshaped first, from what was typed (SPEC §The Studio · 4); savePlan checks the result
  const reshape = str(d, "reshape") ?? "";
  const split = /^split:(\d+)$/.exec(reshape);
  const drop = /^drop:(\d+)$/.exec(reshape);
  if (split || drop || reshape === "merge" || reshape === "line") {
    const r = split ? splitRow(rows, Number(split[1])) : drop ? dropRow(rows, Number(drop[1])) : reshape === "line" ? inLine(rows) : mergeRows(rows, Number(str(d, "mergeA")), Number(str(d, "mergeB")));
    if (!r.ok) return { ok: false, refused: true, says: r.says, code: "reshape" };
    const out = await savePlan({ planId: str(d, "planId"), title: opt(d, "title") ?? undefined, rows: r.rows.map((x) => ({ ...x, price: x.price === null || x.price === undefined ? null : x.price.toString() })) });
    return out.ok ? { ...out, says: `${r.says} ${out.says}` } : out;
  }
  return savePlan({ planId: str(d, "planId"), title: opt(d, "title") ?? undefined, rows });
}
export async function postPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const seqs = d.getAll("seqs").map(Number).filter((n) => Number.isInteger(n));
  return postPlan({ planId: str(d, "planId"), seqs: seqs.length ? seqs : undefined, title: opt(d, "title"), deadline: await deadlineIn(d), hold: opt(d, "hold"), visibility: opt(d, "visibility"), keep: d.get("keep") === "on" });
}
/** The template's questions arrive as answer.<id>; the act checks each against the template's own choices. */
export async function tailorPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const answers = Object.fromEntries([...d.entries()].filter(([k, v]) => k.startsWith("answer.") && typeof v === "string").map(([k, v]) => [k.slice(7), v as string]));
  return tailorPlan({ planId: str(d, "planId"), answers });
}
export async function deletePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deletePlan({ planId: str(d, "planId") }); }
export async function saveAsTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return saveAsTemplate({ planId: str(d, "planId"), title: str(d, "title") }); }
export async function deleteTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteTemplate({ label: str(d, "label") }); }
