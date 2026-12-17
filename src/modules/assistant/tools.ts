// The assistant's tools are read-only queries scoped to the asking company; the company is injected here, never chosen by a model (design/09 §claude).
import { saysItIsSent } from "@/modules/money/escrow-config";
import { aboutIn } from "@/core/fx";
import { saveDraft } from "@/modules/jobs/acts/post";
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";
import { isJobCode, JOB_CODE_EXAMPLE } from "@/core/ids";
import { fmt } from "@/core/money";
import { dashboard } from "@/modules/money/queries";
import { computeScore } from "@/modules/records/score";
import { typicalPrice, stats } from "@/modules/prices/queries";
import { suppliersFor, suppliersInField } from "@/modules/directory/queries";
import { redactForViewer } from "@/core/visibility";
import { search } from "@/modules/search/queries";
import type { Actor } from "@/core/session";
import { engine, type AnswerResult } from "@/core/ports/engine";
import { draftByRules, draftTerms } from "@/core/engine/draft";
import { toMinor } from "@/core/money";
import { fmtDate, wallToInstant } from "@/core/when";
import { guideFor, guideByName, guideByTask, sayGuide } from "./guide";
import { decompose } from "@/modules/studio/acts/plan";
import { workList, jobByCode, situationFacts } from "@/modules/jobs/queries";
import { deliverySql } from "@/core/settled";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { stateWord } from "@/ui/labels";
import type { BoardData, BoardSection, ChartData, JobCard, PlanCard } from "@/core/agent/turns";
import { ongoingCards } from "./job-cards";
import { moneyChart, scoreChart, moneyBy, countBars, pricesFrom } from "./charts";

export type Source = { table: string; id: string; label: string; href: string };
export type ToolResult = { text: string; sources: Source[]; rows: number; thin: boolean; /** a count over more rows than the sources carry */ counted?: { table: string; n: number }; /** what the Studio draws as cards */ jobs?: JobCard[]; plan?: PlanCard[]; /** the plan's board pieces the Studio draws */ board?: { sections: BoardSection[]; board: BoardData }; /** a chart the Studio draws */ chart?: ChartData; /** the questions ask_member put to the member, as the server passed them on */ asked?: { q: string; options: string[]; multi?: boolean }[]; /** a template offered in the conversation, drawn as a card that opens its own questions (design/32) */ template?: { label: string; title: string; jobs: number; questions: number } };
export type Tool = { name: string; description: string; input_schema: Record<string, unknown>; run(input: Record<string, unknown>, actor: Actor): Promise<ToolResult> };

/** Every job the company ever posted, by where it stands: asked how many it posted, the assistant counted only the ongoing ones (live check
 *  2026-12-11: "104" beside a record that said 167). Counted as the record counts them (records/record-queries.ts): all but drafts. */
async function postedEver(companyId: string) {
  const rows = await db().selectFrom("jobs").select((eb) => ["state", eb.fn.countAll<number>().as("n")]).where("company_id", "=", companyId).where("state", "<>", "draft").groupBy("state").orderBy("n", "desc").execute();
  const total = rows.reduce((t, r) => t + Number(r.n), 0);
  return { total, line: total ? `Posted by this company in all: ${total} (${rows.map((r) => `${r.n} ${(STATE_LABEL[r.state] ?? r.state).toLowerCase()}`).join(", ")}). ` : "" };
}

async function fieldByName(nameOrId: string) {
  const f = await db().selectFrom("fields").select(["id", "name"]).where((eb) => eb.or([eb("id", "=", nameOrId.toUpperCase()), eb("name", "ilike", `%${likeTerm(nameOrId)}%`)])).executeTakeFirst();
  return f ?? null;
}

/** A company as a member names it: by handle (with or without the @) or by name, in any case, or the nearest listed match; demo companies
 *  are found too and labelled (25 T-17: "Kestrel Audits" and "Halide Audits" were "not in the record" because only an exact handle was
 *  looked up). Several equally near matches are not guessed between: the caller names them. */
export async function companyNamed(term: string): Promise<{ row: { id: string; handle: string; name: string; score: number | null; trade: string | null; location: string | null; demo: boolean } | null; several: { handle: string; name: string }[] }> {
  const raw = term.trim().replace(/^@+/, "").replace(/[?.!,;:]+$/, "").trim();
  const h = raw.toLowerCase(); const slug = h.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (slug.length < 2) return { row: null, several: [] };
  const rows = await db().selectFrom("companies").select(["id", "handle", "name", "score", "trade", "location", "demo"]).where("in_directory", "=", true).where("state", "=", "active")
    .where((eb) => eb.or([eb("handle", "in", [h, slug, `demo-${slug}`]), eb("name", "ilike", likeTerm(raw)), eb("name", "ilike", `%${likeTerm(raw)}%`), eb("handle", "ilike", `%${likeTerm(slug)}%`)]))
    .limit(25).execute();
  const rank = (c: (typeof rows)[number]) => c.handle === h || c.handle === slug ? 0 : c.name.toLowerCase() === h ? 1 : c.handle === `demo-${slug}` ? 2 : c.name.toLowerCase().startsWith(h) || c.handle.startsWith(slug) ? 3 : 4;
  const sorted = rows.map((c) => ({ c, r: rank(c) })).sort((a, b) => a.r - b.r || Number(a.c.demo) - Number(b.c.demo) || (b.c.score ?? -1) - (a.c.score ?? -1));
  if (!sorted.length) return { row: null, several: [] };
  const best = sorted.filter((x) => x.r === sorted[0]!.r);
  if (sorted[0]!.r >= 3 && best.length > 1) return { row: null, several: best.slice(0, 5).map((x) => ({ handle: x.c.handle, name: x.c.name })) };
  return { row: sorted[0]!.c, several: [] };
}

/** One job drafted from the member's description, by the engine's drafter (the model when configured, else the rules), and saved through
 *  the posting form's own draft act; the answer links the draft open in the form (SPEC §The assistant · 7). Never posts. */
export async function draftJobFor(brief: string, actor: Actor, signal?: AbortSignal): Promise<AnswerResult> {
  const text = brief.trim().replace(/^[\s:,-]+/, "");
  if (text.length < 6) return { outcome: "refused", reason: "Say what the job is, in a sentence, and I will draft it: \"draft a job: a security review of our staking contract\"." };
  const [fields, types] = await Promise.all([
    db().selectFrom("fields").select(["id", "name", "gloss"]).where("open", "=", true).orderBy("position").execute(),
    db().selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id as field", "job_types.name"]).where("f.open", "=", true).where("job_types.active", "=", true).execute(),
  ]);
  if (!fields.length) return { outcome: "refused", reason: "No field is open for posting yet, so there is nothing to draft into." };
  const eng = await engine();
  // the price and deadline the member stated go into the draft as stated; the drafter sees the rest, so they never turn into scope (25 T-19)
  const terms = draftTerms(text, new Date(), actor.settings.timezone);
  const req = { brief: terms.brief, fields, types, signal };
  const d = eng.draftJob ? await eng.draftJob(req) : draftByRules(req);
  if (d.outcome !== "answered") return d;
  const { draft } = d;
  const out = await saveDraft({ body: { title: draft.title, description: draft.description, fieldId: draft.fieldId, ...(draft.typeCode ? { jobTypeCode: draft.typeCode } : {}), criteria: draft.criteria.map((c) => ({ text: c })),
    ...(terms.price ? { price: terms.price, currency: terms.currency } : {}), ...(terms.deadline ? { deadline: terms.deadline } : {}) } }, { actor });
  if (!out.ok) return { outcome: "refused", reason: out.says, usage: d.usage };
  const id = (out.shows as { draftId: string }).draftId;
  const field = fields.find((f) => f.id === draft.fieldId)!;
  const type = types.find((t) => t.code === draft.typeCode);
  const price = terms.price ? fmt(toMinor(terms.price) ?? 0n, terms.currency!) : null;
  const due = terms.deadline ? fmtDate(wallToInstant(terms.deadline, actor.settings.timezone), actor.settings) : null;
  const kept = price && due ? `It keeps your price, ${price}, and your deadline, ${due}; check both on the form before you post` : price ? `It keeps your price, ${price}; set a deadline if there is one, and check both before you post` : due ? `It keeps your deadline, ${due}; set the price before you post` : "Set the price before you post";
  return {
    outcome: "answered", usage: d.usage,
    sources: [{ table: "job_drafts", id, label: `the draft "${draft.title.slice(0, 60)}"`, href: `/jobs/new?draft=${id}` }],
    text: `Drafted "${draft.title}" in ${field.name}${type ? `, as ${type.name}` : ""}, with ${draft.criteria.length} done criteria:\n${draft.criteria.map((c) => `- ${c}`).join("\n")}\n\nOpen the draft to edit it on the posting form. ${kept}; nothing is on the market yet.${d.by === "rules" ? " The criteria come from the parts of your description; sharpen them into checks you can make at handover." : ""}`,
  };
}

export const TOOLS: Tool[] = [
  {
    name: "screen_help", description: "What a screen of Pantara is for and what the member can do there. `screen` is a path like /money or a name like 'the money page'; `task` is something the member wants to do, like 'post a job', and names the screen that offers it.", input_schema: { type: "object", properties: { screen: { type: "string" }, task: { type: "string" } } },
    async run(i) {
      const s = String(i.screen ?? "").trim();
      const task = String(i.task ?? "").trim();
      if (task) {
        const hit = guideByTask(task);
        if (!hit) return { rows: 0, thin: true, sources: [], text: `No screen offers "${task}" in those words.` };
        return { rows: 1, thin: false, sources: [{ table: "screens", id: hit.g.path, label: hit.g.name, href: hit.g.path }], text: `${hit.line}: on ${hit.g.name}. ${hit.g.what}` };
      }
      const g = (s.startsWith("/") ? guideFor(s) : null) ?? guideByName(s);
      if (!g) return { rows: 0, thin: true, sources: [], text: `No screen answers to "${s}".` };
      return { rows: 1, thin: false, sources: [{ table: "screens", id: g.path, label: g.name, href: s.startsWith("/") && guideFor(s) ? s.split("?")[0]! : g.path }], text: sayGuide(g) };
    },
  },
  {
    name: "cut_objective", description: "Cut an objective into priced jobs through the Studio (the same act the Studio page uses; costs the Studio's credits). Returns the plan to edit and post; never posts.", input_schema: { type: "object", properties: { objective: { type: "string" } }, required: ["objective"] },
    async run(i, actor) {
      const out = await decompose({ objective: String(i.objective ?? "") }, { actor });
      if (!out.ok) return { rows: 0, thin: true, sources: [], text: out.says };
      const { planId, rows } = out.shows as { planId: string; rows: number };
      return { rows, thin: false, sources: [{ table: "studio_plans", id: planId, label: "open the plan", href: `/studio/${planId}` }], text: `${out.says} Open the plan to edit prices and rows, then post it as a project; nothing is on the market yet.` };
    },
  },
  {
    name: "waiting_on_me", description: "What waits on the asking company right now: jobs to move (deliver, confirm, answer, decide) and holds to fund.", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const [w, d] = await Promise.all([workList(actor.companyId!), dashboard(actor.companyId!)]);
      // the same rule as My Work: delivering before the poster funds is never pushed; a fund already among the moves is not said twice
      const moves = w.toMove.filter((j) => !j.fundWait).map((j) => ({ code: j.code, id: j.id, say: `${j.code} "${j.title}": ${j.move}${j.overdue ? ", overdue" : ""}` }));
      const funds = d.toFund.filter((h) => !moves.some((m) => m.code === h.code)).map((h) => ({ code: h.code, id: h.id, say: `${h.code}: fund ${fmt(h.amount, h.currency)}` }));
      const n = moves.length + funds.length;
      if (!n) return { rows: 1, thin: false, sources: [{ table: "screens", id: "/work", label: "My Work", href: "/work" }], text: "Nothing waits on you right now." };
      return { rows: n, thin: false, sources: [...moves.map((m) => ({ table: "jobs", id: m.id, label: m.code, href: `/jobs/${m.code}` })), ...funds.map((f) => ({ table: "holds", id: f.id, label: f.code, href: "/money" }))], text: `${n} thing${n === 1 ? "" : "s"} wait${n === 1 ? "s" : ""} on you: ${[...moves, ...funds].map((x) => x.say).join("; ")}.` };
    },
  },
  {
    name: "my_jobs", description: "The asking company's ongoing jobs (its text also gives how many the company ever posted and how those stand: use that for \"how many have I posted\"), both the ones it posted and the ones it holds (open, taken, delivered, disputed), each with its deadline, price and state; the Studio shows them as cards. Optional: text to match in a title or code, state to narrow to one.", input_schema: { type: "object", properties: { text: { type: "string" }, state: { type: "string", enum: ["open", "accepted", "delivered", "disputed"] } } },
    async run(i, actor) {
      const jobs = await ongoingCards(actor.companyId!, { text: i.text ? String(i.text) : undefined, state: i.state ? String(i.state) : undefined });
      const ever = i.text || i.state ? { total: 0, line: "" } : await postedEver(actor.companyId!); const all = ever.line;
      const counted = ever.total > jobs.length ? { counted: { table: "jobs", n: ever.total } } : {}; // the panel reads the count the answer gives (QA 2026-12-12 #50)
      if (!jobs.length) return { rows: 0, thin: true, sources: [], ...counted, text: `${all}No ongoing jobs match.` };
      return { rows: jobs.length, thin: false, jobs, ...counted, sources: jobs.map((j) => ({ table: "jobs", id: j.id, label: `${j.code} ${j.title}`, href: j.href })), text: `${all}${jobs.length} ongoing job${jobs.length === 1 ? "" : "s"}: ${jobs.map((j) => `${j.code} "${j.title}" (${j.side === "posted" ? "you posted" : "you hold"}, ${j.stateWord}, ${fmt(BigInt(j.price), j.currency)}${j.deadline ? `, due ${fmtDate(j.deadline)}` : ""}${j.next ? `; ${j.next}` : ""})`).join("; ")}.` };
    },
  },
  {
    name: "job_status", description: `One job by its code: J-, the field's two letters, then five characters, like ${JOB_CODE_EXAMPLE} (seven after the dash; never reject a code by its length, look it up). Its state in words, who posted and who holds it, the money, and what happens next for the asking company.`, input_schema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
    async run(i, actor) {
      const code = String(i.code ?? "").trim().toUpperCase();
      const j = await jobByCode(code, actor);
      // the code's shape comes from the generator (core/ids publicCode): a well-formed code that is not found is hidden or unknown, never "too long" (25 T-17)
      if (!j) return { rows: 0, thin: true, sources: [], text: `No job ${code} that you may see.${isJobCode(code) ? "" : ` A job code is J-, two letters and five characters, like ${JOB_CODE_EXAMPLE}.`}` };
      // whether a job is funded, and by how much, is told to its two sides only (P4-1; DEVIATIONS 2026-10-17)
      const party = j.viewerIsPoster || j.viewerIsHolder || !!actor.operator;
      const hold = party ? await db().selectFrom("holds").select(["id", "state", "amount", "currency", "rail", "rail_ref", "payer_sent_at", "rail_release_ref", "payee_minor", "fee_minor", "fee_held_minor"]).where("job_id", "=", j.id).orderBy("created_at", "desc").executeTakeFirst() : null;
      // money is said only to a party and only when some was held: a hold never funded was cancelled, not refunded (27 S-14)
      const held = !!hold && !["pending", "cancelled"].includes(hold.state);
      const back = j.state === "handed_back" && !j.decided_by_operator ? (await situationFacts(j.id)).takenBack : false;
      const refund = !held ? "" : hold!.state === "refunded" ? (hold!.rail_release_ref ? "; the money was returned to the poster" : "; the refund to the poster is pending") : "";
      const moneyMoves = held ? "; the money is being released" : "";
      const who = j.viewerIsPoster ? "you posted it" : j.viewerIsHolder ? "you took it" : `${j.poster_name} posted it`;
      const holder = j.holder_name ? `taken by ${j.viewerIsHolder ? "you" : j.holder_name}` : "nobody has taken it yet"; // "hold" is for money (26 C-7)
      const next: Record<string, string> = {
        open: j.viewerIsPoster ? "wait for applications, answer questions, decide offers, or invite a company" : "apply, counter-offer or ask a question",
        accepted: hold?.state === "pending" ? (hold.payer_sent_at ? (j.viewerIsPoster ? "you said the transfer is sent; an operator confirms when it arrives, then it is held" : "the poster says the transfer is sent; an operator confirms when it arrives; deliver when done")
          : j.viewerIsPoster ? (saysItIsSent(hold) ? `send the transfer quoting ${hold.rail_ref}, then say it is sent on Money; the holder works meanwhile` : "fund the hold on Money; the holder works meanwhile") : "the poster funds the hold; deliver when done") : j.viewerIsHolder ? "deliver, then mark it delivered" : "wait for delivery",
        delivered: j.viewerIsPoster ? "confirm it is done, or dispute" : "wait for the poster's tick",
        // an operator-decided dispute reaches confirmed/paid/handed_back without both ticking or the holder giving it up (0024)
        confirmed: j.decided_by_operator ? `an operator decided the dispute${moneyMoves}` : `both ticked${moneyMoves}`,
        paid: j.decided_by_operator ? `closed by an operator's decision on the dispute${party ? "; the invoices are on Money" : ""}` : `settled${party ? "; the invoices are on Money" : ""}`,
        disputed: held ? "the money is frozen until an operator decides" : "an operator decides it",
        handed_back: j.decided_by_operator ? `an operator decided the dispute for the poster${refund}` : `${back ? "the poster took it back undelivered" : "the holder gave it back"}${refund}`, withdrawn: "taken down by the poster", expired: "its deadline passed with nobody holding it",
      };
      const released = hold?.state === "split" && (j.viewerIsPoster || j.viewerIsHolder) ? BigInt(hold.payee_minor ?? 0) + BigInt(hold.fee_minor ?? 0) : null; // the two sides read what a split released (QA row 26)
      const share = released === null ? "" : j.viewerIsHolder ? `: ${fmt(BigInt(hold!.payee_minor ?? 0), hold!.currency)} to you${hold!.fee_held_minor !== null ? "" : " after the fee"}, ${fmt(BigInt(hold!.amount) - released, hold!.currency)} back to the poster` : `: ${fmt(released, hold!.currency)} released${hold!.fee_held_minor !== null ? " with Pantara's fee on it" : ""}, ${fmt(BigInt(hold!.amount) - released, hold!.currency)} back to you`;
      const money = hold ? `; ${fmt(hold.amount, hold.currency)} ${hold.state}${share}` : "";
      const shown = !party && j.state === "paid" ? "confirmed" : j.state; // settled is money: outside the two sides a paid job reads as confirmed, as the job page does (26 C-9)
      const jobs = j.viewerIsPoster || j.viewerIsHolder ? await ongoingCards(actor.companyId!, { code: j.code }) : [];
      return { rows: 1, thin: false, ...(jobs.length && { jobs }), sources: [{ table: "jobs", id: j.id, label: `${j.code} ${j.title}`, href: `/jobs/${j.code}` }], text: `${j.code} "${j.title}" is ${STATE_LABEL[shown] ?? shown}: ${who}, ${holder}${money}. Next: ${next[shown] ?? "nothing"}.` };
    },
  },
  {
    name: "compare_periods", description: "One field's median price over two windows of days, from settled work.", input_schema: { type: "object", properties: { field: { type: "string" }, daysA: { type: "number" }, daysB: { type: "number" } }, required: ["field", "daysA", "daysB"] },
    async run(i, actor) {
      const f = await fieldByName(String(i.field));
      if (!f) return { rows: 0, thin: true, sources: [], text: `"${i.field}" is not a field I know.` };
      const win = async (days: number) => (await stats({ field: f.id, days: Math.min(730, Math.max(7, Number(days))) }, actor))[0] ?? null; // sources name only jobs the asker may open (P4-3)
      const [a, b] = await Promise.all([win(Number(i.daysA)), win(Number(i.daysB))]);
      const say = (days: number, r: Awaited<ReturnType<typeof win>>) => !r || r.thin || r.p50 === null ? `last ${days} days: too few settled jobs to say (${r?.n ?? 0})` : `last ${days} days: median ${fmt(r.p50, r.currency)} from ${r.n}`;
      const bar = (days: number, r: Awaited<ReturnType<typeof win>>) => !r || r.thin || r.p50 === null ? [] : [{ label: `Last ${days} days`, minor: r.p50, currency: r.currency }];
      const chart = moneyBy((c) => `${f.name}: median settled price, ${c}`, [...bar(Number(i.daysA), a), ...bar(Number(i.daysB), b)]);
      return { rows: (a?.n ?? 0) + (b?.n ?? 0), thin: (!a || a.thin) && (!b || b.thin), ...(chart && { chart }), sources: [...(a?.sample ?? []), ...(b?.sample ?? [])].map((c) => ({ table: "jobs", id: c, label: c, href: `/jobs/${c}` })), text: `${f.name}, ${say(Number(i.daysA), a)}; ${say(Number(i.daysB), b)}.` };
    },
  },
  {
    name: "draft_job", description: "Draft a job posting from a description: title, field, job type, scope and its 'done' criteria, saved as a draft the member edits on the posting form. Never posts.", input_schema: { type: "object", properties: { brief: { type: "string" } }, required: ["brief"] },
    async run(i, actor) {
      const r = await draftJobFor(String(i.brief ?? ""), actor);
      return r.outcome === "answered" ? { rows: 1, thin: false, sources: r.sources, text: r.text } : { rows: 0, thin: true, sources: [], text: r.reason };
    },
  },
  {
    name: "my_deliveries", description: "Confirmed jobs the asking company delivered (held and confirmed by the counterparty).", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const rows = await db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.company_id").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "j.code", "j.title", "j.price", "j.currency", "j.confirmed_at", "c.name as poster", "f.name as field"]).where("j.holder_company_id", "=", actor.companyId!).where("j.state", "in", ["confirmed", "paid"])
        .where("j.decided_by_operator", "=", false) // confirmed by the counterparty only, not by an operator's decision (0024)
        .orderBy("j.confirmed_at", "desc").limit(50).execute();
      const by: Record<string, bigint> = {}; for (const r of rows) by[r.currency] = (by[r.currency] ?? 0n) + BigInt(r.price);
      const chart = moneyBy((c) => `What your confirmed deliveries were worth, by field, ${c}`, rows.map((r) => ({ label: r.field, minor: BigInt(r.price), currency: r.currency })));
      return { rows: rows.length, thin: rows.length === 0, ...(chart && { chart }), sources: rows.map((r) => ({ table: "jobs", id: r.id, label: `${r.code} ${r.title}`, href: `/jobs/${r.code}` })), text: rows.length ? `${rows.length} confirmed deliver${rows.length === 1 ? "y" : "ies"} worth ${Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ")}: ${rows.slice(0, 8).map((r) => `${r.code} "${r.title}" for ${r.poster} (${r.field}, ${fmt(r.price, r.currency)})`).join("; ")}.` : "No confirmed deliveries." };
    },
  },
  {
    name: "my_money", description: "What the asking company is owed, owes, has held and has settled, from the money ledger.", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const d = await dashboard(actor.companyId!);
      const sums = (t: Record<string, bigint>) => Object.entries(t).map(([c, v]) => fmt(v, c)).join(" · ") || "nothing";
      const who = (rows: typeof d.owed, from: boolean, n: number) => n ? ` (${n} job${n === 1 ? "" : "s"}: ${rows.slice(0, 4).map((h) => `${h.code} ${from ? "from" : "to"} ${from ? h.payer_name : h.payee_name ?? "the holder"}`).join(", ")}${n > 4 ? ", …" : ""})` : "";
      // in the Money page's own words and sets: money already held is never "owed", and what reaches you is after the fee
      // the lists are capped; every figure and count is over all the holds (25 F-3)
      const parts = [
        `To fund: ${sums(d.direction.toFund)}${who(d.toFund, false, d.n.toFund)}`,
        d.n.toTick > 0 && `Waiting on your tick: ${sums(d.sums.toTick)}${who(d.toTick, false, d.n.toTick)}, already paid in and held`,
        `You paid in, held: ${sums(d.direction.paidInHeld)}`,
        // held for work is not owed until it is delivered and ticked (26 C-26: "you are owed £900" for a job not delivered)
        `Held for your work, paid to you once it is delivered and both sides tick: ${sums(d.direction.heldForYouNow)}${who(d.heldForYouNow, true, d.n.heldForYouNow)}${d.n.heldForYouNow ? ", before the fee" : ""}`,
        `Owed to you now (delivered, ticked or released): ${sums(d.totals.owed)}`,
        d.n.beingSent > 0 && `Released, being confirmed: ${sums(d.sums.beingSent)}`,
        `Paid to you: ${sums(d.direction.received)}${d.n.received ? ", after the fee" : ""}`,
        `Paid by you: ${sums(d.direction.paidOut)}`,
        `Ready to pay out: ${sums(Object.fromEntries(Object.entries(d.available).filter(([, v]) => v !== 0n)))}`,
        Object.keys(d.payoutsRequested).length > 0 && `Payout requested, not yet in your bank: ${sums(d.payoutsRequested)}`,
      ].filter(Boolean);
      const chart = moneyChart([
        { label: "To fund", sums: d.direction.toFund, href: "/money" }, { label: "You paid in, held", sums: d.direction.paidInHeld, href: "/money" },
        { label: "Held for your work", sums: d.direction.heldForYouNow, href: "/money" }, { label: "Owed to you now", sums: d.totals.owed, href: "/money" },
        { label: "Paid to you", sums: d.direction.received, href: "/money" }, { label: "Paid by you", sums: d.direction.paidOut, href: "/money" },
      ]);
      return { rows: d.n.all, thin: d.n.all === 0, ...(chart && { chart }), counted: { table: "holds", n: d.n.all }, sources: d.holds.slice(0, 20).map((h) => ({ table: "holds", id: h.id, label: `${h.code} ${stateWord("hold", h.state)}`, href: `/jobs/${h.code}` })), text: d.n.all ? `${parts.join(". ")}.` : "No money has moved through held funds yet." };
    },
  },
  {
    name: "my_score", description: "The asking company's public score with every component and what moved it.", input_schema: { type: "object", properties: {} },
    async run(_i, actor) {
      const s = await computeScore(db(), actor.companyId!);
      const hist = await db().selectFrom("score_history").select(["id", "score", "at"]).where("company_id", "=", actor.companyId!).orderBy("at", "desc").limit(5).execute();
      const c = s.components;
      // the four parts and what is taken off (Checklist 69-71), as the record prints them
      const pe = c.people ?? { points: 0, of: 15, claims: 0, contacts: 0 }; const off = c.conduct;
      const chart = scoreChart(s.score, [{ label: "Checked officially", points: c.identity.points, max: c.identity.of ?? 25 }, { label: "Confirmed by clients", points: c.delivery.points, max: c.delivery.of ?? 40 }, { label: "Confirmed by people", points: pe.points, max: pe.of }, { label: "Paying on time", points: c.paying.points, max: c.paying.of ?? 20 }]);
      const offWords = off ? [off.upheld && `${off.upheld} upheld ${off.upheld === 1 ? "report" : "reports"}`, off.withdrawn && `${off.withdrawn} withdrawn after asks`, off.cancelled && `${off.cancelled} cancelled after approval`, off.unpaid && `${off.unpaid} unpaid ${off.unpaid === 1 ? "invoice" : "invoices"}`, off.raises && `${off.raises} raise taken down`, off.falseVouches && `${off.falseVouches} vouch for a line proven false`].filter(Boolean).join(", ") : "";
      return { rows: 1 + hist.length, thin: false, chart, sources: [{ table: "companies", id: actor.companyId!, label: "your record", href: `/record/${actor.companyHandle}` }, ...hist.map((h) => ({ table: "score_history", id: h.id, label: `score ${h.score}`, href: `/record/${actor.companyHandle}/history` }))], text: `Score ${s.score}/100: checked officially ${c.identity.points}/${c.identity.of ?? 25} (${[c.identity.emailProven && "email", c.identity.identityPassed && "identity", c.identity.entityPassed && "company register", c.identity.workEmail && "work email", c.identity.licence && "licence register", c.identity.raise && "closed raise"].filter(Boolean).join(", ") || "nothing checked yet"}), confirmed by clients ${c.delivery.points}/${c.delivery.of ?? 40} (${c.delivery.confirmed} confirmed, ${c.delivery.failures} failed, ${c.delivery.counterparties} clients${c.delivery.onlyTakes ? "; only takes work, so up to 60" : ""}), confirmed by people ${pe.points}/${pe.of} (${pe.claims} lines${pe.contacts ? `, ${pe.contacts} from contacts not counted` : ""}), paying on time ${c.paying.points}/${c.paying.of ?? 20} (${c.paying.posted >= 3 ? `${c.paying.onTime} of ${c.paying.posted} on time` : "under three jobs posted"}).${off?.points ? ` ${off.points} taken off: ${offWords}.` : ""}${c.delivery.unverified ? ` ${c.delivery.unverified} confirmed for clients not verified, not counted.` : ""} What a company says about itself, recommendations and follows add nothing.` };
    },
  },
  {
    name: "market_prices", description: "What a field of work settles at on the platform: median, spread, sample size.", input_schema: { type: "object", properties: { field: { type: "string", description: "field id (PR, SC, FE…) or name" } }, required: ["field"] },
    async run(i, actor) {
      const f = await fieldByName(String(i.field ?? "")); if (!f) return { rows: 0, thin: true, sources: [], text: `No field called "${i.field}".` };
      const t = await typicalPrice(f.id, null, "GBP", actor); // the figure counts only real jobs the asker may see (24 E-6, E-16)
      const sources = await db().selectFrom("jobs").select(["id", "code"]).where("code", "in", t.sample.length ? t.sample : ["-"]).execute();
      const chart = pricesFrom([{ fieldId: f.id, fieldName: f.name, ...t }]);
      return { rows: t.n, thin: t.thin, ...(chart && { chart }), sources: sources.map((s) => ({ table: "jobs", id: s.id, label: s.code, href: `/jobs/${s.code}` })), text: t.thin ? `${f.name}: only ${t.n} settled job${t.n === 1 ? "" : "s"}, too few to state a price.` : `${f.name} settles at a median of ${fmt(t.p50!, t.currency)}${await aboutIn(t.p50!, t.currency, actor.settings?.currency)} (p25 ${fmt(t.p25!, t.currency)}, p75 ${fmt(t.p75!, t.currency)}) from ${t.n} confirmed jobs.` };
    },
  },
  {
    name: "company", description: "A company's record (score, confirmed deliveries, trade, location) by its handle or its name, in any case; the nearest listed match is found, and a demonstration company is labelled.", input_schema: { type: "object", properties: { handle: { type: "string", description: "a handle like kestrel-audits, or a name like Kestrel Audits" } }, required: ["handle"] },
    async run(i, actor) {
      const asked = String(i.handle ?? i.name ?? "").trim();
      const { row, several } = await companyNamed(asked);
      if (several.length) return { rows: 0, thin: true, sources: [], text: `Several listed companies match "${asked}": ${several.map((c) => `${c.name} (@${c.handle})`).join(", ")}. Which one?` };
      if (!row) return { rows: 0, thin: true, sources: [], text: `No listed company is called "${asked}", by handle or by name.` };
      const c = (await redactForViewer(db(), actor, [row]))[0]!; // the record's own rule: a hidden trade, location or score is not told (P1-1, P4-2)
      const n = await db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("holder_company_id", "=", c.id)
        .where(deliverySql()).executeTakeFirstOrThrow(); // the record's count (0024, 24 E-16, 26 Q-12)
      return { rows: 1, thin: false, sources: [{ table: "companies", id: c.id, label: `${c.name}${c.demo ? " (demo)" : ""}`, href: `/record/${c.handle}` }], text: `${c.name}${c.demo ? " (a demonstration company, from the generated dataset)" : ""} (@${c.handle}): ${c.score !== null ? `score ${c.score}, ` : ""}${Number(n.n)} confirmed deliveries${c.trade ? `, ${c.trade}` : ""}${c.location ? `, ${c.location}` : ""}.` };
    },
  },
  {
    name: "compare", description: "Compare two companies (each by handle or name: score, confirmed deliveries), or two fields by what settled work pays.", input_schema: { type: "object", properties: { a: { type: "string" }, b: { type: "string" } }, required: ["a", "b"] },
    async run(i, actor) {
      const one = TOOLS.find((t) => t.name === "company")!;
      const [a, b] = await Promise.all([one.run({ handle: i.a }, actor), one.run({ handle: i.b }, actor)]);
      if (a.rows > 0 && b.rows > 0) {
        // the score each record shows this viewer (redacted as the company tool reads it); a hidden score is left off the chart
        const seen = await Promise.all([i.a, i.b].map(async (h) => { const { row } = await companyNamed(String(h ?? "").trim()); return row ? (await redactForViewer(db(), actor, [row]))[0]! : null; }));
        const scored = seen.filter((c): c is NonNullable<typeof c> => !!c && c.score !== null);
        const chart = scored.length === 2 ? { kind: "bars" as const, unit: "points" as const, title: "Score out of 100", rows: scored.map((c) => ({ label: c.name, value: String(c.score), max: "100", href: `/record/${c.handle}` })) } : null;
        return { rows: 2, thin: false, ...(chart && { chart }), sources: [...a.sources, ...b.sources], text: `${a.text} ${b.text}` };
      }
      // not two companies: two fields, compared on what settled work pays (SPEC §The assistant · 6)
      const [fa, fb] = await Promise.all([fieldByName(String(i.a)), fieldByName(String(i.b))]);
      if (fa && fb) {
        const [ta, tb] = await Promise.all([typicalPrice(fa.id, null, "GBP", actor), typicalPrice(fb.id, null, "GBP", actor)]);
        const say = async (f: { name: string }, t: Awaited<ReturnType<typeof typicalPrice>>) => t.thin ? `${f.name}: too few settled jobs to say (${t.n})` : `${f.name}: median ${fmt(t.p50!, t.currency)}${await aboutIn(t.p50!, t.currency, actor.settings?.currency)} from ${t.n} settled jobs`;
        const chart = pricesFrom([{ fieldId: fa.id, fieldName: fa.name, ...ta }, { fieldId: fb.id, fieldName: fb.name, ...tb }]);
        return { rows: ta.n + tb.n, thin: ta.thin && tb.thin, ...(chart && { chart }), sources: [...ta.sample, ...tb.sample].map((c) => ({ table: "jobs", id: c, label: c, href: `/jobs/${c}` })), text: `${await say(fa, ta)}. ${await say(fb, tb)}.` };
      }
      // one company found and the other not: say which, from the record, rather than nothing
      if (a.rows + b.rows > 0) return { rows: a.rows + b.rows, thin: false, sources: [...a.sources, ...b.sources], text: `${a.text} ${b.text}` };
      return { rows: 0, thin: true, sources: [], text: `I know neither "${i.a}" nor "${i.b}" as a listed company or a field.` };
    },
  },
  {
    name: "suppliers_for_field", description: "Companies that have delivered confirmed work in a field, most first.", input_schema: { type: "object", properties: { field: { type: "string" } }, required: ["field"] },
    async run(i, actor) {
      const f = await fieldByName(String(i.field ?? "")); if (!f) return { rows: 0, thin: true, sources: [], text: `No field called "${i.field}".` };
      const probe = await db().selectFrom("jobs").select("id").where("field_id", "=", f.id).where("company_id", "=", actor.companyId!).where("state", "=", "open").executeTakeFirst();
      // the directory's own rule: only listed companies, and a score only where this asker may see it (P1-1, P1-3, P4-2)
      const rows = probe ? await suppliersFor(probe.id, 10, actor) : await suppliersInField(f.id, { exclude: actor.companyId, limit: 10 }, actor);
      const chart = countBars(`Confirmed deliveries in ${f.name}`, rows.map((r) => ({ label: r.name, n: Number(r.n), href: `/record/${r.handle}`, ...(r.score !== null && { note: `score ${r.score}` }) })));
      return { rows: rows.length, thin: rows.length === 0, ...(chart && { chart }), sources: rows.map((r) => ({ table: "companies", id: r.id, label: r.name, href: `/record/${r.handle}` })), text: rows.length ? `${f.name}: ${rows.map((r) => `${r.name} (${r.n} delivered${r.score !== null ? `, score ${r.score}` : ""})`).join("; ")}.` : `Nobody has delivered confirmed work in ${f.name} yet.` };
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
      const chart = moneyBy((c) => `${f.name}: open jobs paying most, ${c}`, top.map((j) => ({ label: `${j.code} ${j.title}`.slice(0, 60), minor: BigInt(j.price), currency: j.currency, href: `/jobs/${j.code}` })));
      return { rows: top.length, thin: false, ...(chart && { chart }), sources: top.map((j) => ({ table: "jobs", id: j.id, label: j.code, href: `/jobs/${j.code}` })), text: `${f.name}, open and paying most: ${top.map((j) => `${j.code} ${fmt(j.price, j.currency)} (${j.title})`).join("; ")}.` };
    },
  },
];

export const toolByName = (n: string) => TOOLS.find((t) => t.name === n) ?? null;
