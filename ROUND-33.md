# ROUND 33 — TWO PEOPLE CAN REACH EACH OTHER

**CLOSED 2026-09-25 · 6 of 6 · seven commits.** *`BRIEF-33.md` — the round after the record was made
deployable, and the one that discovered the product had no way for one member to say anything to
another.*

---

## ① THE ROUND'S LESSON, AND IT IS ABOUT READING A NAME INSTEAD OF A TABLE

> # ⛔ **`openARoom` EXISTS AND IS NOT THE ACT THAT OPENS A ROOM.**

*It writes a `societies` row and a `society_members` row — a room in the SOCIETY sense, with a bar, an
application and an admin trail.* **`rooms` / `room_members` / `messages` are a different object: the
place two people talk.**

⛔ **AND NOTHING IN THE TREE HAD EVER WRITTEN INTO `room_members`.** *Driven:
`grep -rn "insert into room_members" src/` returned **nothing**, while `roomsFor()` joined through it,
`sayToRoom` guarded on it and `npm run room` asserted against it.* **A write path, a read path, a
guard and a gate, all pointed at a table only the fixture seed had ever filled — and every member in
those rows is invented and cannot sign in.**

⛑ **`FOUND-NOT-FIXED.md` had carried it since round 25, and round 25 took `npm run room` OUT of the
walk rather than let it be green on a lie.** *This round put it back.*

---

## ② THE SIX ROWS

| row | what it was | what it is |
|---|---|---|
| **R-TALK** | no way for a member to say anything to a member | `reachAMember` — the room, both members and the first message in one transaction |
| **R-TELL** | the money releases on the issuer's tick and nothing told the issuer | two derived sources: `delivered` and `handed-back` |
| **R-NOTICE-WHO** | one sentence served a hand-back and a dispute, wrong in both directions | the job's state tells them apart; an explicit three-way, not an `else` |
| **R-CONVERGE** | the party who spoke first was told nothing, ever | `waiting` (the FACT, never the content) and `moved`, keyed to the job |
| **R-BOTH-SIDES** | the surface obeyed the ruling; the endpoint handed over both sides | your own side until you have spoken, both once you have |
| **R-INBOX-TRUTH** | ten controls that cannot act promised somebody is told | fourteen sentences say what happens; `npm run promise` guards the eleventh |

---

## ③ ⛔ THE SHAPE THAT SOLVED THREE ROWS: THE JOB'S OWN STATE

**`returnJob` and `disputeJob` write the IDENTICAL `kind='failure'` row.** *Nothing on the event
distinguishes them.* ⛔ **What does is the job: a hand-back leaves it `open` and unheld; a dispute
leaves it `disputed`.**

*That one observation closed `R-TELL`'s second source, `R-NOTICE-WHO` entirely, and is why
`R-CONVERGE`'s `waiting` source can scope itself without reading an outcome.*

⛑ **AND I GUESSED IT WRONG FIRST.** *I wrote `e.kind = 'returned'`. There is no such kind — the query
matched nothing and would have shipped as a **silent no-op**, which is the worst shape available: a
source that never fires looks exactly like a source with nothing to say.* **Driving it caught it
before the commit.**

---

## ④ ⛔ THE HALF THAT IS EASY TO WRITE BADLY: ASSERTING AN ABSENCE

*`R-CONVERGE`'s notice must tell the other party that a proposal is waiting and* **nothing about what
it is** — *`endings.ts`'s standing decision: "a surface that could read the other party's position
before saying its own would turn a resolution into a negotiation with one side holding the cards."*

⛑ **SO THE QUERY DOES NOT FETCH THE OUTCOME, NOT EVEN TO DISCARD IT.** *A notice cannot leak a column
it never selected.*
⛔ **AND THE ABSENCE WAS INJURED TO PROVE IT CAN FAIL** — *adding `r.outcome` to the query and the
sentence turns the check red and prints the leaked verdict.* **A check on an absence that has only
ever printed ✓ is round 18's rule wearing a different hat.**

---

## ⑤ ⛔ AND THE ROW THAT CLOSED BY SAYING LESS

**`R-INBOX-TRUTH` offered two honest closes — wire it, or stop saying it — and put the second one
first in its own sentence.** *Wiring ten controls to acts that do not exist is a round, not a row.*
**Fourteen sentences now say what actually happens.**

⚑ *`npm run promise` is the interesting half: a control with no `act=` writes nothing, so one whose
copy says a second person is told is* **false by construction** *— checkable without a browser.* ⛑ *It
caught one I had left, in a phrasing my own regex and my own eye both skipped.*

---

## ⑥ THE GATES THIS ROUND ADDED OR RESTORED

| gate | in the walk | asks |
|---|---|---|
| `npm run room` | ✅ **restored, link 59** | two accounts reach each other, a third sees nothing on five surfaces |
| `npm run tell` | ✅ link 60 | the issuer learns it, it lands on the job, and the holder still gets ONE |
| `npm run converge` | ✅ link 61 | both learn, neither learns too much, and four reads of `/api/settled` |
| `npm run promise` | ✅ link 62 | no act-less control claims anybody is told |

⛔ **EVERY ONE WAS INJURED AND WENT RED ON THE EXACT FAULT IT WAS WRITTEN FOR.**

---

## ⑦ WHAT THE NEXT ROUND INHERITS

- ⛑ **A BLOCK ROOM'S MEMBERSHIP STILL CANNOT BE DERIVED** — *`jobs` has no `block` column, re-driven
  this round.* **That is the debt round 25 named and it is NOT the one this round closed.**
- **Five act-less controls still name a second person** — *deliberately out of `npm run promise`,
  because two rows of `FOUND-NOT-FIXED.md` own them as a `calls` table and a human queue. They name a
  person without claiming that person is TOLD.*
- ⛔ **`npm run job` is 38 findings and has been red since before this session** — *`/throw-probe`'s
  row was this round's to add and is added; the other three "no row" entries and every `J1` are
  inherited.*
- ⛔ **And `npm run walk` still stops at rule 11**, red since round 27.

---

## ⑧ THE WALK AT THE CLOSE, READ FROM THE RUN

**It runs to the END and stops on the same single inherited finding:**

    WALK — 1 findings
    11 · too many routes share one design  (1)

⛑ **Every one of this round's four new links passed INSIDE the chain** — *`room` restored to it after
round 25 took it out, plus `tell`, `converge` and `promise`.* **The chain is 62 links and the only
thing stopping it is older than this session.**
