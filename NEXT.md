# ⛔ MID-ROW RESUME NOTE — ROUND 26 · K4

**`BRIEF-26.md` is live. K1, K2, K3 are ticked and committed. K4 and K5 are open.**
*This file is deleted by the commit that ticks `K4`. If it is on disk, `K4` is not finished.*

## WHERE K4 STANDS

    npm run me        # the ratchet: 37 files, ceiling 37. K4's end is 3.

**The 37, measured, deepest first** — `node -e` over `src/**` stripping comments:

    24 lib/atlas.ts · 19 lib/content.ts · 13 app/record/[handle] · 10 app/premium ·
     8 app/venture/[id] · 8 app/page.tsx · 7 app/trust · 7 app/projects ·
     5 lib/outside · 5 lib/attach · 5 app/wire · 5 app/society/[id] ·
     5 app/record/[handle]/[list] · 4 lib/acts · 4 components/Generated ·
     4 app/pair/[handle] · 4 app/analyst · 3 each: lib/wire, lib/pair, lib/house,
     lib/frozen, lib/blocks, lib/ask, lib/accept, components/WorkActs,
     components/Studio · 2 each: lib/progression, lib/credits, components/BrickWall,
     components/Acts, app/work, app/record, app/money, app/money/[view] ·
     1 each: lib/social, lib/money, lib/life

## ⛔ THE ONE THING TO SETTLE BEFORE TOUCHING `lib/content.ts`

**`content.ts` does not READ the protagonist the way a surface does — it GENERATES the record around
her.** *`parties = [ME, otherHandle]`, `to: ME`, `readUpTo: { [ME]: … }`.* **That is the same class as
`seed.ts`, which is exempt for exactly that reason.** Round 21 `D4` ruled the boundary and it has not
moved: *"generating a second life for a second member is not a session change."*

⛔ **SO K4's LITERAL TARGET — three files — IS REACHABLE ONLY IF `content.ts` IS DECLARED A
GENERATOR ALONGSIDE `seed.ts`, OR THE RECORD STOPS BEING GENERATED.** The second is a round of its
own. **Take the first, and write the reason into `EXEMPT` where every other exemption states its
own.** *An exemption with no reason beside it is how an exemption becomes a habit — `scripts/me.mjs`
says so at the top.*

## THE ORDER THAT COSTS LEAST

1. **The libraries first**, because a required parameter makes `tsc` name every caller — the method
   `K1` proved on `lib/market.ts`, where the required `who` found three call sites a grep would not.
2. **Then the surfaces** `tsc` just named.
3. **Then `npm run me --selftest`, and the new check the row asks for:** it must FAIL THE BUILD if a
   fourth file appears. Driven to fail first by reintroducing one.
4. `npm run mine` after each slice; `npm run seed` before the commit — **a library that took no
   viewer and now takes one re-locks eight chapters if the census is not given `M.seed.ME`.** That
   happened twice already this round, on `market.ts` and on `outside.ts`.

## K5, WHICH IS NOT STARTED

`npm run mine` is already 16 assertions over two real members joined through the front door, driven
to fail, and it is where K5's work belongs. **What K5 still owes: EVERY route rather than these
fourteen, and the wiring into `npm run walk`.**
