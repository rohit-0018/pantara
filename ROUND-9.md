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
| the shared-chrome fix pass | · | one commit per component |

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

## QUEUED FOR THE CO-ORDINATING PASS

*Shared changes requested by tab agents, merged from `notes/<tab>.md` between rounds. Nothing here is
applied by a tab.*

| from | change | round | applied |
|---|---|---|---|
| round one | `/wire` renders interactive elements at `8px`; five tabs render one at `99px`. Neither is a platform radius token. | 1 | · |
| round one | `progression.ts` does not know the Workshop exists, so nothing unlocks it. §Lens 6 re-opens the unlock logic; this is the first evidence it needs re-deciding. | 1 | · |
