# Pantara — Design Record (v2)

v1 was overruled by the founder's mark: *"It looks like a Bloomberg terminal. Text heavy,
lacklustre navigation, a new user would be so confused. There is no animation or smooth
dynamics or hyper high level visuals or colour integration."*

The mark is not disputed here. The mechanical cause is recorded so it is not repeated:
**v1 ran nine searches into one neighbourhood.** All four style angles and all five screen
angles named dense text-and-table products, so a terminal was the only thing the corpus
could return. `DESIGN-v1-overruled.md` is kept for the record.

## Research conducted (v2)

Seven style angles, none of which names a terminal, a dashboard, a ledger, a table or a
fintech product:

| # | Angle |
|---|---|
| 1 | animated colourful product interface motion |
| 2 | spatial interactive app navigation delight |
| 3 | vivid saturated colour blocks expressive brand system |
| 4 | gradient depth atmospheric layered surfaces glow |
| 5 | expressive oversized display typography poster composition |
| 6 | playful creative tool friendly illustration onboarding |
| 7 | 3d rendered objects depth shadow tactile interface |

Six full styles pulled: **Wise Design, Streamtime, Prismic, Spotify, Lusion, LottieFiles**.
Screens searched for the job each surface does; flows searched for how a stranger moves
through a product they have never used (8 flows, Bezi / Weekrise / Endless / Jasper /
Netflix / Wrike / Pinterest / untitled).
Images opened: **Deezer home** (the navigation answer), plus the v1 set.

## The reference lock

**Primary direction: Wise Design.** A real financial product whose design system is loud.
It answers four of the five complaints at once: colour is a set of *rooms* rather than a
rationing exercise, display type is billboard-scale, content sits in very large rounded
blocks rather than rows, and hierarchy comes from colour and scale instead of hairlines.

Preserve (these traits must survive to the last screen):
1. **Colour as rooms.** Each major band picks one background from the palette and fills the
   full width. Hard cuts between rooms — no gradients between, no tints of a tint.
   *(Wise: "each color is a distinct 'room', not a subtle tint")*
2. **Compressed display type.** Display headlines at weight 800–900 with line-height 0.85–0.92
   and heavy negative tracking, stacked so lines nearly touch. This is the signature.
   *(Wise: "never increase this on display headlines or the stacked compression effect is lost")*
3. **Nothing sharp.** Rooms and hero blocks 40px, content cards 20px, small cards 14px,
   pills 9999px. **0px radius does not exist in this system.** *(Wise: "sharp corners are absent")*
4. **No shadows.** Depth is colour layering, scale contrast and overlap.
   *(Wise: "the system uses color contrast and scale for hierarchy, not shadow depth")*
5. **Never pure black.** Dark grounds are chromatic — ink violet, deep forest, aubergine.
   *(Wise: "never use pure black anywhere in the system")*
6. **Inter for all UI.** The display face is display-only and never drops into body sizes.

Borrowed, each with one bounded job:
- **Deezer home (screen)** owns **navigation**. Three items in the rail, and the content
  shelves *are* the navigation: labelled rows of coloured tiles with a "see all". This is the
  direct answer to "a new user would be so confused" — v1 had a seventeen-item rail in five
  groups and expected a stranger to read it.
- **Prismic** owns the **tinted accent-card set** used inside a page: flat cards on pale
  grounds (lavender, mint, peach, powder blue) at a small radius, no shadow.
- **Streamtime** owns the **section rhythm and graphic accents** — light rooms alternating
  with off-black rooms, and abstract cut-out shapes as decoration.
- **Spotify** owns **shape differentiation**: pills are actions, rounded rectangles are
  content. A reader can tell what is clickable by silhouette alone.
- **LottieFiles** owns the **motion-native product feel** and friendly card rounding.
- **Lusion** owns the **big rounded media frame** holding a rendered form — the memorable
  object on a page.

Reject: hairline-rule tables as the default structure · monochrome · 0px radius ·
figures written in prose · dense text as a substitute for density of information ·
the ledger metaphor · a nav rail that must be read.

## Colour: a system with full coverage, not five inks

v1 rationed colour to five authored inks used almost nowhere. This palette assigns colour to
the thing the product is actually made of — **every one of the twelve domains owns a hue** —
so a brick, a venture wall, a market filter, a chart series, a leaderboard row and a member's
practice all carry the same colour, and colour becomes information rather than decoration.

### Brand
| Token | Value | Job |
|---|---|---|
| `--brand` | `#FF4D2E` Persimmon | Pantara's own voice, primary actions, the house room |
| `--brand-deep` | `#160C27` Ink Violet | The dark room. Chromatic, never pure black |
| `--brand-soft` | `#FFE9E3` | The light persimmon room |

### State — legible without reading
| State | Colour | Why |
|---|---|---|
| open | `#5F7392` Steel | Nobody holds it |
| held | `#FF4D2E` Persimmon | Live, and it is somebody's |
| delivered | `#F0A020` Amber | Waiting on a person |
| verified · settled | `#12B76A` Confirm | Somebody else confirmed it |
| disputed | `#E02B54` Crimson | Stopped |
| expired · returned | `#98A2B3` Mute | Over |

v1 refused a green success colour on the grounds that cinnabar was spent entirely on
verification. That purism is reversed: a stranger reads a green tick instantly and reads a
2px rule-weight difference never.

### The twelve domain hues
PR Azure `#2F6FED` · SC Crimson `#E02B54` · FE Violet `#8B47E0` · TK Amber `#F0A020` ·
IN Teal `#0FA8A0` · LE Navy `#27408B` · RS Magenta `#CC2BA8` · DS Peach `#FF9159` ·
GR Lime `#7BC618` · CM Steel `#5F7392` · CP Gold `#C79A18` · IT Sky `#31B4EE`

Each hue ships in three forms: `solid` (the mark), `room` (a pale ground at ~94% L for tinted
cards, from Prismic) and `deep` (for type on the pale ground).

## Type
- **Display: Archivo** (variable, wght to 900, wdth to 62 for compression). Display only,
  never below 28px. Line-height 0.88, tracking −0.04em.
- **UI: Inter.** All body, labels, controls. Exactly as Wise uses it.
- **Figures: JetBrains Mono**, and used far less than in v1 — most figures are now **drawn**.

## Complaint 1 — figures are drawn, not written
A rate is a ring or a line. A split is a stacked bar. A standing is a dial with its
confidence arc. A relationship is a mark on a map. A deadline is a depleting bar. Where v1
wrote a number in a sentence, v2 draws it and deletes the sentence.

## Motion — the most-repeated ask
Sources: the skill's motion guide, the Motion codex (`layout animation`, `useSpring`,
`AnimatePresence` modes, `usePresenceData`).

| Layer | What moves |
|---|---|
| Arrival | Every page rises 12px and fades over 320ms; shelves stagger their tiles by 40ms |
| Between places | The tile you clicked is the panel you land on — `layoutId` shared element |
| Figures | Every number springs to its value via `useSpring`, and re-springs when the record changes |
| Lists | `layout` on filter and sort, so rows move rather than teleport |
| Pointer | Hero rooms carry a pointer-tracked light; cards lift and tilt on hover |
| State | The seal strikes; a deadline bar depletes; a room's colour blooms on arrival |
| Reduced motion | Every transform collapses to opacity. Nothing is load-bearing on movement |

Durations 120 / 200 / 320 / 520ms. Springs: `{ stiffness: 380, damping: 32 }` for UI,
`{ stiffness: 120, damping: 20 }` for figures.

## Density
Colour rooms are spacious; data inside them stays compact. Section rhythm 64–96px between
rooms, 24px inside a card. The product is dense in *information* and generous in *space* —
that is the resolution of "dense and calm" that v1 got wrong by making it dense in *text*.
