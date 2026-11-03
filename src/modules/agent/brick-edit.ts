// A price, title or checks typed on a brick, or a brick moved (design/29 §Inline edit): the plan's own editRows act at the `at` the brick was drawn with, no model and no credits.
import type { Outcome } from "@/core/act";
import type { Actor } from "@/core/session";
import type { BoardData } from "@/core/agent/turns";
import { keepAnswer } from "@/core/agent/turns";
import { editRows } from "@/modules/studio/acts/plan";
import { planById } from "@/modules/studio/queries";
import { boardFor, partsAfter, undoFor } from "./cards";
import { ownsThread } from "./queries";

export type BrickEdit = { planId: string; at: string; seq: number; field: "price" | "title" | "criteria" | "order"; /** criteria: one check a line; order: every seq first to last, joined by commas (`seq` is the one moved) */ value: string; threadId: string };
export type BrickSaved = Outcome & { undo?: string; board?: BoardData };

export async function editBrick(actor: Actor, a: BrickEdit): Promise<BrickSaved> {
  if (!actor.companyId || !(await ownsThread(a.threadId, actor))) return { ok: false, refused: true, says: "Open the plan from your conversation to edit it.", code: "not-found" };
  const checks = a.field === "criteria" ? a.value.split("\n").map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean) : [];
  if (a.field === "criteria" && !checks.length) return { ok: false, refused: true, says: "Keep at least one check: what done means is how the job is judged.", code: "input" };
  const order = a.field === "order" ? a.value.split(",").map((x) => Number(x.trim())) : [];
  if (a.field === "order" && (!order.length || order.length > 60 || !order.every((n) => Number.isInteger(n) && n >= 1 && n <= 60))) return { ok: false, refused: true, says: "That order could not be read; move the brick again.", code: "input" };
  const set = a.field === "title" ? { title: a.value } : a.field === "criteria" ? { criteria: checks } : { price: a.value.trim() || null };
  const input = a.field === "order" ? { planId: a.planId, at: a.at, set: [], add: [], drop: [], order } : { planId: a.planId, at: a.at, set: [{ seq: a.seq, ...set }], add: [], drop: [] };
  const out = await editRows(input, { actor });
  if (!out.ok) return out;
  const [undo, cards, p] = await Promise.all([undoFor(input, out.shows, actor, a.threadId).catch(() => null), partsAfter("studio.editRows", input, out.shows, actor), planById(a.planId, actor.companyId)]);
  await keepAnswer(a.threadId, { body: `Done: ${out.says}`, parts: [{ type: "did", act: "studio_editRows", says: out.says, ok: true, ...(out.href ? { href: out.href } : {}), ...(undo ? { undo } : {}) }, ...cards], sources: [], engineCallId: null, credits: 0 });
  return { ok: true, says: out.says, ...(undo ? { undo } : {}), ...(p ? { board: await boardFor(p) } : {}) };
}
