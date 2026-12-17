"use server";
// The project page's own sections (Checklist 36-53): plans, ideas and the business memory. Each form calls one act; "Do it" on an idea
// for Pantara AI also quotes and starts its piece, as Run does, so a move within the limits runs straight away.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { setPlan, newPlan, setRepeatPosting } from "@/modules/projects/acts/plans";
import { doIdea, dismissIdea, type DoIdeaShows } from "@/modules/studio/acts/ideas";
import { quoteAiWork, runAiWork } from "@/modules/studio/acts/ai-work";
import { keepNotes, correctNote, deleteNote, correctFact, deleteFact } from "@/modules/agent/acts/notes";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string).trim() : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined ? undefined : v || null; };

export async function setPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const waits = d.getAll("waitsOn").map(String).filter(Boolean);
  return setPlan({ planId: str(d, "planId") ?? "", ...(d.has("title") && { title: opt(d, "title") }), ...(d.has("successMeasure") && { successMeasure: opt(d, "successMeasure") }), ...(str(d, "cadence") && { cadence: str(d, "cadence") as "once" | "weekly" | "monthly" }), ...(d.has("dueOn") && { dueOn: opt(d, "dueOn") }), ...(d.has("waitsSet") && { waitsOn: waits }) });
}

export async function setRepeatPostingAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  return setRepeatPosting({ planId: str(d, "planId") ?? "", on: str(d, "on") === "on", confirmed: d.get("confirmed") === "on" });
}

export async function newPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  return newPlan({ projectId: str(d, "projectId") ?? "", goal: str(d, "goal") ?? "", cadence: (str(d, "cadence") as "once" | "weekly" | "monthly") || "once", ...(str(d, "successMeasure") && { successMeasure: str(d, "successMeasure") }) });
}

export async function doIdeaAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const plan = str(d, "planId");
  const out = await doIdea({ ideaId: str(d, "ideaId") ?? "", ...(plan && { planId: plan }), ...(str(d, "approve") === "yes" && { approve: true }) });
  if (!out.ok) return out;
  const s = out.shows as DoIdeaShows | undefined;
  if (!s?.ai) return out;
  // Pantara AI's piece: quoted and started at once, its credits spent as Run spends them; a refusal here keeps the row, said plainly
  const q = await quoteAiWork({ planId: s.planId, seq: s.seq });
  const quoteId = q.ok ? (q.shows as { quoteId?: string } | undefined)?.quoteId : undefined;
  if (!q.ok || !quoteId) return { ...out, says: `Added to the plan. Pantara AI could not start it yet: ${q.ok ? "it is made already" : q.says}` };
  const r = await runAiWork({ quoteId });
  return r.ok ? r : { ...out, says: `Added to the plan. Pantara AI could not start it yet: ${r.says}` };
}

export async function dismissIdeaAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dismissIdea({ ideaId: str(d, "ideaId") ?? "" }); }

export async function addNoteAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  const body = str(d, "body") ?? "";
  return keepNotes({ notes: [{ kind: (str(d, "kind") as "fact" | "preference" | "rule" | "brand") || "fact", body, said: body }], source: "owner" });
}
export async function correctNoteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return correctNote({ id: str(d, "id") ?? "", body: str(d, "body") ?? "" }); }
export async function deleteNoteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteNote({ id: str(d, "id") ?? "" }); }
export async function correctFactAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return correctFact({ kind: (str(d, "kind") ?? "place") as "place", value: str(d, "value") ?? "" }); }
export async function deleteFactAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return deleteFact({ kind: (str(d, "kind") ?? "place") as "place" }); }
