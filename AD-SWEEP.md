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
| `src/lib/pricing.ts` | ☐ |
| `src/lib/money.ts` | ☐ |
| `src/lib/consensus.ts` | ☐ |
| `src/lib/market.ts` | ☐ |
| `src/lib/standing.ts` | ☐ |
| `src/lib/match.ts` | ☐ |
| `src/components/block.tsx` + `blockdraw.tsx` | ✅ tie, tag, waits, pay shape, dep graph, block card |
| `src/components/brick.tsx` | ✅ tie on card and row, block tag, waiting line, pay shape |
| `/make` — the creation tab | ☐ |
| `/block/[id]` | ✅ hero, dep graph, every brick, payment timing |
| `/market` | ✅ shape filter (block/solo/ready/upfront), blocks lead the wall, tie + waits + up-front on cards |
| `/market/[lens]` | ☐ lenses not yet reconsidered for blocks |
| `/analyst` | ☐ |
| `/work` | ☐ |
| `/record` + `/race` | ☐ |
| `/money` | ☐ |
| `/premium` | ☐ |
| `/consensus` | ☐ |
| `/seo` + `/flows` | ☐ |
| `/wire` `/inbox` `/societies` `/network` | ☐ |
| `SPEC.md` | ☐ |
| `MANIFEST.tsv` | ☐ |

**NEXT ACTION:** AD4 + AG6 — the block limit per tier, stated on `/premium` and enforced where a block is made. `blockAllowance()` in `src/lib/blocks.ts` already computes it; nothing reads it yet. Then AE1–AE4 (`/make`, the creation tab, Analyst-integrated, with the acceptance declaration), AF2/AF3 (`/brick/[code]` + `/money`), AG2–AG10, AH1–AH3.
