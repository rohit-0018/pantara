# Pantara — Design Record

Every decision below traces to Refero research or to a numbered objective in SPEC.md.
Nothing here is taste asserted without a source.

## Research conducted

| Layer | Queries | Retrieved |
|---|---|---|
| Styles | 4 angles: dense financial terminal / premium fintech restrained / editorial monochrome precise grid / Linear-Attio dark product UI | 5 full styles: Linear Changelog, OpenSea, GT Planar, mono (MONO X7), Uniswap Cup |
| Screens | 5 queries: trading terminal dense table / marketplace filter sidebar / leaderboard ranking / issue tracker grouped list / social feed with flank | 4 screenshots opened at full size |

Screenshots opened and read (not metadata — the image):
- `6e2f91c2` Kraken Markets, dark, left filter rail + dense table
- `7c50574f` Coinbase Trending, light, ranked rows with numeric columns
- `21d9e964` Linear Inbox, three-column list→detail with metadata chip rail
- `ab125478` X Home, three-column feed with flank

## The reference lock

**Primary direction: `mono` (architectural grid on white) + `Uniswap Cup` (fuchsia-accented data panel).**
A record product is a ledger, not a trading terminal. Pantara's subject is an append-only
history of work other people confirmed. Paper is the correct metaphor; black-glass fintech
is the expected one.

Preserve (these traits must survive to the last screen):
1. **0px radius** on every structural and data element. (`mono`: "0px border-radius for all
   interactive elements and containers"; `Uniswap Cup`: "sharp 0px corner radii for all
   structural elements"). Radius exists in exactly two other places: 2px on panels, 9999px on chips.
2. **1px hairline rules as the primary structural device**, not cards. (`mono`: "structure
   layouts using visible grid lines or strong horizontal/vertical divisions rather than
   relying on card elevation or soft shadows")
3. **Uppercase, positively-tracked micro-labels** for every functional label.
   (`mono`: "positive letter-spacing 0.1em/0.2em for navigation, tags and small labels";
   `GT Planar`: "positive letter-spacing for smaller utilitarian text")
4. **Monospace for every figure without exception** — price, code, date, count, score,
   handle. (`Uniswap Cup`: "do not use sans for numerical data where monospace provides
   critical alignment"; `OpenSea`: "gtAmericaMono only for numerical data and technical readouts")
5. **A single decisive accent, role-locked, never promoted to CTA.**
   (`Uniswap Cup`: "Fuchsia Flare is the singular brand accent. Do not promote it to the
   primary CTA color." `GT Planar`: accents are outline roles, "not a status color.")
6. **No shadows.** Depth is surface change and border only. (`Linear Changelog`: "do not use
   heavy shadows for visual depth; rely on background layering and subtle borders")

Borrowed, each with one bounded job:
- **Linear Changelog** owns *typographic authority*: Inter variable, headlines at weight
  500–560 and never 700, tracking −0.011em, compact density, 24px section rhythm.
  ("Do not use standard, bold font weights for large headlines.")
- **Coinbase Trending (screen)** owns the *ranked-row anatomy*: identity mark, name, then
  right-aligned numeric columns where the figure and its unit are typographically split
  (large tabular figure, small muted unit), column headers small and sortable.
- **OpenSea** owns the *three-surface ladder* and the inset-border card, inverted to light.
- **Kraken Markets (screen)** owns the *filter-rail + table shell* for The Market and Consensus.
- **Linear Inbox (screen)** owns *list → detail with a metadata chip rail across the top*,
  used for every object detail page (brick, venture, society, member).

Reject (the averaging failures this direction must not collapse into):
dark-by-default canvas · indigo/violet · rounded soft cards floating on gradient ·
shadows for elevation · cream/ivory + serif + terracotta "calm editorial" · emoji ·
bold 700 headlines · decorative left accent stripes.

## Colour: three role-locked inks, everything else achromatic

The spec demands a specific colour architecture; it is not invented here.
Wire objective 6 requires a house voice colour spent "where it speaks and nowhere else."
Race objective 10 requires three authored colours for earned faces, explicitly "outside
the reach of the trust signature." So the product needs a trust signature, a house voice,
and three earned inks — five authored colours with fixed, non-overlapping jobs.

| Token | Value | Job — and nothing else |
|---|---|---|
| `--seal` | `#e5341c` cinnabar | **Verification only.** The verified mark, a verified row's rule, the distinct-verifier count. A seal on a ledger is the oldest attestation mark there is. Nothing else in the product is this colour. |
| `--house` | `#1c40f2` ultramarine | **Pantara speaking as itself only.** Analyst replies, house Wire posts, the society-room mark. Never a state, never a CTA. (Wire obj 6) |
| `--ink-iron` | `#3f4a5c` | Earned face, 75 verified deliveries. (Race obj 10) |
| `--ink-verdigris` | `#0e6a58` | Earned face, 125 verified deliveries. |
| `--ink-gold` | `#9a7b1f` | Earned face, 200 verified deliveries. |

Consequences accepted deliberately:
- **There is no green "success" and no red "error" fill.** Cinnabar is spent on verification,
  so state must be carried by micro-label + left rule weight + ink value, not by hue. This
  is the `GT Planar` rule ("use as a supporting accent, not as a status color") taken seriously,
  and it is why the product reads calm at high density.
- **Market deltas carry direction by glyph and sign, with magnitude drawn as a hairline bar**,
  not by green/red. Bloomberg's power is monospace alignment and density, not colour.

## Surfaces

Taken from `Uniswap Cup`'s five-level ladder, which is why level 3 exists at all.

| Level | Token | Value | Use |
|---|---|---|---|
| 0 | `--canvas` | `#f4f4f5` | Page ground. Cool paper. Not cream. |
| 1 | `--panel` | `#ffffff` | Content panels, table bodies, rows |
| 2 | `--recess` | `#ebebed` | Inputs, recessed wells, column headers |
| 3 | `--block` | `#0a0a0a` | **The inverted data block.** Market instrumentation only: the Consensus matrix, the Wire ticker, the Race podium, the live call. This is the reference's own level-3 surface used in its own role — a scoped instrument, not a second theme. |
| 4 | `--seal` | `#e5341c` | Verification mark only |

## Motion

Source: the skill's motion guide, and the `motion` MCP for the library idioms.
Tokens: fast 120ms · default 200ms · slow 320ms.
Enter `cubic-bezier(0,0,0.2,1)` · exit `cubic-bezier(0.4,0,1,1)` · change `cubic-bezier(0.4,0,0.2,1)`.
Distances 4 / 8 / 16px. Never `transition: all`. Reduced motion collapses every transform to
opacity alone. Levels 1–3 of the motion pyramid throughout; level 4 is spent only on the
four authored interactions below, each bound to a real record event.

## The four authored interactions (brief §5, "invent")

1. **The seal strike.** A brick reaching `verified` draws its cinnabar seal as an SVG stroke
   and fills the row's left rule. Bound to a real state transition, never played on mount.
2. **The denominator.** No standing figure is ever shown alone. Hovering one expands its
   Beta(α,β) credible interval in place as a hairline bar, so a thin record and a thick one
   cannot read alike. (My Record obj 2, Race obj 9)
3. **The join flash.** When a settlement row lands that matches a brick currently on screen,
   that brick's price cell flashes a hairline underline. Bound to a real data join, and it
   fails silently when nothing matches. (Wire obj 13)
4. **The committed future.** "If you do nothing" is a handle that expands the deadline
   arithmetic in place on the row, counting the real remaining interval. (My Work obj 2)

## Type

Inter (variable) for everything that is language. JetBrains Mono for everything that is a
figure. Two families, no third.

| Role | Size | LH | Tracking | Weight |
|---|---|---|---|---|
| micro | 10.5px | 1.2 | +0.08em, uppercase | 500 |
| caption | 11.5px | 1.45 | −0.004em | 400 |
| body-sm | 12.5px | 1.5 | −0.006em | 400 |
| body | 13.5px | 1.55 | −0.008em | 400 |
| lede | 15px | 1.5 | −0.011em | 400 |
| h3 | 17px | 1.35 | −0.012em | 520 |
| h2 | 21px | 1.25 | −0.018em | 520 |
| h1 | 28px | 1.15 | −0.022em | 520 |
| display | 40px | 1.05 | −0.03em | 520 |

## Density

4px base. Row heights 28 / 32 / 40 / 48. Section rhythm 24px (Linear Changelog).
Panel padding 16px. Element gap 8px.
