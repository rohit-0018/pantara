// How much of the model's context a Studio conversation fills, and what older turns leave behind (client call 2026-11-24, 01:01:31–01:04:02:
// "say I stay in the same chat forever: how does it maintain context, when does it reset, can the user see it?"). Nothing resets at random:
// the newest HISTORY turns are read back whole; everything older is kept as a digest of what the member said and what was done, read with
// every turn; plans and projects are always read fresh by their tools. The meter is an estimate (about four characters a token).

/** The newest turns a turn reads back whole (acts/say.ts re-exports it); older ones go into the digest. */
export const HISTORY = 40;
/** Characters of digest kept from turns older than the read-back window, newest first. */
export const EARLIER_CHARS = 8000;
const SAID_CHARS = 240, DONE_CHARS = 200;
/** Of one of Pantara AI's own replies, where a digest keeps them: a whole ordinary reply, not a whole plan. 700 cut the colours out of the
 *  very reply that named them (live check 2026-12-11). */
export const REPLY_CHARS = 1_600;

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
/** A reply with each sentence said once: a tool's refusal repeated through a reply took the room its own suggestion needed. */
const once = (s: string) => { const seen = new Set<string>(); return s.replace(/\s+/g, " ").split(/(?<=[.!?])\s/).filter((x) => { const k = x.trim().toLowerCase(); return !seen.has(k) && !!seen.add(k); }).join(" "); };
/** An assistant turn worth keeping in the digest: an outcome (a press, a decline, a refusal), not the model's prose, which the plan holds. */
const OUTCOME = /^(Done|Not done|Not now)\b/;

/** Pure: the turns older than the window, oldest first, as lines the model reads ("you said", "done"), newest kept when over the cap.
 *  `replies`: Pantara AI's own words too, clipped, for a conversation read from outside it (status report 2026-12-11, B06: the colours it had
 *  suggested while planning were gone from the project's chat, so it named another project's). */
export function earlierDigest(older: { role: string; body: string }[], cap = EARLIER_CHARS, replies = false): { text: string; turns: number } {
  // a "Not done" a later Done made good is not read back as a refusal (call 2026-12-07, 01:03:56)
  let lastDone = -1; older.forEach((t, i) => { if (t.role !== "member" && /^Done\b/.test(t.body.trim())) lastDone = i; });
  const lines = older.flatMap((t, i) => (t.role === "member" ? [`- The member said: ${clip(t.body, SAID_CHARS)}`] : OUTCOME.test(t.body.trim()) && !(i < lastDone && /^Not done\b/.test(t.body.trim())) ? [`- ${clip(t.body, DONE_CHARS)}`] : replies && t.body.trim() && !OUTCOME.test(t.body.trim()) ? [`- Pantara AI said: ${clip(once(t.body), REPLY_CHARS)}`] : []));
  const kept: string[] = []; let n = 0;
  for (let i = lines.length - 1; i >= 0; i--) { if (n + lines[i]!.length + 1 > cap) break; kept.unshift(lines[i]!); n += lines[i]!.length + 1; }
  return { text: kept.join("\n"), turns: older.length };
}

/** The window of a model by its id, in tokens; an id not known reads as the smallest common window. */
export function windowOf(model: string | undefined): number {
  const m = (model ?? "").toLowerCase();
  // context_length from OpenRouter's /api/v1/models, read 2026-12-05 (the owner saw every Claude model read the same 200k)
  if (/gemini|qwen4|claude-[a-z]+-5|fable-5/.test(m)) return 1_000_000;
  if (/kimi-k3|deepseek-v4|glm-5/.test(m)) return 1_048_576;
  if (/claude|anthropic|opus|sonnet|haiku|fable/.test(m)) return 200_000;
  if (/kimi|moonshot/.test(m)) return 262_144;
  if (/gpt-4\.1|gpt-5/.test(m)) return 400_000;
  return 128_000;
}

/** About how many characters make a token: the one constant to tune from provider-reported input tokens (calibrate-context.ts). */
export const CHARS_PER_TOKEN = 4;

/** What fills the next turn, by part, in tokens (client chat 2026-12-02: "displays what the context is when you hover over it"). */
export type ContextPart = { key: "instructions" | "messages" | "earlier" | "pieces" | "scope" | "files"; label: string; tokens: number };
export type ContextMeter = { used: number; window: number; share: number; /** turns older than the read-back, kept as the digest */ earlier: number;
  /** the input tokens the provider reported for the last turn's first step */ reported?: number;
  /** the parts, summing to `used` */ parts?: ContextPart[]; /** the model whose window it is */ model?: string; /** older turns with no line in the digest */ dropped?: number };
const shareOf = (used: number, window: number) => Math.min(1, Math.round((used / window) * 1000) / 1000);
/** Pure: the context a turn sends, estimated from its characters, against the model's window. */
export function meterOf(chars: number, model: string | undefined, earlier: number): ContextMeter {
  const used = Math.ceil(chars / CHARS_PER_TOKEN); const window = windowOf(model);
  return { used, window, share: shareOf(used, window), earlier };
}

/** The system prompt and the tools' schemas a turn sends besides the conversation, in characters, by the kind of conversation (measured
 *  in context.test.ts): a Studio chat, one with a plan (its planning rules give way to the plan's), a project's and a job's. */
export const INSTRUCTION_CHARS = { studio: 77_500, planned: 73_500, project: 57_000, job: 24_000 } as const; // measured 2026-12-09, studio and project 2026-12-17, planned 2026-12-17 (a plan's rows carry their measures and access, design/53), job 2026-12-17 (context.test)
export const SYSTEM_CHARS = INSTRUCTION_CHARS.studio;
/** Of those, the lines naming the plan (with what to do after a cut) and the project; the pieces' line is added on top (loop.ts piecesLine). */
export const PLAN_LINE_CHARS = 2_250, PROJECT_LINE_CHARS = 2_400, PIECES_LINE_CHARS = 335, ID_CHARS = 38;
/** The line that introduces the digest (loop.ts EARLIER_LINE). */
const EARLIER_LINE_CHARS = 162;
/** The older turns acts/say.ts reads for the digest. */
const OLDER_READ = 400;

/** About how many characters an attached file adds to a turn: a text file its text, a picture about 1,600 tokens, a PDF about one token in
 *  every three of its bytes, capped at a 100-page document (estimates, as the meter is; user 2026-11-29: files fill the context too). */
export function fileChars(f: { kind: "pdf" | "text" | "image"; bytes: number; chars?: number }): number {
  if (f.kind === "text") return f.chars ?? f.bytes;
  if (f.kind === "image") return 6_400;
  return Math.min(Math.round((f.bytes / 3) * 4), 600_000);
}

/** What the meter knows of the conversation besides its turns: its kind, how many plans and pieces it holds, and the attached files. */
export type TurnScope = { kind?: "studio" | "project" | "job"; plans?: number; pieces?: number; fileChars?: number };

/** Pure: the meter for the next turn of a conversation as the server will send it: the newest HISTORY turns whole, the digest of the rest,
 *  the system prompt and tools, what is typed and the files attached, against the picked model's window. Drawn in every Studio chat. */
export function nextTurnMeter(turns: { role: string; body: string }[], model: string | undefined, extraChars = 0, at: TurnScope = {}): ContextMeter {
  const cut = Math.max(0, turns.length - HISTORY);
  const older = turns.slice(Math.max(0, cut - OLDER_READ), cut), recent = turns.slice(cut);
  const digest = earlierDigest(older); const kept = digest.text ? digest.text.split("\n").length : 0;
  const kind = at.kind ?? "studio", plans = at.plans ?? 0, pieces = kind === "studio" ? at.pieces ?? 0 : 0;
  const scope = (plans ? PLAN_LINE_CHARS + ID_CHARS * (plans - 1) : 0) + (kind === "project" ? PROJECT_LINE_CHARS : 0);
  const base = kind === "studio" && plans ? INSTRUCTION_CHARS.planned : INSTRUCTION_CHARS[kind];
  const tok = (chars: number) => Math.round(chars / CHARS_PER_TOKEN);
  const parts: ContextPart[] = [
    { key: "instructions", label: "Instructions and tools", tokens: tok(base - (kind === "studio" && plans ? PLAN_LINE_CHARS : 0) - (kind === "project" ? PROJECT_LINE_CHARS : 0)) },
    { key: "messages", label: "Messages", tokens: tok(recent.reduce((n, t) => n + t.body.length, 0) + extraChars) },
    { key: "earlier", label: "Summary of older messages", tokens: tok(digest.text ? EARLIER_LINE_CHARS + digest.text.length : 0) },
    { key: "pieces", label: "Pieces", tokens: tok(pieces ? PIECES_LINE_CHARS + ID_CHARS * pieces : 0) },
    { key: "scope", label: "Project and plan", tokens: tok(scope) },
    { key: "files", label: "Files attached", tokens: tok(at.fileChars ?? 0) },
  ];
  const used = parts.reduce((n, x) => n + x.tokens, 0), window = windowOf(model);
  return { used, window, share: shareOf(used, window), earlier: digest.turns, parts, model, dropped: digest.turns - kept };
}

/** Pure: the meter from what the server assembled for the next turn (loop.ts assemble), in characters: the system prompt and the tools whole,
 *  the turns read back, and the named parts of the system prompt (Kirill, Telegram 2026-12-07). */
export function meterFrom(c: { system: number; tools: number; messages: number; scope: number; pieces: number; earlier: number }, model: string | undefined, earlier: number): ContextMeter {
  const tok = (chars: number) => Math.round(chars / CHARS_PER_TOKEN);
  const parts: ContextPart[] = [
    { key: "instructions", label: "Instructions and tools", tokens: tok(c.system + c.tools - c.scope - c.pieces - c.earlier) },
    { key: "messages", label: "Messages", tokens: tok(c.messages) },
    { key: "earlier", label: "Summary of older messages", tokens: tok(c.earlier) },
    { key: "pieces", label: "Pieces", tokens: tok(c.pieces) },
    { key: "scope", label: "Project and plan", tokens: tok(c.scope) },
    { key: "files", label: "Files attached", tokens: 0 },
  ];
  const used = parts.reduce((n, x) => n + x.tokens, 0), window = windowOf(model);
  return { used, window, share: shareOf(used, window), earlier, parts, model };
}

/** Pure: the server's meter with what is typed and attached now added on the screen, before it is sent. */
export function withTyped(m: ContextMeter, typedChars: number, files: number): ContextMeter {
  const add = Math.round(typedChars / CHARS_PER_TOKEN) + Math.round(files / CHARS_PER_TOKEN);
  const parts = m.parts?.map((x) => (x.key === "messages" ? { ...x, tokens: x.tokens + Math.round(typedChars / CHARS_PER_TOKEN) } : x.key === "files" ? { ...x, tokens: x.tokens + Math.round(files / CHARS_PER_TOKEN) } : x));
  const used = m.used + add;
  return { ...m, used, share: shareOf(used, m.window), ...(parts && { parts }) };
}

/** Pure: an estimate against the input tokens the provider reported for the same turn; within the meter's 10% bar or not. */
export function accuracyOf(estimated: number, reported: number): { ratio: number; within: boolean } {
  const ratio = reported > 0 ? estimated / reported : Number.NaN;
  return { ratio, within: Math.abs(1 - ratio) <= 0.1 };
}

/** Pure: the CHARS_PER_TOKEN that would bring the median estimate onto the reports, from estimate/report ratios. */
export function tunedCharsPerToken(ratios: number[]): number | null {
  const r = ratios.filter(Number.isFinite).sort((a, b) => a - b);
  if (!r.length) return null;
  const mid = r.length % 2 ? r[(r.length - 1) / 2]! : (r[r.length / 2 - 1]! + r[r.length / 2]!) / 2;
  return Math.round(CHARS_PER_TOKEN * mid * 100) / 100;
}
