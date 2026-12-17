"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { addPerson, removePerson, share, handOver, close, reopen, handBrick, unhandBrick, editBrick, suggestJob, decideSuggestion, comment } from "@/modules/projects/acts/roles";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const num = (d: FormData, k: string) => { const v = str(d, k); return v ? Number(v) : undefined; };
/** A brick picked in a list is "planId:seq" or "job:<id>". */
const brick = (d: FormData) => { const b = str(d, "brick") ?? ""; return b.startsWith("job:") ? { jobId: b.slice(4) } : { planId: b.split(":")[0], seq: Number(b.split(":")[1]) }; };
/** Someone picked in a list is "p:<personId>" or "c:<companyId>". */
const to = (d: FormData) => { const w = str(d, "to") ?? ""; return w.startsWith("c:") ? { companyId: w.slice(2) } : { personId: w.slice(2) }; };

export async function addPersonAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addPerson({ projectId: str(d, "projectId"), email: str(d, "email"), role: str(d, "role"), sections: d.getAll("sections").map(String) }); }
export async function removePersonAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removePerson({ projectId: str(d, "projectId"), personId: str(d, "personId") }); }
export async function shareAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return share({ projectId: str(d, "projectId"), ...(str(d, "personId") ? { personId: str(d, "personId") } : { companyId: str(d, "companyId") }), sections: d.getAll("sections").map(String) }); }
export async function handOverAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return handOver({ projectId: str(d, "projectId"), personId: str(d, "personId") }); }
export async function closeProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return close({ projectId: str(d, "projectId") }); }
export async function reopenProjectAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reopen({ projectId: str(d, "projectId") }); }
export async function handBrickAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return handBrick({ projectId: str(d, "projectId"), ...brick(d), ...to(d) }); }
export async function unhandBrickAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unhandBrick({ projectId: str(d, "projectId"), handId: str(d, "handId") }); }
export async function editBrickAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const criteria = (str(d, "criteria") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return editBrick({ projectId: str(d, "projectId"), planId: str(d, "planId"), seq: num(d, "seq"), title: str(d, "title") || undefined, scope: str(d, "scope") ?? undefined, ...(criteria.length && { criteria }) });
}
export async function suggestJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return suggestJob({ projectId: str(d, "projectId"), title: str(d, "title"), why: str(d, "why") || undefined }); }
export async function decideSuggestionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideSuggestion({ suggestionId: str(d, "suggestionId"), decision: str(d, "decision") }); }
export async function commentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return comment({ projectId: str(d, "projectId"), body: str(d, "body") }); }
