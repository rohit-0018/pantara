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
| `src/lib/types.ts` | ☐ |
| `src/lib/seed.ts` | ☐ |
| `src/lib/blocks.ts` (new) | ☐ |
| `src/lib/pricing.ts` | ☐ |
| `src/lib/money.ts` | ☐ |
| `src/lib/consensus.ts` | ☐ |
| `src/lib/market.ts` | ☐ |
| `src/lib/standing.ts` | ☐ |
| `src/lib/match.ts` | ☐ |
| `src/components/…` block surfaces | ☐ |
| `/make` — the creation tab | ☐ |
| `/block/[id]` | ☐ |
| `/market` + lenses | ☐ |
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

**NEXT ACTION:** AD1 — write `Block` into `src/lib/types.ts`.
