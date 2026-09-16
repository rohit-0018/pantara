# AD-SWEEP · the block-model sweep

**A brick is a task. A BLOCK is a project that contains bricks.** This file exists so a stop or a
compaction cannot leave half the product on the old model. **Read it first after any stop and finish it
before anything else.** Delete it only when every row below is `done`.

## The model

| thing | where |
|---|---|
| `Block` | `src/lib/types.ts` |
| `Brick.block` · `Brick.dependsOn` (now populated) | `src/lib/types.ts`, `src/lib/seed.ts` |
| `ConsiderationPart.when` — the payment timing | `src/lib/types.ts` |
| block graph, readiness, roll-up | `src/lib/blocks.ts` |
| tier limits on blocks held | `src/lib/pricing.ts` |

## The files

| file | state |
|---|---|
| `src/lib/types.ts` | ✅ `Block`, `Acceptance`, `PaymentTiming`, `Brick.block` |
| `src/lib/seed.ts` | ✅ 24 blocks, a consistent graph, timings on every part |
| `src/lib/blocks.ts` (new) | ✅ graph, readiness, roll-up, pay split, tier limit |
| `src/lib/escalation.ts` — one CAP table, `blocks` joins it, `makeBlockRefusals` | ✅ |
| `src/lib/accept.ts` + `src/lib/making.ts` (new) | ✅ |
| `src/lib/surfaces.ts` · `manifest.ts` · `palette.ts` | ✅ `make` registered, umber hue, 9 objectives |
| `src/lib/money.ts` | ✅ `timingOf`, `upfrontMarket` |
| `src/lib/consensus.ts` | ✅ `blockMarket`, `fillByShape` |
| `src/lib/market.ts` | ☐ |
| `src/lib/standing.ts` | ☐ |
| `src/lib/match.ts` | ☐ |
| `src/components/block.tsx` + `blockdraw.tsx` | ✅ tie, tag, waits, pay shape, dep graph, block card |
| `src/components/brick.tsx` | ✅ tie on card and row, block tag, waiting line, pay shape |
| `/make` — the creation tab | ✅ three cuts, per-row payment timing, thin-price refusal, block-limit refusal, the acceptance declaration |
| `/block/[id]` | ✅ hero, dep graph, every brick, payment timing |
| `/market` | ✅ shape filter (block/solo/ready/upfront), blocks lead the wall, tie + waits + up-front on cards |
| `/market/[lens]` | ☐ lenses not yet reconsidered for blocks |
| `/analyst` | ✅ decomposition is one block with a depth and a width; reads your declaration |
| `/work` | ✅ Inside a project band, and what each job frees or waits on |
| `/record` | ✅ the workshop is one reach from your own record (AE2) |
| `/race` | ✅ a fourth board, Chain, with its own shape — a rung ladder |
| `/money` | ✅ "When it moves": held / released / outstanding / up front, exposure, and what the market offers |
| `/premium` | ✅ block limit per tier, stated with the running blocks named |
| `/consensus` | ✅ what a project costs by size band, how many close, and fill speed by shape |
| `/seo` + `/flows` | ✅ a wide gap is one project with its ordering; a flow can post a project; the flow primitive is a STEP now, not a block |
| `/wire` `/inbox` `/society` `/network` | ✅ Post/Thread/Message/Request carry a block; wire attachment, project rooms, held-up projects, a room's projects |
| `SPEC.md` | ✅ Market 27–31, a new place (The Workshop, 9), the Race's fourth board |
| `MANIFEST.tsv` | ✅ 15 rows added, 269 objectives, and manifest.ts + surfaces.ts reconciled to the same number |

## §AE reference lock — decided, do not re-research

**`/make` is built from Zapier's "Create a new action" (refero screen
`37c85124-b9fa-4fc8-9e68-772f0e21ffcd`, image OPENED).** It is the reference
furthest from this product: a build-and-configure page, not a chat, and nothing
here is one.

Taken: the tinted **generation band** with a heavy-bordered prompt field carrying
its own Generate control inside it; the **row of candidate cards** below it where
the chosen one wears a heavy outline and a filled button; then, on plain ground,
**stacked configuration sections separated by hairlines** — a table with per-row
Edit/Delete, key/value rows with a `+`, info callouts — ending in Save with
"Draft not yet saved" beside it.
NOT taken: its lime band, its indigo buttons, its chrome. Band is the field's own
`room`; everything else is Pantara's palette, radii and type.

**NEXT ACTION:** AG4 (Record + Race: a closed block is a different achievement), AG7 (Consensus: block prices and fill rates), AG8 (SEO/Flows produce blocks), AG9 (Wire/Inbox/Societies/Network can reference a block), AG10 (SPEC.md + MANIFEST.tsv), AH1–AH3.
