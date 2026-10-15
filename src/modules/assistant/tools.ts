// The assistant's tools are read-only queries scoped to the asking company; the company is injected here, never chosen by a model (design/09 §claude).
import { saveDraft } from "@/modules/jobs/acts/post";
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import { dashboard } from "@/modules/money/queries";
import { computeScore } from "@/modules/records/score";
import { typicalPrice, stats } from "@/modules/prices/queries";
import { suppliersFor } from "@/modules/directory/queries";
import { search } from "@/modules/search/queries";
import type { Actor } from "@/core/session";
import { guideFor, guideByName, sayGuide } from "./guide";

export type Source = { table: string; id: string; label: string; href: string };
export type ToolResult = { text: string; sources: Source[]; rows: number; thin: boolean };
export type Tool = { name: string; description: string; input_schema: Record<string, unknown>; run(input: Record<string, unknown>, actor: Actor): Promise<ToolResult> };

async function fieldByName(nameOrId: string) {
  const f = await db().selectFrom("fields").select(["id", "name"]).where((eb) => eb.or([eb("id", "=", nameOrId.toUpperCase()), eb("name", "ilike", `%${nameOrId}%`)])).executeTakeFirst();
  return f ?? null;
}

const DEFAULT_CRITERIA = ["Delivered as described in the brief", "Reviewed by the poster with nothing left open", "Handed over with what the next person needs"];
export const TOOLS: Tool[] = [
  {
    name: "screen_help", description: "What a screen of Pantara is for and what the member can do there. `screen` is a path like /money or a name like 'the money page'.", input_schema: { type: "object", properties: { screen: { type: "string" } }, required: ["screen"] },
    async run(i) {
      const s = String(i.screen ?? "").trim();
      const g = (s.startsWith("/") ? guideFor(s) : null) ?? guideByName(s);
      if (!g) return { rows: 0, thin: true, sources: [], text: `No screen answers to "${s}".` };
      return { rows: 1, thin: false, sources: [{ table: "screens", id: g.path, label: g.name, href: s.startsWith("/") && guideFor(s) ? s.split("?")[0]! : g.path }], text: sayGuide(g) };
    },
  },
  {
    name: "compare_periods", description: "One field's median price over two windows of days, from settled work.", input_schema: { type: "object", properties: { field: { type: "string" }, daysA: { type: "number" }, daysB: { type: "number" } }, required: ["field", "daysA", "daysB"] },
    async run(i) {
      const f = await fieldByName(String(i.field));
      if (!f) return { rows: 0, thin: true, sources: [], text: `"${i.field}" is not a field I know.` };
      const win = async (days: number) => (await stats({ field: f.id, days: Math.min(730, Math.max(7, Number(days))) }))[0] ?? null;
      const [a, b] = await Promise.all([win(Number(i.daysA)), win(Number(i.daysB))]);
      const say = (days: number, r: Awaited<ReturnType<typeof win>>) => !r || r.thin || r.p50 === null ? `last ${days} days: too few settled jobs to say (${r?.n ?? 0})` : `last ${days} days: median ${fmt(r.p50, r.currency)} from ${r.n}`;
      return { rows: (a?.n ?? 0) + (b?.n ?? 0), thin: (!a || a.thin) && (!b || b.thin), sources: [...(a?.sample ?? []), ...(b?.sample ?? [])].map((c) => ({ table: "jobs", id: c, label: c, href: `/jobs/${c}` })), text: `${f.name}, ${say(Number(i.daysA), a)}; ${say(Number(i.daysB), b)}.` };
    },
  },
  {
    name: "draft_job", description: "Draft a job posting from a short brief: title, field, three 'done' criteria, saved as a draft the member edits before posting. Never posts.", input_schema: { type: "object", properties: { brief: { type: "string" } }, required: ["brief"] },
    async run(i, actor) {
      const brief = String(i.brief ?? "").trim().slice(0, 300);
      if (brief.length < 6) return { rows: 0, thin: true, sources: [], text: "Say what the job is, in a few words, and I will draft it." };
      const fields = await db().selectFrom("fields").select(["id", "name"]).where("open", "=", true).orderBy("position").execute();
      const words = brief.toLowerCase();
      const field = fields.find((f) => words.includes(f.name.toLowerCase()) || words.includes(f.id.toLowerCase())) ?? fields[0];
      if (!field) return { rows: 0, thin: true, sources: [], text: "No field is open for posting yet, so there is nothing to draft into." };
      const title = brief.charAt(0).toUpperCase() + brief.slice(1).replace(/[.?!]+$/, "").slice(0, 160);
      const out = await saveDraft({ body: { title, description: brief, fieldId: field.id, criteria: DEFAULT_CRITERIA.map((text) => ({ text })) } }, { actor });
      if (!out.ok) return { rows: 0, thin: true, sources: [], text: out.says };
      const id = (out.shows as { draftId: string }).draftId;
      return { rows: 1, thin: false, sources: [{ table: "job_drafts", id, label: "open the draft", href: `/jobs/new?draft=${id}` }], text: `Drafted "${title}" in ${field.name} with three done criteria: ${DEFAULT_CRITERIA.join("; ")}. Edit them on the posting form before you post; nothing is on the market yet.` };
    },
  },
  {
    name: "my_deliveries", description: "Confirmed jobs the asking company delivered (held and confirmed by the counterparty).", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const rows = await db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.company_id").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "j.code", "j.title", "j.price", "j.currency", "j.confirmed_at", "c.name as poster", "f.name as field"]).where("j.holder_company_id", "=", actor.companyId!).where("j.state", "in", ["confirmed", "paid"]).orderBy("j.confirmed_at", "desc").limit(50).execute();
      const by: Record<string, bigint> = {}; for (const r of rows) by[r.currency] = (by[r.currency] ?? 0n) + BigInt(r.price);
      return { rows: rows.length, thin: rows.length === 0, sources: rows.map((r) => ({ table: "jobs", id: r.id, label: `${r.code} ${r.title}`, href: `/jobs/${r.code}` })), text: rows.length ? `${rows.length} confirmed deliveries worth ${Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ")}: ${rows.slice(0, 8).map((r) => `${r.code} "${r.title}" for ${r.poster} (${r.field}, ${fmt(r.price, r.currency)})`).join("; ")}.` : "No confirmed deliveries." };
    },
  },
  {
    name: "my_money", description: "What the asking company is owed, owes, has held and has settled, from the money ledger.", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const d = await dashboard(actor.companyId!);
      const sums = (t: Record<string, bigint>) => Object.entries(t).map(([c, v]) => fmt(v, c)).join(" · ") || "nothing";
      return { rows: d.holds.length, thin: d.holds.length === 0, sources: d.holds.slice(0, 20).map((h) => ({ table: "holds", id: h.id, label: `${h.code} ${h.state}`, href: `/jobs/${h.code}` })), text: d.holds.length ? `Owed to you: ${sums(d.totals.owed)} (${d.owed.length} jobs). You owe: ${sums(d.totals.owing)} (${d.owing.length}). Held: ${sums(d.totals.held)}. Settled: ${sums(d.totals.settled)} (${d.settled.length}).` : "No money has moved through held funds yet." };
    },
  },
  {
    name: "my_score", description: "The asking company's public score with every component and what moved it.", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const s = await computeScore(db(), actor.companyId!);
      const hist = await db().selectFrom("score_history").select(["id", "score", "at"]).where("company_id", "=", actor.companyId!).orderBy("at", "desc").limit(5).execute();
      const c = s.components;
      return { rows: 1 + hist.length, thin: false, sources: [{ table: "companies", id: actor.companyId!, label: "your record", href: `/record/${actor.companyHandle}` }, ...hist.map((h) => ({ table: "score_history", id: h.id, label: `score ${h.score}`, href: `/record/${actor.companyHandle}/history` }))], text: `Score ${s.score}/100: identity ${c.identity.points}/20 (${c.identity.emailProven ? "email proven" : "email unproven"}${c.identity.identityPassed ? ", identity checked" : ""}), profile ${c.profile.points}/30 (${Object.entries(c.profile.grounds).filter(([, v]) => v).map(([k]) => k).join(", ") || "no grounds yet"}), delivery ${c.delivery.points}/50 (${c.delivery.confirmed} confirmed, ${c.delivery.failures} failed, ${c.delivery.counterparties} counterparties), paying ${c.paying.points}/25 (${c.paying.posted ? `${c.paying.onTime} of ${c.paying.posted} on time` : "under three jobs posted"}).${c.selfCap ? " Self-supplied facts are capped at 50." : ""}` };
    },
  },
  {
    name: "market_prices", description: "What a field of work settles at on the platform: median, spread, sample size.", input_schema: { type: "object", properties: { field: { type: "string", description: "field id (PR, SC, FE…) or name" } }, required: ["field"] },
    async run(i) {
      const f = await fieldByName(String(i.field ?? "")); if (!f) return { rows: 0, thin: true, sources: [], text: `No field called "${i.field}".` };
      const t = await typicalPrice(f.id);
      const sources = await db().selectFrom("jobs").select(["id", "code"]).where("code", "in", t.sample.length ? t.sample : ["-"]).execute();
      return { rows: t.n, thin: t.thin, sources: sources.map((s) => ({ table: "jobs", id: s.id, label: s.code, href: `/jobs/${s.code}` })), text: t.thin ? `${f.name}: only ${t.n} settled job${t.n === 1 ? "" : "s"}, too few to state a price.` : `${f.name} settles at a median of ${fmt(t.p50!, t.currency)} (p25 ${fmt(t.p25!, t.currency)}, p75 ${fmt(t.p75!, t.currency)}) from ${t.n} confirmed jobs.` };
    },
  },
  {
    name: "company", description: "A company's public record: score, confirmed deliveries, fields.", input_schema: { type: "object", properties: { handle: { type: "string" } }, required: ["handle"] },
    async run(i) {
      const h = String(i.handle ?? "").replace(/^@/, "").toLowerCase();
      const c = await db().selectFrom("companies").select(["id", "handle", "name", "score", "trade", "location"]).where("handle", "=", h).where("in_directory", "=", true).where("state", "=", "active").executeTakeFirst();
      if (!c) return { rows: 0, thin: true, sources: [], text: `No listed company @${h}.` };
      const n = await db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("holder_company_id", "=", c.id).where("state", "in", ["confirmed", "paid"]).executeTakeFirstOrThrow();
      return { rows: 1, thin: false, sources: [{ table: "companies", id: c.id, label: c.name, href: `/record/${c.handle}` }], text: `${c.name} (@${c.handle}): score ${c.score}, ${Number(n.n)} confirmed deliveries${c.trade ? `, ${c.trade}` : ""}${c.location ? `, ${c.location}` : ""}.` };
    },
  },
  {
    name: "compare", description: "Compare two companies by handle (score, confirmed deliveries), or two fields by what settled work pays.", input_schema: { type: "object", properties: { a: { type: "string" }, b: { type: "string" } }, required: ["a", "b"] },
    async run(i, actor) {
      const one = TOOLS.find((t) => t.name === "company")!;
      const [a, b] = await Promise.all([one.run({ handle: i.a }, actor), one.run({ handle: i.b }, actor)]);
      if (a.rows + b.rows > 0) return { rows: a.rows + b.rows, thin: a.thin || b.thin, sources: [...a.sources, ...b.sources], text: `${a.text} ${b.text}` };
      // not two companies: two fields, compared on what settled work pays (SPEC §The assistant · 6)
      const [fa, fb] = await Promise.all([fieldByName(String(i.a)), fieldByName(String(i.b))]);
      if (!fa || !fb) return { rows: 0, thin: true, sources: [], text: `I know neither "${i.a}" nor "${i.b}" as a company handle or a field.` };
      const [ta, tb] = await Promise.all([typicalPrice(fa.id), typicalPrice(fb.id)]);
      const say = (f: { name: string }, t: Awaited<ReturnType<typeof typicalPrice>>) => t.thin ? `${f.name}: too few settled jobs to say (${t.n})` : `${f.name}: median ${fmt(t.p50!, t.currency)} from ${t.n} settled jobs`;
      return { rows: ta.n + tb.n, thin: ta.thin && tb.thin, sources: [...ta.sample, ...tb.sample].map((c) => ({ table: "jobs", id: c, label: c, href: `/jobs/${c}` })), text: `${say(fa, ta)}. ${say(fb, tb)}.` };
    },
  },
  {
    name: "suppliers_for_field", description: "Companies that have delivered confirmed work in a field, most first.", input_schema: { type: "object", properties: { field: { type: "string" } }, required: ["field"] },
    async run(i, actor) {
      const f = await fieldByName(String(i.field ?? "")); if (!f) return { rows: 0, thin: true, sources: [], text: `No field called "${i.field}".` };
      const probe = await db().selectFrom("jobs").select("id").where("field_id", "=", f.id).where("company_id", "=", actor.companyId!).where("state", "=", "open").executeTakeFirst();
      const rows = probe ? await suppliersFor(probe.id, 10, actor) : (await db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.holder_company_id").select(["c.id", "c.handle", "c.name", "c.score", (eb) => eb.fn.countAll<number>().as("n")]).where("j.field_id", "=", f.id).where("j.state", "in", ["confirmed", "paid"]).where("j.holder_company_id", "<>", actor.companyId!).where("c.state", "=", "active").groupBy(["c.id", "c.handle", "c.name", "c.score"]).orderBy((eb) => eb.fn.countAll(), "desc").limit(10).execute()).map((r) => ({ ...r, n: Number(r.n) }));
      return { rows: rows.length, thin: rows.length === 0, sources: rows.map((r) => ({ table: "companies", id: r.id, label: r.name, href: `/record/${r.handle}` })), text: rows.length ? `${f.name}: ${rows.map((r) => `${r.name} (${r.n} delivered, score ${r.score})`).join("; ")}.` : `Nobody has delivered confirmed work in ${f.name} yet.` };
    },
  },
  {
    name: "search", description: "Search companies, jobs and societies the asking company may see.", input_schema: { type: "object", properties: { q: { type: "string" } }, required: ["q"] },
    async run(i, actor) {
      const r = await search(String(i.q ?? ""), actor, { kinds: ["companies", "jobs", "societies"] });
      const hits = [...r.companies, ...r.jobs, ...r.societies];
      return { rows: hits.length, thin: hits.length === 0, sources: hits.map((h) => ({ table: h.kind, id: h.id, label: h.title, href: h.href })), text: hits.length ? hits.map((h) => `${h.kind}: ${h.title}`).join("; ") : "Nothing matches." };
    },
  },
  {
    name: "top_open_jobs", description: "The open jobs in one field that pay the most, from the market the member can see.", input_schema: { type: "object", properties: { field: { type: "string" } }, required: ["field"] },
    async run(i, actor) {
      const f = await fieldByName(String(i.field));
      if (!f) return { rows: 0, thin: true, sources: [], text: `"${i.field}" is not a field I know.` };
      const { market } = await import("@/modules/jobs/queries");
      const top = (await market({ field: f.id, state: "open", sort: "price_desc", limit: 5 }, actor)).rows;
      if (!top.length) return { rows: 0, thin: true, sources: [], text: `No open jobs in ${f.name} right now.` };
      return { rows: top.length, thin: false, sources: top.map((j) => ({ table: "jobs", id: j.id, label: j.code, href: `/jobs/${j.code}` })), text: `${f.name}, open and paying most: ${top.map((j) => `${j.code} ${fmt(j.price, j.currency)} (${j.title})`).join("; ")}.` };
    },
  },
];

export const toolByName = (n: string) => TOOLS.find((t) => t.name === n) ?? null;
