// What an assistant turn is made of in the Studio's conversation (design/29 §The screen), and keeping it. A turn is parts in the order
// they happened: words, each tool read as one line of the working, a proposal (its card; its state is read live from agent_proposals),
// a draft done, and the next steps. Core writes the turn in its own tx, after the model has finished and outside any act's transaction.
import { sql } from "kysely";
import { tx } from "../db/client";
import { uuidv7 } from "../ids";
import type { Source } from "../ports/engine";

export type Part =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; line: string; rows: number; sources: Source[] }
  | { type: "proposal"; id: string; act: string; tier: "commit" | "money"; title: string; lines: string[] }
  | { type: "did"; act: string; says: string; ok: boolean; href?: string; /** the card it answers, which shows it already */ proposalId?: string }
  | { type: "chips"; items: string[] };

export async function keepAnswer(threadId: string, a: { body: string; parts: Part[]; sources: Source[]; engineCallId: string | null; credits: number }) {
  await tx(async (t) => {
    await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "assistant", body: a.body, parts: JSON.stringify(a.parts), sources: JSON.stringify(a.sources), engine_call_id: a.engineCallId, credits: a.credits }).execute();
  });
}

/** After a Confirm: the outcome as a turn, so the conversation (and the model, next turn) knows what was done; a plan made is linked. */
export async function keepConfirmed(threadId: string, act: string, out: { ok: boolean; says: string; href?: string; shows?: unknown }, proposalId?: string) {
  const planId = out.ok ? (out.shows as { planId?: string } | undefined)?.planId : undefined;
  await tx(async (t) => {
    await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "assistant", body: `${out.ok ? "Done" : "Not done"}: ${out.says}`, parts: JSON.stringify([{ type: "did", act, says: out.says, ok: out.ok, ...(out.href ? { href: out.href } : {}), ...(proposalId ? { proposalId } : {}) }] satisfies Part[]), sources: "[]", credits: 0 }).execute();
    if (planId) await t.updateTable("assistant_threads").set({ plan_ids: sql`array_append(array_remove(plan_ids, ${planId}::uuid), ${planId}::uuid)` }).where("id", "=", threadId).execute();
  });
}

/** Next steps onto the conversation's newest answer, after a Confirm moved things (a cut made the plan, a post sent it out): worked out by
 *  the agent module from what changed, written here. Replaces any the turn had. */
export async function appendChips(threadId: string, items: string[]) {
  await tx(async (t) => {
    const last = await t.selectFrom("assistant_turns").select(["id", "parts"]).where("thread_id", "=", threadId).where("role", "=", "assistant").orderBy("created_at", "desc").orderBy("id", "desc").limit(1).forUpdate().executeTakeFirst();
    if (!last) return;
    const parts: Part[] = ((last.parts as Part[] | null) ?? []).filter((p) => p.type !== "chips");
    if (items.length) parts.push({ type: "chips", items });
    await t.updateTable("assistant_turns").set({ parts: JSON.stringify(parts) }).where("id", "=", last.id).execute();
  });
}
