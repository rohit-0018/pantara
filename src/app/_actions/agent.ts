"use server";
// The member's press on one of the agent's cards (design/29 §A proposal): Confirm runs the act as drawn; Not now closes the card.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { within } from "@/core/rate";
import { confirmProposal, declineProposal } from "@/core/agent/proposals";
import { actOf } from "@/modules/agent/catalogue";
import { partsAfter } from "@/modules/agent/cards";
import { openProject, openJob } from "@/modules/agent/acts/open";
import { pin } from "@/modules/agent/acts/pin";
import { deleteThread } from "@/modules/agent/acts/forget";
import { renameThread } from "@/modules/agent/acts/rename";
import { forgetMemory, setMemory } from "@/modules/agent/acts/memory";
import { editBrick, type BrickEdit, type BrickSaved } from "@/modules/agent/brick-edit";
import { proposalThread, memberSaid, searchStudio } from "@/modules/agent/queries";
import { nextSteps, afterDecline } from "@/modules/agent/next";
import { appendChips, keepDeclined } from "@/core/agent/turns";
import { log } from "@/core/log";
import { fmtDate } from "@/core/when";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : "");

async function who() {
  const actor = await viewer();
  if (!actor?.companyId) return { actor: null, out: { ok: false, refused: true, says: "Sign in and act for a company to do this.", code: "auth" } as Outcome };
  const gate = await within("agent.decide", actor.personId);
  if (!gate.ok) return { actor: null, out: { ok: false, refused: true, says: gate.says, code: "rate-limited" } as Outcome };
  return { actor, out: null };
}

export async function confirmProposalAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); // the company the card was drawn for: the act refuses when the member has switched since (27 P-1)
  const { actor, out } = await who();
  if (!actor) return out!;
  const done = await confirmProposal(str(d, "proposalId"), actor, actOf, (act, input, o, threadId) => partsAfter(act, input, o.ok ? o.shows : undefined, actor, threadId));
  // what to do next, from what the press changed: the plan it made or sent, on the conversation's newest answer (next.ts)
  const t = await proposalThread(str(d, "proposalId"), actor);
  // the act has run: chips that fail to load are logged, never turned into a failed Confirm
  if (t) await (async () => appendChips(t.id, await nextSteps(actor, { planId: (t.plan_ids as string[]).at(-1) ?? null, asked: await memberSaid(t.id, actor) })))().catch((e) => log.error({ err: String(e) }, "chips after a confirm failed"));
  return done;
}

export async function declineProposalAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const { actor, out } = await who();
  if (!actor) return out!;
  const id = str(d, "proposalId");
  if (!(await declineProposal(id, actor))) return { ok: false, refused: true, says: "This card was already decided.", code: "proposal-decided" };
  // the conversation carries on: the decline as a turn, with where to go instead (next.ts afterDecline); a failure here never undoes the decline
  const t = await proposalThread(id, actor);
  if (t) await (async () => keepDeclined(t.id, t.act, id, afterDecline(t.act, await memberSaid(t.id, actor))))().catch((e) => log.error({ err: String(e) }, "the turn after a decline failed"));
  return { ok: true, says: "Not now. Nothing was done." };
}

export async function openProjectAction(projectId: string, fresh = false): Promise<Outcome> { return openProject({ projectId, fresh }); }
export async function openJobAction(jobId: string): Promise<Outcome> { return openJob({ jobId }); }
export async function pinAction(kind: "thread" | "project" | "job", refId: string, pinned: boolean): Promise<Outcome> { return pin({ kind, refId, pinned }); }
export async function deleteThreadAction(threadId: string): Promise<Outcome> { return deleteThread({ threadId }); }
export async function renameThreadAction(threadId: string, title: string): Promise<Outcome> { return renameThread({ threadId, title }); }

/** A price, title or checks typed on a brick, or a brick moved, in the chat's board or on the canvas; an unposted row only, at the plan's `at`. */
export async function editBrickAction(a: BrickEdit): Promise<BrickSaved> {
  const { actor, out } = await who();
  if (!actor) return out!;
  const gate = await within("agent.editBrick", actor.personId);
  if (!gate.ok) return { ok: false, refused: true, says: gate.says, code: "rate-limited" };
  return editBrick(actor, { ...a, field: a.field === "criteria" || a.field === "title" || a.field === "order" || a.field === "details" || a.field === "raise" ? a.field : "price", seq: Number(a.seq), value: String(a.value).slice(0, a.field === "criteria" ? 6400 : a.field === "order" ? 240 : a.field === "details" ? 2000 : 160) });
}

/** The sidebar's one search: the member's conversations and the company's projects, jobs and plans matching what is typed. */
export async function searchStudioAction(q: string) {
  const actor = await viewer();
  const none = { threads: [], projects: [], jobs: [], plans: [] };
  if (!actor?.companyId || String(q).trim().length < 2) return none;
  if (!(await within("agent.search", actor.personId)).ok) return none;
  const f = await searchStudio(actor, String(q));
  return { ...f, threads: f.threads.map((t) => ({ id: t.id, title: t.title, when: fmtDate(t.created_at, actor.settings), state: t.state === "draft" || t.state === "posted" ? t.state : null })) };
}

/** A template opens as a project with its jobs (call 2026-11-26, 28:13): cut from the template by the rules, then its project, never a chat of questions. */
export async function startTemplateAction(a: { title: string; label: string; as: string }): Promise<Outcome> {
  const actor = await viewer();
  if (actor?.companyId && String(a.as) !== actor.companyId) return { ok: false, refused: true, says: "You switched company since this page was drawn. Reload it to start this as the company you act for now.", code: "company-changed" };
  const { decompose, deletePlan } = await import("@/modules/studio/acts/plan");
  const { fromPlan } = await import("@/modules/projects/acts/project");
  const cut = await decompose({ objective: String(a.title).slice(0, 4000), template: String(a.label).slice(0, 120) });
  if (!cut.ok) return cut;
  const planId = (cut.shows as { planId?: string } | undefined)?.planId;
  if (!planId) return cut;
  const project = await fromPlan({ planId });
  if (!project.ok) await deletePlan({ planId }); // no project, no stray draft plan left behind (review 2026-11-27)
  return project;
}

// What the Studio remembers (design/31 G5), from Settings → Privacy
export async function forgetMemoryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); const id = d.get("id"); return forgetMemory(d.get("all") === "1" ? { all: true } : { id: typeof id === "string" ? id : undefined }); }
export async function setMemoryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setMemory({ on: d.get("on") === "on" }); }
