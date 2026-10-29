// The Studio's conversation over the Messages API, streamed (design/29 §The agent loop): words reach the member as they are written, tool
// calls go to the agent's catalogue, rounds are capped. The system prompt and the tool list are cached: both are large and the same for
// every turn, and so is the conversation so far, which each round of the tool loop sends again. With no key it says so, and the agent
// answers through its floor instead.
import { env } from "../env";
import type { ConverseRequest, ConverseResult, Usage } from "../ports/engine";
import { modelError, isUnavailable } from "./unavailable";
import { anthropic, billedInput, cacheTail } from "./anthropic";

type Block = { type: "text"; text: string } | { type: "tool_use"; id: string; name: string; input: Record<string, unknown>; /** its input did not parse */ bad?: true };
export type Streamed = { content: Block[]; stop: string | null; usage: { input: number; output: number } };

/** Pure over the bytes: one streamed message into its blocks, the stop reason and the usage, each text delta passed on as it comes. */
export async function readMessageStream(body: ReadableStream<Uint8Array>, onText: (d: string) => void, onTool?: (name: string) => void): Promise<Streamed> {
  const blocks: (Block & { json?: string })[] = [];
  let stop: string | null = null; const usage = { input: 0, output: 0 };
  const reader = body.getReader(); const dec = new TextDecoder(); let buf = "";
  const take = (data: string) => {
    let e: Record<string, unknown>;
    try { e = JSON.parse(data); } catch { return; }
    const t = e.type as string;
    if (t === "message_start") { usage.input += billedInput((e.message as { usage?: Parameters<typeof billedInput>[0] })?.usage); }
    else if (t === "content_block_start") { const b = e.content_block as { type: string; id?: string; name?: string }; blocks[e.index as number] = b.type === "tool_use" ? { type: "tool_use", id: b.id!, name: b.name!, input: {}, json: "" } : { type: "text", text: "" }; if (b.type === "tool_use") onTool?.(b.name!); }
    else if (t === "content_block_delta") {
      const d = e.delta as { type: string; text?: string; partial_json?: string }; const b = blocks[e.index as number];
      if (!b) return;
      if (d.type === "text_delta" && b.type === "text") { b.text += d.text ?? ""; onText(d.text ?? ""); }
      if (d.type === "input_json_delta" && b.type === "tool_use") b.json = (b.json ?? "") + (d.partial_json ?? "");
    } else if (t === "content_block_stop") { const b = blocks[e.index as number]; if (b?.type === "tool_use") { try { b.input = b.json ? JSON.parse(b.json) : {}; } catch { b.input = {}; b.bad = true; } delete b.json; } }
    else if (t === "message_delta") { stop = (e.delta as { stop_reason?: string })?.stop_reason ?? stop; usage.output += (e.usage as { output_tokens?: number })?.output_tokens ?? 0; }
    else if (t === "error") throw new Error(`anthropic stream: ${JSON.stringify(e.error).slice(0, 300)}`);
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
  return { content: blocks.filter(Boolean).map((b) => { const { json: _json, ...rest } = b as Block & { json?: string }; return rest as Block; }), stop, usage };
}

export async function converseWithClaude(req: ConverseRequest): Promise<ConverseResult> {
  const key = env().ANTHROPIC_API_KEY;
  if (!key) return { outcome: "error", reason: "no-model" };
  const model = env().ENGINE_MODEL_CHAT;
  const tools = req.tools.map((t, i) => (i === req.tools.length - 1 ? { ...t, cache_control: { type: "ephemeral" } } : t));
  // turns of one side in a row (an answer, then the note of what a Confirm did) are one message; the first is always the member's
  const turns = [...req.history.map((h) => ({ role: h.role === "member" ? "user" : "assistant", content: h.body.trim() || "(no words)" })), { role: "user", content: req.message.slice(0, 4000) }];
  const messages: unknown[] = turns.reduce<{ role: string; content: string }[]>((out, t) => {
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content += `\n\n${t.content}`; else if (out.length || t.role === "user") out.push({ ...t });
    return out;
  }, []);
  let usage: Usage = { inputTokens: 0, outputTokens: 0, model };
  let said = ""; let unread = false;
  for (let round = 0; round < (req.maxRounds ?? 8); round++) {
    const res = await anthropic({ model, max_tokens: 2000, stream: true, tools, messages: cacheTail(messages as { role: string; content: unknown }[]), system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }] }, req.signal);
    if (!res.ok || !res.body) {
      const e = await modelError(res);
      // out of reach before a word or a tool: the agent answers this turn through its floor; after some, what was said stands
      if (isUnavailable(e)) return round === 0 && !said ? { outcome: "error", reason: "no-model" } : { outcome: "answered", text: `${said.trim()}\n\nThe model stopped answering partway; what is above stands. Ask again in a moment.`.trim(), usage };
      throw e;
    }
    const m = await readMessageStream(res.body, (d) => { said += d; req.onText(d); }, req.onTool);
    usage = { inputTokens: usage.inputTokens + m.usage.input, outputTokens: usage.outputTokens + m.usage.output, model };
    const uses = m.content.filter((b): b is Extract<Block, { type: "tool_use" }> => b.type === "tool_use");
    if (m.stop === "max_tokens" && uses.length) {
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
    if (!uses.length || m.stop !== "tool_use") {
      if (unread) { const note = `${said && !said.endsWith("\n") ? "\n\n" : ""}One step could not be read, so that step was not done; anything marked done above stands.`; req.onText(note); said += note; }
      return { outcome: "answered", text: said.trim(), usage };
    }
    messages.push({ role: "assistant", content: m.content.filter((b) => b.type !== "text" || b.text.trim()) }); // an empty text block before a tool call is a 400
    const results = [];
    for (const u of uses) results.push({ type: "tool_result", tool_use_id: u.id, content: u.bad ? ((unread = true), "Not done: the input could not be read as JSON; send the call again.") : await req.call(u.name, u.input) });
    messages.push({ role: "user", content: results });
    if (said && !said.endsWith("\n")) { said += "\n\n"; req.onText("\n\n"); }
  }
  return { outcome: "answered", text: `${said.trim()}\n\nI stopped there: that was as many steps as one turn takes. Say "go on" to continue.`.trim(), usage };
}
