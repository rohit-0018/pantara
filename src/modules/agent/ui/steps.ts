const LEAD_MAX = 280; // a first paragraph longer than this gives up its first sentence as the lead

/** A written piece the member asked for (an email, a table, code, a piece introduced with a colon) is the answer itself, never folded (QA 2026-11-14). */
export const isPiece = (text: string) => /```|^\s*\|.*\|\s*$|^\s*#{1,6}\s|^\s*(?:dear|hi|hello|to whom)\b/im.test(text) || /:\s*$/.test(text.trim().split(/\n\s*\n/)[0] ?? "");

/** A reply as its key line and the steps behind it (client call 2026-11-07): paragraphs, lists and tables split on blank lines; short replies stay whole. */
export function stepsOf(text: string): { lead: string; steps: string[] } {
  if (isPiece(text)) return { lead: text.trim(), steps: [] };
  const chunks = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  const [first = "", ...rest] = chunks;
  const cut = first.length > LEAD_MAX && !/^\s*([-*•]|\d+[.)]|\|)/.test(first) ? /^(.{20,}?[.!?])\s+(?=\S)/s.exec(first) : null;
  const lead = cut ? cut[1]! : first;
  const steps = cut ? [first.slice(cut[0].length).trim(), ...rest] : rest;
  return steps.length < 2 && text.length <= LEAD_MAX * 2 ? { lead: text.trim(), steps: [] } : { lead, steps };
}

/** What the screen says while a tool runs (loop.ts), and the words each kind rotates through (client call 2026-11-13: not one fixed word). */
export const WORKING_LINES = { cut: "Drawing a cut", edit: "Changing the plan", ai: "Asking Pantara AI", switch: "Switching who makes it", post: "Drawing the post", job: "Writing the job", draft: "Writing the draft" } as const;
const TASKS = new Set<string>([WORKING_LINES.edit, WORKING_LINES.ai, WORKING_LINES.switch, WORKING_LINES.post, WORKING_LINES.job, WORKING_LINES.draft]);
// plain words only, no jargon (call 2026-12-07)
const CUT_WORDS = ["Reading what you asked", "Breaking it into jobs", "Putting them in order", "Pricing the jobs"];
const TASK_WORDS = ["Working on it", "Making it", "Checking it"];
const TALK_WORDS = ["Thinking", "Reading your words", "Working out an answer", "Putting it together"];

/** The line's own words first, then plain words of its kind; a task (an edit, Pantara AI's work, a post) is drawn apart from a cut. */
export function workWords(status: string | null): { words: string[]; task: boolean } {
  const task = !!status && TASKS.has(status);
  const more = task ? TASK_WORDS : status === WORKING_LINES.cut ? CUT_WORDS : TALK_WORDS;
  return { words: status ? [status, ...more] : more, task };
}
