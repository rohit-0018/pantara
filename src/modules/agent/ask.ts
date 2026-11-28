type Question = { q: string; options: string[]; multi?: boolean };

/** Offered on every question beside the model's own options (client call 2026-11-07). */
export const ALL_OF_THESE = "All of these";
export const DONT_KNOW = "I don't know";
/** Skipping a round of questions: what is usual is assumed and said (design/34 cycle 5: "just break it into jobs" read wrong on questions
 *  about one piece, a website or a logo). The words it had before still read as a skip in older conversations. */
export const SKIP_ASK = "Skip — go with what is usual";
export const SKIP_BEFORE = "Skip — just break it into jobs";
/** Marks the option the model recommends, drawn first (client call 2026-11-24); the member's answer is sent without it. */
export const RECOMMENDED = " (recommended)";
const plain = (o: string) => (o.endsWith(RECOMMENDED) ? o.slice(0, -RECOMMENDED.length) : o);
/** What a picked "I don't know" sends: the brief reads it back as a question left to the cut's assumptions (agent/brief.ts). */
export const DONT_KNOW_SAID = "I don't know, assume what is usual and say what you assumed";
const OWN = new Set([ALL_OF_THESE, DONT_KNOW].map((s) => s.toLowerCase()));

/** The model's options, then "All of these" on a several-answer question with two or more, then "I don't know"; a default the model wrote itself is not repeated. */
export function optionsOf(x: Question): string[] {
  const own = x.options.filter((o) => !OWN.has(o.trim().toLowerCase()));
  return [...own, ...(x.multi && own.length > 1 ? [ALL_OF_THESE] : []), DONT_KNOW];
}

/** A click on an option: a single question keeps that one; on a several-answer one it toggles, and "All of these" or "I don't know" stands alone. */
export function togglePick(picked: string[], o: string, multi?: boolean): string[] {
  if (!multi) return [o];
  if (picked.includes(o)) return picked.filter((x) => x !== o);
  if (o === ALL_OF_THESE || o === DONT_KNOW) return [o];
  return [...picked.filter((x) => x !== ALL_OF_THESE && x !== DONT_KNOW), o];
}

/** One question's answer as words the model reads without a key: "All of these" names them, "I don't know" asks for the usual choice. */
function said(x: Question, picks: string[]): string[] {
  const own = optionsOf(x).filter((o) => o !== ALL_OF_THESE && o !== DONT_KNOW);
  if (picks.includes(ALL_OF_THESE)) return [`all of these (${own.map(plain).join(", ")})`];
  if (picks.includes(DONT_KNOW)) return [DONT_KNOW_SAID];
  return own.filter((o) => picks.includes(o)).map(plain);
}

/** Between one question and the next in the member's answers: a blank line, so each question and its answer read as their own paragraph
 *  (2026-11-25: "Q? A; Q? A" ran on as one block). Answers sent before that used "; ", which agent/brief still reads. */
export const ANSWER_GAP = "\n\n";
/** The member's answers to a brief as the one message they send: each question, then its answer on the next line ("Pick, Pick" for a multi
 *  question); a question left unanswered is left out, and reads as skipped (QA 2026-11-14). */
export function answerMessage(questions: Question[], picked: Record<number, string[]>, other: Record<number, string> = {}): string {
  return questions.map((x, k) => { const a = [...said(x, picked[k] ?? []), other[k]?.trim()].filter(Boolean).join(", "); return a ? `${x.q}\n${a}` : ""; }).filter(Boolean).join(ANSWER_GAP);
}

/** A typed yes that presses the card the Studio's latest answer drew: plain consent only, never "ok" or "sure" (review 2026-11-25). */
export const YES = /^(yes|go ahead|do it|build it|make it|confirm|yes,? (please|go ahead|do it|build it|make it))[\s.!]*$/i;
