// What the project page reads at a glance (Kirill, 2026-11-22): its span from first post to last due date, its work in sequence (done,
// now, next), and three next steps to ask the Studio about, said from the project's own state. Pure.
const DONE = new Set(["confirmed", "paid"]);
const NOW = new Set(["accepted", "delivered", "disputed"]);
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);
const DAY = 86_400_000;

type Row = { code: string; title: string; state: string; derived: string; step: number; deadline: Date | null; posted_at: Date | null; accepted_at: Date | null; delivered_at: Date | null; confirmed_at: Date | null; paid_at: Date | null; mine?: boolean };

/** From the first job posted to the last due date of the work still to do; null with nothing to measure. */
export function projectSpan(rows: Row[], now: number): { from: Date | null; to: Date | null; daysLeft: number | null; overdue: number } | null {
  const posted = rows.flatMap((r) => (r.posted_at ? [+r.posted_at] : []));
  const live = rows.filter((r) => !ENDED.has(r.state) && !DONE.has(r.state));
  const due = live.flatMap((r) => (r.deadline ? [+r.deadline] : []));
  if (!posted.length && !due.length) return null;
  const to = due.length ? Math.max(...due) : null;
  const left = to === null ? null : to - now;
  return {
    from: posted.length ? new Date(Math.min(...posted)) : null, to: to === null ? null : new Date(to),
    daysLeft: left === null ? null : left >= 0 ? Math.floor(left / DAY) : -Math.floor(-left / DAY),
    overdue: live.filter((r) => r.state !== "delivered" && r.deadline && +r.deadline < now).length, // delivered waits on a tick, not late (design/38 #7)
  };
}

export type Beat = { code: string; title: string; kind: "done" | "now" | "next"; word: string; at: Date | null };

/** The work in the order it happens: what closed (oldest first), what is in hand, then what comes next by step and due date. */
export function sequence(rows: Row[]): Beat[] {
  const done = rows.filter((r) => DONE.has(r.state)).sort((a, b) => +(a.confirmed_at ?? a.paid_at ?? 0) - +(b.confirmed_at ?? b.paid_at ?? 0))
    .map((r): Beat => ({ code: r.code, title: r.title, kind: "done", word: r.state === "paid" ? "Settled" : "Closed", at: r.paid_at ?? r.confirmed_at }));
  const now = rows.filter((r) => NOW.has(r.state)).sort((a, b) => +(a.accepted_at ?? 0) - +(b.accepted_at ?? 0))
    .map((r): Beat => ({ code: r.code, title: r.title, kind: "now", word: r.state === "delivered" ? "Delivered" : r.state === "disputed" ? "Disputed" : "In hand", at: r.state === "delivered" ? r.delivered_at : r.accepted_at }));
  const next = rows.filter((r) => r.state === "open").sort((a, b) => a.step - b.step || +(a.deadline ?? Infinity) - +(b.deadline ?? Infinity))
    .map((r): Beat => ({ code: r.code, title: r.title, kind: "next", word: r.derived === "blocked" ? "Waiting" : "Open", at: r.deadline }));
  return [...done, ...now, ...next];
}

const short = (t: string, n = 28) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

/** A project's plan not yet posted: its bricks, Pantara AI's ready to make, the ones ready to post and the unpriced. */
export type PlanNow = { bricks: number; ai: number; post: number; unpriced: number; made?: string | null };

/** The ask that posts the ready jobs: a project's Studio opens the page's confirm sheet for it instead of sending it (QA 2026-12-10 #2). */
export const postAsk = (k: number) => `Post the ${k} job${k === 1 ? "" : "s"} that ${k === 1 ? "is" : "are"} ready`;
export const isPostAsk = (a: string) => /^Post the \d+ jobs? that (is|are) ready$/.test(a);

/** Three things worth asking the Studio next, read from where the project stands; the first fits the most pressing state. */
export function nextAsks(rows: Row[], now: number, plan: PlanNow = { bricks: 0, ai: 0, post: 0, unpriced: 0 }): string[] {
  const live = rows.filter((r) => !ENDED.has(r.state));
  const out: string[] = [];
  const overdue = live.find((r) => !DONE.has(r.state) && r.state !== "delivered" && r.deadline && +r.deadline < now);
  const delivered = live.find((r) => r.state === "delivered");
  const blocked = live.find((r) => r.derived === "blocked");
  const ready = live.find((r) => r.derived === "open");
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
  // a project already broken into jobs is never asked to be broken down again (user 2026-11-27): its plan's next moves come first
  if (plan.bricks) {
    if (plan.ai) out.push(`Make the ${n(plan.ai, "job")} Pantara AI can do now`);
    else if (plan.made) out.push(`Improve the ${short(plan.made, 40)}`); // made already: improve it, never make it again (Kirill, Telegram 2026-12-07)
    else out.push("Which of these jobs can Pantara AI make?");
    if (plan.unpriced) out.push(`Price the ${n(plan.unpriced, "job")} with no price`);
    if (plan.post) out.push(postAsk(plan.post));
  }
  if (!live.length && !plan.bricks) out.push("Break this project into jobs", "What would it cost?", "How long would it take?");
  else if (live.length && live.every((r) => DONE.has(r.state))) out.push("Write a wrap-up of this project", "What could come next?"); // nothing posted yet is not all done
  if (overdue) out.push(`${short(overdue.title)} is late. What now?`);
  if (delivered) out.push(`Is ${short(delivered.title)} ready to tick?`);
  if (blocked) out.push(`What frees ${short(blocked.title)}?`);
  if (ready) out.push(`Who could take ${short(ready.title)}?`);
  for (const f of ["What should I post next?", "How is this project moving?", "Where could it cost less?"]) out.push(f);
  return [...new Set(out)].slice(0, 3);
}
