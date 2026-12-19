"use server";
// The member's press on one of the agent's cards (design/29 §A proposal): Confirm runs the act as drawn; Not now closes the card.
import { cookies } from "next/headers";
import { modelChoices, pickModel, bestSwitch, MODEL_COOKIE } from "@/core/engine/models";
import { pickerChoices } from "@/core/engine/efforts";
import { setBestQuality } from "@/modules/accounts/acts/preferences";
import { ownKeyInUse } from "@/modules/companies/queries";
import { quote } from "@/modules/assistant/queries";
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
import { undoAiAction } from "@/modules/agent/acts/undo";
import { renameThread } from "@/modules/agent/acts/rename";
import { switchBranch } from "@/modules/agent/acts/branch";
import { forgetMemory, setMemory } from "@/modules/agent/acts/memory";
import { setStyle } from "@/modules/agent/acts/style";
import { editBrick, type BrickEdit, type BrickSaved } from "@/modules/agent/brick-edit";
import { proposalThread, memberSaid, searchStudio, conversation } from "@/modules/agent/queries";
import { contextFor } from "@/modules/agent/loop";
import { env } from "@/core/env";
import { nextSteps, afterDecline } from "@/modules/agent/next";
import { appendChips, keepDeclined, keepAnswer } from "@/core/agent/turns";
import { templateSummary, templateCards } from "@/modules/studio/template-queries";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";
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
export async function bestQualityAction(on: boolean): Promise<Outcome> { return setBestQuality({ on }); }
export type DockThread = { id: string; turns: { id: string; role: "member" | "assistant"; body: string; parts?: unknown; versions?: unknown }[]; proposals: Record<string, { state: string; says?: string | null; href?: string | null }> };
/** What the Dock needs to be the Studio on any page (design/34 cycle 3): the models to pick and the prices, as the Studio's own page reads them,
 *  the credits left for its meter, and, on a page that has its own conversation (a plan, Checklist 33), that conversation and its meter. */
export async function dockStudioAction(threadId?: string | null): Promise<{ models?: { choices: ReturnType<typeof modelChoices>; picked: string; best?: boolean }; cost: { turn: number; doc: number; cut: number; balance: number }; thread?: DockThread; meter?: Awaited<ReturnType<typeof contextFor>> } | null> {
  const actor = await viewer();
  if (!actor?.companyId) return null;
  const [jar, q, ownPays] = await Promise.all([cookies(), quote(actor.companyId), ownKeyInUse(actor.companyId)]);
  const picked = pickModel(jar.get(MODEL_COOKIE)?.value)?.id ?? "";
  // the page's own conversation, read as the member may read it: another's thread is not found
  const c = typeof threadId === "string" && /^[0-9a-f-]{36}$/.test(threadId) ? await conversation(threadId, actor) : null;
  const thread = c ? { id: c.id, turns: c.turns.map((u) => ({ id: u.id, role: u.role as "member" | "assistant", body: u.body, parts: u.parts ?? [], ...(u.versions && { versions: u.versions }) })), proposals: Object.fromEntries(Object.entries(c.proposals).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }])) } : undefined;
  const meter = c ? await contextFor(c.id, actor, picked || env().ENGINE_MODEL_CHAT).catch(() => null) : undefined;
  return { models: ownPays ? undefined : { choices: await pickerChoices(), picked, best: bestSwitch(actor.settings.bestQuality) }, cost: { turn: q.credits, doc: q.doc, cut: q.cut, balance: q.balance }, ...(thread && { thread, meter }) };
}
/** Another version of a message, from its ‹ › (design/31 G9, branching). */
export async function switchBranchAction(threadId: string, branchId: string): Promise<Outcome> { return switchBranch({ threadId: String(threadId), branchId: String(branchId) }); }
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
/** A template used (design/32): cut from the template fitted to the member's answers (no model, the same answers the same plan), opened as a
 *  project, and its conversation opened with what the answers changed. `place` and `budget` are the two answers every template asks. */
/** A template the Studio offered in a conversation, as the Templates window draws it, so its card opens the same questions (design/32).
 *  Read only: what the member's company may start from, in its currency and under its plan's cap. */
export async function templateCardAction(label: string): Promise<TemplateCard | null> {
  const actor = await viewer();
  if (!actor?.companyId) return null;
  return (await templateCards(actor.settings?.currency ?? "GBP", actor.companyId)).find((t) => t.label === String(label)) ?? null;
}

export async function startTemplateAction(a: { title: string; label: string; as: string; answers?: Record<string, string | string[]>; place?: string; budget?: number; budgetCurrency?: string; threadId?: string | null }): Promise<Outcome> {
  const actor = await viewer();
  if (actor?.companyId && String(a.as) !== actor.companyId) return { ok: false, refused: true, says: "You switched company since this page was drawn. Reload it to start this as the company you act for now.", code: "company-changed" };
  const { decompose, deletePlan } = await import("@/modules/studio/acts/plan");
  const { fromPlan } = await import("@/modules/projects/acts/project");
  const place = typeof a.place === "string" ? a.place.replace(/[\r\n]+/g, " ").trim().slice(0, 80) : "";
  const budget = typeof a.budget === "number" && Number.isFinite(a.budget) && a.budget > 0 ? Math.round(a.budget) : undefined;
  // always answers, none meaning the template as written: the cut is the template whatever the objective says (design/32)
  const answers = a.answers && typeof a.answers === "object" ? a.answers : {};
  // the title as its own first sentence, so the project is named by it alone (core/text headline); where it is on the next line
  const objective = `${String(a.title).trim().replace(/[.\s]+$/, "").slice(0, 300)}.${place ? `\nBased in ${place}.` : ""}`;
  const typed = actor && typeof a.threadId === "string" ? (await memberSaid(a.threadId, actor)).reverse().join("\n").slice(-4000) : ""; // the owner's acts the member typed in the conversation the card came from (QA 16 Dec S-3)
  const budgetCurrency = budget && typeof a.budgetCurrency === "string" && /^(GBP|EUR|USD|INR)$/.test(a.budgetCurrency) ? a.budgetCurrency : undefined; // the currency the founder said it in (QA 16 Dec 1)
  const cut = await decompose({ objective, template: String(a.label).slice(0, 120), ...(budget ? { budget } : {}), ...(budgetCurrency && { budgetCurrency }), __answers: answers, ...(typed && { __opened: typed }) });
  if (!cut.ok) return cut;
  const planId = (cut.shows as { planId?: string } | undefined)?.planId;
  if (!planId) return cut;
  const project = await fromPlan({ planId });
  if (!project.ok) { await deletePlan({ planId }); return project; } // no project, no stray draft plan left behind (review 2026-11-27)
  // the project's conversation opens on what the template made of the answers, so the first thing read in the Studio is the plan (design/32)
  try {
    const projectId = (project.shows as { id?: string } | undefined)?.id;
    const said = projectId && actor?.companyId ? await templateSummary(planId, actor.companyId) : null;
    const opened = projectId && said ? await openProject({ projectId, fresh: true }) : null;
    const threadId = opened?.ok ? (opened.shows as { threadId: string }).threadId : null;
    if (threadId && said) await keepAnswer(threadId, { body: said, parts: [{ type: "text", text: said }], sources: [], engineCallId: null, credits: 0 });
  } catch (e) { log.error({ err: String(e), planId }, "template summary not kept"); }
  return project;
}

// What the Studio remembers (design/31 G5), from Settings → Privacy
export async function forgetMemoryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); const id = d.get("id"); return forgetMemory(d.get("all") === "1" ? { all: true } : { id: typeof id === "string" ? id : undefined }); }
export async function setMemoryAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setMemory({ on: d.get("on") === "on" }); }

export async function setStyleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setStyle({ style: d.get("operator") === "on" ? "operator" : "plain" }); }

/** Undo one of Pantara AI's actions from its log on the project page (Checklist Part 5 item 62). */
export async function undoAiActionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return undoAiAction({ actionId: String(d.get("actionId") ?? "") });
}
