/* ─── ROUND 23 · G3 · THE JOB THE MEMBER MOVED, READ BACK ───────────────────

   ⛔ **STEP ⑤ OF THE TEMPLATE, AND IT IS THE HALF THAT MAKES A SLICE A
   FEATURE: "where it appears afterwards. If nowhere, the slice is not built."**
   *`takeJob` writes `holder` and `state` into the table; `BRICK_BY_CODE` is
   built at module load from the generated record and is read by 80 files.*
   **Without this, a member takes a job and every surface still says it is
   open** — a write nobody can see, which the template calls a leak.

   ⚑ **IT IS `lib/db/members.ts`'s SHAPE, NARROWER.** Only jobs a member has
   MOVED are overlaid — `moved_at is not null` — so the query is small, the
   fixture is untouched for the other 1,460, and the generated record stays the
   seed rather than becoming a second source of truth.

   ⛔ **AND IT NEVER TOUCHES THE FIXTURE'S HASH.** `npm run seed` imports
   `seed.ts` under plain Node with no database. */
import { sql } from "./pg";
import { BRICK_BY_CODE } from "../seed";
import type { Brick } from "../types";

type Row = { label: string; state: string; holder: string | null; moved_at: string | number };

/* the cache lives on the process for the reason `lib/joined.ts` spells out: a
   route handler and a page are two bundles and two copies of a module. */
type Cache = { version: number; done: Promise<void> | null; doneFor: number };
const G = globalThis as typeof globalThis & { __pantara_jobs?: Cache };
const C: Cache = (G.__pantara_jobs ??= { version: 0, done: null, doneFor: -1 });

/** every act that moves a job calls this, and the next read sees it. */
export function refreshJobs(): void { C.version += 1; C.done = null; }

async function load(): Promise<void> {
  const rows = await sql<Row>(`
    select j.label, j.state, m.label as holder, j.moved_at
      from jobs j left join members m on m.id = j.holder
     where j.moved_at is not null`);
  for (const r of rows) {
    const b: Brick | undefined = BRICK_BY_CODE[r.label];
    if (!b) continue;
    b.state = r.state as Brick["state"];
    b.holder = r.holder;
  }
}

export async function hydrateJobs(): Promise<void> {
  if (C.done && C.doneFor === C.version) return C.done;
  C.doneFor = C.version;
  C.done = load().catch(() => { /* the record stands */ });
  return C.done;
}
