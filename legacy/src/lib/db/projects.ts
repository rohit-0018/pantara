/* ─── ROUND 36 · N3 · A MEMBER'S OWN PROJECT REACHES THE PAGE BUILT TO INDEX IT ─

   > # ⛔ **`/projects` READ THE FIXTURE'S BLOCKS, SO A REAL MEMBER'S OWN WORK WAS INVISIBLE ON THE PAGE BUILT TO INDEX IT.**
   > *`projects/page.tsx` starts from `BLOCKS`, and the only `BLOCKS.push` in the
   > product is `seed.ts`.*

   ⛔ **THIS OVERLAYS RATHER THAN REPLACES, WHICH IS WHY EVERY LENS KEEPS
   WORKING.** *`blockRoll`, `blocksOwnedBy`, `/block/[id]` and the Gantt all read
   `BLOCKS`; a real project pushed into it is a project all four already
   understand.* **`lib/db/jobs.ts` does exactly this for posted jobs and says
   why — the population IS the point.**

   ⛑ **AND IT CLOSES THE ROW'S SECOND TRAP BY CONSTRUCTION.** *`blocksOwnedBy`
   filters `BLOCKS` by owner and `blockAllowance` counts that — so a seeded
   persona was at the plan limit from fixture work while **a member's own new
   project could never count at all**. It counts now, because it is in the same
   array.*

   ⚑ **A PROJECT'S FIGURES ARE ITS JOBS', NEVER STORED.** *`openedAt`, `targetAt`
   and the domains are read off the jobs that carry `block` — a stored total is
   a total that goes stale the first time a job moves.*                     */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { BLOCKS, BLOCK_BY_ID, BRICK_BY_CODE } from "../seed";
import { NOW } from "../taxonomy";
import { titleOf } from "../making";
import type { Block, DomainId } from "../types";

interface Row {
  label: string; owner: string | null; objective: string | null;
  shape: string | null; created_at: string | null;
}

async function load(): Promise<void> {
  const rows = await sql<Row>(`
    select p.label, m.label as owner, p.objective, p.shape, p.created_at::text as created_at
      from projects p
 left join members m on m.id = p.owner
     where p.owner is not null`);

  for (const r of rows) {
    const codes = await sql<{ label: string }>(
      `select j.label from jobs j join projects p on p.id = j.block where p.label = $1::text`,
      [r.label]).catch(() => []);
    const bricks = codes.map((c) => BRICK_BY_CODE[c.label]).filter(Boolean);
    /* ⛔ A PROJECT WITH NO JOBS THE RECORD KNOWS IS NOT DRAWN. *Not hidden — it
       has nothing to draw: every figure on a block is computed from its
       bricks.* */
    if (!bricks.length) continue;

    const doms = [...new Set(bricks.map((b) => b.domain))] as DomainId[];
    const at = Number(r.created_at ?? NOW);
    const block: Block = {
      id: r.label,
      /* ⛔ THE TITLE, NOT THE SENTENCE AGAIN. *`making.ts` owns the operation —
         see its note; this line printing `r.objective` is what put the same
         sentence in the `h1` and in the paragraph under it.* */
      name: r.objective ? titleOf(r.objective).slice(0, 80) : r.label,
      objective: r.objective ?? "",
      owner: r.owner ?? "",
      domain: doms[0],
      domains: doms,
      venture: null,
      society: null,
      visibility: "public",
      openedAt: Math.min(...bricks.map((b) => b.postedAt ?? at)),
      targetAt: Math.max(...bricks.map((b) => b.deadline ?? at)),
      fromAsk: r.objective ?? undefined,
      /* ⛔ THE CHOICE, READ BACK FROM THE COLUMN IT WAS STORED IN. *The row asks
         for it STORED rather than inferred, and a stored value nothing reads is
         `ROUND-15`'s rule eleven times over — `/block/[id]` says it.* */
      shape: (r.shape ?? undefined) as Block["shape"],
    };
    /* ⛔ AND THE JOBS LEARN WHICH BLOCK THEY ARE IN. *`Brick.block` has been in
       the domain model since round ten with nothing to write it.* */
    for (const b of bricks) b.block = r.label;

    /* ⛔ THE ARRAY **AND** THE MAP, IN ONE PLACE, BECAUSE ONE OF THEM IS NOT THE
       RECORD. *Driven and it is this row's sharpest fault: the first version
       pushed into `BLOCKS` only, and `blockRoll()` — which every project surface
       in this product goes through — starts at `BLOCK_BY_ID[id]` and returned
       `null`.* **So the project existed, the pill named it truthfully, and the
       page built to index it drew nothing, with no error anywhere.**
       ⚑ `lib/db/jobs.ts` writes `BRICK_BY_CODE[label]` and `BRICKS.push` on
       adjacent lines for exactly this reason; a derived index is part of the
       population, not a cache of it. */
    const i = BLOCKS.findIndex((x) => x.id === r.label);
    if (i === -1) BLOCKS.push(block); else BLOCKS[i] = block;
    BLOCK_BY_ID[r.label] = block;
  }
}

const O = overlay("projects", load);
export const hydrateProjects = O.hydrate;
export const refreshProjects = O.refresh;
