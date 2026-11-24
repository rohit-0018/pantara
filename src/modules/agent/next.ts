// What to do next, from what just changed (design/29 §Typeahead and suggestions; Rohit 2026-10-27: "based on the changes done, not random").
// Read from the plan on the canvas and what the turn read or did, never written by the model: each item names the real steps, fields and
// jobs, and is a sentence the agent answers as it stands. With no model only sentences the floor's question shapes take are offered (what a
// field pays, who delivered in it, where a job stands); plan edits need the model.
import type { Actor } from "@/core/session";
import type { Part } from "@/core/agent/turns";
import { modelOnFor } from "@/core/ports/engine";
import { planById } from "@/modules/studio/queries";
import { fieldHues } from "@/modules/studio/studio-queries";
import { capitalLock } from "@/modules/studio/acts/plan";
import { db } from "@/core/db/client";

const MAX = 3;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export async function nextSteps(actor: Actor, ctx: { planId?: string | null; parts?: Part[]; /** what the member said in this conversation */ asked?: string[] }): Promise<string[]> {
  const out: string[] = [];
  const said = new Set((ctx.asked ?? []).map(norm));
  const fresh = (q: string) => !said.has(norm(q));
  const parts = ctx.parts ?? [];
  if (parts.some((p) => p.type === "proposal")) return []; // a card waits: deciding it is the next step
  const model = await modelOnFor(actor.companyId);
  const plan = ctx.planId && actor.companyId ? await planById(ctx.planId, actor.companyId, actor) : null;
  if (plan) {
    const names = await fieldHues();
    const field = (id: string) => names[id]?.name ?? id;
    const open = plan.rows.filter((r) => !r.postedJobId);
    const unpriced = open.filter((r) => !r.price && r.fieldId !== "CP"); // a capital row has no price by design, as BoardData.unpriced
    const posted = new Set(plan.rows.filter((r) => r.postedJobId).map((r) => r.seq));
    const locked = open.some((r) => r.fieldId === "CP") && !!(await capitalLock(db(), actor.companyId!)); // locked capital is never ready (P13)
    const ready = open.filter((r) => r.dependsOn.every((d) => posted.has(d)) && !(locked && r.fieldId === "CP"));
    // who delivers in the plan's fields, priciest first: a field already asked about gives way to the next (tester 2026-10-29)
    const byPrice = (rows: typeof plan.rows) => [...new Set([...rows].sort((a, z) => Number(z.price ?? 0n) - Number(a.price ?? 0n)).map((r) => `Who has delivered work in ${field(r.fieldId)}?`))].filter(fresh);
    if (open.length === 0) {
      const who = byPrice(plan.rows)[0];
      if (who) out.push(who);
    } else {
      if (unpriced.length && model) out.push(`Price the ${plural(unpriced.length, "step")} with no price yet`);
      if (unpriced[0]) out.push(`What does ${field(unpriced[0].fieldId)} pay?`);
      if (model && unpriced.length === 0) out.push(open.length === plan.rows.length ? "Post the plan" : `Post the other ${plural(open.length, "step")}`);
      if (model && ready.length && ready.length < open.length) out.push(`Post only the ${plural(ready.length, "step")} that can start now`);
      const who = byPrice(open)[0];
      if (who) out.push(who);
    }
  }
  // what the turn read: the job it named, the next look the answer invites
  for (const p of parts) {
    if (p.type === "tool" && p.name === "job_status" && p.rows > 0) out.push("What is waiting on me?");
    if (p.type === "tool" && p.name === "waiting_on_me") { const j = p.sources.find((s) => s.table === "jobs"); if (j) out.push(`Where does ${j.label.split(" ")[0]} stand?`); }
    if (p.type === "tool" && p.name === "my_money" && p.rows > 0) out.push("What is waiting on me?");
  }
  // a question already asked here is not offered again; an action ("Post the plan") stays, since "not now" is not done
  return [...new Set(out)].filter((q) => !q.endsWith("?") || fresh(q)).slice(0, MAX);
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Where the conversation goes after "Not now" on a card (Jamie, client call 2026-11-24, 01:32:25: a press that stops it must lead
 *  somewhere): by what was set aside, each a sentence the agent answers as it stands; a question already asked here is not offered again. */
export function afterDecline(act: string, asked: string[] = []): string[] {
  const said = new Set(asked.map(norm));
  const by: Record<string, string[]> = {
    "studio.decompose": ["Ask me a few more questions before breaking it down", "Research this for me first, then suggest a plan", "What could Pantara AI make for this straight away?"],
    "studio.postPlan": ["Post only the steps that can start now", "What would change if I lowered the budget?", "Which step costs the most, and why?"],
    "studio.makePiece": ["Plan the whole thing instead", "What else could Pantara AI make for this?"],
    "studio.quoteAiWork": ["Post this job to the market instead", "What would a supplier charge for it?"],
  };
  return (by[act] ?? ["What else can you do for me here?"]).filter((q) => !said.has(norm(q))).slice(0, MAX);
}

/** The empty Studio's first suggestions, from where this company is now: a plan not posted yet, what waits on it, then its own trades. */
export type Opening = { label: string; href?: string; say?: string; template?: string };
/** A trade the company kept, said as what it is: its short title, then its first jobs and how many more ("Miami home again: Site survey,
 *  Interior design and 4 more jobs"). A platform trade's title is already a sentence and stays as it is. */
export function ownTradeSays(t: { title: string; jobs?: string[] }): string {
  const jobs = (t.jobs ?? []).map((j) => j.replace(/[.\s]+$/, "")).filter(Boolean);
  if (!jobs.length) return `${t.title} again, with the jobs it had last time`;
  const first = jobs.slice(0, 2); // as written: a job named "Shopify setup" keeps its capital
  const more = jobs.length - first.length;
  return `${t.title} again: ${first.join(more ? ", " : " and ")}${more ? ` and ${more} more job${more === 1 ? "" : "s"}` : ""}`;
}

export function openings(a: { draft: { id: string; objective: string; threadId: string | null } | null; waiting: number; trades: { label: string; title: string; own?: boolean; jobs?: string[] }[]; /** plain asks mixed in (client call 2026-11-07) */ asks?: readonly string[]; /** a new set each new conversation, the same set for one seed */ seed?: number; /** how many to return */ max?: number }): Opening[] {
  const max = a.max ?? 5;
  const out: Opening[] = [];
  if (a.draft) out.push({ label: `Carry on: ${a.draft.objective.slice(0, 70)}${a.draft.objective.length > 70 ? "…" : ""}`, href: a.draft.threadId ? `/studio?c=${a.draft.threadId}` : `/studio/${a.draft.id}` });
  if (a.waiting > 0) out.push({ label: `What is waiting on me? (${a.waiting})`, say: "What is waiting on me?" });
  const trades: Opening[] = a.trades.map((t) => { const said = t.own ? ownTradeSays(t) : t.title; return { label: said, say: said, template: t.label }; });
  if (a.seed === undefined) { for (const t of trades) { if (out.length >= max) break; out.push(t); } return out; }
  const rnd = seeded(a.seed);
  const mix = (xs: Opening[]) => xs.map((x) => [rnd(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
  const own = mix(trades.filter((_, i) => a.trades[i]!.own)), rest = mix(trades.filter((_, i) => !a.trades[i]!.own)), asks = mix((a.asks ?? []).map((q) => ({ label: q, say: q })));
  // the company's own trades first, then platform trades and plain asks taken in turn so every set has both
  const pool = [...own]; for (let i = 0; i < Math.max(rest.length, asks.length); i++) pool.push(...[rest[i], asks[i]].filter((x): x is Opening => !!x));
  for (const x of pool) { if (out.length >= max) break; out.push(x); }
  return out;
}

/** mulberry32: a small repeatable random for one seed. */
function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
