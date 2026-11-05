// What an assistant turn is made of in the Studio's conversation (design/29 §The screen), and keeping it. A turn is parts in the order
// they happened: words, each tool read as one line of the working, a proposal (its card; its state is read live from agent_proposals),
// a draft done, and the next steps. Core writes the turn in its own tx, after the model has finished and outside any act's transaction.
import { sql } from "kysely";
import { tx } from "../db/client";
import { uuidv7 } from "../ids";
import type { Source } from "../ports/engine";

/** One of the asking company's ongoing jobs, as the chat draws it (design/29 §Job cards). Money is minor units as text. */
export type JobCard = {
  id: string; code: string; title: string; href: string; state: string; stateWord: string; side: "posted" | "working"; field: string;
  price: string; currency: string; deadline: string | null; posted: string; project: { code: string; title: string } | null;
  other: string | null; about: string; checks: number; held: string | null; next: string | null;
};

/** One row of a plan, as the thread draws it in the plan brick's look; price is minor units as text. */
export type PlanCard = {
  planId: string; seq: number; title: string; price: string | null; currency: string; fieldId: string; fieldName: string; hue: { solid: string; room: string; deep: string };
  typeName: string | null; typeCode: string | null; scope: string | null; criteria: string[]; phase: string | null; postedJobId: string | null;
  after: { seq: number; title: string }[]; unlocks: { seq: number; title: string }[];
  /** about how long it takes: settled work's median where there is one, else the phase's default (client 2026-11-04); absent on older cards */
  weeks?: number; weeksFrom?: "settled" | "default" | "member";
};

export type BoardSection = "summary" | "phases" | "unpriced" | "bricks";
/** A chart drawn in the thread from stored rows (design/29 §Charts): money as minor units in strings, never a figure the model wrote. */
export type ChartData =
  | { kind: "plan_cost"; planId: string; title: string; currency: string; total: string; bars: { seq: number; title: string; value: string | null; fieldName: string; phase: string | null }[]; /** rows priced in another currency, left off this axis */ otherCurrency: number[] }
  | { kind: "prices"; title: string; currency: string; rows: { fieldId: string; fieldName: string; n: number; p25: string | null; p50: string | null; p75: string | null; mine: boolean }[]; /** the plan row's own price, marked on its field */ marker?: { label: string; value: string; fieldId: string } };
/** A plan's board as the canvas and the thread both draw it. */
export type BoardData = {
  planId: string; objective: string; state: string; at: string; total: number; posted: number; ready: number; cost: string; weeks: number | null; /** the weeks are the bricks' rough defaults, not settled work */ roughWeeks?: boolean;
  unpriced: number[]; phases: { phase: string; n: number }[]; bricks: PlanCard[]; /** the fields a row can move to */ fields?: { id: string; name: string; solid?: string }[];
  /** a model cut: why this many jobs, and what it assumed (client call 2026-11-04) */ why?: string; assumed?: string;
};

export type ProposalChange = { label: string; before: string; after: string };

export type Part =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; line: string; rows: number; sources: Source[]; jobs?: JobCard[]; plan?: PlanCard[] }
  | { type: "proposal"; id: string; act: string; tier: "commit" | "money"; title: string; lines: string[]; /** the rows a post would send, drawn as bricks */ bricks?: PlanCard[]; /** a job edit: the job and each field before and after, read by the server */ changes?: ProposalChange[]; job?: JobCard; yes?: string; no?: string }
  | { type: "did"; act: string; says: string; ok: boolean; href?: string; /** the card it answers, which shows it already */ proposalId?: string; /** a proposal that puts an unposted plan edit back (Confirm runs it) */ undo?: string }
  | { type: "board"; sections: BoardSection[]; board: BoardData; /** the one-line strip after a change */ compact?: boolean }
  | { type: "chart"; chart: ChartData }
  | { type: "next"; planId: string; title: string; why: string; /** `say`: sent as the member's message; `open`: the job on the board */ go: { label: string; say?: string; open?: number } }
  | { type: "chips"; items: string[] }
  | { type: "replies"; items: string[] }
  | { type: "ask"; questions: { q: string; options: string[]; /** several answers may be picked */ multi?: boolean }[]; skip: string };

export async function keepAnswer(threadId: string, a: { body: string; parts: Part[]; sources: Source[]; engineCallId: string | null; credits: number }) {
  await tx(async (t) => {
    await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "assistant", body: a.body, parts: JSON.stringify(a.parts), sources: JSON.stringify(a.sources), engine_call_id: a.engineCallId, credits: a.credits }).execute();
  });
}

/** After a Confirm: the outcome as a turn, so the conversation (and the model, next turn) knows what was done; a plan made is linked. */
export async function keepConfirmed(threadId: string, act: string, out: { ok: boolean; says: string; href?: string; shows?: unknown }, proposalId?: string, extra: Part[] = []) {
  const planId = out.ok ? (out.shows as { planId?: string } | undefined)?.planId : undefined;
  await tx(async (t) => {
    await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "assistant", body: `${out.ok ? "Done" : "Not done"}: ${out.says}`, parts: JSON.stringify([{ type: "did", act, says: out.says, ok: out.ok, ...(out.href ? { href: out.href } : {}), ...(proposalId ? { proposalId } : {}) }, ...extra] satisfies Part[]), sources: "[]", credits: 0 }).execute();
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
