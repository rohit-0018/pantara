// The Studio's conversation over the Messages API, streamed (design/29 §The agent loop): words reach the member as they are written, tool
// calls go to the agent's catalogue, rounds are capped. The system prompt and the tool list are cached: both are large and the same for
// every turn, and so is the conversation so far, which each round of the tool loop sends again. With no key it says so, and the agent
// answers through its floor instead.
import { modelFor } from "./routing";
import { TAKE_RATE_RULE } from "@/core/money";
import { providerOf, modelChoices } from "./models";
import { env } from "../env";
import type { ConverseRequest, ConverseResult, Source, Usage } from "../ports/engine";
import { log } from "../log";
import { modelError, isUnavailable, ModelUnavailable, outReason } from "./unavailable";
import { modelKey, ownKey } from "./keys";
import { studioTools } from "../agent/switches";
import { anthropic, billedInput, cacheTail } from "./anthropic";
import { docContent } from "../documents";

type Cite = { url?: string; title?: string };
type Block = { type: "text"; text: string; citations?: Cite[] } | { type: "tool_use"; id: string; name: string; input: Record<string, unknown>; /** its input did not parse */ bad?: true }
  | { type: "server_tool_use"; id: string; name: string; input: Record<string, unknown> } | { type: "web_search_tool_result"; tool_use_id: string; content: unknown }
  /** any other block (thinking, the search's own code runs and their results): sent back as it came, or the next round is a 400 */ | { type: "kept"; block: Record<string, unknown> };
/** A reply's blocks as the next round sends them back: every block the API wrote, unchanged; an empty text block is a 400. */
export const sentBack = (content: Block[]): unknown[] => content.filter((b) => b.type !== "text" || b.text.trim()).map((b) => (b.type === "kept" ? b.block : b));
export type Streamed = { content: Block[]; stop: string | null; usage: { input: number; output: number; /** the input whole, and the cached parts of it, in tokens */ raw?: number; cacheRead?: number; cacheWrite?: number }; /** web searches the server ran */ searches: number };

/** What a thinking turn may spend thinking, each round (design/31 G3); the round's max_tokens is this above the usual 8,000. */
export const THINKING_BUDGET = 4000;

/** Anthropic's server-side web search (design/09 §Web search): it runs and answers inside the same streamed message. */
export const WEB_SEARCH = { type: "web_search_20260209", name: "web_search", max_uses: 8 };
/** OpenRouter has no web_search tool for other models; its web plugin searches for any of them and cites on the text blocks (2026-11-19). $4 per 1,000 results; 5 a round, $0.02 (client call 2026-11-21, 01:18:09: more references). */
export const OPENROUTER_SEARCH = { plugins: [{ id: "web", max_results: 5 }] };
export const viaOpenRouter = (): boolean => /openrouter\.ai/i.test(modelKey()?.base ?? "");
export const WEB_SEARCH_LINE = "Search the web whenever fresh or outside facts would make the answer better (markets, competitors, prices, rules, news, how something is done today) and cite what you used; never present a searched fact without its source. Use official sources first (government, regulators and official statistics: GOV.UK, ONS, HMRC, Companies House, the trade's regulator), then trade bodies, and a blog or news page only where neither has the fact, saying so. Say how sure you are of each figure that matters: sure (an official source, or sources that agree), fair (one other source) or a rough guess (what is usual, no source). Do not search for what the record or the plan already answers."
  // the cut itself cannot search, so the conversation does it first and hands the facts on (client call 2026-11-07)
  + " Before studio_decompose for a business in a real place or market (a cafe in Central London, a shop in Leeds), search the web once for the market facts that change the jobs (rent, fit-out and set-up costs, licences) and pass the few that matter in its `facts`, one per line, each ending with its source url.";

/** Capital is work the Studio cuts like any other (client call 2026-11-07, Capital Tab): it was refusing "raise money for equity". */
/** A competition (client call 2026-11-07, 20:25; jobs/acts/competition.ts). */
export const COMPETITION_LINE = "A competition is a job with a prize pool: companies send entries until the deadline and the member picks the winner, who gets the whole prize (\"find the best developer on Pantara for a £10,000 prize\"). Offer it when the member wants the best of several attempts rather than one company hired; post it with jobs_post and competition true: the price is the prize, a deadline is required (entries close then), the prize is paid in at posting with Pantara's fee on top, and once posted it can go on the Wire with feed_post.";
/** Pantara's fee and the plan's money (client chat 2026-12-07, Kirill's screenshot): asked what to charge, the profit per order and the orders
 *  to earn the cost back, the Studio said it had no figure for the fee and added the row prices itself, Pantara AI's included (£1,782 where
 *  the member read £1,412). The rule comes from TAKE_RATE; the totals from studio_plan's money, worked out in code. */
export const FEE_LINE = `${TAKE_RATE_RULE} Never say the fee is unknown. A plan's money comes from studio_plan: each row's fee, and money.all (every market job) or money.toPost (the jobs not yet posted), per currency as work, fee and youPay. A row with paidIn "credits" is made by Pantara AI and paid in credits: leave its price out of every money figure. An unposted USDC row's figures assume Pantara's escrow (no fee on top); its feeIfPaidOutside is the fee if the member posts it to be paid outside Pantara, so say which you used. Never add row prices up yourself. When the member asks you to work something out with the plan's money or a job's fee (what to charge, profit per order, how many orders earn the cost back), read studio_plan, use those figures and the member's own numbers, show the sum in one line and give the answer; ask only for a figure only they know (their price, their volume), and when they gave a total that differs from money, say which jobs make the difference. For profit, margin, payback or break-even, call money_breakEven with the member's price (and a plan's id for its cost) and say its figures.`;
export const CAPITAL_LINE = "Raising money is part of a plan like any other work: when the member wants to raise money, sell equity for cash, take investors or a loan, or the objective plainly needs money they do not have, include it in the cut as a capital job (field Capital: equity for cash, or a raise or loan), and never say Pantara cannot do it; to add one to a plan, studio_editRows `add` a row with fieldId CP. A capital job goes to the Capital tab, where only accepted raisers (a passed investor check) post it; until then it shows locked in the plan. Pantara does not hold investors' money or give investment advice, so never advise on terms or valuation; it does make the job.";

/** Budget first (user decision 2026-11-08): the cut splits it across the jobs. */
export const BUDGET_LINE = "Before cutting a new objective, know its budget: unless the member already said one, include in ask_member a question \"What is your budget?\" with five or six bands that fit the work, from small to large, and \"I don't know\", and pass it as studio_decompose's `budget` (whole units: the figure the member typed, or the figure in the band they picked, so \"Up to £50,000\" is 50000; never one of your own; left out for \"I don't know\"; a band that is a floor, such as \"Over £100,000\", is passed as that figure and the objective says \"a budget of at least £100,000\"; a figure in another currency than the company's is passed as typed with its code as `budgetCurrency`, never converted, so \"₹8 lakh\" is budget 800000 and budgetCurrency \"INR\"). Money to be raised is not the budget: when the member wants to raise money and has not said how much, also ask \"How much do you want to raise?\" with bands and \"I don't know\", and pass their answer as studio_decompose's `raise` (whole units, the top of the band). Pass `raise` only from the member's own answer or an amount they typed; for \"I don't know\" or no answer leave it out, never fill it from the budget or a guess, and never write an amount to raise into the objective.";

/** Pure over the bytes: one streamed message into its blocks, the stop reason and the usage, each text delta passed on as it comes. */
/** What the model is told when the member attaches files: only this turn sees them, so it says what each is and what it used. */
export const docsLine = (names: string[]) => `The member attached ${names.length === 1 ? "a file" : `${names.length} files`} to this message (${names.join(", ")}). Read ${names.length === 1 ? "it" : "them"} and use what is relevant. Only this turn sees ${names.length === 1 ? "the file" : "the files"}: later turns read only your words, so open your reply with one short line per file saying what it is and the facts from it you are using. Never invent what a file does not say; if it cannot be read, say so.`;

export async function readMessageStream(body: ReadableStream<Uint8Array>, onText: (d: string) => void, onTool?: (name: string) => void): Promise<Streamed> {
  const blocks: (Block & { json?: string })[] = [];
  let stop: string | null = null; const usage = { input: 0, output: 0, raw: 0, cacheRead: 0, cacheWrite: 0 }; let searches = 0;
  const reader = body.getReader(); const dec = new TextDecoder(); let buf = "";
  const take = (data: string) => {
    let e: Record<string, unknown>;
    try { e = JSON.parse(data); } catch { return; }
    const t = e.type as string;
    if (t === "message_start") {
      const u = (e.message as { usage?: Parameters<typeof billedInput>[0] })?.usage;
      usage.input += billedInput(u); usage.cacheRead += u?.cache_read_input_tokens ?? 0; usage.cacheWrite += u?.cache_creation_input_tokens ?? 0;
      usage.raw += (u?.input_tokens ?? 0) + (u?.cache_read_input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0);
    }
    else if (t === "content_block_start") {
      const b = e.content_block as { type: string; id?: string; name?: string; tool_use_id?: string; content?: unknown };
      blocks[e.index as number] = b.type === "tool_use" || b.type === "server_tool_use" ? { ...b, type: b.type as "tool_use" | "server_tool_use", id: b.id!, name: b.name!, input: {}, json: "" }
        : b.type === "web_search_tool_result" ? { ...b, type: "web_search_tool_result", tool_use_id: b.tool_use_id!, content: b.content } : b.type === "text" ? { type: "text", text: "" } : { type: "kept", block: { ...b } };
      if (b.type === "tool_use" || b.type === "server_tool_use") onTool?.(b.name!);
    } else if (t === "content_block_delta") {
      const d = e.delta as { type: string; text?: string; partial_json?: string; citation?: Cite; thinking?: string; signature?: string }; const b = blocks[e.index as number];
      if (!b) return;
      if (b.type === "kept") { if (d.type === "thinking_delta") b.block.thinking = `${b.block.thinking ?? ""}${d.thinking ?? ""}`; if (d.type === "signature_delta") b.block.signature = `${b.block.signature ?? ""}${d.signature ?? ""}`; return; }
      if (d.type === "text_delta" && b.type === "text") { b.text += d.text ?? ""; onText(d.text ?? ""); }
      if (d.type === "citations_delta" && b.type === "text" && d.citation) (b.citations ??= []).push(d.citation);
      if (d.type === "input_json_delta" && (b.type === "tool_use" || b.type === "server_tool_use")) b.json = (b.json ?? "") + (d.partial_json ?? "");
    } else if (t === "content_block_stop") {
      const b = blocks[e.index as number];
      if (b?.type === "tool_use" || b?.type === "server_tool_use") { try { b.input = b.json ? JSON.parse(b.json) : {}; } catch { b.input = {}; if (b.type === "tool_use") b.bad = true; } delete b.json; }
    } else if (t === "message_delta") {
      const u = e.usage as { output_tokens?: number; server_tool_use?: { web_search_requests?: number } } | undefined;
      stop = (e.delta as { stop_reason?: string })?.stop_reason ?? stop; usage.output += u?.output_tokens ?? 0; searches = u?.server_tool_use?.web_search_requests ?? searches;
    }
    else if (t === "error") { // an outage mid-stream (no credit, overloaded) is the model out of reach, as before the first byte (QA 2026-11-14)
      const err = e.error as { type?: string; message?: string } | undefined; const why = JSON.stringify(err).slice(0, 300);
      throw /overloaded|rate_limit|api_error|credit balance|billing/i.test(`${err?.type} ${err?.message}`) ? new ModelUnavailable(529, why) : new Error(`anthropic stream: ${why}`);
    }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i); buf = buf.slice(i + 2);
      const data = frame.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (data) take(data);
    }
    if (done) break;
  }
  return { content: blocks.filter(Boolean).map((b) => { const { json: _json, ...rest } = b as Block & { json?: string }; return rest as Block; }), stop, usage, searches };
}

export const STEPS_CAP = "I stopped there: that was as many steps as one turn takes. Say \"go on\" to continue.";
/** Steps a turn takes before it writes up (research and tools together); the write-up is one more, with no tool (Checklist 34). */
export const TURN_ROUNDS = 16;
/** How often a search loop the server paused is carried on in one turn: research runs to its end (Checklist 34). */
export const PAUSE_RESUMES = 8;
/** Sent with the last step's results: the turn writes up what it has rather than stopping halfway (Checklist 34: research finishes). */
export const WRAP_UP = "That was the last step this turn takes. Write the answer for the member now, in full: what you found or did, with its sources, and what is still open. Call no tool.";
/** Sent once when a model stops after a tool round with nothing for the member. */
export const SILENT_NUDGE = "You ended the turn with nothing for the member to read. Answer them now in plain words: what you found or did, and what happens next. Call a tool only if a step you said you would take is still undone.";

/** The nudged round failed: out of reach with nothing said lets the rules answer, as a first-round failure does; anything else ends with what was said. */
function nudgeFailed(e: unknown, said: string, usage: Usage): ConverseResult {
  log.warn({ err: String((e as Error)?.message ?? e).slice(0, 300) }, "nudged round failed");
  return isUnavailable(e) && !said.trim() ? { outcome: "error", reason: outReason(e), usage } : { outcome: "answered", text: said.trim(), usage };
}

/** Waits before a private model rate-limited at its provider is asked again; then the member is told it is busy. */
export const PRIVATE_RETRY_MS = [1500, 4000];
export function _setPrivateRetryForTests(ms: number[]) { PRIVATE_RETRY_MS.splice(0, PRIVATE_RETRY_MS.length, ...ms); }
/** The model dropped out after a tool round: the note is streamed (only streamed words reach the member), and with nothing said before it
 *  the turn is a refusal, so its credits come back (prod 2026-12-01: an empty "answered" turn charged a credit for "No answer came back"). */
function stoppedPartway(req: ConverseRequest, said: string, usage: Usage): ConverseResult {
  const note = `${said.trim() && !said.endsWith("\n") ? "\n\n" : ""}The model stopped answering partway${said.trim() ? "; what is above stands" : ", so nothing was changed"}. Ask again in a moment.`;
  req.onText(note);
  return said.trim() ? { outcome: "answered", text: `${said.trim()}\n\n${note.trim()}`, usage } : { outcome: "refused", reason: note.trim(), usage };
}
/** A private model busy at its own provider: said in plain words, with what to do, and refunded when nothing was said. */
function busy(req: ConverseRequest, said: string, usage: Usage, name: string): ConverseResult {
  const note = `${said.trim() && !said.endsWith("\n") ? "\n\n" : ""}${name} is busy at its provider right now, so it could not finish this reply.${said.trim() ? " Everything above was done and is kept." : " Nothing was changed or charged."} Pick another model below, or ask again in a minute.`;
  req.onText(note);
  return said.trim() ? { outcome: "answered", text: `${said.trim()}\n\n${note.trim()}`, usage } : { outcome: "refused", reason: note.trim(), usage };
}
const label = (model: string) => modelChoices().find((c) => c.id === model)?.label ?? "The model";

export async function converseWithClaude(req: ConverseRequest): Promise<ConverseResult> {
  const key = modelKey()?.key;
  if (!key) return { outcome: "error", reason: "no-model" };
  let model = req.model ?? modelFor("chat"); let fellBack = false; let privateTries = 0;
  const toolsWith = (search: boolean) => { const all = search && !viaOpenRouter() ? [...req.tools, WEB_SEARCH] : req.tools; return all.map((t, i) => (i === all.length - 1 ? { ...t, cache_control: { type: "ephemeral" } } : t)); };
  // a private model (models.ts providerOf) never searches: OpenRouter's web plugin would send the member's words to its search provider
  const sealed = "provider" in providerOf(model);
  let searching = env().ENGINE_WEB_SEARCH && !sealed; let tools = toolsWith(searching); let system = sealed ? req.system.replace(`\n${WEB_SEARCH_LINE}`, "") : req.system;
  // the rules stay the same turn to turn and are cached; the project, the digest and the other chats after them change (call 2026-12-07)
  const tail = req.staticChars ? req.system.slice(req.staticChars) : "";
  if (tail) system = system.slice(0, system.length - tail.length);
  // turns of one side in a row (an answer, then the note of what a Confirm did) are one message; the first is always the member's
  const turns = [...req.history.map((h) => ({ role: h.role === "member" ? "user" : "assistant", content: h.body.trim() || "(no words)" })), { role: "user", content: req.message.slice(0, 16000) }];
  const messages: unknown[] = turns.reduce<{ role: string; content: string }[]>((out, t) => {
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content += `\n\n${t.content}`; else if (out.length || t.role === "user") out.push({ ...t });
    return out;
  }, []);
  // files attached to this message ride on its last user turn as document and image blocks, ahead of the words (core/documents)
  const docs = req.documents ?? [];
  if (docs.length) {
    const last = messages[messages.length - 1] as { role: string; content: unknown };
    last.content = [...docContent(docs), { type: "text", text: String(last.content) }];
    system = `${system}\n${docsLine(docs.map((d) => d.name))}`;
  }
  // extended thinking (design/31 G3), when an operator switched it on and the model is Claude's; a 400 for it turns it off for the turn
  let thinking = (await studioTools().catch(() => ({ thinking: false }))).thinking && /claude|anthropic/i.test(ownKey()?.model ?? model);
  let effort = req.effort;
  let usage: Usage = { inputTokens: 0, outputTokens: 0, model };
  let said = ""; let unread = false; let resumes = 0; let nudged = false; const seen = new Set<string>();
  const cap = req.maxRounds ?? TURN_ROUNDS;
  for (let round = 0; round <= cap; round++) {
    // past the cap one more step writes up with no tool: tools stay defined (earlier steps used them) but none may be called (work.ts does the same)
    const writeUp = round === cap;
    if (writeUp && cap <= 1) break; // a one-step reader has nothing to write up
    // replies on record top out near 4,000 output tokens (p95 2,500; engine_calls to 2026-11-16); OpenRouter pre-authorises the whole ceiling against the balance
    const res = await anthropic({ model, max_tokens: thinking ? 8000 + THINKING_BUDGET : 8000, ...(thinking && { thinking: { type: "enabled", budget_tokens: THINKING_BUDGET } }), stream: true, ...(effort && { output_config: { effort } }), tools, ...(writeUp && { tool_choice: { type: "none" } }), ...(searching && viaOpenRouter() && !sealed ? OPENROUTER_SEARCH : {}), ...(viaOpenRouter() ? providerOf(model) : {}), messages: cacheTail(messages as { role: string; content: unknown }[]), system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }, ...(tail.trim() ? [{ type: "text", text: tail }] : [])] }, req.signal);
    if (!res.ok || !res.body) {
      const e = await modelError(res);
      if (nudged) return nudgeFailed(e, said, usage);
      // out of reach before a word or a tool: the agent answers this turn through its floor; after some, what was said stands
      // search turned off for the key's organisation is a 400: the turn answers without the web rather than failing (design/09)
      if (effort && res.status === 400 && !isUnavailable(e)) { effort = undefined; log.warn({ err: e.message }, "effort refused by the API; answering at the model's default"); round--; continue; }
      if (thinking && res.status === 400 && !isUnavailable(e)) { thinking = false; log.warn({ err: e.message }, "thinking refused by the API; answering without it"); round--; continue; }
      if (searching && res.status === 400 && !isUnavailable(e)) { searching = false; tools = toolsWith(false); system = system.replace(`\n${WEB_SEARCH_LINE}`, ""); log.warn({ err: e.message }, "web search refused by the API; answering without it"); round--; continue; }
      // a picked model rate-limited at its provider (prod 2026-12-01: GLM 5.3 Flash 429 after a tool round, read as "No answer came back"):
      // a public model hands the turn to the default chat model once; a private one never leaves its provider, so the member is told
      if (isUnavailable(e) && e.status === 429 && !ownKey() && !fellBack && model !== modelFor("chat") && !/daily_budget_spent/.test(e.why)) {
        if (!sealed) { fellBack = true; log.warn({ from: model, to: modelFor("chat") }, "picked model rate-limited; answering on the default model"); model = modelFor("chat"); usage = { ...usage, model }; round--; continue; }
        // stays on its own provider: a short spike at OpenRouter's shared allowance usually clears in seconds (prod 2026-12-01)
        if (privateTries < PRIVATE_RETRY_MS.length) { await new Promise((r) => setTimeout(r, PRIVATE_RETRY_MS[privateTries++])); round--; continue; }
        return busy(req, said, usage, label(model));
      }
      if (isUnavailable(e)) return round === 0 && !said ? { outcome: "error", reason: outReason(e) } : stoppedPartway(req, said, usage);
      // a model that reads no pictures (OpenRouter 404s it) or a picture the API will not take is said in a sentence, refunded (Studio as Claude, 2026-11-26)
      if (round === 0 && !said && (res.status === 400 || res.status === 404) && docs.some((d) => d.kind === "image")) { const note = "The model could not read the attached image: pick a Claude model in the list, or send a smaller PNG, JPEG, WebP or GIF."; req.onText(note); log.warn({ status: res.status, err: e.message, model }, "image refused by the model"); return { outcome: "refused", reason: note }; }
      throw e;
    }
    privateTries = 0; // each round gets its own retries: a spike early in the turn no longer leaves the last round none (prod 2026-12-04)
    let m: Streamed;
    try { m = await readMessageStream(res.body, (d) => { said += d; req.onText(d); }, req.onTool); }
    catch (e) { if (nudged) return nudgeFailed(e, said, usage); if (!isUnavailable(e)) throw e; return round === 0 && !said ? { outcome: "error", reason: outReason(e) } : stoppedPartway(req, said, usage); }
    usage = { inputTokens: usage.inputTokens + m.usage.input, outputTokens: usage.outputTokens + m.usage.output, model, context: usage.context ?? m.usage.raw };
    log.info({ round, model, input: m.usage.raw, cacheRead: m.usage.cacheRead, cacheWrite: m.usage.cacheWrite }, "studio turn step tokens");
    if (m.searches) log.info({ searches: m.searches, model }, "studio web searches"); // $10 per 1,000, outside the token ledger (design/09)
    // the pages the reply cited; a reply that names its sources in words only cites none, so the pages the search returned stand in (client call 2026-11-07)
    const found = m.content.flatMap((b) => (b.type === "web_search_tool_result" && Array.isArray(b.content) ? (b.content as Cite[]).slice(0, 5) : []));
    const quoted = m.content.flatMap((b) => (b.type === "text" ? b.citations ?? [] : []));
    const cited = (quoted.length ? quoted : found).filter((c) => /^https?:\/\//i.test(c.url ?? "") && !seen.has(c.url!) && seen.add(c.url!));
    if (cited.length) req.onSources?.(cited.map((c): Source => ({ table: "web", id: c.url!, label: c.title || c.url!, href: c.url! })));
    // a search loop the server paused is sent back as it stands, and it carries on
    if (m.stop === "pause_turn" && resumes++ < PAUSE_RESUMES) { messages.push({ role: "assistant", content: sentBack(m.content) }); continue; }
    const uses = m.content.filter((b): b is Extract<Block, { type: "tool_use" }> => b.type === "tool_use");
    // OpenRouter drops a tool call cut at the cap: a later step at the cap was one (2026-12-02 18:33, a site in one write_file)
    if (m.stop === "max_tokens" && (uses.length || round > 0)) {
      // an earlier round's draft act has already run: only this cut-off step is undone
      const note = `${said && !said.endsWith("\n") ? "\n\n" : ""}${round === 0 ? "That was too long to write in one step, so nothing was saved or changed." : "That last step was too long to write, so it was not done; anything marked done above stands."} Ask for a smaller change, or make it on the board.`;
      req.onText(note);
      return { outcome: "answered", text: `${said}${note}`.trim(), usage };
    }
    // a reply that stopped before it finished (cut at the cap, declined, the stream dropped) says so, never ends as if it had
    if (m.stop !== "end_turn" && m.stop !== "stop_sequence" && m.stop !== "tool_use") {
      const note = `${said && !said.endsWith("\n") ? "\n\n" : ""}The reply stopped before it finished${round === 0 ? ", so nothing was changed" : "; anything marked done above stands"}. Ask again in a moment.`;
      req.onText(note);
      return { outcome: "answered", text: `${said}${note}`.trim(), usage };
    }
    // a turn that would leave the member nothing to read is asked once, in the same turn, to answer (2026-11-23: "No answer came back")
    if (!uses.length && !nudged && req.blank?.() && !m.content.some((b) => b.type === "text" && b.text.trim())) {
      const back = sentBack(m.content); const last = messages[messages.length - 1] as { role: string; content: unknown };
      if (back.length) messages.push({ role: "assistant", content: back }, { role: "user", content: SILENT_NUDGE });
      else if (last.role !== "user") messages.push({ role: "user", content: SILENT_NUDGE }); // after a resumed pause the model's own turn is last
      else last.content = Array.isArray(last.content) ? [...last.content, { type: "text", text: SILENT_NUDGE }] : `${String(last.content)}\n\n${SILENT_NUDGE}`;
      nudged = true;
      continue;
    }
    if (writeUp && uses.length) break; // a model that still called a tool: what it said stands, with the cap's note
    if (!uses.length || m.stop !== "tool_use") {
      if (unread) { const note = `${said && !said.endsWith("\n") ? "\n\n" : ""}One step could not be read, so that step was not done; anything marked done above stands.`; req.onText(note); said += note; }
      return { outcome: "answered", text: said.trim(), usage };
    }
    messages.push({ role: "assistant", content: sentBack(m.content) });
    const results = [];
    for (const u of uses) {
      const r = u.bad ? ((unread = true), "Not done: the input could not be read as JSON; send the call again.") : await req.call(u.name, u.input);
      const blocks = u.bad ? [] : req.takeBlocks?.() ?? [];
      results.push({ type: "tool_result", tool_use_id: u.id, content: blocks.length ? [...blocks, { type: "text", text: r }] : r });
    }
    messages.push({ role: "user", content: round + 1 === cap ? [...results, { type: "text", text: WRAP_UP }] : results });
    if (said && !said.endsWith("\n")) { said += "\n\n"; req.onText("\n\n"); }
  }
  return { outcome: "answered", text: `${said.trim()}\n\n${STEPS_CAP}`.trim(), usage };
}
