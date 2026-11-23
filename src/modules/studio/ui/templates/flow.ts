// The questions a template asks before it is built (Kirill 2026-11-22): what kind of business, how it runs, how big and where, then the
// template's own questions. The answers ride on the first message of the conversation, so the cut that follows reads them; a template
// taken exactly as written sends its title alone, which the cut serves from the template itself, the same every time.
import type { TemplateCard } from "./shape";

export type Step = { id: string; ask: string; /** the label the review and the brief use */ short: string; kind: "choice" | "place"; options: { value: string; label: string }[];
  /** the template's own question: its first choice is the template as written, ticked from the start */ own: boolean };

// the words avoid every platform template's match terms, so an answer never pulls the cut towards another template (template-flow.test)
export const GENERAL: Step[] = [
  { id: "g.type", short: "Business", ask: "What kind of business is it?", kind: "choice", own: false, options: [
    { value: "new", label: "New, from zero" }, { value: "small", label: "A small business" }, { value: "growing", label: "Already growing" }, { value: "client", label: "Work for a client" },
  ] },
  { id: "g.model", short: "Runs", ask: "How will it run?", kind: "choice", own: false, options: [
    { value: "web", label: "Online only" }, { value: "place", label: "In person" }, { value: "both", label: "Online and in person" }, { value: "unsure", label: "Not sure yet" },
  ] },
  { id: "g.size", short: "Team", ask: "How big to start?", kind: "choice", own: false, options: [
    { value: "solo", label: "Just me" }, { value: "few", label: "2 to 5 people" }, { value: "mid", label: "6 to 20 people" }, { value: "big", label: "More than 20" },
  ] },
  { id: "g.place", short: "Based in", ask: "Where is it based?", kind: "place", own: false, options: [
    { value: "United Kingdom", label: "United Kingdom" }, { value: "Europe", label: "Europe" }, { value: "United States", label: "United States" }, { value: "Anywhere", label: "Anywhere" },
  ] },
];

/** Every step for one template: the four general ones, then the template's own questions in its order. */
export function stepsFor(card: Pick<TemplateCard, "questions">): Step[] {
  return [...GENERAL, ...card.questions.map((q) => ({ id: q.id, ask: q.ask, short: q.ask.replace(/\?$/, ""), kind: "choice" as const, own: true, options: q.options }))];
}

/** Where the answers start: each own question on its first choice (the template as written), the general ones unsaid. */
export function startAnswers(steps: Step[]): Record<string, string> {
  return Object.fromEntries(steps.filter((s) => s.own && s.options[0]).map((s) => [s.id, s.options[0]!.value]));
}

/** An answer as it reads, or null when unsaid. A place is what was typed. */
export function answerLabel(step: Step, value: string | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (step.kind === "place") return v.slice(0, 80);
  return step.options.find((o) => o.value === v)?.label ?? null;
}

const clean = (s: string) => s.replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();

/** The first message: the template's title, then the general answers on one line, then each own answer that changes the template. Nothing
 *  said beyond the template as written is its title alone, and so is everything when no model cuts (`ai` false): Pantara's own rules serve
 *  a picked template only from its exact title, and refuse three of the five prototype templates once anything is added to it. */
export function briefOf(title: string, steps: Step[], answers: Record<string, string>, ai = true): string {
  if (!ai) return title.trim();
  const general = steps.filter((s) => !s.own).map((s) => [s.short, answerLabel(s, answers[s.id])] as const).filter((x): x is readonly [string, string] => !!x[1]);
  const own = steps.filter((s) => s.own && answers[s.id] && answers[s.id] !== s.options[0]?.value)
    .map((s) => `${s.ask.trim().replace(/[?.:\s]+$/, "")}${/\?\s*$/.test(s.ask) ? "?" : ":"} ${clean(answerLabel(s, answers[s.id]) ?? "")}.`);
  if (!general.length && !own.length) return title.trim();
  return [title.trim(), general.length ? general.map(([k, v]) => `${k}: ${clean(v)}`).join(" · ") : "", own.join(" ")].filter(Boolean).join("\n").slice(0, 3600);
}
