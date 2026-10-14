# ROUND TWENTY-SIX — THE LEDGER. **TWO PEOPLE, TWO PRODUCTS.**

**Closed 2026-09-24. 5 of 5 rows, six commits.** *`BRIEF-26.md` carries every row's close; this file
carries what the round FOUND.*

> **HIS RULING, AND IT WAS THE WHOLE SPECIFICATION:** *"No, everyone must have their own accounts,
> seeing it though someone elses lense is not useful."* · **and the relief that came with it:** *"if
> they sign on and they have some gaps becasue they ahve a fresh account that is normal. If their
> trust score is 0 and they have not done any kyc that is normal, as they use their account things
> will fall into place."*
>
> **Before this round: round 25 gave every member a real account, and then showed all of them one
> seeded character's life. `npm run me` said `52 files still read the protagonist`. It now says
> `0 file(s) outside the declared list`, and one is a failure.**

---

## ⛔ ① THE ROUND'S LESSON, AND IT IS ABOUT A DEFAULT

**Twenty-two: a gate prints more than it asserts. Twenty-three: a gate that swallows an error has
been off. Twenty-four: drive the row's own premise. Twenty-five: a gate signing in as a character is
asserting facts about scenery. Twenty-six is smaller than all of them and it was worth more:**

> # ⛔ **A DEFAULT PARAMETER IS WHERE THIS FAULT WAS BORN, AND IT IS WHERE IT SURVIVED FOUR ROUNDS OF PEOPLE LOOKING AT IT.**

*Eleven libraries took `me: string = ME`. **Every one of them was written by somebody who knew the
viewer mattered** — that is what the parameter is for. The default is what made it optional, and
`myWork()` with no argument reads as *my work*, compiles for ever, and is never grepped for because
there is nothing to grep.*

⛔ **THE FIX IS ONE CHARACTER PER FUNCTION AND IT TURNED ONE EDIT INTO TWENTY-FOUR COMPILER ERRORS,
EVERY ONE OF THEM A REAL CALL SITE.** *Including three in client components that cannot ask the
session at all, which no amount of reading would have found: `Rail → Nav → Switcher` now carries the
handle down, because `Switcher` draws the progression and is a client component.*

⚑ **AND IT IS THE SAME MOVE `K1` MADE ON `lib/market.ts`, WHERE IT FOUND THE ROUND'S SHARPEST BUG.**
*Nine lenses, none of which had to say whose market it was, so none of them did.*

> **THE RULE: WHEN A FUNCTION NEEDS TO KNOW WHO IS LOOKING, IT MAY NOT HAVE AN OPINION ABOUT WHO
> THAT IS. Required, positional, no default — and the compiler becomes the audit.**

---

## ⛔ ② THE BUG THE PAGES COULD NOT HAVE SHOWN, AND THE DRIVE FOUND IN ONE SECOND

**`K1` moved `/market` and `/market/[lens]` onto the session. Both were green. `npm run me` fell.**

> ⛔ **THEN TWO FRESH MEMBERS LOADED `/market/open` IN THE SAME SECOND AND READ IT BYTE-IDENTICAL —
> with a rail offering them "In your rooms 98".**

*Every figure on both market pages comes through `lib/market.ts`'s nine lenses, and* **a lens took no
viewer.** *"Matched to you 40" was matched to Ines. `visibleBricks()` admitted the society jobs Ines
can see.*

⛔ **THE PAGE WAS RIGHT AND THE LIBRARY UNDER IT WAS WRONG, AND NOTHING THAT READS A PAGE WOULD EVER
SAY SO.** ⚑ *`visibleBricks`, `lensRows` and `lensCount` now REQUIRE `who` — which is what found the
other three call sites, two of which still pass the protagonist and now say in writing which row owns
them.*

⛑ **AND THE REQUIRED ARGUMENT CAUGHT ITSELF.** *`scripts/seed.mjs` called `lensRows(l.id)` and would
have gone on calling it — `undefined` is a member in no rooms, so eight chapters of the lock quietly
moved.* **`npm run seed` reported it on the first run after the change, which is the one job that gate
has.** *The same thing happened again on `outside.ts`, and the census now names `M.seed.ME` as its
subject in both places.*

---

## ⛔ ③ THE READ LEAK, AND WHY NOTHING HAD SEEN IT

**`K3`'s row named it and it was real:**

    .filter((t) => t.members.includes(you) || t.kind === "society")

> # ⛔ **THE SECOND HALF IS NOT A FILTER. IT IS A HOLE.**
> *Any member could read every society room's whole history by opening their Inbox.*

**`G4` guarded the WRITE path with a `where exists` against `room_members` and left the READ path a
predicate over a list.** *And `npm run room` — the gate written for exactly this — only ever drove a
**two-person direct room**, so it passed.*

⚑ **A ROOM IS A MEMBERSHIP, NOT A KIND**, which is what the lens's own door already said: *"Scoped to
a society you belong to. Nobody outside it can see these."*

⛑ **AND THE SAME FAULT ONE LIST DOWN, FOUND BY DRIVING RATHER THAN BY READING:** *every row in
`REQUESTS` carries `to: ME` and the Inbox read every open one.* **"7 waiting on you", all seven
addressed to somebody else, and the headline dated the oldest of them.**

⛑ **AND A THIRD, WHICH NOBODY HAD CLASSED AS A LEAK AT ALL:** *`lib/outside.ts` is one member's
connected mailbox — four strangers' emails with the bodies written out, a daily brief reading them,
a contacts list built from her confirmed lines — and it had* **no owner argument of any kind.**
**Offered to every member as "Outside 4".**

---

## ⛔ ④ THE STALE REFUSAL, THREE TIMES, AND IT IS `ROUND-15`'s ELEVENTH

> *"A stale CLAIM is found by driving. **A stale REFUSAL is found by nothing, because everything about
> it reads as rigour.**"*

**This round found three, and all three were created by this round's own work:**

| where | what it said | why it was false |
|---|---|---|
| `/make` | *"The figures below belong to the member this record was written around"* | said over **"Running 0 of 1 blocks"**, which is the reader's own allowance |
| `/inbox` | the same sentence | said over the reader's own consent rows, rooms and requests |
| `/seo?preview=1` | *"These are a worked example, not your figures"* | said over **"9 jobs drafted and waiting on you"** — the caveat in a bar, the claim in every figure under it |

⛔ **A CAVEAT IN A BANNER DOES NOT SURVIVE CONTACT WITH A LABEL UNDER IT. A reader scanning figures
reads the label.** *`Generated` gained `yours`, which names the half that is theirs; `geoSubject()`
makes every GEO label name its subject. **And when all three callers passed `yours`, the default
branch was deleted rather than left standing as an unreachable else** — the `K1` comment had said in
advance that this would be the moment.*

⛑ **AND ONE THAT WAS NEVER A REFUSAL, JUST WRONG:** *`Generated`'s `does` prop served* **"Yours appear
here the moment you somebody writes to you."** *to every member who opened the Inbox, for four
rounds.*

---

## ⛔ ⑤ THE GATE FOUND A FAULT IN ITSELF, AND ONLY THE FAIL-FIRST COULD HAVE

**`npm run mine --selftest` points one browser at the other's session: every difference the gate
claims must collapse.** *36 of 37 routes went identical.* **`/clerk` did not — *"Depth is 128"*
against *"Depth is 1"*.**

⛔ **IT IS NOT A LEAK. IT IS `ClerkDraft`'s `Typewriter` MID-PLAY, read at two different characters.**

> # ⛔ **A GATE THAT COMPARES TWO READINGS OF A SURFACE THAT IS STILL DRAWING IS COMPARING NOISE — AND A FIXED `waitForTimeout` WOULD HAVE MADE EVERY ASSERTION IN THE FILE FLAKY IN EXACTLY THAT WAY, SILENTLY.**
> *For a privacy gate, that is the worst possible failure mode: an animation frame looks exactly like
> a leak, and a leak looks exactly like an animation frame.*

**The true run had been green three times before the selftest was run.** *Two browsers doing the same
thing at the same moment usually land on the same character.* ⚑ **`settle` now waits for `main`'s text
to stop changing — two identical samples 320ms apart — and this is `ROUND-18`'s rule doing its job:
the thing to do when a gate will not fail is INJURE IT.**

---

## ⛔ ⑥ WHAT `K4`'s ROW ASKED FOR, AND WHY IT IS REFUTED IN WRITING

**The row: *"the ratchet reads ONLY its three declared exemptions — the file that declares the
constant, the session fallback, and the ratchet itself."***

⛔ **FOUR FILES DO NOT READ THE PROTAGONIST THE WAY A SURFACE DOES — THEY GENERATE THE RECORD AROUND
HER**, which is `seed.ts`'s class and `seed.ts`'s own stated reason for being exempt since the gate
was written:

| file | what it generates |
|---|---|
| `lib/content.ts` | every room as `parties = [ME, other]`, every request as `to: ME`, every read state keyed to her |
| `lib/attach.ts` | her four attachments, so the OWNER's own control is reachable at all |
| `lib/outside.ts` | one member's connected mailbox, and `connected()` says whose |
| `components/Generated.tsx` | exists to SAY the record is hers, by name, and renders nothing when the reader IS her |

**Round 21 `D4` ruled the boundary and it has not moved: *"generating a second life for a second
member is not a session change."*** *Emptying those four is emptying the record, which is a round of
its own.*

⚑ **SO THE GATE DECLARES A FOURTH CLASS — GENERATORS — EACH NAMING WHAT IT GENERATES, and stopped
being a ratchet at all: it now classes every file as a READER or a declared exemption, and ONE reader
is a failure.** *A new surface reading the constant fails the build on the commit that writes it.*
⛔ **And the selftest changed shape with it:** *lowering a ceiling by one tested arithmetic; the injury
now WRITES a file into `src/` that reads the constant, re-runs the gate's own walk — not a second copy
of the predicate — asserts the file is named, and deletes it in a `finally`.*

---

## ⛔ ⑦ EVERYTHING FOUND, IN ONE PLACE

*None of it by grepping. All of it by driving two accounts that did not exist an hour earlier.*

- `/market/open` read **byte-identical** to two different members · rail: *"In your rooms 98"*
- the Inbox let any member read **every society room's whole history**
- *"7 waiting on you"* — all seven addressed to somebody else
- an **Outside mailbox** with four strangers' emails, offered to every member as theirs
- `/evidence/[market]` had **no viewer and no gate at all**: *"Named you 145"*
- `/seo?preview=1`: *"9 jobs drafted and waiting on you"*, under its own contradicting banner
- a **call** between two other people readable by anybody — the refusal was written and tested the
  wrong person
- the **tab title** read *"My Record"* on HER record, in every member's browser
- the **rail** drew HER credit meter, bottom left, on every screen
- `BrickWall` asked `canView` on her behalf — **sixty cards showing every member exactly what SHE may
  read**, a leak and a refusal in the same line
- `answerFor`'s *"where your network is thin"* counted her confirmed fields and called them yours
- the Race tinted **her** row in a field of thirty, on four boards, with a standing dial
- the Network's **export subgraph** handed a member her relationships as a file
- *"Yours appear here the moment you somebody writes to you."*
- and `SavedViews` opened with **two conditions nobody set** — two literals in the file, shown to
  everybody, described as theirs

---

## ⛔ ⑧ WHAT THE NEXT ROUND INHERITS

1. ⛔ **`npm run me` is no longer a ratchet and cannot be loosened by being green.** *One reader
   fails. A new surface either reads `youAre()` or declares itself a generator with a reason.*
2. ⛔ **`npm run mine` is link 39 of `npm run walk`** — 17 assertions, 37 routes, two members joined
   through the front door, driven to fail. **It is the gate that stops the next round undoing this
   one.**
3. ⚑ **The probe it uses is the product's own idiolect** — a figure under a "your" label must be zero
   for a member who has done nothing. *Seven exceptions, each declared with its reason.* **If the
   product ever stops writing in the second person, the probe goes blind and the exception list will
   not save it.**
4. ⛑ **THE RECORD IS STILL GENERATED AROUND ONE MEMBER, AND THAT IS NOW THE ONLY THING LEFT.** *Four
   declared generators; §⑥ is the argument. A fresh member sees a correct, honest, empty product —
   and everything with anything in it is still hers.* **The round that changes that is the round that
   stops generating.**
5. ⚑ **`npm run room` is still outside the walk** (`ROUND-25`), and its debt in `FOUND-NOT-FIXED.md`
   is unchanged: no member who can sign in is in any room, because `jobs` has no `block` column.
   **`mine` now covers the read side of that rule from the other end.**
