# Resolved Motion+ source

⛔ **NO TAB AGENT HAS EVER BEEN ABLE TO READ ONE LINE OF THIS.** `ReadMcpResourceTool` has been absent
from every agent's toolset for three rounds running, so every `motion://` URI in `notes/*.md` is a name
with nothing behind it. All 22 round-three agents said so in one line each, exactly as the brief
requires, and none of them paraphrased an animation it could not read.

The main session has the tool. This directory is the resolution: **real source, pasted verbatim from the
Motion+ MCP**, one file per URI, so an implementer builds from the example rather than from a
description of it.

⛔ **THE RULE THAT MAKES THESE USABLE:** take the STRUCTURE and the TIMING. The palette, the radii and
the type are Pantara's and are settled — `var(--hue-6)`, `var(--layer)`, `borderRadius: 12` and the rest
are the example's own and are never carried across. `CLAUDE.md` §④ is the boundary: *take structure,
composition, motion and code from a reference; take palette, type and identity from Pantara.*

| file | URI | cited | what it supplies |
|---|---|---|---|
| `line-graph.tsx` | `motion://examples/react/line-graph` | 23× | `pathLength` draw, invisible hit-area rects per point, and `Cursor` + `AnimateNumber` as a follow-the-pointer readout. Proposed by `home`, `money`, `seo`, `consensus` and `flows` |
| `number-trend.tsx` | `motion://examples/react/number-trend` | 26× | `trend` on `AnimateNumber`: -1/0/1 decides which way digits roll INDEPENDENTLY of whether the value rose — which matters because a falling figure can be good news and a rising one bad. Plus `tabular-nums` (without it a rolling figure reflows its neighbours) and the `layoutId` segmented pill. Proposed by `money`, `race`, `wire`, `inbox`, `premium` |

---

## ⛔ STILL UNRESOLVED — the queue, by citation count

These are named in the notes and have no source behind them yet. Resolve with
`ReadMcpResourceTool` against the `motion-plus` server; a tab agent cannot.

| URI | cited |
|---|---|
| `motion://docs/react/react-svg-animation` | 75 |
| `motion://examples/react/exit-animation` | 70 |
| `motion://docs/react/react-animate-number` | 56 |
| `motion://docs/react/react-use-time` | 31 |
| `motion://examples/react/number-counter` | 25 |
| `motion://docs/react/react-scramble-text` | 19 |
| `motion://ui/react/stats-live-panel` | 16 |
| `motion://examples/react/shared-layout-animation` | 16 |
| `motion://docs/react/react-ticker` | 14 |
| `motion://ui/react/nav-command-palette` | 13 |
| `motion://examples/react/number-radix-slider` | 13 |
| `motion://docs/react/react-animate-view` | 12 |
| `motion://ui/react/pricing-usage-slider` · `hero-editorial-stagger` | 10 each |
| `motion://examples/react/characters-remaining` · `copy-button` · `confetti` | 10, 9, 9 |
| `motion://docs/react/react-layout-group` · `motion://ui/react/scroll-spotlight` · `motion://examples/react/use-transform` | 9, 7, 7 |

⛔ **`motion://ui/react/pricing-border-beam` is already resolved and IN THE PRODUCT** — ported into
`src/components/Tiers.tsx` in round two, off Tailwind and onto Pantara's tokens. It is the worked example
of what "take the structure, leave the palette" means here.
