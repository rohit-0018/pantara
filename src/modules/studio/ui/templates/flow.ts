// The questions a template asks before it is opened (design/32, user 2026-11-27: "templates usages should be predefined and accurate with
// set of questions"): the template's own researched questions first, each answer removing or adding its rows, then where the business is
// and the budget, which every template asks. The answers go to the server as answers, never as a sentence: the plan is the template fitted
// to them by rule (core/engine/tailor), the same answers the same plan, with nothing guessed.
import type { TemplateCard } from "./shape";
import type { FounderFacts } from "@/modules/agent/founder";
import { QUESTION_CAP } from "@/modules/agent/brief";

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

/** How a step came to its answer: asked, said already in the founder's own words, or assumed as usual past the five asked. */
export type StepFrom = "asked" | "said" | "assumed";

// a template question the founder's words settle, and the one choice they pick: how it is paid for, who runs it, how much time
const PAID = /\b(pay for|paid for|fund(?:ed|ing)?|financ(?:e|ed|ing)|money for)\b/i;
const WHO = /\bwho (?:will|is going to|would)\b|\b(?:run|manage)s? (?:it|the|day)|\bday[- ]to[- ]day\b|\bstaff(?:ed|ing)?\b/i;
const TIME = /\b(how (?:many|much) (?:hours|time)|full[- ]time|part[- ]time)\b/i;
function saidChoice(step: Step, f: FounderFacts): string | null {
  const one = (re: RegExp, not?: RegExp) => { const hit = step.options.filter((o) => re.test(o.label) && !(not && not.test(o.label))); return hit.length === 1 ? hit[0]!.value : null; };
  if (f.money && PAID.test(step.ask)) {
    if (/savings|own/i.test(f.money.value) || /\b(my own|savings|saved)\b/i.test(f.money.said)) return one(/\b(my own|own money|savings|myself)\b/i, /\b(loan|investor)/i);
    if (/loan|invest/i.test(f.money.value)) return one(/\b(loan|investor)/i);
  }
  if (f.handsOff && WHO.test(step.ask)) return /^hands-off/.test(f.handsOff.value) ? one(/\b(hire|hiring|manager|staff|team|someone)\b/i, /\b(me|myself)\b/i) : one(/\b(me|myself|I already)\b/i);
  if (f.time && TIME.test(step.ask)) return /full/i.test(f.time.value) ? one(/full[- ]time/i) : one(/part[- ]time|evening|weekend/i);
  return null;
}
const SIGN: Record<string, string> = { "£": "GBP", "€": "EUR", "$": "USD", "₹": "INR" };
const WORD: [RegExp, string][] = [[/\b(inr|rs\.?|rupees?)(?=\W|$)/i, "INR"], [/\b(usd|dollars?)\b/i, "USD"], [/\b(eur|euros?)\b/i, "EUR"], [/\b(gbp|pounds?|quid|sterling)\b/i, "GBP"]];
/** The founder's sum as whole units and the currency it was said in, kept as said: "£20k" is 20000 GBP, "₹8 lakh" 800000 INR (QA 16 Dec 1). */
export function budgetOf(value: string): { amount: number; currency?: string } | null {
  const m = /([£$€₹]?)\s?(\d[\d,]*(?:\.\d+)?)\s?(k|m|lakhs?|lacs?|crores?|cr)?\b/i.exec(value);
  if (!m) return null;
  const unit = m[3] ?? "";
  const amount = Math.round(Number(m[2]!.replace(/,/g, "")) * (/^k$/i.test(unit) ? 1000 : /^m$/i.test(unit) ? 1_000_000 : /^la/i.test(unit) ? 100_000 : /^cr/i.test(unit) ? 10_000_000 : 1));
  const currency = (m[1] && SIGN[m[1]]) || WORD.find(([re]) => re.test(value))?.[1] || (/^(la|cr)/i.test(unit) ? "INR" : undefined);
  return amount > 0 ? { amount, ...(currency && { currency }) } : null;
}
/** A budget answer: whole units, then the currency when the founder said one ("20000 GBP"); a band is whole units alone. */
const budgetAnswerOf = (v: unknown): { amount: number; currency?: string } | null => { const m = typeof v === "string" ? /^(\d+)(?: ([A-Z]{3}))?$/.exec(v.trim()) : null; return m && Number(m[1]) > 0 ? { amount: Number(m[1]), ...(m[2] && { currency: m[2] }) } : null; };
const SYMBOL: Record<string, string> = { GBP: "£", EUR: "€", USD: "$", INR: "₹" };

/** The founder's own words first (Checklist 26) and about five questions (Checklist 27): every step their words settle is answered and not
 *  asked, the first five of the rest are asked, and any past five keep the template as written (or no place, no budget) as an assumption
 *  the review shows with Change. */
export function fitFlow(steps: Step[], f: FounderFacts = {}): { answers: FlowAnswers; from: Record<string, StepFrom>; asked: number[] } {
  const answers = startAnswers(steps); const from: Record<string, StepFrom> = {}; const open: number[] = [];
  steps.forEach((s, i) => {
    const said = s.kind === "place" ? f.place?.value ?? null : s.kind === "budget" ? (f.money ? ((x) => (x ? `${x.amount}${x.currency ? ` ${x.currency}` : ""}` : null))(budgetOf(f.money.value)) : null) : saidChoice(s, f);
    if (said) { answers[s.id] = s.multi ? [said] : said; from[s.id] = "said"; } else open.push(i);
  });
  // where and the budget move every price, so they are asked first when not said; the template's own questions fill the rest of the five
  const first = [...open.filter((i) => !steps[i]!.own), ...open.filter((i) => steps[i]!.own)].slice(0, QUESTION_CAP);
  const asked = open.filter((i) => first.includes(i)); // shown in the template's own order
  for (const i of open) from[steps[i]!.id] = asked.includes(i) ? "asked" : "assumed";
  return { answers, from, asked };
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
export function answerLabel(step: Step, value: string | string[] | undefined, /** the company's, for a sum said with none */ currency = "GBP"): string | null {
  if (Array.isArray(value)) { const ls = value.map((v) => step.options.find((o) => o.value === v)?.label).filter(Boolean); return ls.length ? ls.join(", ") : null; }
  const v = value?.trim();
  if (step.kind === "budget") { if (value === undefined) return null; const band = step.options.find((o) => o.value === value)?.label; if (band) return band; const own = budgetAnswerOf(value); const cur = own?.currency ?? currency; return own ? `${SYMBOL[cur] ?? `${cur} `}${own.amount.toLocaleString("en-GB")}` : null; } // a founder's own sum, in the currency they said
  if (!v) return null;
  if (step.kind === "place") return v.slice(0, 80);
  return step.options.find((o) => o.value === v)?.label ?? null;
}

/** What the server is sent: the template's own answers, where, and the budget in whole pounds (none when not known). */
export function requestOf(steps: Step[], answers: FlowAnswers): { answers: Record<string, string | string[]>; place?: string; budget?: number; budgetCurrency?: string } {
  const own = Object.fromEntries(steps.filter((s) => s.own && answers[s.id] !== undefined).map((s) => [s.id, answers[s.id]!]));
  const place = typeof answers[PLACE.id] === "string" ? (answers[PLACE.id] as string).trim().slice(0, 80) : "";
  const budget = budgetAnswerOf(answers[BUDGET.id]);
  return { answers: own, ...(place ? { place } : {}), ...(budget ? { budget: budget.amount, ...(budget.currency && { budgetCurrency: budget.currency }) } : {}) };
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
