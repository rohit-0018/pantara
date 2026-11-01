// What to do next, from what just changed (design/29 §Typeahead and suggestions; Rohit 2026-10-27: "based on the changes done, not random").
// Read from the plan on the canvas and what the turn read or did, never written by the model: each item names the real steps, fields and
// jobs, and is a sentence the agent answers as it stands. With no model only sentences the floor's question shapes take are offered (what a
// field pays, who delivered in it, where a job stands); plan edits need the model.
import type { Actor } from "@/core/session";
import type { Part } from "@/core/agent/turns";
import { engine } from "@/core/ports/engine";
import { env } from "@/core/env";
import { planById } from "@/modules/studio/queries";
import { fieldHues } from "@/modules/studio/studio-queries";

const MAX = 3;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The model is set up to answer (it may still be out of reach; then the floor says so). */
async function modelOn() { return (await engine()).name === "claude" && !!env().ANTHROPIC_API_KEY; }

export async function nextSteps(actor: Actor, ctx: { planId?: string | null; parts?: Part[]; /** what the member said in this conversation */ asked?: string[] }): Promise<string[]> {
  const out: string[] = [];
  const said = new Set((ctx.asked ?? []).map(norm));
  const fresh = (q: string) => !said.has(norm(q));
  const parts = ctx.parts ?? [];
  if (parts.some((p) => p.type === "proposal")) return []; // a card waits: deciding it is the next step
  const model = await modelOn();
  const plan = ctx.planId && actor.companyId ? await planById(ctx.planId, actor.companyId, actor) : null;
  if (plan) {
    const names = await fieldHues();
    const field = (id: string) => names[id]?.name ?? id;
    const open = plan.rows.filter((r) => !r.postedJobId);
    const unpriced = open.filter((r) => !r.price);
    const posted = new Set(plan.rows.filter((r) => r.postedJobId).map((r) => r.seq));
    const ready = open.filter((r) => r.dependsOn.every((d) => posted.has(d)));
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

/** The empty Studio's first suggestions, from where this company is now: a plan not posted yet, what waits on it, then its own trades. */
export type Opening = { label: string; href?: string; say?: string; template?: string };
export function openings(a: { draft: { id: string; objective: string; threadId: string | null } | null; waiting: number; trades: { label: string; title: string; own?: boolean }[] }): Opening[] {
  const out: Opening[] = [];
  if (a.draft) out.push({ label: `Carry on: ${a.draft.objective.slice(0, 70)}${a.draft.objective.length > 70 ? "…" : ""}`, href: a.draft.threadId ? `/studio?c=${a.draft.threadId}` : `/studio/${a.draft.id}` });
  if (a.waiting > 0) out.push({ label: `What is waiting on me? (${a.waiting})`, say: "What is waiting on me?" });
  for (const t of a.trades) { if (out.length >= 5) break; out.push({ label: t.title, say: t.title, template: t.label }); }
  return out;
}
