// Plain words on show (Checklist 35): what the model wrote about the owner in the third person ("The member has £40k in savings") is
// said to them ("You have £40k in savings"), internal notes ("the member skipped the questions") and project or plan ids never reach a
// title, an objective or a Market card, and the few technical AI terms that slip through become plain ones. The prompts ask for this
// first; this is the floor under them, run where a written goal is stored or shown. Pure.

const WHO = "(?:member|owner|founder)(?!\\s+of\\b)"; // the owner reading it; "user" and "client" only in SAYS below, "customer" never (QA 18 Dec E-PL1)
const SAYS = "wants|says|said|asked|prefers|mentioned|chose|picked|hopes|intends|plans";
/** The verb after "the member", said to "you": the irregular ones, then a plain -s dropped. Only a verb that follows directly is changed. */
const IRREGULAR: Record<string, string> = { has: "have", is: "are", was: "were", does: "do", "doesn't": "don't", "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't", goes: "go" };
const VERB = /^(?:wants|needs|plans|owns|runs|says|said|hopes|intends|expects|would|will|can|could|should|might|may|must|had|did|lives|works|sells|makes|knows|thinks|prefers|likes|chose|picked|asked|mentioned|already|also|currently|has|is|was|does|doesn't|isn't|wasn't|hasn't|goes|opens|aims|seeks|operates|manages|offers|provides|trades|builds)$/i;

function asYou(verb: string): string {
  const low = verb.toLowerCase();
  if (IRREGULAR[low]) return IRREGULAR[low]!;
  if (/^(?:would|will|can|could|should|might|may|must|had|did|said|chose|picked|asked|mentioned|already|also|currently)$/.test(low)) return low;
  if (/ies$/.test(low)) return low.replace(/ies$/, "y");
  if (/(?:ss|sh|ch|x|o)es$/.test(low)) return low.replace(/es$/, "");
  return low.replace(/s$/, "");
}

const cap = (s: string, upper: boolean) => (upper ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** A sentence that is a note about the conversation, not about the business: it is dropped whole. */
const NOTE = new RegExp(`(?:^|(?<=[.!?]\\s))[^.!?]*\\b(?:(?:the\\s+)?(?:${WHO}|user|client)\\s+(?:skipped|did\\s+not\\s+answer|didn't\\s+answer|chose\\s+not\\s+to\\s+answer|gave\\s+no\\s+answer)|questions?\\s+(?:were|was)\\s+skipped|no\\s+answers?\\s+(?:were|was)\\s+given)\\b[^.!?]*[.!?]?\\s*`, "gi");
/** A project or plan reference: P-RJAAADN, a uuid. Job codes stay where a job is named on purpose; a written goal carries none. */
const IDS = /\s*\(?\b(?:P-[A-Z0-9]{5,9}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b\)?/g;
const TECH: [RegExp, string][] = [
  [/\btool[ _]call\b/gi, ""],
  [/\b(?:the\s+)?(?:LLM|large language model|language model|AI model)\b/gi, "Pantara AI"],
  [/\bas an AI\b[^,.]*,?\s*/gi, ""],
  [/(?:,\s*)?\b(?:as\s+)?(?:the|this|my|your)\s+prompt\s+(?:says|said|asks|asked)(?:\s+that)?,?\s*/gi, ""],
  [/\s*\(?\b\d[\d,.]*\s+(?:input\s+|output\s+)?tokens?\s+used\b\)?|\b(?:input|output|prompt|completion)\s+tokens\b/gi, ""],
];

/** Third person about the owner, said to them. "the member's" → "your"; "The member has" → "You have"; "the member" → "you". */
function secondPerson(s: string): string {
  return s
    .replace(new RegExp(`\\b(t)he\\s+${WHO}'s\\b`, "gi"), (_m, t: string) => cap("your", t === "T"))
    .replace(new RegExp(`\\b([tT])he\\s+(?:user|client)\\s+(${SAYS})\\b`, "g"), (_m, t: string, verb: string) => `${cap("you", t === "T")} ${asYou(verb)}`)
    .replace(new RegExp(`\\b([tT])he\\s+(member|owner|founder)\\s+(?!of\\b)([A-Za-z']+)`, "g"), (m, t: string, _who: string, verb: string) => (VERB.test(verb) ? `${cap("you", t === "T")} ${asYou(verb)}` : m))
    .replace(new RegExp(`\\b(t)he\\s+${WHO}\\b(?=\\s*(?:[.!?;:]|$))`, "gi"), (_m, t: string) => cap("you", t === "T"))
    // a second verb of the same sentence ("You have £40k and wants to…") agrees too; "they" elsewhere is left: it may be someone else
    .replace(/(\b[Yy]ou\b[^.;!?]*?\b(?:and|but|or)\s+)(wants|needs|plans|owns|runs|hopes|intends|expects|has|is|was|does|sells|makes|works|lives|aims|seeks)\b/g, (_m, head: string, verb: string) => head + asYou(verb));
}

/** A written goal, title or job text as the owner and the Market should read it. Idempotent; empty in, empty out. */
export function plainWords(text: string | null | undefined): string {
  if (!text) return "";
  let s = String(text).replace(NOTE, "");
  s = secondPerson(s);
  for (const [re, to] of TECH) s = s.replace(re, to);
  s = s.replace(IDS, "");
  return s.replace(/[ \t]{2,}/g, " ").replace(/\s+([.,;:!?])/g, "$1").replace(/^\s*[,;:]\s*/, "").trim();
}

/** Whether a text still says something internal: used by the tests and the contract check, not to refuse anything. */
export const saysInternal = (text: string) => new RegExp(`\\bthe\\s+${WHO}\\b|skipped the questions|\\bP-[A-Z0-9]{5,9}\\b`, "i").test(text);
