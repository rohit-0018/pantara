# ROUND TWENTY-TWO — THE DOOR: A STRANGER BECOMES A MEMBER, AND WHAT THEY TYPED IS THEIR PROFILE

⚠ **DRAFT — NOT LIVE.** *It becomes `READY` only when its cold read returns clean. `BRIEF-21` must land first: this round has no member to create until there is a members table and a session.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**
> ⚑ **IF YOU COMPACT:** the `SessionStart` hook re-prints this brief and the tree state on every start, resume AND compaction. Read what it prints, then `git log --oneline -8`. **Never work from a summary.**

> **THE LIFT SENTENCE.** *Your onboarding asks eight questions, and not one of the answers reaches any
> of the forty fields on a member's profile — they go into one browser key that exactly one file
> writes and no file reads, and the last button is an ordinary link to the Market. This round makes
> the eight answers into a person.*

**HIS WORDS, VERBATIM:**
> *"I want the onboarding to work properly, I want the right questions being asked i want that to be
> moved to the profile and then for someone to be able to have an account."*

---

## ⓪ THE FIVE THINGS DRIVEN BEFORE THIS WAS WRITTEN

| | driven |
|---|---|
| **questions onboarding asks** | **8.** *The screen says "six answers" — step 4 asks three and gates them as one* |
| **leaf fields on `Member` / `Consent` / `PersonalCard` they could fill** | **40** |
| ⛔ **how many of the 8 reach any of the 40** | ⛔ **0** |
| **where they go instead** | one browser key, `Onboard.tsx:91`. ⚑ **1 file writes it · 0 files read it** |
| **what the final control does** | `Onboard.tsx:345` — **a plain `href="/market"` link.** No account is created and nothing typed is kept |

> ⛔ **AND IT IS ALREADY LYING ON SCREEN.** `src/lib/match.ts:39` tells a member **"You declared
> {domain} at onboarding"** — about a field **onboarding cannot write.** *A sentence the product says
> with confidence about an act that has never once happened.*

**AND THE GAP RUNS BOTH WAYS, WHICH IS THE HALF THAT ANSWERS *"the right questions being asked"*:**
**six of the nine consent settings are NEVER ASKED and all nine are READ** · **the whole
`PersonalCard` — nine fields — is never asked and has no editor anywhere** · and
`TwoCards.tsx:38` writes a **third, incompatible** store for the two profile cards.

---

## ⛔ THE SOURCES — NOTHING IN THIS ROUND IS DESIGNED COLD

**His standing instruction, 2026-09-22, and his own note that he has given it many times:**
> *"for all new features and animations as we have done prior **only reffero design and motion.dev
> plus** and use those resources i have iterated this many time."*

⚑ **IT IS A GATE: `node ~/pantara-promptdesk/check-sources.mjs` fails any open brief that designs
without naming its sources, and the queue refuses to promote one that fails.**

| for | use | and specifically |
|---|---|---|
| **anything DRAWN** | ⛔ **refero** — the `refero-design` skill and its MCP | **all three layers.** *`styles` is direction and does NOT cover dashboards; `screens` is the concrete pattern; `flows` is the journey.* ⚑ **This round IS a flow — a stranger moving through eight questions into a product. `flows` is the layer it lives in, and the one this build has used least.** |
| **anything that MOVES** | ⛔ **motion.dev and Motion+** — the `motion` skill; `motion` and `motion-plus` are already dependencies | **search the codex before writing a line.** A funnel's motion is progress and arrival, and both are earned events |

**LAW 5:** the reference base is assembled **first** and the session's ledger shows it. **A design act
with no reference base is INCOMPLETE.** *Where our answer beats the reference, keep ours and say why —
the rule is that there IS a reference, studied, before the drawing starts.*

---

## ① THE ROWS

- [x] **E1 · A STRANGER BECOMES A MEMBER, AND THE ROW IS THEIRS**

  ✅ **CLOSED. A person who does not exist, carrying no cookie, walks the funnel and comes out a
  member — and can close the browser, come back, and sign in as themselves.** *`npm run walk` is
  **twenty** links; `join` is the twentieth.*

  ✅ **THE ROW'S CHECKER, EVERY CLAUSE, AND THE COOKIELESS HALF IS NOT A DETAIL:**
  *the funnel is reachable with no session · **a taken handle is refused AS IT IS TYPED and step one
  will not advance** · a free one is said to be free, in the field · the last control is an act and it
  lands on the member's own record · the handle then reads as taken, asked through the product · and
  a second browser signs in as the same member.*
  ⛔ **Driven to fail first with `ines`, which is exactly the row's own instruction.**

  ⛔ **THE DEPENDENCY THE ROW TOLD ME TO CHECK RATHER THAN ASSUME WAS THERE — AND IT WAS ONE ROUTE
  SHORT, IN THE WORST AVAILABLE WAY.** *`D4`'s public set names the front door, the funnel, the
  sign-in act and the handle check. **The act that turns a visitor into a member was a plain link when
  that list was written, so there was nothing to name.*** **DRIVEN: a cookieless `POST /api/join` was
  REDIRECTED to `/welcome`, which returns 200 — so `fetch` reported `ok`, the funnel believed it had
  made a member, and it navigated to a record that did not exist.**
  ⚑ **TWO REPAIRS, BECAUSE EITHER ALONE LEAVES THE CLASS OPEN:** *the act joins the one list* — which
  is adding a member to the set, not assembling a second one — **and the caller stops trusting `ok`:
  the proof is that the answer NAMES the member it made.** *A redirect is not a refusal and a 200 is
  not a yes.*

  ⛔ **AND `/api/handle` WAS IN THAT LIST SINCE `D4` AND DID NOT EXIST.** *A public set naming a route
  nobody wrote is the same defect as a law naming a check nobody wrote: it stops anybody looking.*
  **It exists now, it asks BOTH records — the identity table and the generated `MEMBER_BY_HANDLE` —
  and when it cannot reach the record it says so rather than reporting free.**

  ✅ **THE HANDLE RULE IS ONE FILE WITH TWO READERS — `lib/handles.ts`.** *The same shape as
  `D6`'s `lib/mentions.ts`: the field may not say yes to something the writer will refuse.* **And
  every refusal says what would make it pass**, which the reference this row is built from does not:
  *refero screen `4c8c0436` says only "Username has already been taken".*

  ⚑ **THE SOURCES — `notes/door-sources.md`, assembled before a line.** *refero flow `799`
  (Dribbble, 18 steps) is the layer this round lives in: **step 5** puts the username refusal inside
  the form, **steps 11–14** are intent questions that change what the product shows you, and **step
  17** ends the funnel on the member's own profile in a limited state. **We deviate on one thing and
  say why: Dribbble creates the account first and asks afterwards; ours asks first, because three of
  the answers already decide which rooms the member clears and `Onboard.tsx` computes that live.***
  *Motion: the codex has no pattern for a form verdict — searched twice — so the verdict swaps with
  `motion://examples/react/animate-presence-modes` (MotionScore **S**, `mode="wait"`), which is the
  grammar `WireClock` already uses for a word that replaces another.*

  ⛔ **AND ONE THING THE ROW DID NOT ORDER AND THE FUNNEL COULD NOT DO WITHOUT: `/enter` LISTED THE
  GENERATED RECORD.** *`open(handle)` has read the table since `D4`; the LIST was the half still
  reading the fixture — so a member created at the door could not come back through it, and the row's
  own last clause was unreachable.* **The door reads the table now, falls back to the record, and
  names a member who has nothing but a handle as exactly that.**
  ⚑ **AND `npm run job` CAUGHT WHAT THAT MOVED:** *ordering by label alphabetically pushed the
  protagonist — the one member whose record this generated product can show you, and this door's
  primary action — **off the first screen at 390**.* **The gate found a primary action that had
  quietly moved below the fold on a surface changed for an unrelated reason.**

  ⚑ **WHAT THIS ROW DELIBERATELY DOES NOT DO.** *`D1`'s `members` table is id and label — identity and
  not one attribute — so the eight answers are still in the browser key and **`E2` moves them.*** **The
  key is not cleared: a write path that deletes the only copy of something it has not stored yet is
  the one unrecoverable mistake available here.** ⛔ **And `components/Arrived.tsx` is the branch that
  keeps `E2`'s named fault — *"a member created by `E1` 404s on their own profile"* — from being true
  in the meantime.** *It is not the resolver. It is the one page that says: you exist, the handle is
  yours, and nobody has ticked anything of yours yet.*

  **THE END.** A person who has never been here answers the questions, and at the end a member row
  exists that is them. They can close the browser, come back, sign in, and still be that person.

  **WHAT EXISTS AND MUST NOT BE REBUILT.** `/onboarding` is **80 lines**, `force-dynamic`, linked from
  the front door in **four places**, and `Onboard.tsx` already asks the questions and already computes
  which rooms the answers clear — **on the client, from live answers, because three of the five
  admission clauses ARE the answers.** *That computation is correct and is not touched.*

  **WHAT IS MISSING IS THE LAST ACT.** The final control is a link. It becomes the act that creates
  the member, on the identity and session machinery `BRIEF-21` builds.

  ⛔ **AND THE HANDLE IS THE FIRST IRREVERSIBLE THING A STRANGER CHOOSES.** It is a unique label on an
  id, it appears in 86 files' worth of lookups, and **it must be checked for collision AT THE MOMENT
  OF TYPING, not on submit** — *a funnel that takes eight answers and then refuses the first one is
  the worst failure this surface can have.*

  ⛔ **AND THIS ROW DEPENDS ON A REPAIR MADE IN ROUND 21, NAMED HERE SO THE DEPENDENCY IS NOT
  ASSUMED.** `BRIEF-21`'s `D4` originally ruled *every* route session-gated with **"no exceptions"** —
  which would have closed this funnel to the only person it is for. **It now carries a public set: the
  front door, the join funnel, the sign-in act and the handle check.** ⚑ **If that set is not in the
  tree when this row starts, this row cannot start** — *say so and tick nothing rather than adding an
  exemption here, because a public set assembled in two places is how one becomes an accident.*

  **THE CHECKER.** Run the funnel end to end in a browser as a person who does not exist **and who
  carries no cookie**; assert a member row appears; close the context, reopen, sign in, assert it is
  the same member. **Driven to fail first** by submitting a handle that is already taken.

- [x] **E2 · THE EIGHT ANSWERS ARE THE PROFILE — ONE STORE, NOT THREE**

  ✅ **CLOSED. What a member says at the door is what their record says, and a second member reads the
  same answers.** *`npm run walk` is **twenty-two** links — `answers` and `profile` join it.*

  ✅ **THE ROW'S FIRST ACT, DONE FIRST: THE MAP IS A GATE.** *`npm run answers` reads the fields out of
  `types.ts` and the answers out of `Onboard.tsx`, and checks the correspondence from three sides —
  every mapped answer names a real field, no field is claimed twice, and **the map and the funnel
  agree in both directions**.* ⛔ **Seven of the eight name a field that exists. The eighth — *your
  first screen* — names `PersonalCard.firstScreen`, and that field does not exist.** *Routed to `E3`,
  which is the row that decides whether a question nobody can store is asked at all.*

  > # ⛔ **THE RESOLVER, AND THE DECISION THAT MADE THE ROW POSSIBLE AT ALL.**
  > **DRIVEN: `MEMBER_BY_HANDLE` is read at 205 call sites across 70 files — not the 65 the brief
  > priced — and every one of them is SYNCHRONOUS.** *`standingOf`, `mutuals`, `lensFeed` and forty
  > others are pure functions called from inside render; they cannot become awaits without rewriting
  > the functions that hold them.*
  > ⛔ **SO THE DATABASE TOPS UP THE RECORD'S OWN MAP INSTEAD OF REPLACING IT.** `hydrate()` writes
  > what the members table holds into the very object those 205 sites already read. **A member who
  > joined at the door resolves everywhere and not one of the 70 files is edited.**
  > ⚑ **AND IT NEVER TOUCHES THE FIXTURE'S HASH** — `npm run seed` imports `seed.ts` under plain Node
  > with no database, so the record it digests is the generated one. *A hydrate that moved the seed
  > lock would be the re-roll landmine wearing a feature's clothes.*

  > ⛔ **THREE FAULTS THE GATES CAUGHT, AND EACH IS A DIFFERENT KIND.**
  > - ⛔ **A TRANSLATION APPLIED TWICE. `toConsent()` turns what a member SAW into what the record
  >   STORES — and `fromRow` ran it over the stored value a second time**, so the labels matched
  >   nothing and every member came back `private/private/nobody`. *`profile` found it in one line:
  >   "the three visibility answers read 0 times, not 3."*
  > - ⛔ **RESOLVABLE IS NOT THE SAME AS IN THE POPULATION. The first version pushed the new member
  >   into `MEMBERS` as well** — and `npm run job` failed on `/record/bea/followers`: **declared 53,
  >   rendered 57.** *The social graph is DERIVED over `MEMBERS`, so five members who joined at a door
  >   became five followers of somebody they have never heard of.* ⚑ **Their own consent already said
  >   so: `shownInNetwork` defaults to false, because in this record silence is refusal.**
  > - ⛔ **A ROUTE HANDLER AND A PAGE ARE TWO BUNDLES AND TWO COPIES OF A MODULE.** *`/api/join` marked
  >   its own cache invalid and `/record/[handle]` read its own, so the arrival came back a **404 for
  >   the member it had just made**.* **The cache and the joined set live on `globalThis`** — which is
  >   `db/pg.ts`'s own lesson one floor down, written in its comments since round 21.

  ⛔ **AND `db-check`'s OWN CLAIM WENT STALE THE DAY `E1` LANDED.** *It asserted that every identity
  row names something in the generated record — correct in round 21, when nothing else could exist.*
  **A row the record never had is an orphan only if nobody created it, and a member who walked in
  carries the instant they did.** ⚑ *Round seventeen's rule, pointed at my own gate: a gate's claim is
  a claim about the product, and it goes stale like any other.*

  ✅ **AND THE LIE IS GONE. `match.ts:39` told members "You declared {domain} at onboarding" about a
  field onboarding could not write.** *It can now — and it is **still** not true of the 65 members the
  platform invented, who never saw a door.* **So the claim names the act only for somebody who
  performed it, and names the record for everybody else.**

  ✅ **THE BROWSER KEY STOPS BEING THE TRUTH, WHICH IS THIS ROW'S OWN SENTENCE.** *`E1` left it
  deliberately — it was the only copy of the answers. **They are rows now**, so the key is cleared on
  a successful join: a second store can only disagree.*
  ⚑ **THE OTHER TWO STORES ARE NAMED AND NOT TOUCHED:** *`TwoCards.tsx:38`'s cards store and the
  picture store hold things the door never asks — the personal card and the avatar.* **`E3` decides
  whether those questions are asked and `E4` is where a member changes them.** *Half-moving a store
  whose questions do not exist yet is how a third one gets created.*

  **THE END.** Everything a member said at the door is on their profile, is editable there, and is
  read from one place. **The browser key, the cards store and the picture store stop being the truth.**

  > # ⛔ **AND THE FIRST CLAUSE OF THIS ROW IS NOT THE MAPPING — IT IS THAT A NEW MEMBER EXISTS AT ALL.**
  > **DRIVEN: `src/app/record/[handle]/page.tsx:52` is `const m = MEMBER_BY_HANDLE[handle]; if (!m)
  > notFound();`** — and `MEMBER_BY_HANDLE` is built **at module load, from the generated record**, and
  > is reached by **65 files.** `BRIEF-21`'s `D1` creates a members table of **id and label only** and
  > says in its own words that **not one of the importing files is touched.**
  >
  > ⛔ **SO A MEMBER CREATED BY `E1` 404s ON THEIR OWN PROFILE, AND `E2`, `E4` AND `E5` ALL TERMINATE IN
  > `notFound()`.** ⚑ **And my own diagnosis in the sentence above was wrong: the three browser stores
  > are not what makes a real member invisible. The GENERATED RECORD is.**
  >
  > **SO THIS ROW OPENS WITH ONE RESOLVER — *the member known by this handle* — answered from the
  > database and falling back to the generated record while the seeded members are still there** (his
  > ruling: they stay for now). **The 65 call sites route through it.** *That is the largest single
  > piece of work in this round, it was inherited from round 21 unnamed, and naming it is the
  > difference between a round that can close and one that cannot.*

  **THE MAP, AND EVERY ANSWER LANDS SOMEWHERE OR THE ROW IS NOT DONE.** Eight answers — the handle,
  person-or-organisation, the fields they work in, the capital band, the three visibility choices, and
  the first screen — **each maps to a named column on `Member`, `Consent` or `PersonalCard`.**
  ⚑ **The row's first act is to write that mapping down and check it covers all eight**, because
  *"moved to the profile" is a claim about a correspondence, not about a feature.*

  ⛔ **AND THE LIE GOES.** `match.ts:39` says **"You declared {domain} at onboarding."** After this row
  it is true. **Until it is, no surface may say a member declared something they were never asked.**

  **THE CHECKER.** Answer the eight at the door; open the profile; assert all eight are there and
  editable. **Then the reverse drive, which is the one that catches a half-built map:** change each on
  the profile and assert the door's own view of that member changes with it.

- [x] **E3 · THE QUESTIONS THAT ARE NOT ASKED ARE ASKED, OR THEIR ABSENCE IS A DECISION**

  ✅ **CLOSED. `npm run asked` is a gate over the TYPE, and it is green: every field of `Member`,
  `Consent` and `PersonalCard` that the product reads is ruled.** *`npm run walk` is **twenty-three**
  links.*

  ⛔ **THE RULING, WHICH IS THIS ROW'S DELIVERABLE — `src/lib/asked.ts`, 34 fields:**
  **7 asked at the door · 16 asked IN THE PRODUCT at the moment they first matter · 3 defaulted and
  stated on the profile · 8 the platform's own.**
  ⚑ **AND IT IS NOT A LONGER FUNNEL, WHICH THE ROW FORBADE: a stranger will not answer seventeen
  questions at a door.**

  > # ⛔ **"LATER IN SETTINGS" IS NOT A MOMENT, AND THAT IS THE WHOLE OF THE SECOND CLASS.**
  > *It is a place a member has to think of going — which is how a permission ends up decided by
  > whoever wrote the default.* **Every `in-product` row names the event instead:** *`mayIntroduce`
  > the first time a member asks to introduce you · `mayTagIntoWork` the first time somebody names you
  > beside a job — **which round 21's composer already refuses by name and already says what would
  > clear it** · `mayNameOnVenture` the first time a venture wall would carry your name.*

  ⛔ **AND THE GATE FORCED A FOURTH CLASS I HAD NOT WRITTEN: `platform`.** *It found 15 more fields
  the product reads — `tier` 22 times, `removed` 27, `name` **448** — and some of them are not
  answers at all.* **A tier, a verification, a restriction and a removal are things the platform does
  TO a member, and offering them as a question would be the lie.** ⚑ *They are ruled anyway, with
  what decides each: a field read 27 times and explained nowhere is the same defect one class over.*

  ✅ **THE DEFAULTS ARE ON THE PROFILE, WHICH IS THE ROW'S OWN CONDITION.** *"Silence is refusal in
  this record; a default nobody was shown is silence pretending to be an answer."* **Every defaulted
  field is drawn on the member's own record with the answer it holds — and every one of them is the
  REFUSING answer.** *`shownInNetwork`: No, until you say otherwise. Nationality and age: not asked
  and not held, because the record has no use for them a member has agreed to.*

  > ⚑ **AND A LESSON FROM MY OWN SELFTEST, WHICH PASSED WHEN IT SHOULD HAVE FAILED.** *The first
  > version injured the gate with `Member.removed` — "a field the product reads and the ruling does
  > not name". **It had been unruled when I wrote the selftest and RULED by the time it ran, because
  > the gate's own findings made me rule it.*** **A selftest aimed at a fault the gate has since fixed
  > proves nothing** — round seventeen's rule arriving inside a selftest. *It removes a ruling now and
  > asserts the gate names the field, which is the fault itself rather than an instance of it.*

  **THE END.** No field the product READS is a field the member was never given a chance to SET.

  **THE DEFECT, DRIVEN.** **Six of nine `Consent` fields are never asked and all nine are read** —
  so six of the rules governing who may contact you, introduce you, name you on a venture or list you
  as a reference are **decided for you by a generator.** The whole `PersonalCard` — hobbies,
  interests, causes, nationality, age, industry, and the bars — **is never asked and has no editor.**

  ⛔ **THIS IS HIS *"the right questions being asked"* AND IT IS NOT A LONGER FUNNEL.** *A stranger
  will not answer seventeen questions at a door.* **The ruling this row must make and write down: which
  answers are required to become a member, which are asked later in the product at the moment they
  first matter, and which are simply defaulted — with the default stated on the profile so it is
  visible rather than silent.** ⚑ **Silence is refusal in this record; a default nobody was shown is
  silence pretending to be an answer.**

  **THE CHECKER.** Every field the product reads is either asked at the door, asked in-product with
  its moment named, or carries a stated default visible on the profile. **A gate over the type, not a
  reading of the screen** — driven to fail by adding a read of a field nobody sets.

- [x] **E4 · A PROFILE IS A PLACE YOU CHANGE, AND EVERY CHANGE IS A ROW**

  ✅ **CLOSED. A member edits their own profile, it saves, it survives a reload — and nobody can write
  to anybody else's.** *`npm run walk` is **twenty-four** links; `edit` is the twenty-fourth.*

  > # ⛔ **THE AUTHORISATION IS THE ROW, AND THE SUBJECT IS NEVER SENT.**
  > **`/api/profile` HAS NO `handle` PARAMETER TO FORGE.** *The brief: "an edit that accepts *whose
  > profile* as a parameter is an impersonation hole with a friendly signature."* **The `where` clause
  > is `id = <the session's member>`, so a request naming somebody else does not fail a check — it
  > updates nobody**, which is the database refusing it rather than the application deciding to.
  > ✅ **DRIVEN ON EVERY RUN, NOT BEHIND A FLAG: a signed-in member sends `{ field, value, handle,
  > member, subject }` naming another member three ways.** *It lands on their own row and nowhere
  > else.*

  ✅ **AND WHAT A PROFILE MAY NOT BECOME IS ENFORCED BY THE SHAPE OF THE WRITE.** *`E3`'s `platform`
  class — `identityVerified`, `entityVerified`, `credentials`, `tier`, `restricted`, `removed` — is
  not in `WRITABLE`, so no branch can reach it.* **A member's own words never wear the clothes of a
  row somebody else ticked, and `prior` stays where `Prior.tsx` draws it unlike a confirmed row.**

  ⛔ **THE DESIGN: THE ANSWER SHEET IS THE EDITOR.** *Every reference in the set — Netflix, HBO Max,
  Kickstarter, Medium — sends a member to a separate `/settings/profile`.* **A settings screen is a
  second place the same facts live and it can disagree with the first.** *Pantara's record already
  draws every answer as a labelled row (refero `c64d43f5`, Rox), so the row becomes the control.*
  ⚑ **And each row saves ON ITS OWN and names the column it wrote — `Written · members.bio`** — which
  is Fingerprint's per-section save (`911db660`) taken one step further, and this product's own
  grammar for an act since round three.

  > ⛔ **THE FAULT THE GATE FOUND, AND IT IS A ONE-WORD CLASS: A COLUMN THE RESOLVER DOES NOT SELECT
  > IS A COLUMN THE PRODUCT DOES NOT HAVE.** *`0007` added `location` and `jurisdiction`; the write
  > path stored them and answered 200; **and `lib/db/members.ts` still built the member with
  > `location: ""` because its `select` and its row type predated the migration.*** **The edit was
  > accepted and never read back** — and the gate reported it in the words a person would use: *"the
  > edit is gone after a reload."*

  > ⚑ **AND THE GATE ITSELF WAS DAMAGING THE RECORD, WHICH IS THE ROUND'S SMALLEST LESSON.** *The
  > cross-write drive signed in as `ines` — and the forged write correctly lands on the FORGER's own
  > row, so **every run wrote "FORGED" into the protagonist's bio**.* **A gate that proves a guard by
  > damaging the founder's own record has not proved it cheaply enough.** *It makes its own forger
  > now, and `ines`'s row was cleared back to null so the generated bio stands again.*

  ⚑ **AND THE SCREENSHOT FOUND WHAT NO GATE DID: at 390 the label column was 200px of a 350px
  column** — every input truncated mid-word and the twelve field chips stacked one per line down a
  130px gutter. **`.prow` stacks below 560.** *Rule 2, doing exactly what it is there for.*

  **THE END.** A member edits their own profile and it saves — and nobody can edit anybody else's.

  **WHAT IS THERE TODAY.** `TwoCards.tsx`, `Picture.tsx` and `Frames.tsx` all write to the browser:
  the two cards, the picture as a data URL, the equipped frame. ⚑ **Every one is invisible to everyone
  including a second device of the same member.**

  ⛔ **AND THE AUTHORISATION IS THE ROW, NOT A DETAIL.** Every write names its subject and **the
  subject is the session's member, never an argument** — *an edit that accepts "whose profile" as a
  parameter is an impersonation hole with a friendly signature.*

  **AND WHAT A PROFILE MAY NOT BECOME.** The record separates what a member CLAIMS from what the
  platform CONFIRMED — `prior` is the member's own history and `components/Prior.tsx` is forbidden
  from drawing it the way a confirmed row is drawn. **Editing must not let a member's own words wear
  the clothes of a verified fact.**

  **THE CHECKER.** Edit as member A, reload, assert it persisted. Attempt the same write against
  member B's profile and assert the **database** refuses it. **Driven to fail first** by removing the
  subject clause and watching the cross-write succeed.

- [x] **E5 · WHAT IS STILL LOCKED SAYS WHAT WOULD UNLOCK IT**

  ✅ **CLOSED. `npm run empty` makes a member minutes old with no rows at all and walks every place on
  the rail — read off the rail itself, never typed — and all six pass.** *`npm run walk` is
  **twenty-five** links.*

  > # ⛔ **THE CHECKER FOUND THE OPPOSITE OF WHAT IT WAS LOOKING FOR, AND THAT IS THE ROW.**
  > *It was written to catch "a blank, a zero pretending to be a measurement, or a figure computed
  > from nothing".* **Nothing was blank and almost nothing was zero. `/work` showed a brand-new member
  > **46 non-zero figures**, `/` showed 42, `/inbox` 6** — *every one of them the protagonist's,
  > because the record is generated around one member and those pages read it.*
  > ⛔ **THAT IS WORSE THAN A ZERO: a zero says nothing has happened, and this says something has
  > happened TO YOU that happened to somebody else.**

  ✅ **WHAT THE ROUND CAN DO ABOUT IT IS WHAT `D4` DID ON `/enter`: SAY IT ON THE SCREEN.**
  *`components/Generated.tsx` — "**This is Ines Okonkwo-Barreto's work, not yours.** You joined
  minutes ago and have no rows yet… **Yours appear here the moment you take a job**", with the control
  that does it beside the sentence.* ⛔ **The second half is what makes it `E5`'s and not a
  disclaimer** — *`HouseGate` is the same idea one tier over: "a paywall that will not say how much is
  behind it is asking to be trusted on exactly the point it is being paid for."*
  ⚑ **It is mounted on the four surfaces that read the protagonist — `/`, `/work`, `/inbox`, `/make`
  — and the gate's population is DERIVED from where it is mounted**, so a page that starts reading
  those rows joins the check by mounting the component rather than by somebody remembering.

  ⛔ **AND THE BOUNDARY IS `D4`'s, UNMOVED: generating a second life for a second member is not a
  session change.** *It is round 23 and beyond. What this round owed was that a member is never
  quietly shown somebody else's life as their own, and that is delivered.*

  > ⚑ **THE SELFTEST HAD TO BE REWRITTEN FOR THE SAME REASON THE ROW EXISTS.** *The first one required
  > a member with no rows to have no non-zero figure anywhere and expected that to be impossible — and
  > it **passed**, because every surface has one.* **The finding a row is built on cannot also be its
  > injury.** *It holds a public surface to a disclosure it does not carry instead, and `/market` —
  > 104 figures, generated around nobody — is named in one line.*

  **THE END.** A brand-new member with an empty record can see where they stand: what they have given,
  what it opened, and the one next step that opens the most.

  **WHY IT IS IN THIS ROUND AND NOT THE KYC ROUND.** ⛔ **The first member through this door has no
  history, and this product is built to display one.** A record page, a standing figure, a market
  ranked by delivery — every one of them assumes rows that a new member does not have. *This row is
  where the product meets a person it knows nothing about, and it is the only round in the plan where
  that case is the SUBJECT rather than an edge.*

  ⚑ **THE PRIMITIVE EXISTS: `components/HouseGate.tsx` already shows what is behind a gate, COUNTED
  FROM THE RECORD** — *"a paywall that will not say how much is behind it is asking to be trusted on
  exactly the point it is being paid for."* **Use it. Do not write a second way of saying the same
  thing.** The KYC tiers land in their own round; this row builds the honest empty state they will sit
  in.

  **THE CHECKER.** Sign in as a member created minutes ago with no rows at all and walk every place in
  the rail. **No surface renders a blank, a zero pretending to be a measurement, or a figure computed
  from nothing.** Each either shows the member's real state or says plainly that there is nothing yet
  and what would put something there.

---

## ② WHAT THIS ROUND DOES NOT DO

**No KYC tier, no verification vendor, no money.** *Those are their own rounds.* **It does not touch
the seeded members** — ⛔ **his ruling, 2026-09-22: the simulated accounts stay visible for now and
removing them is a later, unhurried act.** It does not move the other 57 entity types into the
database, and **it does not deploy: the credential path is real in this round, and the founder still
deploys.**

## ③ THE DISSENT

**One, and it is about `E3`.** It asks the builder to make a product ruling — which questions are at
the door, which are in-product, which are defaulted — and that is close to the line where a brief
should be carrying a founder's answer instead. **I am leaving it with the builder deliberately,
because the ruling is only makeable with the funnel in front of you and the alternatives rendered.**
⚑ **But it is marked: if the two rendered alternatives disagree on something that changes what a
stranger is asked, that goes to him rather than being resolved on the bench.**

---

## § AUDIT

<!-- nothing appended yet — this brief is not live -->
