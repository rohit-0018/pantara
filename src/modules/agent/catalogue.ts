// The agent's tools (design/29 §The tool layer): the assistant's read tools, and acts, each with what it does in a line and the card a
// proposal draws. A tool's schema is its act's own zod input, so the model fills exactly what the form would; the company is the actor's,
// never chosen. Every call above read carries the member's words that asked for it, checked before anything runs or is proposed.
import { zodToJsonSchema } from "zod-to-json-schema";
import type { Act, Outcome } from "@/core/act";
import type { Actor } from "@/core/session";
import { fmt, toDecimalString } from "@/core/money";
import { propose, intentHeard, type Proposal } from "@/core/agent/proposals";
import { TOOLS as READS, type Tool as ReadTool, type ToolResult } from "@/modules/assistant/tools";
import { decompose, editRows, tailorPlan, postPlan, deletePlan } from "@/modules/studio/acts/plan";
import { saveDraft, post as postJob, edit as editJob, withdraw as withdrawJob } from "@/modules/jobs/acts/post";
import { invite as inviteToJob } from "@/modules/jobs/acts/accept";
import { planById } from "@/modules/studio/queries";
import { db } from "@/core/db/client";
import { creditPrice } from "@/core/ports/engine";
import { tierOf, isNever, type Tier } from "./tiers";

export type Card = { title: string; lines: string[] };
export type ActTool = { name: string; act: Act<unknown, unknown>; tier: Tier; says: string; card: (input: Record<string, unknown>) => Card | Promise<Card> };
export type Spec = { name: string; description: string; input_schema: Record<string, unknown> };

/** What a metered act costs, said on its card before it is spent. */
const priceOf = (kind: string) => creditPrice(db(), kind);
const money = (minor: unknown, cur: unknown) => { try { return fmt(BigInt(String(minor)), String(cur ?? "GBP")); } catch { return "no price"; } };
const list = (xs: unknown) => (Array.isArray(xs) ? xs : []).map((c) => typeof c === "string" ? c : (c as { text?: string })?.text ?? "").filter(Boolean);

function defineTool<I>(act: Act<I, unknown>, says: string, card: (input: Record<string, unknown>) => Card | Promise<Card>): ActTool {
  const t = tierOf(act.actName);
  if (!t || isNever(t)) throw new Error(`${act.actName} is not a tool (tiers.ts)`);
  return { name: act.actName.replace(".", "_"), act: act as Act<unknown, unknown>, tier: t, says, card };
}

/** Grows module by module (design/29 phase 3); tiers.ts already says what each act may be. */
export const ACT_TOOLS: ActTool[] = [
  defineTool(decompose, "Cut an objective into priced jobs, in the order they have to happen, as a plan the member edits. Costs the Studio's credits; never posts.",
    async (i) => { const n = await priceOf("decompose"); return { title: "Break this into jobs", lines: [`"${String(i.objective ?? "")}"`, `Costs ${n} credit${n === 1 ? "" : "s"}; a cut that cannot be done honestly is refused and costs nothing.`] }; }),
  defineTool(editRows, "Change a plan by sending only what changes: `set` changes rows by seq (any of price, currency, title, fieldId, criteria, scope, phase, dependsOn), `add` adds rows (numbered on from the highest), `drop` takes rows out. Prices as the member says them: 100 is 100.00, null clears it. Pass the `at` studio_plan returned; after a save, use the `at` it returns. Posted rows are left as they are. The plan stays the company's own until posted.",
    (i) => ({ title: "Change the plan", lines: [`${(i.set as unknown[] | undefined)?.length ?? 0} changed, ${(i.add as unknown[] | undefined)?.length ?? 0} added, ${(i.drop as unknown[] | undefined)?.length ?? 0} taken out`] })),
  defineTool(tailorPlan, "Answer a plan's questions (by question id), which drops or adds rows of the template it was cut from.",
    (i) => ({ title: "Tailor the plan", lines: Object.entries((i.answers as Record<string, string>) ?? {}).map(([k, v]) => `${k}: ${v}`) })),
  defineTool(postPlan, "Post a plan's rows to the market as one project; `seqs` posts only those rows. Companies can then apply.",
    (i) => ({ title: "Post the plan as a project", lines: [i.seqs ? `Rows ${(i.seqs as number[]).join(", ")}` : "Every row not yet posted", i.title ? `Called "${String(i.title)}"` : "", i.visibility === "members" ? "Seen by members only" : "On the public market"].filter(Boolean) })),
  defineTool(deletePlan, "Delete a plan that is not posted.", () => ({ title: "Delete the plan", lines: ["The plan and its rows go; nothing posted is touched. This cannot be undone."] })),
  defineTool(saveDraft, "Save a job as a draft (title, description, fieldId, criteria, price) the member finishes on the posting form. Never posts.",
    (i) => ({ title: "Save a job draft", lines: [String((i.body as Record<string, unknown>)?.title ?? "")] })),
  defineTool(postJob, "Post one job to the market. Price in minor units (pence, cents); at least one done criterion.",
    (i) => ({ title: `Post "${String(i.title ?? "")}"`, lines: [`${money(i.price, i.currency)} · field ${String(i.fieldId ?? "")}`, ...list(i.criteria).map((c) => `Done when: ${c}`), i.visibility === "members" ? "Seen by members only" : "On the public market"] })),
  defineTool(editJob, "Change an open job the company posted.",
    (i) => ({ title: "Change the job", lines: Object.entries(i).filter(([k]) => k !== "jobId").map(([k, v]) => `${k}: ${k === "price" ? money(v, i.currency) : Array.isArray(v) ? list(v).join("; ") : String(v)}`) })),
  defineTool(inviteToJob, "Invite one company to apply to an open job the company posted.", () => ({ title: "Invite a company to this job", lines: ["They are told and can apply."] })),
  defineTool(withdrawJob, "Take an open job off the market, with the reason, which is recorded.", (i) => ({ title: "Take the job down", lines: [`Why: ${String(i.reason ?? "")}`, "Applications close. This cannot be undone."] })),
];

/** A plan of this company's, as the canvas shows it, so the model changes what is there and not what it remembers. */
const PLAN_READ: ReadTool = {
  name: "studio_plan", description: "One of this company's plans by id: its state, `at`, and rows (seq, title, fieldId, typeCode, price as written e.g. 1200.00, currency, criteria, scope, dependsOn, postedJobId). Read it before studio_editRows and pass its `at`.",
  input_schema: { type: "object", properties: { planId: { type: "string" } }, required: ["planId"] },
  async run(i, actor) {
    const id = String(i.planId ?? "");
    const p = /^[0-9a-f-]{36}$/.test(id) ? await planById(id, actor.companyId!) : null;
    if (!p) return { rows: 0, thin: true, sources: [], text: "No plan of yours by that id." };
    const rows = p.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode ?? null, price: r.price === null ? null : toDecimalString(r.price), currency: r.currency, criteria: r.criteria, scope: r.scope ?? null, dependsOn: r.dependsOn, postedJobId: r.postedJobId ?? null }));
    return { rows: rows.length, thin: false, sources: [{ table: "studio_plans", id: p.id, label: p.objective.slice(0, 60), href: `/studio/${p.id}` }], text: JSON.stringify({ planId: p.id, state: p.state, at: new Date(p.updated_at).toISOString(), objective: p.objective, rows }) };
  },
};
const READ_TOOLS: ReadTool[] = [...READS.filter((t) => t.name !== "cut_objective"), PLAN_READ]; // a cut is studio_decompose now: a proposal with its credits on it
const byName = new Map(ACT_TOOLS.map((t) => [t.name, t]));
const DRAFT_READS = new Set(["draft_job"]); // a read tool that saves a draft: it runs at once, and needs the member's words like any draft

export const actToolOf = (name: string) => byName.get(name) ?? ACT_TOOLS.find((t) => t.act.actName === name) ?? null;
/** For Confirm: an act is run only when it is one of the agent's tools. */
export const actOf = (actName: string) => ACT_TOOLS.find((t) => t.act.actName === actName)?.act ?? null;

const INTENT = { type: "string", description: "The member's own words that asked for this, quoted exactly from the conversation." };

/** The act's input as JSON schema, without what only the server sets (the company, the op id). */
export function schemaOf(act: Act<unknown, unknown>): Record<string, unknown> {
  const s = zodToJsonSchema(act.input, { $refStrategy: "none", effectStrategy: "input", pipeStrategy: "input" }) as Record<string, unknown>;
  delete s.$schema;
  const props = { ...((s.properties as Record<string, unknown>) ?? {}) };
  for (const k of Object.keys(props)) if (k.startsWith("__")) delete props[k];
  return { ...s, properties: { ...props, intent: INTENT }, required: [...((s.required as string[]) ?? []).filter((k) => !k.startsWith("__")), "intent"] };
}

/** What the model is given. */
export function specs(): Spec[] {
  return [
    ...READ_TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: DRAFT_READS.has(t.name) ? { ...t.input_schema, properties: { ...(t.input_schema.properties as object), intent: INTENT } } : t.input_schema })),
    ...ACT_TOOLS.map((t) => ({ name: t.name, description: `${t.says}${t.tier === "draft" ? "" : t.tier === "money" ? " The member confirms it on a card that restates it; one such step at a time." : " The member confirms it on a card first."}`, input_schema: schemaOf(t.act) })),
  ];
}

export type Called =
  | { kind: "read"; result: ToolResult }
  | { kind: "did"; tool: string; outcome: Outcome }
  | { kind: "proposed"; tool: string; proposal: Proposal; card: Card }
  | { kind: "refused"; tool: string; says: string };

export type TurnContext = { actor: Actor; threadId: string; memberSaid: string[]; /** a money proposal already drawn this turn */ moneyDrawn?: boolean };

/** One tool call from the model. Reads run; drafts run as their act; commit and money become a proposal; nothing else is reachable. */
export async function callTool(name: string, args: Record<string, unknown>, ctx: TurnContext): Promise<Called> {
  const { intent, ...input } = args;
  const read = READ_TOOLS.find((t) => t.name === name);
  if (read) {
    if (DRAFT_READS.has(name) && !intentHeard(String(intent ?? ""), ctx.memberSaid)) return { kind: "refused", tool: name, says: "Only the member can ask for a draft: quote their words in `intent`." };
    return { kind: "read", result: await read.run(input, ctx.actor) };
  }
  const t = byName.get(name);
  if (!t) return { kind: "refused", tool: name, says: `There is no tool called ${name}.` };
  if (!intentHeard(String(intent ?? ""), ctx.memberSaid)) return { kind: "refused", tool: name, says: "The member did not ask for this in their own words, so it is not done or proposed. Quote what they said in `intent`." };
  const parsed = t.act.input.safeParse(input);
  if (!parsed.success) return { kind: "refused", tool: name, says: `The input is not right: ${parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ")}` };
  if (t.tier === "draft") return { kind: "did", tool: name, outcome: await t.act(input, { actor: ctx.actor, opId: null }) };
  if (t.tier === "money" && ctx.moneyDrawn) return { kind: "refused", tool: name, says: "One money step at a time: the member decides the card already drawn first." };
  const proposal = await propose(ctx.actor, ctx.threadId, { act: t.act.actName, input, tier: t.tier, intent: String(intent) });
  if (t.tier === "money") ctx.moneyDrawn = true;
  return { kind: "proposed", tool: name, proposal, card: await t.card(input) };
}
