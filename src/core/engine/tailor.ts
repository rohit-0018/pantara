// A template fitted to one member's work by their answers (client call 2026-10-19, item 34: "you can prompt questions, for example, like
// how many chefs would you like? Would you like to rent?"). Pure and deterministic: the same answers give the same rows, no model, no credits.
import type { CutRow, Question, Registry } from "../ports/engine";
import { normaliseCut } from "./cut";

/** The answers that count: a known choice for each question, else its first (the template as written); a multi question keeps every known
 *  choice it was given (its first, "nothing yet", only when nothing else is). Unknown questions are dropped. */
export function answersFor(questions: Question[], given: Record<string, unknown> | null | undefined): Record<string, string | string[]> {
  return Object.fromEntries(questions.map((q) => {
    const v = given?.[q.id];
    const known = (x: unknown): x is string => typeof x === "string" && q.options.some((o) => o.value === x);
    if (q.multi) {
      const picked = [...new Set((Array.isArray(v) ? v : [v]).filter(known))].filter((x) => x !== q.options[0]!.value);
      return [q.id, picked.length ? picked : [q.options[0]!.value]];
    }
    return [q.id, known(v) ? v : q.options[0]!.value];
  }));
}

/** A form's answers (`answer.<id>` fields): a question ticked several times is a list, a single choice its one value (design/32). */
export function formAnswers(d: { keys(): IterableIterator<string>; getAll(k: string): unknown[] }): Record<string, string | string[]> {
  const keys = [...new Set([...d.keys()].filter((k) => k.startsWith("answer.")))];
  return Object.fromEntries(keys.map((k) => { const v = d.getAll(k).filter((x): x is string => typeof x === "string"); return [k.slice(7), v.length > 1 ? v : v[0] ?? ""]; }));
}

/** The template's rows with each answer applied: every picked choice's dropped rows out, its added rows in, then the one door into a plan. */
export function tailor(rows: CutRow[], questions: Question[], given: Record<string, unknown> | null | undefined, registry: Registry): CutRow[] {
  const answers = answersFor(questions, given);
  const drop = new Set<number>();
  const add: CutRow[] = [];
  for (const q of questions) {
    const picked = ([] as string[]).concat(answers[q.id]!);
    for (const c of q.options.filter((o) => picked.includes(o.value))) {
      for (const d of c.drop ?? []) drop.add(d);
      add.push(...(c.add ?? []).filter((r) => !add.some((x) => x.seq === r.seq)));
    }
  }
  return normaliseCut([...rows.filter((r) => !drop.has(r.seq)), ...add], registry);
}

/** What changed, in words for the member: each answer that dropped or added rows, with those rows' titles (design/32). */
export function tailorNotes(rows: CutRow[], questions: Question[], given: Record<string, unknown> | null | undefined): { ask: string; said: string; dropped: string[]; added: string[] }[] {
  const answers = answersFor(questions, given);
  return questions.map((q) => {
    const picked = q.options.filter((o) => ([] as string[]).concat(answers[q.id]!).includes(o.value));
    return { ask: q.ask, said: picked.map((o) => o.label).join(", "), dropped: picked.flatMap((o) => o.drop ?? []).map((d) => rows.find((r) => r.seq === d)?.title).filter((t): t is string => !!t), added: picked.flatMap((o) => o.add ?? []).map((r) => r.title) };
  });
}

/** A template's questions as they are kept, checked: each has an id, words, and at least two choices with distinct values. */
export function questionsOf(raw: unknown): Question[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((q): q is Question => !!q && typeof q === "object" && typeof (q as Question).id === "string" && typeof (q as Question).ask === "string"
    && Array.isArray((q as Question).options) && (q as Question).options.length >= 2
    && new Set((q as Question).options.map((o) => o?.value)).size === (q as Question).options.length)
    .map((q) => ({ id: q.id, ask: q.ask, options: q.options, ...(q.multi ? { multi: true } : {}), ...(typeof q.why === "string" && q.why.trim() ? { why: q.why.trim() } : {}) }));
}
