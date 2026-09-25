# ROUND 39 — THE PRODUCT STOPS CLAIMING WHAT DID NOT HAPPEN

**CLOSED 2026-09-25 · 2 of 2 · 2 commits.** *`BRIEF-39.md`'s two rows: the control that sells a paid plan
stops confirming a charge nobody made · and a declared registration is kept, and opens nothing until
somebody other than the member confirms it.*

---

## ① ⛔ THE ROUND'S LESSON, AND IT IS ABOUT WHERE A FALSE CLAIM ACTUALLY LIVES

> # ⛔ **BOTH UNTRUTHS WERE SENTENCES, AND NEITHER COULD BE FIXED BY CHANGING A SENTENCE.**
> *`Switch.tsx` read "Moving to Operator — it starts on the 1st" — so the obvious fix is to delete the
> line. `takeRefusals` offered licensed work on an unchecked string — so the obvious fix is an `if`.*
> **Both obvious fixes are the ones that come back**, because in each case the thing that made the claim
> possible was a SHAPE: a screen state only one component knew about, and a `string[]` that could not say
> whether anybody had checked it.

⛑ **N1's shape was `done`.** *A `useState` the component set on its own confirm handler. Nothing else in
the product could see it, nothing persisted it, and it evaporated on the next navigation — which is the
worst version of the lie, because it is the version nobody can catch by reloading.* **Deleting the state
is what makes the sentence unwritable.**

⛑ **N2's shape was `Member.credentials: string[]`.** *Six call sites each decided for themselves what a
bare string meant: the take gate read it as a licence, the public score read it as a filled ground, the
record page printed it as a fact.* **Two of those three were wrong and nothing in the tree could see
it.** ⛔ **THE RENAME TO `registrations: Registration[]` TURNED ONE EDIT INTO TWELVE COMPILER ERRORS
ACROSS EIGHT FILES, every one a real call site that had to choose `declared` or `confirmed`.**

> ### ⛔ **THAT IS ROUND 26'S LESSON FOR THE THIRD TIME THIS MONTH, AND THE THIRD DIFFERENT DISGUISE.**
> *A default parameter (`me: string = ME`, round 26) · a default argument (`shape = "parallel"`, round
> 36) · an index signature (`Record<string, …>`, round 38) · and now a type too weak to carry a
> distinction.* **In all four the code was written by somebody who knew the value mattered, and in all
> four what made it wrong is that getting it right was OPTIONAL.**

---

## ② ⛔ AND THE SECOND: A CONDITION THAT LOOKS LIKE CONFIGURATION IS A FACT INVENTED TO LOOK LIKE A FACT

**N1's obvious implementation was `PANTARA_BILLING_URL` and `billingConfigured()`** — *`lib/db/mail.ts`'s
shape, which `payout.ts` already follows and which round 38 put on `/faults`.* ⛔ **IT IS WRONG AND
REFUSING IT IS THE ROW'S REAL DECISION.** *What is missing is an ACT — a property of this tree, not of its
environment — and the day somebody set those two variables the control would have started lying again
with nothing else built.*

⛑ **SO `canMovePlan()` IS HONEST ABOUT BEING UNCONDITIONAL**, and carries the one line whose deletion is
the whole change: *delete it when an act exists that writes the plan column behind a payments partner, and
not before.* ⚑ **It returns `null` when a plan CAN move, exactly as `canBePaid` does** — following the
product's own honest shape rather than inventing a second one, which is `BRIEF-39`'s own trap.

---

## ③ WHERE THE WORK LANDED

| row | what it is now |
|---|---|
| **N1** | `done` is deleted. The dialog keeps the plan, the price from the one price table, what opens and what a move down loses — then, in its own ruled-off slot immediately above the action, **WHEN IT WOULD START**; and the action keeps its place, names the act, and is **disabled** with the reason beside it. ⛑ *Driven both directions, 1440 and 390.* |
| **N2** | `0032_registrations.sql` · `Member.registrations` · `lib/registrations.ts` (`declared` for showing, `confirmed` for opening) · `declareARegistration` · the record marks the claim and keeps the criteria legible · the disclosure sheet and the profile act both stop saying a member cannot write one · and `audit-firm`'s regex is anchored like its two siblings. |

---

## ④ ⛔ THE INSTRUMENTS WERE WRONG BEFORE THE PRODUCT WAS, AND ONE OF THEM PASSED

> # ⛔ **`npm run claimed --selftest` PASSED ON ITS FIRST RUN, AND THAT IS THE ONLY REASON ANYBODY LOOKED.**
> *Its injury set `confirmedAt = 1` on every claim — **which makes them CONFIRMED**, so the product
> correctly offered the work and the gate correctly said nothing.* **An injury that makes the product
> RIGHT proves the instrument can print ✓, which it could already do.**

⛑ **THE REAL INJURY IS THE REGRESSION: `confirmed` MADE TO MEAN `declared`.** *That is the one edit that
would undo his ruling everywhere at once, because the take gate and the public score both read it.*
⛔ **AND THE FIRST INJURED RUN REPORTED ONE FINDING INSTEAD OF 124** — *because the gate had asked
`confirmed()` what unconfirmed meant, and the injury is precisely that `confirmed()` has stopped meaning
it.* **An instrument that reads its subject's own definition agrees with it under exactly the conditions
it exists to catch.** *It reads the raw row now.*

### ⛒ AND THE SUBJECTS, TWICE

| typed | driven |
|---|---|
| `BRIEF-39`: *"an open Legal job — `LE-0129`"* | ⛔ **the live product reads it `Taken`.** *The overlay moves the record and a typed code is a stale fact by construction.* **The gate derives its subject from the market's own open lens and takes the first that actually shows a licence refusal.** |
| `BRIEF-39`: *"`/invites` prints `PANTARA_INVITE_ONLY` at people"* — *round 38's* | *already answered; noted here only because it is the same class* |

⛔ **AND DRIVING FOUND N2's CONTROL ON THE WRONG SURFACE.** *It went onto `/record/[handle]`'s hero
first — and that file's own header says the full record page is the **GENERATED** branch: a member who
walked in through the door reaches `Arrived` and never sees it.* **So the control existed and no real
account could press it — an instruction pointing at something nobody can do, which is exactly the fault
N2 was fixing one level up.** ⚑ *The gate signs in as a real account precisely so it cannot be built on
the wrong one again.*

---

## ⑤ ⛔ THE RE-ROLL THAT WASN'T, AND HOW IT WAS PROVED

**`npm run seed` reported 128 rows moved — every ACTIVE member.** *Which is exactly what a re-roll looks
like.* ⛑ **IT IS A SHAPE CHANGE IN THE DIGEST AND THE PROOF CAME BEFORE THE `--accept`:**

    git show HEAD:src/lib/seed.ts | grep -oE 'chance\(rr, 0\.18\) \? \[pick\(rr, \[[^]]*\] as const\)\] : \[\]'
    grep -oE 'chance\(rr, 0\.18\) \? \[pick\(rr, \[[^]]*\] as const\)\] : \[\]' src/lib/seed.ts

*Byte-identical, and the draw-call counts are unchanged at chance 30 · pick 31 · int 37.* **`aClaim` takes
no draw: the marker went on the VALUE, never into the roll**, which is `BRIEF-39`'s own trap and
`CLAUDE.md` §①'s landmine stated as one rule. ⚑ *`ROUND-28`'s sentence holds: a count that looks like a
re-roll is a hypothesis until the arithmetic is closed.*

---

## ⑥ WHAT THE NEXT ROUND INHERITS

⛔ **`npm run walk` STILL STOPS AT LINK 21 — `npm run job`, 33 findings on 14 surfaces**, inherited from
round 38 and carried in `FOUND-NOT-FIXED.md` with what each would take.

⚑ **The walk is 77 links.** *`plain` 22, `plan` 23, `claimed` 24.* **Derive it, never read it:**
`node -e 'console.log(require("./package.json").scripts.walk)'`

⛔ **AND TWO THINGS WAIT ON HIM, BOTH NAMED BY THIS BRIEF AND NEITHER THIS ROUND'S TO TAKE:**
*WHO performs an identity check — the tradeoff paper he asked for is written and waiting — and WHO may
confirm a registration.* **`confirmed_by` holds whoever did and nothing in the product writes it.**

⛑ **AND THE TWO ROWS THIS ROUND CUT ARE NOT FORGOTTEN:** *the seeded records claiming an identity check
(47 of 65, and he has RULED the answer — "say plainly it was seeded" — but three cold reads killed the row
because editing the fixture's draws re-rolls unrelated data), and the identity check standing in front of
money-touching acts.* **`BRIEF-39`'s own CUT table carries both with their reasons.**

⛔ **NOTHING CAN RETIRE A TRADE** *(round 36)* **and `npm run loop` is red at 18 of 219 doors** *(round
37)* — both still in `FOUND-NOT-FIXED.md`.
