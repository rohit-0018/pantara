# ROUND TEN — THE LEDGER

**Opened 2026-09-19 against `BRIEF-10.md`. Twenty-two of twenty-four lines. The
two that are open are `AO2`'s consent clause and `AO3`, both blocked on the
founder, both raised, neither resolved.**

---

## ⛔ ① WHAT THIS ROUND BUILT

| § | what | where |
|---|---|---|
| **AN** | one loading language, and it is the Arrival's | `Loading.tsx`, `suspend.mjs`, 21 `loading.tsx` |
| **AI** | the profile split in two, and the past track record | `Halves.tsx`, `Prior.tsx` |
| **AJ** | the company account, its facts row and its tree | `lib/company.ts`, `CompanyTree.tsx` |
| **AK** | attachments everywhere, with a reach per item | `lib/attach.ts`, `Attachments.tsx` |
| **AL** | a bar to view, and the market honours it | `lib/viewbar.ts`, `Barred` |
| **AM** | Pantara Swipe, on Life and on the Market | `Swipe.tsx`, `LifeSwipe.tsx`, `MarketSwipe.tsx` |
| **AO1** | the record is 5.8 screens, from 7.6 | `Wall.tsx` + `MoreWall` |
| **AO2** | the Scribe in the call — four of the five | `CallScribe.tsx` |

---

## ⛔ ② THE MEASURED AMPLITUDE, WHICH IS §AN2's WHOLE ASK

**`scripts/suspend.mjs` is new and it is why the loader's numbers are not
invented.** It drives a real client-side navigation into all twenty routes and
records how long the loading boundary is actually **mounted**:

| | |
|---|---|
| shortest | **220ms** `/societies` |
| median | **360ms** |
| p90 | **1000ms** |
| longest | **1750ms** `/market` |

⚑ **`--warm` changes almost nothing** — 327ms median cold against 396ms warm —
so this is the server component's seed work, not compilation. *A number that
does not move when you warm the cache is a real number.*

**Every duration in the loader is one of those four.** The cells land over
340ms, the median, so on half of all navigations the mark completes on the
frame the page arrives. The cut opens over 300ms. The loop is 1000ms, the p90,
so the mark re-lands exactly once for the tail.

**Against the door: 2.2s net, 1.3s reveal, 620ms mark, 100ms stagger.** The
route loader is **1/2.2 of the door's mark and 1/4.3 of its cut travel**.

---

## ⛔ ③ THE NUMBERS, PER SURFACE

*Every one measured with `npm run measure`. `10-before`, `10-aj`, `10-al` and
`10-after` are in `notes/measure/`.*

| surface | words | above the fold | `clutterPer100` | whitespace |
|---|---|---|---|---|
| `/record/kasper` | 1443 → **966** | 120 → **107** | 2.4 → **2.4** ✗ | .928 → **.941** |
| `/record` (a company) | 960 → 1033 ✗ | 104 → 120 ✗ | 4.3 → **4.1** | .931 → .923 ✗ |
| `/market` | 1426 → **1422** | 121 → **120** | 5.9 → **5.1** | .898 → **.906** |
| `/block/BL-0273` | 384 → **378** | 157 → **152** | 10.9 → **8.5** | .919 → **.920** |
| `/call/call-15` | 125 → **114** | 125 → **114** | 7.0 → 7.0 ✗ | .948 → **.955** |
| `/life` | 211 → 211 | 112 → 112 | 5.2 → 5.2 | .932 → .932 |

⛔ **AND THE ONE HE ACTUALLY COMPLAINED ABOUT.** `/record/ines` — the signed-in
record, the longest page in the product:

|  | he found it | after §AI + §AK | **closed at** |
|---|---|---|---|
| screens, desktop | 6.5 | 7.6 | **5.8** |
| screens, phone | 11.6 | 12.3 | **9.7** |
| "Pantara Life" on the page | **nowhere** | yes | **the first labelled control above the fold on a phone** |

⚑ **And one of his three numbers is a measurement rather than a fault.** *"68%
of text under 13px"* counts text NODES; by CHARACTERS it is **2%**, and 98% of
the record is at 13px or above. A node is a legend as often as a sentence. What
he was feeling on a 7.6-screen page was density, which is the length half —
and that is fixed.

---

## ⛔ ④ THE HONEST ✗s

**A company's record gained 73 words and 16 above the fold.** §AJ is an ADD
line: a page that gains a five-person tree and five live jobs gains words.
Every subtraction available on it was taken first — the duplicate standing
chart, the jobs-in-hand facts cell, two explaining subs, a hedge caption, and
the word "confirmed" repeated on every tree row. **The person's record, which
§AJ only passes through, improves on all four.**

**`clutterPer100` flat on `/call` and `/record/kasper`.** Driven: `/call` holds
four clutter objects and every one is a control or the shell's own chrome;
`/record` is at 2.4 after `BRIEF-14` took it from 8.6, and what is left is the
Analyst bar, the rail and the page's own buttons.

**`/life` is flat on everything** because the measured `/life` is the preview
gate. The deck is at `?preview=1`, which no baseline covers.

---

## ⛔ ⑤ WHAT DRIVING FOUND THAT READING WOULD NOT

**Six faults, each found by running the thing rather than by looking at it.**

1. ⛔ **`Shell` is rendered by every page and by no layout** — so the entire
   application chrome vanished on every navigation and came back 360ms later.
   One mark on a blank white sheet, forty times a day. Nobody would report that
   as "the loading animation is wrong"; they would say the app flickers.
   *Half-fixed — the loader carries the Shell. The real fix is priced in
   `FOUND-NOT-FIXED.md` ⑧: **32 pages, 26 free titles, 9 that a layout cannot
   know**, and the answer is a SPLIT rather than a move.*
2. ⛔ **`atrest` was measuring the loader instead of the page.** The moment the
   loader gained a keyframe, all ninety-six findings across twenty-four routes
   were its four cells and **not one was a page**. A gate reporting a hundred
   faults and checking nothing is worse than a gate switched off.
3. **The polygon had to be inverted**, and the source says why it cannot be:
   `loading-line-reveal` punches a hole because the door needs the middle GONE.
   A loader needs it KEPT. Built as a punch first — a 92px ink tile with a white
   slit reads as damage.
4. **The loader's cut and cells had to leave Motion for CSS.** At 390 on a
   200kbps profile the motion-value version showed a 4px speck, and `initial`
   rendered the cells into the served HTML at opacity 0.
5. **Rule 20 caught its own author** on the day the shape was armed.
6. **A React key warning on `/market`**, bisected down to `MoreWall`'s children
   being reconciled as a set once they cross a client boundary — which made the
   fix better than the thing it replaced.

⚑ **And one seed coincidence, recorded rather than re-rolled:** `chance(rr, 0.5)`
gave ZERO of nine blocks an attachment. Checked before changing anything —
across 400 synthetic ids the first draw is uniform, 193 under .5. The nine real
ids all landed high. A 1-in-512 coincidence, and exactly the kind a seeded demo
ships as "the feature does not work".

⚑ **Twice, the signed-in account could not see the feature.** `ines` had no
attachments, so §AK2's control — the whole of that line — was unreachable in
the running product; and every view bar in the seeded range was inside her
reach, so §AL would have shipped doing nothing. **The founder can drive one
account. A feature he cannot reach from it is a feature he has not got.**

---

## ⛔ ⑥ WHAT IS STILL HIS

| | the question | what is built |
|---|---|---|
| **`AO2`** | Does the NOTICE go too? *"You do not need to ask permission from the other party."* | **Everything else.** The Scribe is in the call, bottom left, with the mark, clickable, visibly taking notes. Nobody is asked; the other side is **told**, in the room, and can leave. **One line of copy if he rules the other way** |
| **`AO3`** | Does House lift your bricks up the feed? | **Nothing.** Three facts to put to him: his own premium page forbids it in print; the Market's default sort is a count of real rows, so a paid lift would make a true figure lie; and **§AL has now built the earned version — a bar to view, set by the issuer against a record, clearable by anybody who does the work** |

---

## ⛔ ⑦ THE GATES AT THE CLOSE

    npm run walk       63 routes × 2 widths — CLEAN
                       type · dead · vars · atrest · idiolect · runtimes ·
                       mechanisms --gate · 21 rules
    npm run contrast   every string clears its floor
    MECHANISMS.md      25 distinct Motion+ of a floor of 25 · 56 ways of moving

**Motion+ sources resolved this round, all read in full through the MCP:**
`loading-line-reveal` · `animate-view` and `animate-view-app-store` ·
`animate-activity` · `path-drawing` · `scroll-linked-with-spring` ·
`swipe-actions` · `react-drag` · `react-typewriter`.

**Refero screens opened this round:** The Org's company page (`9152c827`) for
the company facts row and the tree · Wealthsimple's documents page (`33b7bd36`)
for the attachment rows · Contra's freelancer profile (`26ee4170`) for the
profile head.

⛔ **Each one is named with what was TAKEN and what was REFUSED.** Every refusal
this round was the same refusal: **a bordered card per row**.
