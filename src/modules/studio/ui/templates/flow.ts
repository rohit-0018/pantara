// The questions a template asks before it is opened (design/32, user 2026-11-27: "templates usages should be predefined and accurate with
// set of questions"): the template's own researched questions first, each answer removing or adding its rows, then where the business is
// and the budget, which every template asks. The answers go to the server as answers, never as a sentence: the plan is the template fitted
// to them by rule (core/engine/tailor), the same answers the same plan, with nothing guessed.
import type { TemplateCard } from "./shape";

export type Step = { id: string; ask: string; /** the label the review uses */ short: string; kind: "choice" | "place" | "budget";
  options: { value: string; label: string }[];
  /** the template's own question: its first choice is the template as written, ticked from the start */ own: boolean;
  /** several may be picked (what the member already has); the first choice stands alone */ multi?: boolean;
  /** one line under the question: why it changes the plan */ why?: string };
export type FlowAnswers = Record<string, string | string[]>;

export const PLACE: Step = { id: "g.place", short: "Based in", ask: "Where will it be?", kind: "place", own: false, why: "Prices, licences and rules depend on the place.", options: [
  { value: "London", label: "London" }, { value: "Manchester", label: "Manchester" }, { value: "Birmingham", label: "Birmingham" }, { value: "Online only", label: "Online only" },
] };
/** whole pounds; "" is I don't know */
export const BUDGET: Step = { id: "g.budget", short: "Budget", ask: "What is your budget for all of it?", kind: "budget", own: false, why: "The plan is priced against it and says if it runs over.", options: [
  { value: "5000", label: "Up to £5,000" }, { value: "25000", label: "Up to £25,000" }, { value: "50000", label: "Up to £50,000" }, { value: "100000", label: "Up to £100,000" },
  { value: "250000", label: "Up to £250,000" }, { value: "", label: "I don't know yet" },
] };

/** Every step for one template: its own questions in its order, then where and the budget. */
export function stepsFor(card: Pick<TemplateCard, "questions">): Step[] {
  return [...card.questions.map((q): Step => ({ id: q.id, ask: q.ask, short: q.ask.replace(/\?$/, ""), kind: "choice", own: true, options: q.options, ...(q.multi ? { multi: true } : {}), ...(q.why ? { why: q.why } : {}) })), PLACE, BUDGET];
}

/** Where the answers start: each own question on its first choice (the template as written; for a multi question, "nothing yet"). */
export function startAnswers(steps: Step[]): FlowAnswers {
  return Object.fromEntries(steps.filter((s) => s.own && s.options[0]).map((s) => [s.id, s.multi ? [s.options[0]!.value] : s.options[0]!.value]));
}

/** A tap on a choice: a single question takes it; a multi question toggles it, its first choice clearing the others and any other clearing it. */
export function choose(step: Step, current: string | string[] | undefined, value: string): string | string[] {
  if (!step.multi) return value;
  const first = step.options[0]!.value;
  if (value === first) return [first];
  const had = (Array.isArray(current) ? current : current ? [current] : []).filter((v) => v !== first);
  const next = had.includes(value) ? had.filter((v) => v !== value) : [...had, value];
  return next.length ? next : [first];
}

/** An answer as it reads, or null when unsaid. A place is what was typed; several choices are joined. */
export function answerLabel(step: Step, value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) { const ls = value.map((v) => step.options.find((o) => o.value === v)?.label).filter(Boolean); return ls.length ? ls.join(", ") : null; }
  const v = value?.trim();
  if (step.kind === "budget") return value === undefined ? null : step.options.find((o) => o.value === value)?.label ?? null;
  if (!v) return null;
  if (step.kind === "place") return v.slice(0, 80);
  return step.options.find((o) => o.value === v)?.label ?? null;
}

/** What the server is sent: the template's own answers, where, and the budget in whole pounds (none when not known). */
export function requestOf(steps: Step[], answers: FlowAnswers): { answers: Record<string, string | string[]>; place?: string; budget?: number } {
  const own = Object.fromEntries(steps.filter((s) => s.own && answers[s.id] !== undefined).map((s) => [s.id, answers[s.id]!]));
  const place = typeof answers[PLACE.id] === "string" ? (answers[PLACE.id] as string).trim().slice(0, 80) : "";
  const budget = Number(answers[BUDGET.id]);
  return { answers: own, ...(place ? { place } : {}), ...(Number.isFinite(budget) && budget > 0 ? { budget } : {}) };
}

/** How many jobs the template makes with these answers (design/32): its rows less every row a picked choice takes out, plus the rows they add. */
export function jobsAfter(card: Pick<TemplateCard, "bricks" | "questions">, answers: FlowAnswers): number {
  const out = new Set<number>(); let plus = 0;
  for (const q of card.questions) {
    const picked = ([] as string[]).concat(answers[q.id] ?? q.options[0]?.value ?? []);
    for (const o of q.options.filter((x) => picked.includes(x.value))) { for (const n of o.out ?? []) out.add(n); plus += o.plus ?? 0; }
  }
  return card.bricks - out.size + plus;
}
