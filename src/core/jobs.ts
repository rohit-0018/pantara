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
  await q.insertInto("jobs_queue").values({ id, kind, payload: JSON.stringify(payload), run_at: opts.runAt ?? new Date(), max_attempts: opts.maxAttempts ?? 8 }).execute();
  return id;
}

const STEP_BUDGET_MS = 40_000;
const STALE_LOCK_MS = 10 * 60_000;

/** Claim and run due jobs until the time budget is spent. Returns how many steps ran. */
export async function runOnce(budgetMs = 50_000, worker = `w-${process.pid}`): Promise<number> {
  const started = Date.now();
  let ran = 0;
  await deliverQueued().catch((e) => log.error({ err: String(e) }, "outbox delivery failed"));
  while (Date.now() - started < budgetMs) {
    const claimed = await db().transaction().execute(async (t) => {
      const row = await sql<{ id: string; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number }>`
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
    try {
      const deadline = Date.now() + Math.min(STEP_BUDGET_MS, budgetMs - (Date.now() - started));
      const result = await Promise.race([
        h(payload, { cursor, jobId: claimed.id }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("step timed out")), Math.max(1000, deadline - Date.now()))),
      ]);
      if (result && result.done === false) {
        await db().updateTable("jobs_queue").set({
          payload: JSON.stringify({ ...payload, _cursor: result.cursor }), locked_at: null, locked_by: null,
          run_at: new Date(Date.now() + (result.delayMs ?? 0)),
        }).where("id", "=", claimed.id).execute();
      } else {
        await db().updateTable("jobs_queue").set({ done_at: new Date(), locked_at: null, locked_by: null }).where("id", "=", claimed.id).execute();
      }
    } catch (e) {
      const attempts = claimed.attempts + 1;
      const failed = attempts >= claimed.max_attempts;
      const backoff = Math.min(3_600_000, 1000 * 2 ** attempts);
      await db().updateTable("jobs_queue").set({
        attempts, error: String(e).slice(0, 1000), locked_at: null, locked_by: null,
        failed_at: failed ? new Date() : null, run_at: new Date(Date.now() + backoff),
      }).where("id", "=", claimed.id).execute();
      log.error({ job: claimed.id, kind: claimed.kind, attempts, failed, err: String(e) }, "job step failed");
    }
  }
  return ran;
}

// Enqueue due schedules as jobs. Supported cron shapes: "every N minutes" (star-slash-N), hourly "M * * * *", daily "M H * * *", weekly "M H * * D".
export async function tickSchedules(now = new Date()): Promise<number> {
  const rows = await db().selectFrom("schedules").selectAll().where("enabled", "=", true).execute();
  let n = 0;
  for (const s of rows) {
    if (!due(s.cron, s.last_run_at ? new Date(s.last_run_at) : null, now)) continue;
    await enqueue(s.kind, (s.payload as Record<string, unknown>) ?? {});
    await db().updateTable("schedules").set({ last_run_at: now }).where("name", "=", s.name).execute();
    n++;
  }
  return n;
}

function due(cron: string, last: Date | null, now: Date): boolean {
  const every = /^\*\/(\d+) \* \* \* \*$/.exec(cron);
  if (every) {
    const mins = Number(every[1]);
    return !last || now.getTime() - last.getTime() >= mins * 60_000 - 1000;
  }
  const daily = /^(\d+) (\d+) \* \* \*$/.exec(cron);
  if (daily) {
    const [m, h] = [Number(daily[1]), Number(daily[2])];
    const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h, m));
    return now >= target && (!last || last < target);
  }
  const weekly = /^(\d+) (\d+) \* \* (\d)$/.exec(cron);
  if (weekly) {
    const [m, h, d] = [Number(weekly[1]), Number(weekly[2]), Number(weekly[3])];
    const back = (now.getUTCDay() - d + 7) % 7;
    const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back, h, m));
    return now >= target && (!last || last < target);
  }
  const hourly = /^(\d+) \* \* \* \*$/.exec(cron);
  if (hourly) {
    const m = Number(hourly[1]);
    const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), m));
    return now >= target && (!last || last < target);
  }
  return false;
}
