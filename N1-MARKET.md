# N1 · THE MARKET, AGAIN — the research is done, the cut is specified

*Written at a compaction boundary so the next session does not re-derive any of it. Delete this file in
the commit that ticks N1.*

## WHAT IS ACTUALLY HEAVY, MEASURED ON THE SCREEN

The door at `/market` is **fine** — "What are you looking for?", three figures, five lens cards, four
lens chips. He approved the lenses and they should stay.

The weight is the row **below** the door, and it is specific: **38 controls stacked in five labelled
rows before the first job appears.**

| row | controls |
|---|---|
| Field | 11 chips |
| State | 9 chips |
| Paid in | 8 chips |
| Your rooms | 6 chips |
| Sort | 4 chips |

That is a control panel, not a market. Screenshot evidence: `/market` scrolled to 900.

## A SECOND DEFECT, FOUND WHILE LOOKING

**The lens counts do not respond to the field.** Open `/market?d=SC` and "matching now" correctly falls
to 7 — but *Open now 73*, *Marked down 15*, *Nobody has looked 3*, *Closing soon 13*, *Paid without cash
45*, *Came back 81*, *In your rooms 98* and *By field 73* are all **unchanged from the unfiltered view**.
A door that shows the same numbers whichever field you pick is lying to the person reading it. Fix this
in the same pass — it is an O1-class fault sitting on the surface N1 names.

## THE REFERENCE, OPENED

**Care.com** — screens `3a058cb8` (opened), `32c8a987`, `61c004ec`, `55e76855`, flow 12230 *Filtering
caregivers catalog*, 12 steps. The same pattern recurs across every one of them:

- **ONE horizontal row**, never five.
- Left end: a dark-filled **`Filters (3)`** pill carrying the COUNT of what is currently on.
- Then each **ACTIVE** filter as its own dark pill with an **×** to clear it — `caring ×`, `$60–$95/hr ×`,
  `Cat ×`.
- Then the **INACTIVE** filters as outlined pills with a **▾**, each opening a small **popover** holding
  only that filter's own options and an **Apply** button.
- Results begin immediately under that single row.
- Under each result card, a compact row of **✓ echoes** naming which active filters that result satisfies
  — `✓ Cat  ✓ caring  ✓ $60–$95/hr`.

Faire (`16afd968`) and fal (`cc5f4af3`) both put filters in a LEFT SIDEBAR instead. Rejected: our door
already occupies the first screen, and a sidebar would return the same 38 controls to the same page.

## THE CUT, SPECIFIED

1. **`src/components/FilterBar.tsx`** (new, client). One row, sticky under the topbar. Filters-count
   pill · active pills with × · inactive dropdown pills with popovers · Sort as one dropdown pill in the
   same row. It replaces lines ~171–230 of `src/app/market/page.tsx` entirely.
2. **Lens counts recomputed against the active field.** Every figure on the door is derived from the
   filtered set, not from `BRICKS`.
3. **The per-card reason block becomes the ✓ echo.** Today every "Matched to you" card repeats an
   identical three-line panel — *Category · You declared FE at onboarding / Completed work · 6 verified FE
   deliveries / Counterparty history · …*. Replace with Care.com's compact ✓ row naming which active
   filters the job satisfies, and put the long reasoning behind the card's own disclosure.
4. ⛔ **While in there:** that block still reads **"6 verified FE deliveries"**. `verified` is H4 language
   and it should say **accepted** — the third party is gone. Grep the Market for the rest.

## THE STANDING GATES

`node scripts/at-rest.mjs` and `node scripts/walk.mjs`, both clean before the commit. Popover contents
must be absent from the DOM when closed, not present at `opacity: 0` — rule B will catch it otherwise.
