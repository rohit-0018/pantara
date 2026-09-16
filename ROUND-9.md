# ROUND-9.md — the grid

**One row per tab per round. Four rounds of tab work, rounds two to five. Round one built no tabs; it
produced `ROUTES.md`, this file, `SYSTEM-9.md` and the shared-chrome fix pass.**

⛔ **A ROW IN THIS FILE IS `BRIEF-9.md`'S TICK.** There are no tickable lines in that brief, so a tab is
marked here in the same commit as its implementation. A tab with a `notes/` file and no row is
researched-but-not-built; the commit log says which.

**Ordered by how often a member sees it**, which is the order `BRIEF-9.md` asks the work to run in.

**Legend** — `·` not started · `R` researched, `notes/<tab>.md` written · `✅` implemented and committed

---

## A TAB IS DONE FOR A ROUND WHEN

- nothing on it leads nowhere
- a new user could say what it is for without reading
- it carries motion in every corner that earns it
- it is visibly its own place while unmistakably this product
- **and something on it would make him stop and look**

---

## ROUND ONE — the shared language. No tabs.

| artifact | state | commit |
|---|---|---|
| `ROUTES.md` — the ownership map | ✅ | `ROUTES.md · the tab-to-route ownership map` |
| `SYSTEM-9.md` — the shared design language | ✅ | `SYSTEM-9.md · the shared design language` |
| `ROUND-9.md` — this grid | ✅ | `ROUND-9.md · the grid` |
| the shared-chrome fix pass | ✅ | seven commits, one per component or fault |

**What the fix pass found, in the order it was walked:**

| component | fault | held by |
|---|---|---|
| `Shell.tsx` | the credits control fell below the fold at any viewport under 700px — most laptop sessions | fixed; rail scrolls itself |
| every route | the radius grammar was unheld on 60 of 61 routes; 79 raw values across 41 files | `walk` rule 16 |
| `Shell.tsx` · `Nav.tsx` · `Credits.tsx` | the rail and topbar were unreadable on EVERY screen — numbers 1.99:1, "You are in" 1.99:1, credits 3.68:1, badge 3.31:1 | `walk` rule 17 |
| `globals.css` · `palette.ts` | no state had a `deep` ink, so surfaces wrote `solid` on `room` — 2.30:1 | six tokens added; rule in `SYSTEM-9.md` §② |
| `Spread.tsx` | the only page-level horizontal scroll in the product, at 390 | fixed |
| `prim.tsx` · `draw.tsx` · `Room.tsx` · `Picture.tsx` · `brick.tsx` · `block.tsx` · `icons.tsx` · `ActBtn.tsx` | walked; nothing broken beyond the radius grammar above. Focus visibility checked and correct. `Doorway.tsx`'s repetition is improvement, not triage — it belongs to rounds two to five | — |

---

## ⛔ ROUND TWO — IN FLIGHT

**Twenty read-only agents launched, one per tab.** The concurrency ceiling is twenty, so **`seo` and
`flows` did not launch and must be launched when slots free.**

⚑ **`notes/<tab>.md` is the completion marker.** After any stop or compaction, re-launch only the tabs
with no notes file for this round. Never re-run a tab that has one.

Launched: `market` `welcome` `wire` `premium` `home` `work` `inbox` `analyst` `record` `money` `make`
`network` `consensus` `race` `societies` `life` `workroom` `clerk` `onboarding` `trust`
**Still to launch: `seo` `flows`**

---

## ROUNDS TWO TO FIVE

| tab | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| **Home — the index** `home` |  |  |  |  |
| **The Market** `market` |  |  |  |  |
| **The Wire** `wire` |  |  |  |  |
| **My Work** `work` |  |  |  |  |
| **The Inbox** `inbox` |  |  |  |  |
| **My Record** `record` |  |  |  |  |
| **Money** `money` |  |  |  |  |
| **Pantara Analyst** `analyst` |  |  |  |  |
| **The Workshop** `make` |  |  |  |  |
| **The Network** `network` |  |  |  |  |
| **The Consensus** `consensus` |  |  |  |  |
| **Premium** `premium` |  |  |  |  |
| **The Race** `race` |  |  |  |  |
| **The Societies** `societies` |  |  |  |  |
| **Pantara Life** `life` |  |  |  |  |
| **The Workroom** `workroom` |  |  |  |  |
| **The Clerk** `clerk` |  |  |  |  |
| **Onboarding** `onboarding` |  |  |  |  |
| **Trust & Safety** `trust` |  |  |  |  |
| **SEO & GEO** `seo` |  |  |  |  |
| **Pantara Flows** `flows` |  |  |  |  |
| **The Front Door** `welcome` |  |  |  |  |

---

## WHAT CHANGED, PER TAB

*Filled as each tab lands. One entry per tab per round: what was found, what was taken and from where,
and what was invented.*

---

## ⛔ PER-TAB CONTRAST DEBT — MEASURED IN ROUND ONE, OWNED BY ROUNDS TWO TO FIVE

**`walk` rule 17 run over the whole product reports 3,356 elements under 3:1.** Every one is real and
almost every one is the same decision taken per tab: a field's `solid` written as text on that field's
`room`. `solid` is for fills and marks; `deep` is for text on that ground — the rule is in `SYSTEM-9.md`
§② now.

⛔ **The rule gates the shared chrome today and widens to the whole product when round five closes.** A
gate that fails three thousand times is a gate nobody reads. **Every tab agent must run the contrast
check over its own tab and clear it in its round** — the worst measured are below.

| tab | worst measured | examples |
|---|---|---|
| `life` | **2.09:1** | "Offering" 11px · "Open to collaborating" 12px · "BOTH WAYS" 11px |
| `seo` | **1.99:1** | "Asia" · "South America" · "North America" 11px region labels |
| `workroom` | **2.30:1** | "Meera agreed too" 12px — confirm green on confirm room |
| `clerk` | reported | run the check |
| every other tab | run the check | `npm run walk -- --rule 17` after widening the scope |

---

## QUEUED FOR THE CO-ORDINATING PASS

*Shared changes requested by tab agents, merged from `notes/<tab>.md` between rounds. Nothing here is
applied by a tab.*

| from | change | round | applied |
|---|---|---|---|
| round one | `/wire` renders interactive elements at `8px`; five tabs render one at `99px`. Neither is a platform radius token. | 1 | · |
| round one | `progression.ts` does not know the Workshop exists, so nothing unlocks it. §Lens 6 re-opens the unlock logic; this is the first evidence it needs re-deciding. | 1 | · |
| round one | the radius grammar was unheld on 60 of 61 routes. **Applied**, and `walk` rule 16 holds it now. | 1 | ✅ |
| round one | the rail and topbar were unreadable on every screen: numbers 1.99:1, "You are in" 1.99:1, credits 3.68:1, the unread badge 3.31:1. **Fixed**, and `walk` rule 17 holds the chrome. | 1 | ✅ |
| round one | a state's `solid` was being written on that state's `room` — confirm green on confirm room measured 2.30:1. Six `--color-*-deep` tokens added and the pattern fixed in 13 files. | 1 | ✅ |
