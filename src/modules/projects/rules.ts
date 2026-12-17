// Rules (Checklist items 7, 8, 10, 12): a line the owner wants kept on one project, read on the weekly checks that already run. The sums and
// the words live here, pure; the listener that reads a finished check is in events.ts, the acts in acts/rules.ts, and the posting of the
// work in the Studio (it composes the Market), which is the only module that may post a job.
import { takeRate } from "@/core/money";

export type RuleWatch = "ai_mentions" | "site_problems";
export type RuleAction = "tell" | "suggest" | "start";
export const WATCHES: RuleWatch[] = ["ai_mentions", "site_problems"];
export const ACTIONS: RuleAction[] = ["tell", "suggest", "start"];

export const ACTION_WORDS: Record<RuleAction, { label: string; says: string }> = {
  tell: { label: "Tell me", says: "an alert, nothing else" },
  suggest: { label: "Suggest the work", says: "the work goes on your to-do list, for you to post" },
  start: { label: "Start the work", says: "posted on the Market by itself, only within your limits; otherwise it asks" },
};

/** The bare host a weekly check reads: "https://www.Cafe.co.uk/menu" is "cafe.co.uk". */
export const bareHost = (v: string): string => v.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[/?#:\s]/)[0] ?? "";

/** The Rule in a sentence, as the owner set it. */
export function ruleWords(r: { watch: string; host: string; line: number }): string {
  return r.watch === "ai_mentions"
    ? `AI assistants name ${r.host} in at least ${r.line}% of answers`
    : r.line === 0 ? `${r.host} passes every website check` : `${r.host} has at most ${r.line} problem${r.line === 1 ? "" : "s"} on its website check`;
}

/** What a check found, in words: "named in 42% of answers", "3 problems", "could not be read". */
export function valueWords(watch: string, value: number | null): string {
  if (watch === "ai_mentions") return value === null ? "no answers to count" : `named in ${value}% of answers`;
  return value === null ? "the site could not be read" : value === 0 ? "every check passed" : `${value} problem${value === 1 ? "" : "s"}`;
}

/** Is the line crossed? null: nothing to judge, so nothing is done (Checklist Part 5 item 55.5-55.6): no answers came back, or the website
 *  could not be read. A site that blocks the check is "couldn't read", never a failure, and Pantara never acts on what it could not read
 *  (in testing a blocked site was scored 10/100 when it was fine; acting on that would have sold fixes it did not need, item 56). The site
 *  being down is told on its own alert (projects/events.ts siteDown). */
export function crossedOf(watch: string, line: number, value: number | null): boolean | null {
  if (value === null) return null;
  return watch === "ai_mentions" ? value < line : value > line;
}

/** The work a Rule suggests or starts: a Market job, written by the owner ahead of time. */
export type RuleWork = { title: string | null; brief: string | null; fieldId: string | null; criteria: string[]; priceMinor: bigint | null; currency: string; days: number | null };

/** The readiness check before a job reaches a person (item 50): what is missing, in words; empty when it is ready. */
export function missingForWork(w: RuleWork): string[] {
  const out: string[] = [];
  if (!w.title || w.title.trim().length < 3) out.push("a title");
  if (!w.brief || w.brief.trim().length < 20) out.push("a brief of a sentence or two");
  if (!w.fieldId) out.push("its field of work");
  if (!w.criteria.filter((c) => c.trim()).length) out.push("what “done” means");
  if (!w.priceMinor || w.priceMinor <= 0n) out.push("a fixed price");
  if (!w.days || w.days < 1) out.push("a deadline");
  return out;
}

/** "a title and a fixed price": the missing parts joined as a sentence would. */
export const listWords = (xs: string[]): string => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** What the work costs the pot from posting: its price and Pantara's fee (item 11). */
export const workCost = (priceMinor: bigint): bigint => priceMinor + takeRate(priceMinor);

/** Default work for a new Rule, so the owner edits a draft rather than starting from nothing. */
export function workDraft(watch: RuleWatch, host: string): { title: string; brief: string; criteria: string } {
  return watch === "ai_mentions"
    ? { title: `Get ${host} named more often by AI assistants`.slice(0, 160), brief: `AI assistants name ${host} in fewer answers than we want. Improve the pages and listings they read, so the business is named and described correctly.`, criteria: "Pages updated with clear facts about the business\nListings and profiles corrected\nA short note of what changed" }
    : { title: `Fix the problems on ${host}`.slice(0, 160), brief: `The weekly website check found problems on ${host}. Fix each problem the check lists, without changing how the site looks.`, criteria: "Every problem the check lists is fixed\nThe site still loads and looks the same\nA short note of what changed" };
}
