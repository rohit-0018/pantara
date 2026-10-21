// A template fitted to one member's work by their answers (client call 2026-10-19, item 34: "you can prompt questions, for example, like
// how many chefs would you like? Would you like to rent?"). Pure and deterministic: the same answers give the same rows, no model, no credits.
import type { CutRow, Question, Registry } from "../ports/engine";
import { normaliseCut } from "./cut";

/** The answers that count: a known choice for each question, else its first (the template as written). Unknown questions are dropped. */
export function answersFor(questions: Question[], given: Record<string, unknown> | null | undefined): Record<string, string> {
  return Object.fromEntries(questions.map((q) => {
    const v = given?.[q.id];
    return [q.id, q.options.some((o) => o.value === v) ? (v as string) : q.options[0]!.value];
  }));
}

/** The template's rows with each answer applied: a choice's dropped rows out, its added rows in, then the one door into a plan. */
export function tailor(rows: CutRow[], questions: Question[], given: Record<string, unknown> | null | undefined, registry: Registry): CutRow[] {
  const answers = answersFor(questions, given);
  const drop = new Set<number>();
  const add: CutRow[] = [];
  for (const q of questions) {
    const c = q.options.find((o) => o.value === answers[q.id])!;
    for (const d of c.drop ?? []) drop.add(d);
    add.push(...(c.add ?? []));
  }
  return normaliseCut([...rows.filter((r) => !drop.has(r.seq)), ...add], registry);
}

/** A template's questions as they are kept, checked: each has an id, words, and at least two choices with distinct values. */
export function questionsOf(raw: unknown): Question[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((q): q is Question => !!q && typeof q === "object" && typeof (q as Question).id === "string" && typeof (q as Question).ask === "string"
    && Array.isArray((q as Question).options) && (q as Question).options.length >= 2
    && new Set((q as Question).options.map((o) => o?.value)).size === (q as Question).options.length);
}
