// Pure parts of the site bench: the rater's schema, scoring, card spread, baseline check and the report.
export type Item = { id: string; weight: number; check: string };
export type Gate = { id: string; cap: number; check: string };
export type Rubric = { items: Item[]; gates: Gate[] };
export type Rating = { items: Record<string, { score: number; evidence: string }>; gates: Record<string, { fail: boolean; evidence: string }>; fixes: string[] };
export type Box = { group: string; top: number; h: number };
export type BriefResult = { id: string; score: number; passes: number[]; disagree: boolean; items: Record<string, number>; gatesFailed: string[]; fixes: string[]; facts: unknown };
export type Summary = { at: string; model: string; briefs: BriefResult[]; lowest: { id: string; score: number } | null };

/** JSON schema the rater must answer in: every item 0, 0.5 or 1 with one line of evidence. */
export function ratingSchema(r: Rubric) {
  const scored = { type: "object", properties: { score: { type: "number", enum: [0, 0.5, 1] }, evidence: { type: "string" } }, required: ["score", "evidence"], additionalProperties: false };
  const gate = { type: "object", properties: { fail: { type: "boolean" }, evidence: { type: "string" } }, required: ["fail", "evidence"], additionalProperties: false };
  return {
    type: "object",
    properties: {
      items: { type: "object", properties: Object.fromEntries(r.items.map((i) => [i.id, scored])), required: r.items.map((i) => i.id), additionalProperties: false },
      gates: { type: "object", properties: Object.fromEntries(r.gates.map((g) => [g.id, gate])), required: r.gates.map((g) => g.id), additionalProperties: false },
      fixes: { type: "array", items: { type: "string" } },
    },
    required: ["items", "gates", "fixes"],
    additionalProperties: false,
  };
}

const snap = (s: unknown) => { const n = Number(s); return n >= 0.75 ? 1 : n >= 0.25 ? 0.5 : 0; };

/** 0–100: weighted item scores over the rubric's weight, capped by the lowest failed gate; a missing item scores 0. */
export function scoreOf(rubric: Rubric, rating: Rating): number {
  const total = rubric.items.reduce((t, i) => t + i.weight, 0);
  const got = rubric.items.reduce((t, i) => t + i.weight * snap(rating.items?.[i.id]?.score), 0);
  const caps = rubric.gates.filter((g) => rating.gates?.[g.id]?.fail).map((g) => g.cap);
  return Math.round(Math.min(total ? (100 * got) / total : 0, ...caps, 100) * 10) / 10;
}

/** Worst height spread among cards sharing a row (same group, tops within 4px): max/min − 1, as a share. */
export function cardSpread(boxes: Box[]): { spread: number; row: string | null } {
  const rows = new Map<string, number[]>();
  for (const b of boxes) {
    if (b.h <= 0) continue;
    const key = [...rows.keys()].find((k) => k.startsWith(`${b.group}@`) && Math.abs(Number(k.split("@")[1]) - b.top) <= 4) ?? `${b.group}@${b.top}`;
    rows.set(key, [...(rows.get(key) ?? []), b.h]);
  }
  let worst = { spread: 0, row: null as string | null };
  for (const [k, hs] of rows) {
    if (hs.length < 2) continue;
    const s = Math.max(...hs) / Math.min(...hs) - 1;
    if (s > worst.spread) worst = { spread: Math.round(s * 1000) / 1000, row: k };
  }
  return worst;
}

/** The two passes averaged; a disagreement over 10 points is flagged. */
export function combine(scores: number[]): { score: number; disagree: boolean } {
  const score = Math.round((scores.reduce((t, s) => t + s, 0) / Math.max(1, scores.length)) * 10) / 10;
  return { score, disagree: scores.length > 1 && Math.max(...scores) - Math.min(...scores) > 10 };
}

export const lowestOf = (briefs: Pick<BriefResult, "id" | "score">[]) => briefs.reduce<{ id: string; score: number } | null>((lo, b) => (!lo || b.score < lo.score ? { id: b.id, score: b.score } : lo), null);

/** Fails when the lowest brief is more than `drop` points under the baseline's lowest. */
export function compare(current: Summary, baseline: Summary | null, drop = 5): { fail: boolean; delta: number | null; line: string } {
  if (!baseline?.lowest || !current.lowest) return { fail: false, delta: null, line: "No baseline to compare against (save one with --save-baseline)." };
  const delta = Math.round((current.lowest.score - baseline.lowest.score) * 10) / 10;
  const fail = delta < -drop;
  return { fail, delta, line: `Lowest brief ${current.lowest.id} ${current.lowest.score} vs baseline ${baseline.lowest.id} ${baseline.lowest.score} (${baseline.at}): ${delta >= 0 ? "+" : ""}${delta}${fail ? ` — FAIL, dropped more than ${drop}` : ""}.` };
}

export function report(s: Summary, rubric: Rubric, cmp: { line: string }): string {
  const ids = rubric.items.map((i) => i.id);
  const head = `| Brief | Score | Passes | ${ids.join(" | ")} | Gates |\n|---|---|---|${ids.map(() => "---").join("|")}|---|`;
  const rows = s.briefs.map((b) => `| ${b.id} | **${b.score}**${b.disagree ? " ⚠" : ""} | ${b.passes.join(" / ")} | ${ids.map((i) => b.items[i] ?? "–").join(" | ")} | ${b.gatesFailed.join(", ") || "–"} |`);
  const fixes = s.briefs.map((b) => `### ${b.id}\n${b.fixes.slice(0, 6).map((f) => `- ${f}`).join("\n") || "- none"}`);
  return [`# Site bench ${s.at}`, `Rater: ${s.model}. Lowest: **${s.lowest ? `${s.lowest.id} ${s.lowest.score}` : "none"}**. ⚠ = the two passes differ by more than 10 points.`, cmp.line, head, ...rows, "## Fixes the rater named", ...fixes].join("\n\n").replace(/\n\n\|/g, "\n|");
}
