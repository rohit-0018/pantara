// Kill gates (client feedback 2026-11-29): a cheap test of demand the costly rows after it wait on. A row behind a gate that has not passed
// is not posted; the member records the test's result on the test row. Pure, so the post act, the board and the map read it the same way.
type Row = { seq: number; dependsOn: number[]; gate?: { measure: string; pass: string; result?: "passed" | "failed" | null } | null };

/** The gate rows, upstream of `seq` through dependsOn, whose test has not passed; nearest first. */
export function gatesBefore(rows: Row[], seq: number): Row[] {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const seen = new Set<number>(); const out: Row[] = [];
  const walk = (s: number) => {
    for (const d of bySeq.get(s)?.dependsOn ?? []) {
      if (seen.has(d)) continue;
      seen.add(d);
      const up = bySeq.get(d);
      if (up?.gate && up.gate.result !== "passed") out.push(up);
      walk(d);
    }
  };
  walk(seq);
  return out;
}

/** Why a row cannot be posted yet, in the member's words; null when no gate holds it. */
export function gateWhy(rows: Row[], seq: number): string | null {
  const g = gatesBefore(rows, seq)[0];
  if (!g?.gate) return null;
  return g.gate.result === "failed"
    ? `Row ${seq} waits on the test in row ${g.seq}, which did not pass (${g.gate.pass}). Change the plan, or record a new result on row ${g.seq} if a second test passes.`
    : `Row ${seq} waits on the test in row ${g.seq}: ${g.gate.measure}, passing at ${g.gate.pass}. Record whether it passed on row ${g.seq} first.`;
}
