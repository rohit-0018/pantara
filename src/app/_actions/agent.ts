"use server";
// The member's press on one of the agent's cards (design/29 §A proposal): Confirm runs the act as drawn; Not now closes the card.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { within } from "@/core/rate";
import { confirmProposal, declineProposal } from "@/core/agent/proposals";
import { actOf } from "@/modules/agent/catalogue";
import { cardsAfter } from "@/modules/agent/cards";
import { openProject, openJob } from "@/modules/agent/acts/open";
import { proposalThread, memberSaid } from "@/modules/agent/queries";
import { nextSteps } from "@/modules/agent/next";
import { appendChips } from "@/core/agent/turns";
import { log } from "@/core/log";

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
  const done = await confirmProposal(str(d, "proposalId"), actor, actOf, (act, input, o) => cardsAfter(act, input, o.ok ? o.shows : undefined, actor));
  // what to do next, from what the press changed: the plan it made or sent, on the conversation's newest answer (next.ts)
  const t = await proposalThread(str(d, "proposalId"), actor);
  // the act has run: chips that fail to load are logged, never turned into a failed Confirm
  if (t) await (async () => appendChips(t.id, await nextSteps(actor, { planId: (t.plan_ids as string[]).at(-1) ?? null, asked: await memberSaid(t.id, actor) })))().catch((e) => log.error({ err: String(e) }, "chips after a confirm failed"));
  return done;
}

export async function declineProposalAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const { actor, out } = await who();
  if (!actor) return out!;
  return (await declineProposal(str(d, "proposalId"), actor)) ? { ok: true, says: "Not now. Nothing was done." } : { ok: false, refused: true, says: "This card was already decided.", code: "proposal-decided" };
}

export async function openProjectAction(projectId: string): Promise<Outcome> { return openProject({ projectId }); }
export async function openJobAction(jobId: string): Promise<Outcome> { return openJob({ jobId }); }
