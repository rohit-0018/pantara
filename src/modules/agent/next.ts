// What to do next, from what just changed (design/29 §Typeahead and suggestions; Rohit 2026-10-27: "based on the changes done, not random").
// Read from the plan on the canvas and what the turn read or did, never written by the model: each item names the real steps, fields and
// jobs, and is a sentence the agent answers as it stands. With no model only sentences the floor's question shapes take are offered (what a
// field pays, who delivered in it, where a job stands); plan edits need the model.
import type { Actor } from "@/core/session";
import type { Part } from "@/core/agent/turns";
import { modelOnFor } from "@/core/ports/engine";
import { planById } from "@/modules/studio/queries";
import { fieldHues } from "@/modules/studio/studio-queries";
import { toPrice } from "@/modules/studio/board";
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
    const market = plan.rows.filter((r) => r.by !== "you"); // the owner's own job is never posted; done, it lets what waits on it start (QA 16 Dec B)
    const open = market.filter((r) => !r.postedJobId);
    const unpriced = toPrice(open); // a capital row, Pantara AI's or the owner's own job has no price by design, as BoardData.unpriced
    const posted = new Set(plan.rows.filter((r) => r.postedJobId || (r.by === "you" && r.doneAt)).map((r) => r.seq));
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
      if (model && unpriced.length === 0) out.push(open.length === market.length ? "Post the plan" : `Post the other ${plural(open.length, "step")}`);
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

export function openings(a: { draft: { id: string; objective: string; threadId: string | null } | null; waiting: number; trades: { label: string; title: string; own?: boolean; jobs?: string[] }[]; /** plain asks mixed in (client call 2026-11-07) */ asks?: readonly string[]; /** a new set each new conversation, the same set for one seed */ seed?: number; /** how many to return */ max?: number; /** platform trades that lead the shuffled rest, in order (Checklist 24, `examplesFor`) */ first?: readonly string[]; /** offer the free business check (Checklist 25) */ check?: boolean; /** the member works in crypto: crypto asks may show (QA 16 Dec C) */ crypto?: boolean }): Opening[] {
  const max = a.max ?? 5;
  const out: Opening[] = [];
  // a company that has not had its business check is offered it first, free (Checklist 25: "the first session makes something real")
  if (a.check) out.push({ label: "Check my business for free: website, Google, reviews, AI answers", href: "/seo/check" });
  // a new business is made real in its first session (Checklist 25): the words go in the box, the member adds what the business is
  if (a.check) out.push({ label: "Start my business for real: a brand, a website, a Google profile and a payment link", href: `/studio?ask=${encodeURIComponent(STARTER_KIT)}` });
  if (a.draft) out.push({ label: `Carry on: ${a.draft.objective.slice(0, 70)}${a.draft.objective.length > 70 ? "…" : ""}`, href: a.draft.threadId ? `/studio?c=${a.draft.threadId}` : `/studio/${a.draft.id}` });
  if (a.waiting > 0) out.push({ label: `What is waiting on me? (${a.waiting})`, say: "What is waiting on me?" });
  const trades: Opening[] = a.trades.map((t) => { const said = t.own ? ownTradeSays(t) : t.title; return { label: said, say: said, template: t.label }; });
  if (a.seed === undefined) { for (const t of trades) { if (out.length >= max) break; out.push(t); } return out; }
  const rnd = seeded(a.seed);
  const mix = (xs: Opening[]) => xs.map((x) => [rnd(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
  const lead = (a.first ?? []).map((l) => trades.find((t, i) => t.template === l && !a.trades[i]!.own)).filter((x): x is Opening => !!x);
  const own = mix(trades.filter((_, i) => a.trades[i]!.own)), rest = [...lead, ...mix(trades.filter((t, i) => !a.trades[i]!.own && !lead.includes(t)))], asks = mix((a.asks ?? []).filter((q) => a.crypto || !CRYPTO.test(q)).map((q) => ({ label: q, say: q })));
  // the company's own trades first, then platform trades and plain asks taken in turn so every set has both
  const pool = [...own]; for (let i = 0; i < Math.max(rest.length, asks.length); i++) pool.push(...[rest[i], asks[i]].filter((x): x is Opening => !!x));
  for (const x of pool) { if (out.length >= max) break; out.push(x); }
  return out;
}

/** Crypto work, by a trade's label or title: shown as an example only to a member whose own work is crypto (Checklist 24: "not mostly crypto"). */
const CRYPTO = /\b(crypto\w*|tokens?|tokenis\w*|stablecoins?|dao|dex|nfts?|wallet|validators?|on-chain|bridge|mainnet|launchpad|meme[- ]coin|settlement[- ]layer|lending[- ]market|rwa|web3|defi|blockchain|smart contracts?|sdk)\b/i;
/** The fields that are crypto work: tokens, protocols, chain infrastructure. */
const CRYPTO_FIELDS = new Set(["TK", "PR", "IN"]);
/** What a café, a shop, a service and an app look like: the mix every member sees first when nothing they do points elsewhere. */
export const DEFAULT_MIX = ["starter-cafe", "starter-online-shop", "starter-local-agency", "starter-mobile-app"] as const;
const SKIP = new Set(["start", "open", "build", "launch", "business", "online", "local", "with", "from", "that", "your", "brand", "services", "service",
  // words that say nothing about the trade (QA 15 Dec W-6)
  "about", "above", "after", "again", "against", "also", "among", "around", "because", "been", "before", "being", "below", "between", "both", "could",
  "does", "doing", "down", "during", "each", "every", "first", "have", "having", "help", "here", "into", "just", "like", "make", "making", "more", "most",
  "much", "only", "other", "ours", "over", "same", "should", "since", "some", "such", "than", "their", "theirs", "them", "then", "there", "these", "they",
  "this", "those", "through", "under", "until", "very", "were", "what", "when", "where", "which", "while", "will", "within", "without", "would", "yours",
  "work", "working", "worked", "people", "company", "client", "customer", "team", "based", "offer", "provide", "providing", "across", "small", "best",
  "year", "years", "well", "high", "quality", "great", "full", "range", "including", "name", "today", "together"]);
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !SKIP.has(w)).map((w) => w.replace(/s$/, "")).filter((w) => !SKIP.has(w)));
/** Pure: the platform trades to offer as examples, for what this member does (Checklist 24). A crypto trade only for a member in crypto;
 *  `first`: the trades that lead, in order: those naming what the member does, then the default mix. A company's own trades are not here. */
export function examplesFor<T extends { label: string; title: string }>(trades: T[], member: { said: string; fields: string[] }): { trades: T[]; first: string[]; crypto: boolean } {
  const inCrypto = member.fields.some((f) => CRYPTO_FIELDS.has(f)) || CRYPTO.test(member.said);
  const shown = trades.filter((t) => inCrypto || !CRYPTO.test(`${t.label.replace(/-/g, " ")} ${t.title}`));
  const mine = words(member.said);
  const named = mine.size ? shown.filter((t) => [...words(t.title)].some((w) => mine.has(w))).map((t) => t.label) : [];
  const first = [...new Set([...named, ...DEFAULT_MIX.filter((l) => shown.some((t) => t.label === l))])];
  return { trades: shown, first, crypto: inCrypto };
}

/** The templates the Studio's reel shows: the platform's, crypto only for a member in it; the starters are not drawn there (design/29). */
export function reelTemplates<T extends { label: string; title: string }>(all: T[], member: { said: string; fields: string[] }): T[] {
  return examplesFor(all.filter((t) => !t.label.startsWith("starter-")), member).trades;
}

/** What a new business asks for in its first session (Checklist 25: "a brand, a live website, a draft Google profile and a payment link"). */
export const STARTER_KIT = "Make my new business real: a brand with a logo, a one-page website I can share, a draft of my Google Business Profile, and a payment link for my first customers. My business is: ";

/** mulberry32: a small repeatable random for one seed. */
function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
