# Pantara — run state

Dev server: `npm run dev` → http://localhost:3300. Must never be down.
`/` is the honest index and reads `src/lib/manifest.ts` — update it when a surface lands.

## The design lock (do not drift)
Full record in `DESIGN.md`. Primary refs: **mono** (architectural grid on white)
+ **Uniswap Cup** (data panel). Linear Changelog owns typography, Coinbase
Trending owns ranked-row anatomy, Kraken Markets owns the filter-rail shell,
Linear Inbox owns list→detail with a metadata chip rail.

Non-negotiable traits:
- 0px radius on everything structural. 2px on panels. 9999px on chips only.
- 1px hairline rules are the structure. **No shadows, ever. No cards-by-default.**
- Micro-labels: uppercase, +0.085em, 10.5px (`.micro`).
- **Every figure is monospace and split from its unit** (`<Fig>`, `<Money>`).
- Headings weight 520, never 700. Authority from size and tracking.
- Colour: `--seal` cinnabar = **verification only**. `--house` ultramarine =
  **Pantara speaking only**. iron/verdigris/gold = earned faces (75/125/200).
  **No green success, no red error fill anywhere.** Direction = glyph + sign.
- `--block` (#0a0a0a) is the inverted instrument surface: Consensus matrix,
  Wire ticker, Race podium, live call. Scoped, not a second theme.
- Charts declare their figure in the markup (`data-figure` / `<Declares>`).
- Motion: 120/200/320ms, ease-out enter, ease-in exit. Reduced motion = opacity only.

## Files
- Record: `src/lib/{types,rng,names,taxonomy,seed,content}.ts`
- Compute: `standing.ts` `consensus.ts` `network.ts` `match.ts` `money.ts` `wire.ts` `fmt.ts`
- Registry of surfaces: `src/lib/surfaces.ts`; status: `src/lib/manifest.ts`
- Components: `prim.tsx` (Micro/Fig/Money/StateMark/Seal/MemberName/Chip/Btn/Panel/
  PanelHead/H/Refusal/Empty/Chev), `IdentitySquare`, `Standing`, `charts`, `brick`,
  `Authored` (4 authored interactions), `Shell/Nav/MobileNav`, `Wall`, `Credential`,
  `Export`, `PostCard`, `Composer`, `Ticker`, `Cartogram`, `SavedViews`

## Built so far
`/` · `/market` · `/brick/[code]` · `/work` · `/record` + `/record/[handle]` ·
`/money` · `/wire` · `/consensus` · `/race` · `/api/stats` (dev-only depth check)

Record depth now: **1,468 bricks** (913 settled, 309 verified, 79 open),
64 members (59 with a record, 4 deliberately empty), 803 network edges,
14 ventures, 9 societies. Top member: 145 verified deliveries / 52 distinct
verifiers. Earned faces held: Iron 2, Verdigris 1, Gold 0 (nobody has reached 200 —
keep it that way, the Race states it).

`src/lib/seed.ts` now has three brick passes: the live set (288), the archive
(1,180, Zipf holders, 86% inside each member's practice), and a post-pass that
holds NEWCOMERS out of all holder/verifier slots.

## Still to build, in order
1. `/network` (22) — edges, routes, capability inventory, verticals, blocked ventures, unblocking, concentration, time replay, export.
3. `/inbox` (8) + thread view — direct, derived venture rooms, society rooms, requests card, brick-from-thread, call-from-a-sentence, contract room.
4. `/workroom` (16) — call rows, relation precondition, two clocks, diary, live call on the inverted block, notes/transcripts, tier boundary.
5. `/societies` (14) + `/society/[id]` — roles, admission routes, membership probe with bands, two walls, admin trail, escalation, composer.
6. `/venture/[id]` — the wall showing progress against the whole.
7. `/life` (14) + `/life/[handle]` — two cards, declared mark, field visibility, matching bars, banded answers, introductions as priced bricks.
8. `/premium` (16) — three tiers as numeric limits, entitlement check, metering, upgrade reason at the limit.
9. `/analyst` (14) — decomposition, provenance on every claim, refusals, gap rows, metering.
10. `/clerk` (17) — intake disqualifiers, form library with review expiry, typed slots, five checks, differences panel, tracked changes, signature/version binding, the disclaimer and the stop.
11. `/trust` (11) — reports countable by kind, blocks, verification independence, restriction vs removal, disputes, appeal, undeletable admin events, tombstones, rate limits.
12. `/onboarding` (10) — resumable steps, explicit consent with no permissive default, first screen populated.
13. **MANIFEST.tsv** — 224 rows: part, number, built|partial|absent + reason.
14. Final pass: every surface at 1440 and 390; `npx tsc --noEmit`; `npm run build`.

## Honest-absence rule
Where SPEC states an objective is refused by design (grouping by domain/price,
keyword classification, computing a score in the differences panel, tier entering
a rank), **honour the refusal on the surface and say why**. Where SPEC merely
says "absent" or "a proposal", **build it working** — the data exists.
