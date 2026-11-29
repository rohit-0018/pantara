// Alerts on a run that moved (GEO spec §16.5, §28): compared with the brand's last finished run on the same prompts, only when the sample is
// big enough, the move is past a minimum and past the run-to-run volatility, and the engines answered (a provider outage alarms nobody, §42).
export type Fig = { value: number | null; num: number; den: number; type: string };
export type Snap = Record<string, Fig>;

export const ALERT_MIN_SAMPLE = 6;
export const ALERT_MIN_MOVE = 0.15;

export type Alert = { key: string; says: string; severity: "notice" | "warning"; before: number; after: number; n: number };

const val = (f?: Fig) => (f && (f.type === "measured" || f.type === "derived") && f.value !== null ? f.value : null);

export function alertsOf(before: Snap, after: Snap, o: { volatility: number | null; completion: number | null; names: Record<string, string> }): Alert[] {
  if (o.completion !== null && o.completion < 0.8) return []; // too many asks failed: the engines, not the market, moved
  const need = Math.max(ALERT_MIN_MOVE, o.volatility ?? 0);
  const out: Alert[] = [];
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const moved = (key: string, f: (b: number, a: number, n: number) => Alert | null) => {
    const b = val(before[key]), a = val(after[key]); const n = Math.min(before[key]?.den ?? 0, after[key]?.den ?? 0);
    if (b === null || a === null || n < ALERT_MIN_SAMPLE || Math.abs(a - b) < need) return;
    const al = f(b, a, n); if (al) out.push(al);
  };
  moved("visibility", (b, a, n) => ({ key: "visibility", severity: a < b ? "warning" : "notice", before: b, after: a, n, says: `Named in ${pct(a)} of answers, ${a < b ? "down" : "up"} from ${pct(b)}.` }));
  moved("recommendation", (b, a, n) => ({ key: "recommendation", severity: a < b ? "warning" : "notice", before: b, after: a, n, says: `Recommended in ${pct(a)} of answers, ${a < b ? "down" : "up"} from ${pct(b)}.` }));
  moved("own_citation", (b, a, n) => (a < b ? { key: "own_citation", severity: "warning", before: b, after: a, n, says: `Your site cited in ${pct(a)} of answers, down from ${pct(b)}.` } : null));
  for (const k of Object.keys(after).filter((x) => x.startsWith("brand:"))) {
    moved(k, (b, a, n) => (a > b ? { key: k, severity: "warning", before: b, after: a, n, says: `${o.names[k] ?? "A competitor"} named in ${pct(a)} of answers, up from ${pct(b)}.` } : null));
  }
  return out;
}

/** Alerts on what a run found rather than how a figure moved (spec §28): an answer that states something the business's facts mark wrong,
 *  a site cited in two or more answers that the last run on these prompts never cited, and a search crawler the site blocks. Each names
 *  how many answers it rests on; none fires during an outage. */
export function findingsAlertsOf(o: { completion: number | null; wrongClaims: { claim: string; accuracy: string }[]; cited: { domain: string; n: number }[]; citedBefore: string[] | null; blocked: string[] }): Alert[] {
  if (o.completion !== null && o.completion < 0.8) return [];
  const out: Alert[] = [];
  if (o.wrongClaims.length) {
    const first = o.wrongClaims[0]!;
    out.push({ key: "claim_wrong", severity: "warning", before: 0, after: o.wrongClaims.length, n: o.wrongClaims.length, says: `${o.wrongClaims.length === 1 ? "An answer says" : `${o.wrongClaims.length} answers say`} something your facts mark ${first.accuracy}: "${first.claim.slice(0, 90)}".` });
  }
  if (o.citedBefore) {
    const seen = new Set(o.citedBefore);
    const fresh = o.cited.filter((c) => c.n >= 2 && !seen.has(c.domain)).slice(0, 3);
    if (fresh.length) out.push({ key: "new_source", severity: "notice", before: 0, after: fresh.length, n: fresh.reduce((t, c) => t + c.n, 0), says: `Newly cited: ${fresh.map((c) => `${c.domain} (${c.n} answers)`).join(", ")}.` });
  }
  if (o.blocked.length) out.push({ key: "crawler_blocked", severity: "warning", before: 0, after: o.blocked.length, n: o.blocked.length, says: `Your site blocks ${o.blocked.join(", ")}, so those engines cannot cite your pages.` });
  return out;
}

