const LEAD_MAX = 280; // a first paragraph longer than this gives up its first sentence as the lead

/** A reply as its key line and the steps behind it (client call 2026-11-07): paragraphs, lists and tables split on blank lines; short replies stay whole. */
export function stepsOf(text: string): { lead: string; steps: string[] } {
  const chunks = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  const [first = "", ...rest] = chunks;
  const cut = first.length > LEAD_MAX && !/^\s*([-*•]|\d+[.)]|\|)/.test(first) ? /^(.{20,}?[.!?])\s+(?=\S)/s.exec(first) : null;
  const lead = cut ? cut[1]! : first;
  const steps = cut ? [first.slice(cut[0].length).trim(), ...rest] : rest;
  return steps.length < 2 && text.length <= LEAD_MAX * 2 ? { lead: text.trim(), steps: [] } : { lead, steps };
}
