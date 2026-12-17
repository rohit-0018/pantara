// What an assistant turn is made of in the Studio's conversation (design/29 §The screen), and keeping it. A turn is parts in the order
// they happened: words, each tool read as one line of the working, a proposal (its card; its state is read live from agent_proposals),
// a draft done, and the next steps. Core writes the turn in its own tx, after the model has finished and outside any act's transaction.
import { sql } from "kysely";
import { tx } from "../db/client";
import { uuidv7 } from "../ids";
import type { Source, CutBasis, CutReason, BriefItem } from "../ports/engine";

/** One of the asking company's ongoing jobs, as the chat draws it (design/29 §Job cards). Money is minor units as text. */
export type JobCard = {
  id: string; code: string; title: string; href: string; state: string; stateWord: string; side: "posted" | "working"; field: string;
  price: string; currency: string; deadline: string | null; posted: string; project: { code: string; title: string } | null;
  other: string | null; about: string; checks: number; held: string | null; next: string | null;
};

/** What a plan rests on, as stored: the cut's basis, the questions and answers it points at, and the budget when one was given (QA 2026-11-14). */
export type PlanBasis = CutBasis & { brief: BriefItem[]; budget?: { amount: number; currency: string; totalMinor: string } };

/** One row of a plan, as the thread draws it in the plan brick's look; price is minor units as text. */
export type PlanCard = {
  planId: string; seq: number; title: string; price: string | null; currency: string; fieldId: string; fieldName: string; /** only a company with this confirmed licence may take its job */ licence?: string | null; hue: { solid: string; room: string; deep: string };
  typeName: string | null; typeCode: string | null; scope: string | null; criteria: string[]; /** how success is measured, the owner's own or Pantara AI's suggestion (Checklist 54) */ measures?: string[]; /** what its worker will need access to, suggested from its words (Checklist 52.3) */ access?: string[]; phase: string | null; postedJobId: string | null;
  after: { seq: number; title: string }[]; unlocks: { seq: number; title: string }[];
  /** a test of demand the rows after it wait on, and its recorded result (client feedback 2026-11-29) */ gate?: { measure: string; pass: string; result?: "passed" | "failed" | null };
  /** about how long it takes: settled work's median where there is one, else the phase's default (client 2026-11-04); absent on older cards */
  weeks?: number; weeksFrom?: "settled" | "default" | "member";
  /** who does it and why, in one plain sentence (Checklist 29, studio/doer) */ doer?: { who: "ai" | "market" | "professional" | "owner" | "investors"; label: string; why: string };
  /** where it is offered when posted, as the owner set it (Checklist 51); absent, the company's switches decide */ route?: { pick?: "team" | "known" | "chosen" | "market" | null; companyId?: string | null; movesOn?: boolean } | null;
  /** Pantara AI can produce this row; by: who does it (client call 2026-11-07) */
  ai?: { can: boolean; /** full: Pantara AI makes the row (the switch); preview: a clickable preview beside the market build, no switch (2026-11-08) */ mode?: "full" | "preview"; what: string | null; by: "market" | "ai"; aiHours: number | null; marketWeeks: number | null; work: { id: string; state: "running" | "done" | "failed"; href: string } | null; /** the credits: this row's own quote when quoted, else the plan's price per piece */ credits?: number; quoted?: boolean };
  capital?: { kind: "equity" | "raise"; locked: boolean; why: string | null };
  /** good to have, not needed for the goal (call 2026-11-26, 07:02) */ optional?: boolean;
  /** typical price from settled work (p50), n = settled jobs behind it */
  suggested?: { price: string; currency: string; n: number } | null;
  /** where `price` came from: settled work, an estimate (always labelled so), or the member; source is a url or "settled work, N jobs" (2026-11-08) */
  priceFrom?: "settled" | "estimate" | "member"; priceSource?: string | null;
  /** a capital row's raise target (its price stays empty); null: no amount yet */ raise?: { minor: string; currency: string } | null;
  /** why this job is in the plan (QA 2026-11-14) */ from?: CutReason[];
  /** past the plan's jobs a project: shown, not posted or made until an upgrade (client checklist 2026-12-14) */ locked?: boolean;
  /** the owner's own job (Checklist 23): never posted; what to have ready and where it is done, and whether they marked it done */
  yours?: { done: boolean; ready: string[]; links: { label: string; href: string }[] };
};

export type BoardSection = "summary" | "phases" | "unpriced" | "bricks";
/** A chart drawn in the thread from stored rows (design/29 §Charts): money as minor units in strings, never a figure the model wrote. */
export type ChartData =
  | { kind: "plan_cost"; planId: string; title: string; currency: string; total: string; bars: { seq: number; title: string; value: string | null; fieldName: string; phase: string | null }[]; /** rows priced in another currency, left off this axis */ otherCurrency: number[] }
  | { kind: "prices"; title: string; currency: string; rows: { fieldId: string; fieldName: string; n: number; p25: string | null; p50: string | null; p75: string | null; mine: boolean }[]; /** the plan row's own price, marked on its field */ marker?: { label: string; value: string; fieldId: string } }
  /** One series of labelled bars from a read tool's own rows (the assistant's money, score, deliveries, suppliers, open jobs): money in
   *  minor units as text, or a count, or points out of a row's `max`. Drawn by the same component in the Ask panel, the conversation page
   *  and the Studio. */
  | { kind: "bars"; title: string; unit: "money" | "count" | "points"; currency?: string; rows: { label: string; value: string; max?: string; href?: string; note?: string }[]; /** said under the chart: what was left off */ foot?: string };
/** A plan's board as the canvas and the thread both draw it. */
/** One currency's money (studio/money.ts): the work, Pantara's fee on each job, what is paid, in minor units, and how many jobs. */
export type CostReading = { currency: string; jobs: string; fee: string; pay: string; n: number };
/** A plan's money, the one sum every screen reads (Checklist 28): every job paid in money (posted at its job's price now), those still to post, what has no price, and Pantara AI's rows paid in credits. */
/** A plan's start-up money (Checklist 28, studio/startup.ts): every amount in minor units as a string, so it crosses to the client. */
export type StartFigure = { value: string; by: "founder" | "source" | "assumed"; source?: string | null };
export type StartUpData = {
  currency: string; item: string | null;
  /** the figures as kept, by key; a key not here was not given */ figures: Partial<Record<"price" | "unitCost" | "firstSales" | "settledSales" | "rampMonths" | "rent" | "deposit" | "stock" | "otherMonthly", StartFigure>>;
  /** the jobs paid in money with Pantara's fee on each: the plan's one total (studio/money) */ work: string;
  deposit: string; stock: string; /** what the months before it breaks even lose, to be held as cash */ runway: string; runwayMonths: number;
  /** work + deposit + stock + runway */ total: string;
  /** what one item earns, its price less its cost, and in percent */ margin: string | null; marginPct: number | null;
  /** profit a month once the sales have settled */ settledProfit: string | null;
  /** the month after opening the whole cost to start is earned back; null when it is not, or not known */ paybackMonth: number | null;
  /** why it never pays back, in words */ never: string | null;
  /** what is needed for the figures that are missing */ missing: string[];
  /** how many months after opening a business like this usually takes to pay for itself, and its source; none when not known (Checklist 30) */
  usual?: { low: number; high: number; source?: string | null } | null;
  /** the plan's own payback against the usual: sooner, within or later; said beside it, never as if they agreed */ against?: "sooner" | "within" | "later" | null;
  /** how sure the figures are: firm, fair or rough, and why in words */ sure?: { level: "firm" | "fair" | "rough"; said: string } | null;
};
export type PlanMoneyData = { all: CostReading[]; toPost: CostReading[]; unpriced: { all: number; toPost: number }; aiRows: number };

export type BoardData = {
  /** why some jobs are locked and what opens them, when any are (studio/locks.ts) */ locks?: string | null;
  planId: string; objective: string; state: string; at: string; total: number; posted: number; ready: number; /** what the plan's jobs are paid, Pantara's fee in it, per currency (studio/money paySays) */ cost: string; /** the same split: work + Pantara's fee */ costSplit?: string; /** the plan's money, which every total reads (Checklist 28) */ money?: PlanMoneyData; /** its start-up money: cost to start, profit per item, payback (Checklist 28) */ start?: StartUpData; weeks: number | null; /** the weeks are the bricks' rough defaults, not settled work */ roughWeeks?: boolean;
  /** the weeks with every row on the market, set when Pantara AI's rows shorten the plan */ marketWeeks?: number; /** what Pantara AI's rows cost in credits; never in `cost` (client call 2026-11-21) */ credits?: number; /** how many rows Pantara AI makes, said even when their credits are not known */ aiRows?: number;
  unpriced: number[]; phases: { phase: string; n: number }[]; bricks: PlanCard[]; /** the fields a row can move to */ fields?: { id: string; name: string; solid?: string }[];
  /** what the plan rests on; a plan cut before 2026-11-14 has only why and assumed */ basis?: PlanBasis; /** the written-up trade it was cut from */ trade?: string;
  /** a model cut: why this many jobs, and what it assumed (client call 2026-11-04) */ why?: string; assumed?: string;
  /** company has Insights; insights are built from stored rows only (client call 2026-11-07) */
  /** the member's budget against the work's total in its currency, capital rows aside (2026-11-08) */ budget?: { minor: string; currency: string; over: boolean; totalMinor: string; /** work rows still without a price: the total is "so far" */ unpriced: number; /** the currency the work is priced in when not the budget's: not compared */ apart?: string } | null;
  premium?: boolean; insights?: { label: string; detail: string; href: string | null; kind: "price" | "market" | "wire" | "time" | "order" }[];
};

export type ProposalChange = { label: string; before: string; after: string };

export type Part =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; line: string; rows: number; sources: Source[]; jobs?: JobCard[]; plan?: PlanCard[] }
  | { type: "proposal"; id: string; /** a post card's plan (QA 2026-12-10 #2) */ planId?: string; act: string; tier: "commit" | "money"; title: string; lines: string[]; /** a new logo's number of directions, picked on the card (call 2026-11-26, 17:39) */ versions?: { quoteId: string; n: number }; /** a break-down drawn right after the member answered its questions: their answers are the yes (user 2026-11-26); a project their message asked for too (owner 2026-12-03) */ auto?: true; /** the rows a post would send, drawn as bricks */ bricks?: PlanCard[]; /** a job edit: the job and each field before and after, read by the server */ changes?: ProposalChange[]; job?: JobCard; yes?: string; no?: string }
  | { type: "did"; act: string; says: string; ok: boolean; href?: string; /** the card it answers, which shows it already */ proposalId?: string; /** a proposal that puts an unposted plan edit back (Confirm runs it) */ undo?: string }
  | { type: "board"; sections: BoardSection[]; board: BoardData; /** the one-line strip after a change */ compact?: boolean }
  | { type: "chart"; chart: ChartData }
  | { type: "next"; planId: string; title: string; why: string; /** `say`: sent as the member's message; `open`: the job on the board */ go: { label: string; say?: string; open?: number } }
  | { type: "chips"; items: string[] }
  | { type: "replies"; items: string[]; /** the question they answer, drawn as the ask panel */ q?: string }
  | { type: "ask"; questions: { q: string; options: string[]; /** several answers may be picked */ multi?: boolean }[]; skip: string }
  /** what a search found, as cards: each its own page, its picture (Pantara's signed link), facts and why it fits; the best marked (design/34 cycle 7) */
  | { type: "results"; title: string; items: { name: string; url: string; host: string; image: string | null; facts: { label: string; value: string }[]; note: string | null }[]; best: number | null }
  /** a template the Studio offered in the conversation: its card opens the template's own questions, as the Templates window does (design/32) */
  | { type: "template"; label: string; title: string; jobs: number; questions: number }
  /** Pantara AI making a piece, followed live in the conversation and shown there when done (client call 2026-11-24, 52:00, 01:40:28) */
  /** a different business asked for in a project's conversation: a button that starts it as its own project, with the member's own words (call 2026-12-07) */
  | { type: "elsewhere"; ask: string }
  | { type: "work"; workId: string; /** the member asked to see it: the chat opens it beside the conversation (owner 2026-12-05) */ open?: true }
  /** a picture the Studio's code drew, or a file it wrote, kept as the person's own studio_output (design/31 G1) */
  | { type: "image"; fileId: string; name: string }
  | { type: "file"; fileId: string; name: string; mime: string; bytes: number }
  /** a command the code workspace ran and what it printed (design/31 G11); exitCode null for one left running */
  | { type: "terminal"; cmd: string; out: string; exitCode: number | null }
  /** the workspace's running app, at its public preview link while the workspace is awake */
  | { type: "preview"; url: string; port: number }
  /** a mail gmail_send drafted from the person's Gmail: sent only by their press on its card; `unasked`: addresses they never typed */
  /** a message drafted for one of the member's chats in a connected app (Telegram first): sent only by the member's press on the card */
  /** a connected app the member chose to be asked about before it is read: Allow in this chat, or always (connectors.allowRead) */
  | { type: "allow"; id: string; app: "gmail" | "telegram" | "x" | "whatsapp"; /** read back on load */ allowed?: boolean }
  | { type: "chat"; id: string; app: "telegram" | "x" | "whatsapp"; chatId: string; to: string; text: string; /** X: the member never named this person */ unasked?: true; /** read back on load, never stored */ sent?: boolean }
  /** a post drafted for the member's own X, a reply when `replyTo` is given: posted only by the member's press on the card (client 2026-12-13) */
  | { type: "post"; id: string; app: "x"; text: string; replyTo?: { id: string; who: string; text: string }; /** read back on load, never stored */ sent?: boolean }
  | { type: "mail"; id: string; from: string; to: string[]; subject: string; body: string; unasked: string[]; /** saved Drive files the body links */ drive?: { id: string; name: string; link: string; as?: string }[]; /** read back on load, never stored */ sent?: boolean };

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

/** After "Not now": said as a turn, with where the conversation can go instead, so it never just stops there (Jamie, client call
 *  2026-11-24, 01:32:25). The model reads it next turn, as it reads a Confirm's outcome. */
export async function keepDeclined(threadId: string, act: string, proposalId: string, next: string[]) {
  const parts: Part[] = [{ type: "did", act, says: "Not now. Nothing was done.", ok: true, proposalId }, ...(next.length ? [{ type: "chips" as const, items: next }] : [])];
  await tx(async (t) => {
    await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: threadId, role: "assistant", body: `Not now: the member set this card aside (${act}). Nothing was done.`, parts: JSON.stringify(parts), sources: "[]", engine_call_id: null, credits: 0 }).execute();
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

/** A plan a draft tool made at once belongs to the conversation that asked for it, as a confirmed one does in keepConfirmed. */
export async function attachPlan(threadId: string, planId: string) {
  await tx(async (t) => { await t.updateTable("assistant_threads").set({ plan_ids: sql`array_append(array_remove(plan_ids, ${planId}::uuid), ${planId}::uuid)` }).where("id", "=", threadId).execute(); });
}
