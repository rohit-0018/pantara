// The deterministic assistant: a fixed set of question shapes mapped to tools; anything else is refused by name (design/09 §rules).
import type { AnswerRequest, AnswerResult } from "../ports/engine";

/** A question about the screen itself: free, answered from the guide, never from the record. */
export const HELP_SHAPE = /\b(this (?:page|screen)|here|what (?:is|does) this|what can i do|how does (?:this|it) work|how do i|what am i looking at|help me)\b/i;
export const NAMED_SCREEN = /\b(?:what (?:is|does|can i do on)|how does|explain|about)\b.*?\b(?:the |my )?([a-z ]{3,30}?) (?:page|screen|tab)\b/i;

const HOW_TO = /\bhow (?:do|can|would|should) i\s+(.+?)\??$/i;
const JOB_CODE = /\b(J-[A-Z0-9]{5,8})\b/i;
const THIS_JOB = /\b(this job|what (?:happens|comes|is) next|where (?:is|are) (?:we|this|it)|status|what (?:waits|is waiting)|who holds)\b/i;

const SHAPES: { test: RegExp; tool: string; args: (m: RegExpMatchArray) => Record<string, unknown> }[] = [
  { test: /\bdraft\b.*?\bjob\b(?:\s*(?:for|to|about|:))?\s*(.+)/i, tool: "draft_job", args: (m) => ({ brief: m[1] }) },
  { test: /\bcompare\b\s+(.+?)\s+over\s+(\d+)\s+and\s+(\d+)\s+days/i, tool: "compare_periods", args: (m) => ({ field: m[1], daysA: Number(m[2]), daysB: Number(m[3]) }) },
  { test: /\bcompare\b.*?@?([a-z0-9 &-]{3,}?)\s+(?:and|vs\.?|with|to)\s+@?([a-z0-9 &-]{3,}?)\s*\??$/i, tool: "compare", args: (m) => ({ a: m[1]!.trim(), b: m[2]!.trim() }) },
  { test: /\bopen jobs?\b.*?\b(?:in|for)\s+([a-z &]+?)\s+(?:pay|paying|are worth)\b.*?\b(?:most|highest|best)/i, tool: "top_open_jobs", args: (m) => ({ field: m[1] }) },
  { test: /\b(?:highest|best|top)[- ]?(?:paid|paying)\b.*?\bopen jobs?\b.*?\b(?:in|for)\s+([a-z &]+?)\s*\??$/i, tool: "top_open_jobs", args: (m) => ({ field: m[1] }) },
  { test: /\bwhat does\s+([a-z &]+?)\s+(?:pay|cost|settle|go for)/i, tool: "market_prices", args: (m) => ({ field: m[1] }) },
  { test: /\b(?:cut|decompose|break (?:down|up)|plan)\b(?:\s+(?:this|that|it|my objective|an? objective))?\s*(?:into jobs?)?\s*[:\-]\s*(.+)/i, tool: "cut_objective", args: (m) => ({ objective: m[1] }) },
  { test: /\b(?:cut|decompose|break (?:down|up))\s+(.{12,}?)\s+into (?:jobs?|pieces|work)\b/i, tool: "cut_objective", args: (m) => ({ objective: m[1] }) },
  { test: /\b(waiting on me|what (?:do|should|must) i (?:do|need to do)|to-?do|my moves?|what(?:'s| is) (?:next|outstanding|pending)|what needs? (?:my|me)|my turn)\b/i, tool: "waiting_on_me", args: () => ({}) },
  { test: /\b(deliver|delivered|done|completed|finished|earned|earnings|income|revenue|made so far|how many jobs)\b/i, tool: "my_deliveries", args: () => ({}) },
  { test: /\b(owed|owe|money|paid|settled|held|balance|invoice)/i, tool: "my_money", args: () => ({}) },
  { test: /\b(score|stand|standing|reputation|why is my)/i, tool: "my_score", args: () => ({}) },
  { test: /\b(supplier|who can|who could|who has delivered|find somebody)\b.*?\b(in|for)\s+([a-z &]+?)\s*\??$/i, tool: "suppliers_for_field", args: (m) => ({ field: m[3] }) },
  { test: /\b(price|cost|typical|worth|rate|pays?|charge|quote|ask for|going rate)\b.*?\b(?:in|for|of)\s+([a-z &]+?)\s*\??$/i, tool: "market_prices", args: (m) => ({ field: m[2] }) },
  { test: /\b(search|find|look up)\b\s+(.+)/i, tool: "search", args: (m) => ({ q: m[2] }) },
];

/** The page a question names ("the money page"), or null; "this page" or "the current page" names the one it was asked from. */
export function namedScreen(q: string): RegExpMatchArray | null {
  const m = q.match(NAMED_SCREEN);
  return m && !/^(?:this|that|current|the current|same)$/i.test(m[1]!.trim()) ? m : null;
}
/** Help about a screen is free; the act prices by this. */
export const isHelpQuestion = (q: string, screen?: string | null) => NAMED_SCREEN.test(q) || HOW_TO.test(q) || (!!screen && HELP_SHAPE.test(q));
const DRAFT = /\bdraft\b.*?\b(?:job|posting|listing)\b(?:\s*(?:for|to|about|on|:|-))?\s*(.*)$/is;
/** Draft a job from a description: a write, so it answers only to the member's own phrasing and never to a model's tool call. */
export const isDraftQuestion = (q: string) => DRAFT.test(q);
/** The description inside "draft a job for …"; the whole question when it says nothing after the word job. */
export const draftBrief = (q: string) => (DRAFT.exec(q)?.[1] ?? "").trim();
/** A cut goes through the Studio's act, which meters itself; the ask adds nothing. */
export const isCutQuestion = (q: string) => /\b(?:cut|decompose|break (?:down|up)|plan)\b.*?(?:[:\-]\s*.+|\s+.{12,}?\s+into (?:jobs?|pieces|work)\b)/i.test(q);

export const SHAPE_HELP = "I can answer about what a screen is for (open it and use Ask about this page), how to do something here, what waits on you, one job by its code, cut an objective into jobs (cut: …), what you have delivered, what you are owed, where your score stands, what a field pays, which open jobs in a field pay the most, who could supply a field, a search, compare two companies by handle or two fields by what they pay, one field over two periods, or draft a job from a brief.";

export async function answerByRules(req: AnswerRequest): Promise<AnswerResult> {
  // a job named by code, or the job the question came from: its status before anything else
  const code = req.question.match(JOB_CODE)?.[1] ?? (req.screen?.match(/^\/jobs\/(J-[A-Z0-9]+)/i)?.[1] && THIS_JOB.test(req.question) ? req.screen.match(/^\/jobs\/(J-[A-Z0-9]+)/i)![1] : null);
  if (code) {
    const r = await req.call("job_status", { code });
    if (r && !r.thin) return { outcome: "answered", text: r.text, sources: r.sources };
    if (r && req.question.match(JOB_CODE)) return { outcome: "refused", reason: r.text };
  }
  const named = namedScreen(req.question);
  const how = req.question.match(HOW_TO);
  if (how && !named) {
    const r = await req.call("screen_help", { task: how[1] });
    if (r && !r.thin) return { outcome: "answered", text: r.text, sources: r.sources };
  }
  if (named || (req.screen && HELP_SHAPE.test(req.question))) {
    const r = await req.call("screen_help", { screen: named ? named[1]!.trim() : req.screen });
    if (r && !r.thin) return { outcome: "answered", text: r.text, sources: r.sources };
    if (named) return { outcome: "refused", reason: `${r?.text ?? "No such screen."} Open the page and use "Ask about this page", or name it as the top bar does.` };
  }
  for (const s of SHAPES) {
    const m = req.question.match(s.test);
    if (!m) continue;
    const r = await req.call(s.tool, s.args(m));
    if (!r) continue;
    // a refusal from the Studio or the guide speaks for itself; a thin record says so
    if (r.thin) return { outcome: "refused", reason: s.tool === "cut_objective" || s.tool === "screen_help" ? r.text : `${r.text} The record is too thin to answer from.` };
    return { outcome: "answered", text: r.text, sources: r.sources };
  }
  if (HELP_SHAPE.test(req.question)) return { outcome: "refused", reason: "Which screen? Open it and use \"Ask about this page\", or name it: \"what is the money page for\"." };
  return { outcome: "refused", reason: `I cannot answer that from the record. ${SHAPE_HELP}` };
}
