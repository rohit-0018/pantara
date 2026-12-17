// Repeating plans (Checklist 53): the rows a new period adds, and when the next period starts. Pure; projects/jobs.ts writes them.
export type RepeatRow = { seq: number; title: string; postedJobId?: string | null; doneAt?: string | null; dependsOn?: number[]; repeatOf?: number; [k: string]: unknown };

/** The day the period after `start` begins: a week on, or the same day next month (the last day when that month is shorter). */
export function nextPeriod(start: Date, cadence: "weekly" | "monthly"): Date {
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  if (cadence === "weekly") return new Date(d.getTime() + 7 * 86_400_000);
  const day = d.getUTCDate(), m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  const last = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), Math.min(day, last)));
}

/** Fresh copies of the finished rows, numbered after the last row (at most 60 in a plan), with nothing of the last period's job or
 *  piece on them; a copy waits on the copies of the rows its original waited on, and on nothing else. */
export function repeatRows(rows: RepeatRow[], finished: (r: RepeatRow) => boolean): RepeatRow[] {
  const done = rows.filter(finished).filter((r) => !rows.some((x) => x.repeatOf === (r.repeatOf ?? r.seq) && x.seq > r.seq)); // only the newest copy of each job comes round again
  let seq = Math.max(0, ...rows.map((r) => r.seq));
  const room = Math.max(0, 60 - seq);
  const map = new Map<number, number>();
  const out = done.slice(0, room).map((r) => { const n = ++seq; map.set(r.seq, n); return r; });
  return out.map((r) => {
    const { postedJobId: _p, doneAt: _d, ...rest } = r;
    return { ...rest, seq: map.get(r.seq)!, repeatOf: r.repeatOf ?? r.seq, postedJobId: null, dependsOn: (r.dependsOn ?? []).flatMap((d) => (map.has(d) ? [map.get(d)!] : [])) };
  });
}
