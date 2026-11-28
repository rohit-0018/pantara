// Did the change work (GEO spec §6.5, §25): an experiment's baseline against the runs after it, on the prompts it aims at only, with the
// counts. The words are the spec's: an "associated" change, never "caused" (§6.5, §36); a run with other prompts or engines is flagged.
export type ExpRun = { id: string; at: Date | string; cohort: string | null; surfaces: string[]; answers: { prompt: string; status: string; named: boolean; recommended: boolean | null; ownCited: boolean }[] };

const rate = (xs: boolean[]) => (xs.length ? xs.filter(Boolean).length / xs.length : null);

export function compareExperiment(prompts: string[], baseline: ExpRun, after: ExpRun[]) {
  const pick = (r: ExpRun) => r.answers.filter((a) => a.status === "completed" && (!prompts.length || prompts.includes(a.prompt)));
  const sum = (r: ExpRun) => { const xs = pick(r); return { n: xs.length, named: rate(xs.map((x) => x.named)), recommended: rate(xs.filter((x) => x.recommended !== null).map((x) => x.recommended!)), ownCited: rate(xs.map((x) => x.ownCited)) }; };
  const base = sum(baseline);
  return {
    baseline: { run: baseline.id, at: baseline.at, ...base },
    after: after.map((r) => {
      const s = sum(r);
      const caveats = [...(r.cohort !== baseline.cohort ? ["the prompts changed"] : []), ...([...r.surfaces].sort().join() !== [...baseline.surfaces].sort().join() ? ["the engines changed"] : [])];
      const delta = s.named !== null && base.named !== null ? s.named - base.named : null;
      const words = delta === null || s.n === 0 ? "Not enough answers on these prompts to compare." : Math.abs(delta) < 0.05 ? "No clear change on these prompts." : delta > 0 ? `Named more often after the change (+${Math.round(delta * 100)} points): an associated improvement, not proof it caused it.` : `Named less often after the change (${Math.round(delta * 100)} points); other things may have moved.`;
      return { run: r.id, at: r.at, ...s, delta, words, caveats };
    }),
  };
}
