// What a highlighted phrase in an answer means, read from its own words (Kirill 2026-12-08: "more of the colour scheme for those, like red
// and green"): risk or missing in red, waiting or due in gold, done or good in green, any other key point in the brand's tint. A word that
// warns wins over one that reassures, so "not done" reads red and "paid before Friday" gold.
export type Tone = "risk" | "wait" | "good" | "key";

const RISK = /\b(risks?|risky|missing|overdue|late|no|not|never|none|nothing|fail|fails|failed|failing|failure|disputes?|disputed|blocked|blockers?|cannot|can't|won't|lost|unpaid|refused|rejected|over budget|errors?|danger|dangerous|warning|problems?|stuck|expired|cancell?ed|short of|too (?:high|low|much|little))\b/i;
const WAIT = /\b(wait|waits|waiting|awaiting|pending|due|before|deadline|soon|held|on hold|draft|drafts|review|in review|in progress|upcoming|until|needs?|required|todo|to do|later)\b/i;
const GOOD = /\b(done|ready|paid|yes|confirmed|complete|completed|verified|approved|settled|delivered|live|posted|saved|safe|on track|passed|works|good|success|successful|finished|accepted|included|in budget|under budget)\b/i;

/** The tone of a highlighted phrase, from its words alone: the same words always read the same colour. */
export function toneOf(text: string): Tone {
  const t = text.replace(/[‘’]/g, "'");
  return RISK.test(t) ? "risk" : WAIT.test(t) ? "wait" : GOOD.test(t) ? "good" : "key";
}
