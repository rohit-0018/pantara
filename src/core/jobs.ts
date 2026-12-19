// Postgres-backed job queue with resumable steps (design/03 §Events, ADR-009).
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { log } from "./log";
import { deliverQueued } from "./ports/mailer";

export type StepResult = { done: true } | { done: false; cursor: unknown; delayMs?: number };
export type Handler = (payload: Record<string, unknown>, ctx: { cursor: unknown; jobId: string }) => Promise<StepResult | void>;

const handlers: Map<string, Handler> = ((globalThis as unknown as { __pantaraJobs?: Map<string, Handler> }).__pantaraJobs ??= new Map());
export function registerJob(kind: string, h: Handler) { handlers.set(kind, h); }

export async function enqueue(kind: string, payload: Record<string, unknown> = {}, opts: { runAt?: Date; tx?: Tx; maxAttempts?: number } = {}): Promise<string> {
  const id = uuidv7();
  const q = opts.tx ?? db();
  // the database's clock, which the claim compares against (review 2026-11-17)
  await q.insertInto("jobs_queue").values({ id, kind, payload: JSON.stringify(payload), run_at: opts.runAt ?? sql<Date>`now()`, max_attempts: opts.maxAttempts ?? 8 }).execute();
  return id;
}

const STEP_BUDGET_MS = 40_000;
export const STALE_LOCK_MS = 10 * 60_000;
const HEARTBEAT_MS = 30_000;

type Claimed = { id: string; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number };

/** Write a step's outcome to its row and release the lock. Runs when the handler really ends, however long past its budget. */
async function settleStep(job: Claimed, payload: Record<string, unknown>, outcome: { result?: StepResult | void; error?: unknown }) {
  if ("error" in outcome) {
    const e = outcome.error;
    const attempts = job.attempts + 1;
    const failed = attempts >= job.max_attempts;
    const backoff = Math.min(3_600_000, 1000 * 2 ** attempts);
    await db().updateTable("jobs_queue").set({
      attempts, error: String(e).slice(0, 1000), locked_at: null, locked_by: null,
      failed_at: failed ? new Date() : null, run_at: sql<Date>`now() + make_interval(secs => ${backoff / 1000})`,
    }).where("id", "=", job.id).execute();
    log.error({ job: job.id, kind: job.kind, attempts, failed, err: String(e) }, "job step failed");
  } else if (outcome.result && outcome.result.done === false) {
    await db().updateTable("jobs_queue").set({
      payload: JSON.stringify({ ...payload, _cursor: outcome.result.cursor }), locked_at: null, locked_by: null,
      run_at: sql<Date>`now() + make_interval(secs => ${(outcome.result.delayMs ?? 0) / 1000})`,
    }).where("id", "=", job.id).execute();
  } else {
    await db().updateTable("jobs_queue").set({ done_at: new Date(), locked_at: null, locked_by: null }).where("id", "=", job.id).execute();
  }
}

/** Claim and run due jobs until the time budget is spent. Returns how many steps ran.
 *  A step past its budget is not abandoned: the runner stops waiting for it, but its row stays locked (a heartbeat renews locked_at) until
 *  the handler really ends, so no other tick starts a second copy alongside it. A process that dies stops the heartbeat, and the
 *  stale-lock rule hands the row on after STALE_LOCK_MS (24 L-4). */
export async function runOnce(budgetMs = 50_000, worker = `w-${process.pid}`): Promise<number> {
  const started = Date.now();
  let ran = 0;
  await deliverQueued().catch((e) => log.error({ err: String(e) }, "outbox delivery failed"));
  while (Date.now() - started < budgetMs) {
    const claimed = await db().transaction().execute(async (t) => {
      const row = await sql<Claimed>`
        select id, kind, payload, attempts, max_attempts from jobs_queue
        where done_at is null and failed_at is null and run_at <= now()
          and (locked_at is null or locked_at < now() - make_interval(secs => ${STALE_LOCK_MS / 1000}))
        order by run_at asc
        for update skip locked
        limit 1`.execute(t);
      const job = row.rows[0];
      if (!job) return null;
      await t.updateTable("jobs_queue").set({ locked_at: new Date(), locked_by: worker }).where("id", "=", job.id).execute();
      return job;
    });
    if (!claimed) break;
    ran++;
    const h = handlers.get(claimed.kind);
    const payload = claimed.payload ?? {};
    const cursor = (payload as { _cursor?: unknown })._cursor;
    if (!h) {
      await db().updateTable("jobs_queue").set({ failed_at: new Date(), error: `no handler for ${claimed.kind}`, locked_at: null }).where("id", "=", claimed.id).execute();
      continue;
    }
    const beat = setInterval(() => {
      void db().updateTable("jobs_queue").set({ locked_at: new Date() }).where("id", "=", claimed.id).where("locked_by", "=", worker).where("done_at", "is", null).execute()
        .catch((e) => log.error({ job: claimed.id, err: String(e) }, "job heartbeat failed"));
    }, HEARTBEAT_MS);
    const settled = Promise.resolve().then(() => h(payload, { cursor, jobId: claimed.id }))
      .then((result) => settleStep(claimed, payload, { result }), (error: unknown) => settleStep(claimed, payload, { error }))
      .catch((e) => log.error({ job: claimed.id, err: String(e) }, "job outcome could not be written"))
      .finally(() => clearInterval(beat));
    const wait = Math.max(1000, Math.min(STEP_BUDGET_MS, budgetMs - (Date.now() - started)));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const overran = await Promise.race([settled.then(() => false), new Promise<boolean>((r) => { timer = setTimeout(() => r(true), wait); })]);
    clearTimeout(timer);
    if (overran) log.warn({ job: claimed.id, kind: claimed.kind, ms: wait }, "job step still running past its budget; its row stays locked until it ends");
  }
  return ran;
}

// Enqueue due schedules as jobs. Supported cron shapes: "every N minutes" (star-slash-N, or every minute), hourly "M * * * *", every N hours "M star-slash-N * * *", daily "M H * * *", weekly "M H * * D", monthly "M H D * *".
// Hours and weekdays are Europe/London wall-clock time, as a UK operator reads them: "30 2 * * *" is 02:30 in London all year (24 L-25).
// Each schedule is claimed by a conditional update on the last_run_at it was read with, and enqueued in that same transaction, so two
// ticks at once enqueue it once (24 L-7). A schedule that has never run is not due on the first tick: it is seeded with now and waits
// for its next occurrence (24 L-11; on a new database every weekly job used to fire at once).
export async function tickSchedules(now = new Date()): Promise<number> {
  const rows = await db().selectFrom("schedules").selectAll().where("enabled", "=", true).execute();
  let n = 0;
  for (const s of rows) {
    const last = s.last_run_at ? new Date(s.last_run_at) : null;
    const fire = last ? due(s.cron, last, now) : false;
    if (last && !fire) continue;
    const went = await db().transaction().execute(async (t) => {
      const claimed = await t.updateTable("schedules").set({ last_run_at: now }).where("name", "=", s.name)
        .where(sql<boolean>`last_run_at is not distinct from ${last}`).returning("name").executeTakeFirst();
      if (!claimed || !fire) return false;
      await enqueue(s.kind, (s.payload as Record<string, unknown>) ?? {}, { tx: t });
      return true;
    });
    if (went) n++;
  }
  return n;
}

const LONDON = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** London wall-clock fields of an instant. */
function london(at: Date) {
  const p = Object.fromEntries(LONDON.formatToParts(at).map((x) => [x.type, x.value]));
  return { y: Number(p.year), mo: Number(p.month), d: Number(p.day), h: Number(p.hour), mi: Number(p.minute), dow: DAYS.indexOf(String(p.weekday)) };
}
/** The instant a London wall-clock time names (a time skipped by the spring change lands an hour on, still once that day). */
export function fromLondon(y: number, mo: number, d: number, h: number, mi: number): Date {
  const want = Date.UTC(y, mo - 1, d, h, mi);
  let t = want;
  for (let i = 0; i < 2; i++) { const l = london(new Date(t)); t += want - Date.UTC(l.y, l.mo - 1, l.d, l.h, l.mi); }
  return new Date(t);
}

export function due(cron: string, last: Date | null, now: Date): boolean {
  const every = /^\*(?:\/(\d+))? \* \* \* \*$/.exec(cron);
  if (every) {
    const mins = Number(every[1] ?? 1);
    return !last || now.getTime() - last.getTime() >= mins * 60_000 - 1000;
  }
  const l = london(now);
  const daily = /^(\d+) (\d+) \* \* \*$/.exec(cron);
  if (daily) {
    const target = fromLondon(l.y, l.mo, l.d, Number(daily[2]), Number(daily[1]));
    return now >= target && (!last || last < target);
  }
  const stepped = /^(\d+) \*\/(\d+) \* \* \*$/.exec(cron);
  if (stepped) {
    const step = Number(stepped[2]);
    const target = fromLondon(l.y, l.mo, l.d, l.h - (l.h % step), Number(stepped[1]));
    return now >= target && (!last || last < target);
  }
  const monthly = /^(\d+) (\d+) (\d+) \* \*$/.exec(cron);
  if (monthly) {
    const target = fromLondon(l.y, l.mo, Math.min(Number(monthly[3]), new Date(Date.UTC(l.y, l.mo, 0)).getUTCDate()), Number(monthly[2]), Number(monthly[1])); // a short month runs on its last day
    return now >= target && (!last || last < target);
  }
  const weekly = /^(\d+) (\d+) \* \* (\d)$/.exec(cron);
  if (weekly) {
    const back = (l.dow - Number(weekly[3]) + 7) % 7;
    const day = new Date(Date.UTC(l.y, l.mo - 1, l.d - back));
    const target = fromLondon(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), Number(weekly[2]), Number(weekly[1]));
    return now >= target && (!last || last < target);
  }
  const hourly = /^(\d+) \* \* \* \*$/.exec(cron);
  if (hourly) {
    const m = Number(hourly[1]);
    const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), m)); // London is a whole hour off UTC
    return now >= target && (!last || last < target);
  }
  return false;
}
