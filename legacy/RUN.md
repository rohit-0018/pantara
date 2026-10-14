# Pantara — run state

Dev server: `npm run dev` → http://localhost:3300. Has never been down.
`npm run build` passes. `npx tsc --noEmit` clean.

## Where the design came from
`DESIGN.md` is the v2 record. `DESIGN-v1-overruled.md` keeps v1 and the mechanical
reason it failed: nine searches into one neighbourhood, so a terminal was the only
thing the corpus could return.

v2 research: seven style angles, none naming a terminal, dashboard, ledger, table
or fintech product. Six full styles (Wise Design, Streamtime, Prismic, Spotify,
Lusion, LottieFiles), screens for the job each surface does, eight onboarding
flows, and the Deezer home screenshot opened — which is the navigation answer.

## The lock (do not drift)
- **Primary: Wise Design.** Colour as rooms, compressed billboard display type,
  very large radii, no shadows, never pure black.
- **Nothing sharp.** Rooms 40px, cards 20px, small 14px, pills 9999px. 0px does not exist.
- **No shadows anywhere.** Depth is colour layering, scale and overlap.
- **Colour is information with full coverage.** Twelve domain hues, six state
  colours a stranger reads without instruction, brand persimmon `#ff4d2e`,
  ink-violet dark rooms `#160c27`.
- **Figures are drawn, not written.** Dial, Deplete, StackBar, Area, Columns,
  SpringNum — all in `src/components/draw.tsx`. Every number springs to its value
  and `useArrived` guarantees it never sits at zero.
- **Navigation:** five places in the rail, one door (`All 17`, ⌘K) to a switcher
  that groups every place by the job somebody came to do.
- **Motion:** page arrival keyed on pathname, staggered shelves, spring hovers,
  pointer-tracked light on dark rooms, reduced-motion collapses all to opacity.

## Files
- Record: `src/lib/{types,rng,names,taxonomy,seed,content}.ts` — 1,468 bricks
  (913 settled), 64 members, 803 network edges, 14 ventures, 9 societies.
- Compute: `standing` `consensus` `network` `match` `money` `wire` `race` `fmt` `palette`
- Components: `prim` `draw` `Room` `Shell` `Nav` `Switcher` `icons` `IdentitySquare`
  `brick` `Wall` `Credential` `Export` `PostCard` `Composer` `Ticker` `Cartogram`
  `SavedViews` `NetworkMap` `InboxView` `CallRoom` `AnalystChat` `ClerkDoc`
  `LifeCard` `Onboard` `Probe` `Authored`
- Status: `src/lib/manifest.ts` (generated tallies) + `MANIFEST.tsv` (224 rows)

## All seventeen surfaces live
`/` `/market` `/brick/[code]` `/work` `/record/[handle]` `/money` `/wire`
`/consensus` `/race` `/network` `/inbox` `/workroom` `/societies` `/society/[id]`
`/venture/[id]` `/life/[handle]` `/premium` `/analyst` `/clerk` `/trust` `/onboarding`

## MANIFEST.tsv
224 rows, one per numbered objective. 206 built, 14 partial, 4 stated absent.
Regenerate with `python3 /tmp/gen_manifest.py` (script also rewrites the tallies
in `src/lib/manifest.ts`, which `/` reads — the two cannot disagree).

## The honest-absence rule
Where SPEC names a refusal by design (grouping My Work by field or price,
keyword classification, scoring the differences panel, tier entering a rank),
the refusal is honoured on the surface and the reason is printed. Where an
objective genuinely has nothing behind it, the surface says so in place rather
than leaving a gap.
