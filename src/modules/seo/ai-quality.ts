// How far a run can be trusted (GEO spec §37) and how it was measured (§29 section 14, §44: "report methodology is generated from actual
// configuration, not generic boilerplate"). Every part of the quality panel is shown; there is no single unexplained grade.

export type QualityPart = { key: string; label: string; value: number | null; says: string; level: "good" | "fair" | "weak" | "not_tested" };
type Ans = { status: string; brand_class: string; citations: unknown[]; assessed?: { valid: boolean }[]; surface_name: string; repeat_index: number };

const level = (v: number | null, good: number, fair: number): QualityPart["level"] => (v === null ? "not_tested" : v >= good ? "good" : v >= fair ? "fair" : "weak");

export function dataQualityOf(answers: Ans[], volatility: number | null, prompts: number, classified = true): QualityPart[] {
  const asked = answers.length, done = answers.filter((a) => a.status === "completed");
  const engines = new Set(answers.map((a) => a.surface_name)).size;
  const repeats = Math.max(0, ...answers.map((a) => a.repeat_index));
  const completion = asked ? done.length / asked : null;
  const cited = done.length ? done.filter((a) => a.citations.length > 0).length / done.length : null;
  const read = done.length ? done.filter((a) => a.assessed?.length && a.assessed.every((x) => x.valid)).length / done.length : null;
  const unbranded = done.filter((a) => a.brand_class === "unbranded").length;
  return [
    { key: "completion", label: "Answers that came back", value: completion, says: `${done.length} of ${asked} asks answered; a failed ask counts in no figure.`, level: level(completion, 0.95, 0.8) },
    { key: "coverage", label: "Prompts and engines", value: prompts && engines ? Math.min(1, (prompts * engines) / 40) : null, says: `${prompts} prompt${prompts === 1 ? "" : "s"} on ${engines} engine${engines === 1 ? "" : "s"}, ${unbranded} category answers: a small set is a sample, not the market.`, level: level(prompts * engines, 40, 15) === "not_tested" ? "not_tested" : prompts * engines >= 40 ? "good" : prompts * engines >= 15 ? "fair" : "weak" },
    { key: "repeats", label: "Repeat asks", value: repeats || null, says: repeats > 1 ? `Each prompt asked ${repeats} times per engine, so stability can be measured.` : "Each prompt asked once: one answer is not ground truth; ask 2 or 3 times to measure stability.", level: repeats >= 3 ? "good" : repeats === 2 ? "fair" : "weak" },
    { key: "stability", label: "Agreement between repeats", value: volatility === null ? null : 1 - volatility, says: volatility === null ? "Not tested: no prompt was asked more than once." : `Repeat answers agree ${Math.round((1 - volatility) * 100)}% of the time on naming you.`, level: level(volatility === null ? null : 1 - volatility, 0.85, 0.65) },
    { key: "citations", label: "Answers with citation data", value: cited, says: cited === null ? "No answer came back." : `${Math.round(cited * 100)}% of answers came with cited or read pages; the citation figure counts only engines that gave any.`, level: level(cited, 0.7, 0.3) },
    !classified ? { key: "classifier", label: "Answers read by the classifier", value: null, says: "Not tested: this run was read by rules only, before the classifier.", level: "not_tested" }
      : { key: "classifier", label: "Answers read by the classifier", value: read, says: read === null ? "No answer came back." : `${Math.round(read * 100)}% passed the classifier's checks; recommendation and tone figures count only these.`, level: level(read, 0.9, 0.6) },
  ];
}

/** The methodology in words, from the run's own configuration (§44): engines, method, repeats, prompts, classifier, dates. */
export function methodologyOf(run: { created_at: Date | string; done_at: Date | string | null; repeats: number; classifier_version: string; surfaces: string[] }, methods: string[], prompts: { branded: number; unbranded: number; competitor: number }): string[] {
  const day = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "not finished");
  return [
    `Asked on ${day(run.created_at)}${run.done_at ? `, finished ${day(run.done_at)}` : ""}.`,
    `Engines: ${run.surfaces.join(", ")}; each through its API with web search (${[...new Set(methods)].join(", ")}), not the consumer apps, and not located in a country unless the prompt names one.`,
    `Prompts: ${prompts.unbranded} about the category, ${prompts.branded} naming the business, ${prompts.competitor} naming a competitor; each asked ${run.repeats === 1 ? "once" : `${run.repeats} times`} per engine. They were written by the business, not taken from search demand, so figures are unweighted.`,
    `Brands are found by name, other names and website as whole words (${run.classifier_version.split("+")[0]})${run.classifier_version.includes("+") ? `; recommendation, rank and tone are read by a classifier model (${run.classifier_version.split("+")[1]}), each reading kept only when its quote is found in the answer` : "; recommendation and tone were not read on this run"}.`,
    "A failed ask counts in no figure; visibility is over category prompts only; the own-site citation figure counts only engines that returned citation data; tone is only where the business is named.",
  ];
}
