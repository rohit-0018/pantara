"use server";
import { formAnswers } from "@/core/engine/tailor";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { decompose, savePlan, postPlan, deletePlan, tailorPlan, setBy, setRoute } from "@/modules/studio/acts/plan";
import { saveAsTemplate, deleteTemplate } from "@/modules/studio/acts/templates";
import { decideGate } from "@/modules/studio/acts/gate";
import { deadlineIn } from "@/modules/jobs/form";
import { splitRow, mergeRows, inLine, dropRow } from "@/modules/studio/reshape";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
import { viewer } from "@/core/session";
import { planById } from "@/modules/studio/queries";
import { PlanIdInput } from "@/modules/studio/schema";
import { setEconomics } from "@/modules/studio/acts/startup";
import { START_KEYS } from "@/modules/studio/startup";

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
    const out = await savePlan({ planId: str(d, "planId"), at: opt(d, "at"), title: opt(d, "title") ?? undefined, rows: r.rows.map((x) => ({ ...x, price: x.price === null || x.price === undefined ? null : x.price.toString() })) });
    return out.ok ? { ...out, says: `${r.says} ${out.says}` } : out;
  }
  return savePlan({ planId: str(d, "planId"), at: opt(d, "at"), title: opt(d, "title") ?? undefined, rows });
}
/** One row's price from the canvas: the stored plan saved as it stands with that figure changed, so savePlan checks it like any edit. An empty box
 *  takes the member's figure out; savePlan's estimate then puts the suggested one back where settled work gives one, as on the board. */
export async function priceRowAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const id = PlanIdInput.safeParse({ planId: str(d, "planId") }); const actor = await viewer();
  const p = id.success && actor?.companyId ? await planById(id.data.planId, actor.companyId) : null;
  if (!p) return { ok: false, refused: true, says: "No such plan.", code: "not-found" };
  // the rows are saved back whole: a plan changed since it was drawn is refused here, and again by savePlan under its lock for a change landing in between
  const at = str(d, "at") ?? "";
  if (new Date(p.updated_at).toISOString() !== at) return { ok: false, refused: true, says: "This plan changed since it was drawn; here it is now. Set the price again.", code: "stale", href: `/studio/${p.id}` };
  const seq = Number(str(d, "seq")); const row = p.rows.find((r) => r.seq === seq);
  if (!row || row.postedJobId) return { ok: false, refused: true, says: row ? "This job is posted; change its price on the job itself." : "No such job in this plan.", code: row ? "posted-row" : "not-found" }; const typed = opt(d, "price")?.trim(); const minor = typed ? toMinor(typed) : null; // empty takes the figure out
  if (typed && (minor === null || minor <= 0n)) return { ok: false, refused: true, says: "Write the price as a number, like 1200 or 1,200.50.", code: "bad-price", field: "price" };
  return savePlan({ planId: p.id, at, rows: p.rows.map((r) => ({ ...r, price: (r.seq === seq ? minor : r.price)?.toString() ?? null })) });
}
export async function postPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const seqs = d.getAll("seqs").map(Number).filter((n) => Number.isInteger(n));
  return postPlan({ planId: str(d, "planId"), seqs: seqs.length ? seqs : undefined, title: opt(d, "title"), deadline: await deadlineIn(d), hold: opt(d, "hold"), visibility: opt(d, "visibility"), keep: d.get("keep") === "on", confirmed: d.get("confirmed") === "on" });
}
/** The template's questions arrive as answer.<id>; the act checks each against the template's own choices. */
export async function tailorPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return tailorPlan({ planId: str(d, "planId"), answers: formAnswers(d) }); // several ticks of one question a list (design/32)
}
export async function deletePlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deletePlan({ planId: str(d, "planId") }); }
export async function saveAsTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return saveAsTemplate({ planId: str(d, "planId"), title: str(d, "title") }); }
export async function deleteTemplateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteTemplate({ label: str(d, "label") }); }
/** A row switched between the market and Pantara AI on its brick (client call 2026-11-07, P12); the act checks the row may be. */
/** Where a brick is offered first when posted (Checklist 51): a step, or one company named by its handle; empty goes back to the switches. */
export async function setRouteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const pick = opt(d, "pick") as "team" | "known" | "chosen" | "market" | undefined;
  const handle = opt(d, "company");
  const { companyIdFromHandleOrId } = await import("@/modules/companies/queries");
  const companyId = pick === "chosen" && handle ? await companyIdFromHandleOrId(handle) : undefined;
  if (pick === "chosen" && handle && !companyId) return { ok: false, refused: true, says: "No company answers to that handle. It is on their record page, after the @.", code: "no-company", field: "company" };
  return setRoute({ planId: str(d, "planId"), seq: Number(d.get("seq")), pick: pick ?? null, companyId: companyId ?? undefined });
}
export async function setByAction(a: { planId: string; seq: number; by: "market" | "ai" }): Promise<Outcome> { return setBy({ planId: String(a.planId), seq: Number(a.seq), by: a.by }); }
/** A test row's result from the brick (client feedback 2026-11-29, "kill gates"). */
export async function decideGateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideGate({ planId: String(d.get("planId") ?? ""), seq: Number(d.get("seq")), passed: d.get("passed") === "yes" }); }

/** The start-up figures (Checklist 28): only what was changed is sent, so a figure from a source or assumed stays marked as it was. */
export async function setEconomicsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const set: Record<string, string> = {}; const clear: string[] = [];
  for (const k of START_KEYS) {
    const now = (str(d, `fig.${k}`) ?? "").trim(), was = (str(d, `was.${k}`) ?? "").trim();
    if (now === was) continue;
    if (now) set[k] = now; else clear.push(k);
  }
  const item = str(d, "item"), itemWas = str(d, "was.item");
  return setEconomics({ planId: str(d, "planId"), set, clear, ...(item !== undefined && item.trim() !== (itemWas ?? "").trim() ? { item: item.trim() || null } : {}) });
}
