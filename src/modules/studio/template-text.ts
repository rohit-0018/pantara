// A template's questions as plain lines an operator edits on /ops/templates (Checklist 32: "adding a new industry should need no developer
// time"). Pure, and it round-trips: questionsToText(questions) read back by questionsFromText gives the same questions, so an operator who
// changes one word changes only that word. The format:
//
//   What do you already have? (several)
//     Why: Anything already done comes off the plan.
//     - [none] Nothing yet, start from zero
//     - [company] A registered company · drops 2, 3
//     - [chef] A head chef as well · adds Hire a pastry chef (GN/GN-HIRE)
//
// A question is a line with no indent, "(several)" when more than one answer may be ticked; its id is kept in "{id}" at the end when it is
// not the words' own. Each answer is "- [value] Label", then "· drops" the template's job numbers, "· adds" new jobs as "Title (FIELD/TYPE)"
// (several split by ";"). The first answer is the template as written.
import type { CutRow, Question, Choice } from "@/core/ports/engine";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "q";

export function questionsToText(questions: Question[]): string {
  return questions.map((q) => {
    const head = `${q.ask}${q.multi ? " (several)" : ""}${q.id !== slug(q.ask) ? ` {${q.id}}` : ""}`;
    const why = q.why ? [`  Why: ${q.why}`] : [];
    const opts = q.options.map((o) => {
      const bits = [`  - [${o.value}] ${o.label}`];
      if (o.drop?.length) bits.push(`drops ${o.drop.join(", ")}`);
      if (o.add?.length) bits.push(`adds ${o.add.map((r) => `${r.title} (${r.field}${r.gap ? "" : `/${r.typeCode}`})`).join("; ")}`);
      return bits.join(" · ");
    });
    return [head, ...why, ...opts].join("\n");
  }).join("\n\n");
}

export type TextProblem = { line: number; says: string };

/** The questions the lines say, or the first line that cannot be read and why. `rows` are the template's jobs, so a drop names one of them;
 *  `before` are the questions as they were, so an added job keeps everything it had (its scope, checks and price) when its title is kept. */
export function questionsFromText(text: string, rows: Pick<CutRow, "seq">[], before: Question[] = [], fields: Set<string> = new Set()): { questions: Question[] } | { problem: TextProblem } {
  const seqs = new Set(rows.map((r) => r.seq));
  // an added job is found again by its question, answer and title (two answers may add the same job under different numbers), else by title
  const t = (s: string) => s.trim().toLowerCase();
  const oldAt = new Map(before.flatMap((q) => q.options.flatMap((o) => (o.add ?? []).map((r) => [`${q.id}|${o.value}|${t(r.title)}`, r] as const))));
  const oldAdds = new Map(before.flatMap((q) => q.options.flatMap((o) => o.add ?? [])).map((r) => [t(r.title), r]));
  let nextAdd = Math.max(100, ...before.flatMap((q) => q.options.flatMap((o) => (o.add ?? []).map((r) => r.seq)))) + 1;
  const questions: Question[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!, line = raw.trim(), n = i + 1;
    if (!line) continue;
    const fail = (says: string) => ({ problem: { line: n, says } });
    if (!/^\s/.test(raw)) {
      const m = line.match(/^(.*?)(\s*\(several\))?(\s*\{([a-z0-9-]+)\})?$/i)!;
      const ask = m[1]!.trim();
      if (ask.length < 4) return fail("A question needs a few words.");
      const id = m[4] ?? slug(ask);
      if (questions.some((q) => q.id === id)) return fail(`Two questions are both "${id}": give one of them another {id}.`);
      questions.push({ id, ask, options: [], ...(m[2] ? { multi: true } : {}) });
      continue;
    }
    const q = questions.at(-1);
    if (!q) return fail("An answer or a Why comes under a question: start the question at the beginning of the line.");
    const why = line.match(/^why:\s*(.*)$/i);
    if (why) { if (why[1]!.trim()) q.why = why[1]!.trim(); continue; }
    const opt = line.match(/^-\s*(?:\[([a-z0-9-]+)\]\s*)?(.+)$/i);
    if (!opt) return fail(`"${line.slice(0, 40)}" is neither "Why: …" nor an answer starting "- ".`);
    const [label, ...parts] = opt[2]!.split(/\s+·\s+/);
    const value = opt[1] ?? slug(label!);
    if (q.options.some((o) => o.value === value)) return fail(`"${q.ask}" has two answers called [${value}].`);
    const c: Choice = { value, label: label!.trim() };
    for (const part of parts) {
      const drops = part.match(/^drops\s+(.+)$/i), adds = part.match(/^adds\s+(.+)$/i);
      if (drops) {
        const ns = drops[1]!.split(/[,\s]+/).filter(Boolean).map(Number);
        const bad = ns.find((x) => !Number.isInteger(x) || !seqs.has(x));
        if (bad !== undefined) return fail(`"drops ${drops[1]}": the template has no job ${bad}.`);
        c.drop = [...new Set(ns)];
      } else if (adds) {
        const add: CutRow[] = [];
        for (const a of adds[1]!.split(";").map((x) => x.trim()).filter(Boolean)) {
          const m = a.match(/^(.+?)\s*\(([A-Z]{2})(?:\/([A-Za-z0-9._-]+))?\)$/);
          if (!m) return fail(`"${a}": write an added job as "Title (FIELD)" or "Title (FIELD/TYPE)", e.g. "Hire a pastry chef (GN)".`);
          if (fields.size && !fields.has(m[2]!)) return fail(`"${a}": ${m[2]} is not an open field.`);
          const was = oldAt.get(`${q.id}|${value}|${t(m[1]!)}`) ?? oldAdds.get(t(m[1]!));
          add.push(was && was.field === m[2] ? { ...was, typeCode: m[3] ?? was.typeCode } : { seq: nextAdd++, title: m[1]!.trim(), field: m[2]!, typeCode: m[3] ?? "GAP", dependsOn: [], ...(m[3] ? {} : { gap: true }) });
        }
        c.add = add;
      } else return fail(`"${part}": after an answer, only "drops 2, 3" or "adds Title (FIELD)".`);
    }
    q.options.push(c);
  }
  const thin = questions.findIndex((q) => q.options.length < 2);
  if (thin >= 0) return { problem: { line: lines.findIndex((l) => l.trim().startsWith(questions[thin]!.ask)) + 1, says: `"${questions[thin]!.ask}" needs at least two answers; the first is the template as written.` } };
  return { questions };
}
