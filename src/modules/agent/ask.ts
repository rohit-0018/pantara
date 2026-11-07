/** The member's answers to a brief as the one message they send: "Question? Pick, Pick; Question? Pick" (several picks for a multi question). */
export function answerMessage(questions: { q: string; options: string[]; multi?: boolean }[], picked: Record<number, string[]>, other: Record<number, string> = {}): string {
  return questions.map((x, k) => `${x.q} ${[...x.options.filter((o) => picked[k]?.includes(o)), other[k]?.trim()].filter(Boolean).join(", ")}`).join("; ");
}
