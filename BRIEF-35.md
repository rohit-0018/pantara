# BRIEF-35 · DATA PROTECTION — WHAT IS HELD, AND HOW IT LEAVES

> **LIFT:** *When this round closes, a person can agree before they join, find out who holds
> what they typed, take a copy of it away, change the address it is tied to, and end the
> account — and every one of those is an act with a row behind it, not a sentence on a page.*

⛔ **THE RULING THAT BINDS EVERY ROW BELOW, and it is already in the product at
`src/app/promises/page.tsx:3-5`:**

> **"It does not write the legal text."**
> **"It builds the surfaces and marks them plainly as awaiting his lawyer's words. A
> placeholder that says so is honest; invented terms are not."**

*Nothing in this round writes a clause, a policy, a retention period or a company name. Every
row builds the SURFACE, the ACT and the ROW. Where the content is his decision, the page says
whose it is — which this product already knows how to do three separate ways.*

⛔ **HOW TO READ THE CITATIONS IN THIS BRIEF, and it is the reason for this pass.** *The builder
is committing to this tree while this brief is being read, so a typed number is a fact with a
shelf life.* **A typed `file:line` appears here ONLY where it points at the one line of product
source a row is about. Every COUNT, every SET, every INDEX and every "which round landed it" is
written as the command that produces it** — ⚑ **and the first draft of this brief proved why:
`Onboard.tsx:29` had already become `:31`, its POST had moved from `:468` to `:501`, the
`welcome` footer from `:590` to `:623`, and `CLAUDE.md:343-345` to `:344-346`, all inside one
day's ordinary commits.** ⛔ **Where a command is given, DRIVE IT. Do not read the number beside
it as the answer — it is a sample, and this file was not rebuilt when the tree moved.**

---

## ① WHAT IS ACTUALLY TRUE — DRIVEN 2026-09-24, NOT REMEMBERED

| the fact | the command that proves it, and where |
|---|---|
| **Nothing records that any person agreed to anything.** The funnel's gates are handle+credential, kind, fields, capital, visibility, first screen — and there is no gate for agreeing | the gates, by name and by count: `grep -n "const STEPS" src/components/Onboard.tsx` · what refuses a step: `grep -n "const done = \[" -A 5 src/components/Onboard.tsx` · ⚑ **the count is a moving number by construction, because `D-AGREED` is the row that changes it** |
| The join POSTs a fixed field list and **no agreement travels with the act** | `grep -n "body: JSON.stringify" src/components/Onboard.tsx` — **read the field list it prints, do not trust one typed here; `D-AGREED` is the row that adds to it** |
| The member is written in one transaction and **no column in that insert could hold an acceptance** | `src/server/acts/joinPantara.ts:101-103` — the `insert into members` itself, which is the line the row is about · re-drive: `grep -n "insert into members" -A 2 src/server/acts/joinPantara.ts` |
| ⛔ **`members.consent` IS NOT AGREEMENT.** It is a visibility-and-reachability shape — `recordVisibility`, `cardVisibility`, `contactable`, `mayIntroduce`, `introductionPrice`, `mayTagIntoWork`, `mayNameOnVenture`, `mayListAsReference`, `shownInNetwork`. **Three are asked at the door, all of them are read, and not one is agreement to a document** | the shape and its size: `sed -n '/export interface Consent/,/^}/p' src/lib/types.ts` · the rule that the unasked ones default to refusal: `src/lib/answers.ts:17` · where that is spent: `grep -n "export function toConsent" -A 12 src/lib/answers.ts` |
| **Every `delete from` statement in the product** — a like un-liked, an accept withdrawn, a session token, and every session on a password reset. **None touches a person** | `grep -rn "delete from" src/` — **read the hits; the claim is about what they touch, not how many there are** |
| **`on delete restrict` everywhere, `on delete cascade` nowhere. The database is built to REFUSE** | `grep -rio "on delete restrict" db/migrations/ \| wc -l` · ⛔ **and the cascade side is NOT an empty result — drive it and read what comes back:** `grep -rin cascade db/migrations/` returns the reasoning comment in `db/migrations/0005_likes.sql:15-20` and no constraint; the constraint-level check is `grep -rio "on delete cascade" db/migrations/ \| wc -l` |
| **A large minority of the migrations carry a reference to `members`** | ⚑ *Both halves of this fraction move every time the builder commits, so neither is written here:* `grep -l members db/migrations/*.sql \| wc -l` over `ls db/migrations/*.sql \| wc -l`, and `grep -l members db/migrations/*.sql` names them |
| **The product says out loud, on screens a member reads, that its rows cannot be deleted** — *"a row that cannot be deleted"*, *"a row nobody can delete, per act"* | `grep -rn "cannot be deleted\|nobody can delete" src/app/ src/components/` — ⛔ **read the hits and keep the member-facing ones; one of them is a code comment quoting the phrase, not a screen saying it** |
| ⛔ **A MEMBER CAN ALREADY CHANGE THEIR EMAIL, AND IT LANDED WHILE THIS BRIEF WAS BEING WRITTEN.** `changeYourAddress` moves `credentials.email`, clears `verified_at` in the same statement, spends the old codes and mints a new one for the new address — and the surface exists, shut behind *"That is not my address"* on the account screen | the act: `src/server/acts/changeYourAddress.ts:65-74` · mounted `src/components/Verify.tsx:121`, disclosed at `:113-115` · ⛔ **which round landed it is NOT typed here — the file's own header says so: `sed -n '2p' src/server/acts/changeYourAddress.ts`, and `git log --oneline -1 -- src/server/acts/changeYourAddress.ts` says when** |
| ⛔ **AND WHAT IT DOES NOT DO — THE OLD ADDRESS IS NEVER TOLD.** `deliverCode` is called once, with the NEW address. The act also skips `mustBeVerified` deliberately — *"the one act whose whole purpose is to be reachable by somebody who cannot verify"* — and asks for no password, so one stolen session moves the address in one press and **nothing at all reaches the person who owned it** | `src/server/acts/changeYourAddress.ts:84` · the deliberate skip, in its own words, at `:10-13` · `email text not null unique` at `db/migrations/0015_credentials.sql:17` · count the sends yourself: `grep -n "deliverCode" src/server/acts/changeYourAddress.ts` |
| `/verify` is titled **"Your account"**. Its proven branch carries two ways onward — back to the work, and change the password — and `Verify` adds a third control on the unproven one | `src/app/verify/page.tsx:43` (the title) · `:63-64` (the two) · `src/components/Verify.tsx:113-115` (the third) · re-drive the set: `grep -n "<Btn\|vf-wrong" src/app/verify/page.tsx src/components/Verify.tsx` |
| **No PANTARA legal entity is named in `src/`.** No company, no registration number, no address, no controller | ⛔ **THIS IS AN EMPTY-SHAPED CLAIM AND THE COMMAND IS NOT EMPTY, so drive it and read every hit:** `grep -rniE "\b(Ltd\|LLP\|GmbH\|LLC\|registered\|controller)\b" src/app src/lib src/components`. ⚑ **What comes back, and none of it is Pantara speaking about itself: a CSV-quoting comment that uses `Ltd` inside an example name (`src/components/ExportSubgraph.tsx:39`); a solicitor and a firm on SEEDED CONTRACT FORMS between two members (`src/lib/content.ts`, `src/lib/names.ts`); `registered` used of a CSS custom property in `src/app/globals.css`; `registered` used of a MEMBER's own credentials; and `registered` used of OUTSIDE companies and an audit firm (`src/lib/outside.ts`, `src/lib/escalation.ts`).** ⛔ *The first draft said "the rest are `registered` about a member's own credentials" and that was wrong — three of the classes above are not that.* |
| `/help` prints the STRING `PANTARA_SUPPORT_ADDRESS` at a member as body copy when the variable is unset | `src/app/help/page.tsx:74` (the line that prints it) · `src/lib/promises-contact.ts:6` (the string) |
| **Two documents on one route, and a minority of their clauses are `awaiting`** — and the five are named by ID below, not by line | `awk '/export const TERMS/,/^\];/' src/lib/promises.ts \| grep -c 'standing:'` and the same piped to `grep -c awaiting`; same two for `HELD` · **the five by name:** `grep -oE 'id: "[a-z-]+", name: "[^"]+", standing: "awaiting"' src/lib/promises.ts` |
| ⛔ **NEITHER DOCUMENT HAS A VERSION.** `Clause` is `id · name · standing · says? · missing? · seen?` — no hash, no revision, no changed-date — and `TERMS` and `HELD` are bare arrays with nothing on the document either | the type: `src/lib/promises.ts:32-42` · ⛔ **the absence is a claim, so drive it rather than assert it:** `grep -niE "version\|revis" src/lib/promises.ts; echo "exit $?"` — **an exit of `1` with no lines is the finding; any line at all means this row is stale and the version arrived while you read** |
| ⛔ **AND THE ONE DATE ON THE PAGE IS NOT A DATE OF CHANGE.** `/promises` prints `Last changed {date(NOW)}`, and `NOW` is the frozen seed clock — **the page says the same day whether or not a word has ever changed** | `grep -n "Last changed" src/app/promises/page.tsx` · the clock: `src/lib/taxonomy.ts:3` |
| ⚑ **BUT THE PRODUCT ALREADY OWNS A GRAMMAR FOR "WHICH WORDS WERE AGREED".** A seeded contract `Form` carries `jurisdiction`, `solicitor`, `firm` and `reviewExpiry`, and **every one of its clauses carries its own `hash`** | `grep -n "export const FORMS" -A 20 src/lib/content.ts` — **read the shape, and count the `hash:` keys rather than taking a number from here** |
| ⛔ **THE THREE-LINK FOOTER IS NOT ON EVERY SCREEN, AND THE ONE IT MISSES IS THE FRONT DOOR.** The links live in `Shell` (`src/components/Shell.tsx:121-133`), and some `page.tsx` files do not mount it. ⚑ **The one that matters is `/welcome`**, which hand-rolls a footer carrying a tagline and two counts and **no `/promises` and no `/help`** | the hand-rolled footer: `grep -n "<footer" src/app/welcome/page.tsx` · ⛔ **the SET of Shell-less routes is a moving set, because the builder is adding routes to this tree right now — never take it from a brief:** `for f in $(find src/app -name page.tsx); do grep -q "<Shell" $f \|\| echo $f; done`, against `find src/app -name page.tsx \| wc -l` |

### ⛔ FIVE THINGS THE SCOPE HAD WRONG. They were audited, and the audit went stale.

**① "There is no export of any kind" — FALSE. There are two, and both work.**
`src/components/ExportSubgraph.tsx:53-64` builds a CSV in the browser, names it
`pantara-<handle>-subgraph.csv`, and reports how many rows it wrote.
`src/components/Calendars.tsx:82-85` builds a `.ics` and hands it over the same way.
⚑ **Both already solve the two things that go wrong when a browser WRITES a file:** the quoting
rule at `src/components/ExportSubgraph.tsx:37-43` — *"a member's name can hold a comma — 'Vector & Vale, Ltd'
would otherwise silently shift every column"* — and the Safari revoke race at `:62-64`.
⛔ **BUT DRIVE WHAT THEY EXPORT BEFORE CALLING THIS SOLVED.** *Both are mounted by a server page
that hands their rows in as a prop* — `grep -rn "<ExportSubgraph\|<Calendars" src/app/` names
the two mount sites and shows the prop. **So the half that exists is the WRITING — quoting,
naming, revoking. The half that does not exist at all is the GATHERING: nothing in this product
assembles one member's whole record server-side, and `D-COPY` is mostly that half.** The builder
must not learn the writing lessons twice, and must not mistake them for the row.

**② "No data controller is identified anywhere … the only route to a human is an unset
environment variable" — HALF FALSE, AND THE HALF THAT IS TRUE IS NOT THE HALF THE SCOPE
NAMED.** *The route mostly exists.* `src/components/Shell.tsx:121-133` puts a footer with three
links — What we promise · What we hold · Reach a person — on **every screen that mounts
`Shell`**, and both destinations are public so a person can read them **before** joining
(`/promises` at `src/lib/public.ts:60`, `/help` at `:67`). ⛔ **DRIVEN, AND THIS IS WHERE THE
SCOPE AND THE FIRST DRAFT OF THIS BRIEF BOTH GUESSED: `/welcome` DOES NOT MOUNT `Shell`.** *It
hand-rolls its own footer — `grep -n "<footer" src/app/welcome/page.tsx` — a tagline and two
counts, no `/promises`, no `/help`.* **So the one screen a stranger actually lands on is the one
screen with no route to either document**, and `/welcome` is where the scope's sentence was true
all along. ⚑ *Drive the Shell-less set with the command in the table above and read what it
returns: the ones that are not `/welcome` have so far rendered nothing a member reads — a bare
`redirect()` and a deliberate-throw probe — but that is a property of today's set, not a law, so
check it rather than inherit it.* ⛔ **What is ALSO missing is the ANSWER at the end of the
route** — no entity, and a placeholder where the address goes.

**③ "The terms ship with five of thirteen sections unwritten" — right number, wrong object.**
There are **two** documents on one route — `/promises?d=terms` and `/promises?d=held` — and the
split between them is not what the scope assumed; drive it with the two `awk` counts in the
table rather than taking a fraction from anywhere. ⚑ **A "what we hold" document ALREADY EXISTS
and most of its sections are written from the code that does the thing.** `D-WHOHOLDS` is not
writing that document. It is closing the gap between what it says and who is saying it.

**④ AND A FOURTH THE SCOPE NEVER RAISED, WHICH `D-AGREED` CANNOT BE CLOSED WITHOUT.** *Neither
document has a version.* `Clause` (`src/lib/promises.ts:32-42`) is `id · name · standing ·
says? · missing? · seen?` — no hash, no revision, no changed-date — and the arrays carry
nothing at the document level either. **The one date on the page, `Last changed {date(NOW)}`
(`grep -n "Last changed" src/app/promises/page.tsx`), reads from the frozen seed clock
(`src/lib/taxonomy.ts:3`), so it prints one fixed day forever.** ⚑ **The product does own the
right grammar, one file over:** `grep -n "export const FORMS" -A 20 src/lib/content.ts`, a
contract `Form` whose every clause carries a `hash`. ⛔ **So "which version they agreed to" is
INSIDE `D-AGREED`, not a precondition for it — the row cannot record a version of something that
has none.**

**⑤ "AN EMAIL ADDRESS THAT CAN NEVER BE CORRECTED" — FALSE, AND IT BECAME FALSE WHILE THIS
BRIEF WAS BEING WRITTEN. IT IS THE MOST EXPENSIVE THING ON THIS PAGE TO GET WRONG.**
*A builder who read the earlier draft would have built a second `changeYourAddress` beside the
one already in the tree.* ⛔ **Drive it first, before anything in `D-EMAIL`:**
`grep -rn "update credentials" src/` **returns several hits across three files, and
`src/server/acts/changeYourAddress.ts` is one of them.** ⚑ *The earlier draft said "the FIRST
hit is `changeYourAddress`" and that was wrong — grep's order is the filesystem's, not the
product's, so use `grep -rln "update credentials" src/` and read the files.* The act moves the
address and clears `verified_at` in one statement (`:65-66`), refuses an address that belongs to
somebody else inside the same transaction that writes it (`:59-62`), spends every outstanding
code (`:69`) and mints a fresh one (`:70-74`); the surface is a disclosure on the account screen
reading *"That is not my address"* (`src/components/Verify.tsx:113-115`, calling the act at
`:121`). ⚑ **So TWO of the three traps the earlier draft named for `D-EMAIL` are already solved
in that file, and a row that named them again would be the desk setting the builder to re-solve
solved work.**
⛔ **What is NOT solved is one thing and it is the dangerous half: `deliverCode` is called once,
with the NEW address (`:84`). The old address is told nothing.** *Combined with the act's
deliberate refusal to call `mustBeVerified` (`:10-13`, and that refusal is right — it is the one
act that must be reachable by somebody who cannot verify) and the absence of any password
re-check, a single stolen session moves the account's address in one press, silently.* **That,
and not the change itself, is what `D-EMAIL` is now for.**

---

## ② THE REFERENCE BASE

⛔ *Nothing here is designed cold. Four screens were searched, and **all four images were
opened and read**, not taken from their descriptions.*

⛔ **AND THE HONEST STATE OF THAT CLAIM, SETTLED RATHER THAN ASSERTED.** *Drive it:*
`grep -rl "c23426a2\|6d516439\|b1546c44\|61a75f68" /Users/kirillpovarenkin/pantara-live /Users/kirillpovarenkin/pantara-promptdesk`
**returns this brief and nothing else — there is no notes file on disk for this round's screens,
so today the only evidence that four images were opened is this file saying so.** ⚑ *Every other
round that drew from refero left one — `ls /Users/kirillpovarenkin/pantara-live/notes/*-sources.md`
names them, and `notes/promises-sources.md` is the one this round's STYLES decision reuses.*
⛔ **THE END, in one sentence: when this round closes, a notes file for these four screens exists
on disk beside its siblings, carrying for each screen what was seen, what was TAKEN and what was
REFUSED, so a builder can check the base against the images instead of trusting a brief's
summary of them.** *Until it does, the four readings below are a desk claim, and any row that
turns on a detail of one of them re-opens the image before it draws.*

### REFERO · SCREENS — the images opened

**`c23426a2-24db-40c9-93e1-a142d1bbf5ba` — Wise, `/settings`.** ⚑ **Wise is already this
product's named primary reference** — `grep -n "Primary reference" src/app/globals.css`.
*Opened: ten accordion rows in one column. **Every row's second line states the current VALUE
or STATE**, not a description — "English (UK)", "••••••••", "You don't have any active API
tokens", "If you want to stop using Wise". One row is open: Email settings, and it names the
actual address and its pending state in a sentence, then **two buttons side by side — "Send
email verification" filled, "Change email address" outlined** — then one small grey line:
"To keep your account secure, we'll ask you some security questions to authorise your email
change."* ⛔ **AND "Close your account" IS THE LAST ROW OF THE SAME LIST, at the same weight,
in no red at all.**
**TAKEN:** *the account is ONE list · a row states its own current value · the destructive
one is the last row, not a red zone · the consequence sentence sits under the control, not in
a modal.* **REFUSED:** *Wise's green, its radii, its icon set.* ⛔ **The standing boundary, and
it is stated here rather than cross-referenced: STRUCTURE, COMPOSITION, MOTION and CODE come
from the reference; PALETTE and TYPE come from Pantara** — it is written into the product at
`grep -n "STRUCTURE, COMPOSITION" src/app/welcome/page.tsx`, with the measurement that made it a
rule in the comment block directly above that line. *A reference never decides what colour this
product is.*

**`6d516439-9590-469d-8557-7af2b7a10b54` — Fresha, `/profile/delete-account`.** *Opened: white
ground, one left-aligned column, no modal. Eyebrow "Delete my account", then a large "Delete
your Fresha account", then one sentence, then **two checkboxes each naming a SPECIFIC
consequence in the member's own words** — "I know I won't be able to access my appointments,
gift cards or memberships". Top bar: back arrow left, Close and Continue right.*
**TAKEN:** *the consequences are ENUMERATED, one per line, each a thing the member loses by
name — not summarised into a warning.* **REFUSED:** *the type-DELETE-to-confirm modal that
Cursor, Anam and Designstripe all use (`4f580aa3`, `d8f4bf5a`, `c274ba45`, read and rejected).
Typing a word proves you can type. Ticking a named consequence proves you read it, and this
product's whole argument is that a tick means something.*

**`b1546c44-bf72-48f7-a628-a34ea4f8dc05` — DoorDash, `/consumer/privacy/manage_account`.**
*Opened: ONE card, "Manage Account", two sections split by a hairline. "Account Data" → "You
can request an archive of your personal information. We'll notify you when it's ready to
download." → the action as a **text link**, not a button. Then "Delete Account" → a paragraph
that names the OTHER account the deletion reaches.*
**TAKEN:** *taking a copy and ending the account are the same card, in that order — you are
offered the copy before you are offered the exit · **the destructive control is a text link,
and the paragraph above it names what else is affected**.*

**`61a75f68-fbc9-44b9-9ca7-35c7fb9f2c73` — ElevenLabs, `/app/sign-up`.** *Opened: one ~380px
column. The agreement is a real checkbox, **unchecked, directly above the submit**, its label
two lines — "I agree to the Terms of Service, and acknowledge ElevenLabs' Privacy Policy" —
with both documents as links. `e1777620` in the same flow shows the submit **disabled** until
it is ticked. ⚑ The passive by-clicking-you-agree sentence appears ONCE, under the Google
button, for the path that has no checkbox.*
**TAKEN:** *an explicit tick, not a passive sentence · the documents are reachable AT the
moment of agreeing · the act is refused until it is ticked, the same grammar as `Onboard`'s
`canNext` reading its `done` array —* `grep -n "const done = \[" -A 6 src/components/Onboard.tsx`.

### REFERO · STYLES

**Reused, not re-searched: `b7df8424` (imgs.so)**, from the STYLES section of
`/Users/kirillpovarenkin/pantara-live/notes/promises-sources.md` — *find the section and its
`TAKEN` line by content, not by line number:* `grep -n "b7df8424\|^\*\*TAKEN:" notes/promises-sources.md`.
*The same decision, one round ago, on these same surfaces. A second search for a settled decision
is the round agreeing with itself.* **TAKEN:** *small functional type, a strict vertical rhythm,
one control carrying the only contrast.*

### REFERO · FLOWS

**`2384` Fresha "Deleting account"** · **`10524` Netflix "Deleting account"** · **`8625`
ElevenLabs "Signing up & onboarding"** · **`801` Dribbble "Editing work preferences", whose last
step is the data export.** ⛔ **The finding from the TWO deletion flows — `2384` and `10524`, and
it is stated as coming from two rather than four because the other two are a sign-up and a
preferences edit: ending an account is never one screen. It is a sequence, and every step of it
is reversible until the last one.** ⚑ **The finding from `801`: a data export is reached as the
last step of an ordinary settings list, not as its own destination.**

### MOTION · mechanism from Motion+, values from `motion.theme.ts`

**`motion.theme.ts` (repo ROOT, not `src/`) holds the named transitions — `snap`, `ui`,
`gentle`, `lively`, `ambient`, `page`, `signature`.** *Read the block and its curves rather than
a number from here:* `sed -n '/transitions: {/,/^  },/p' motion.theme.ts`. **All but one share a
single ease curve; `ambient` is the exception.** Resolve by NAME. ⛔ *A raw duration in an owned
file is a number that will not move when the feel is retuned —* `src/components/Approve.tsx:7-19`
*is the round-three fault that made this a rule and states it in its own words.*

- **The agreement tick → `snap`.** Its condition is written into the theme and it is exactly this
  row: *"an overshooting checkbox is a checkbox that looks uncertain, and this product's whole
  argument is that a tick is final."* Find the condition and the values together:
  `grep -n "snap" motion.theme.ts`.
- **A consequence panel opening, a confirmation arriving → `ui`** (`grep -n "ui:" motion.theme.ts`).
- ⛔ **`lively` and `signature` are FORBIDDEN on every surface in this round, and they are the
  only two tokens in the file that overshoot** — `grep -n "overshoot" motion.theme.ts` carries
  both the claim and its scope. The theme reserves `lively` for *"the two events that are
  genuinely good news"* and `signature` for *"a thing arriving that a stranger will remember"*.
  **Closing an account is neither, and must not bounce.**
- **Mechanism, with the source already on disk — read it, do not paraphrase it:**
  `notes/motion/exit-animation.tsx`, the verbatim Motion+ source for
  `motion://examples/react/exit-animation` (demo: `https://examples.motion.dev/react/exit-animation`,
  MotionScore S). **Take the `initial`/`animate`/`exit` triple under `AnimatePresence` and
  `initial={false}` on the wrapper** (`notes/motion/exit-animation.tsx:11-14`). ⛔ **Its own
  warning, verbatim at `notes/motion/exit-animation.tsx:15-19`: `initial={{ opacity: 0,
  scale: 0 }}` is rendered into the SERVED HTML, so on a mounted-at-load element it is
  "standing rule 1 broken by the example itself". It is only ever correct for something that
  genuinely mounts after an interaction.** ⚑ **Standing rule ① lives in this repo's `CLAUDE.md`
  and that file is edited daily, so find it by its words, never by a line:**
  `grep -n "animation start value" CLAUDE.md` — *"Every surface is complete, legible and correct
  AT REST … No figure may display its animation start value."* `src/components/ActBtn.tsx:7-13`
  and `src/components/Approve.tsx:24-30` are the two places this is already documented and done
  correctly; `notes/motion/exit-animation.tsx:20` additionally lists what NOT to take
  (`var(--hue-5)`, `borderRadius: "10px"`, the 100×100 box).
- ⛔ **`/promises` STAYS STILL.** `STILL.md` (repo root) and `src/app/promises/page.tsx:25-26`:
  *"A member looking for the clause about their own money is the last reader who should wait
  for an animation."*

### THE GROUND — paper, and it is measured, not remembered

**Brand persimmon · paper · surface · sunk · ink, and the body takes paper.** ⛔ *Every one of
those is a token definition in a file the builder edits, so drive them rather than quoting a
line:* `grep -n "color-brand:\|color-paper:\|color-surface:\|color-sunk:\|color-ink:" src/app/globals.css`
*and* `grep -n "html, body {" src/app/globals.css`.
⛔ **Measure every amplitude and every contrast on the ground the surface actually sits on.**
A figure carried in from a near-black reference is a figure measured on a ground this product
does not serve.

---

## ③ THE ROWS

⛔ **Each row states what must be TRUE when it closes. The construction is the builder's** —
columns, indexes, file names and component shapes are not specified here, and where an earlier
brief specified them it got the seams wrong six times out of eleven.

- [ ] **`D-AGREED` · No account can come into existence without the person having agreed, and the record can say which documents they agreed to, in which version, and when.** The agreement is an act the person takes, not a sentence they scrolled past: the join is refused until it is taken, the documents are reachable from the moment of taking it, and a member who joined before this existed is distinguishable from one who joined after. ⚑ **The door is already built for it** — `/promises` is public precisely so *"a person deciding whether to join reads the terms BEFORE they join"* (`src/lib/public.ts:57-60`). ⛔ **THE VERSION IS PART OF THIS ROW, NOT A PRECONDITION OF IT, AND THAT IS THE ROW'S REAL WEIGHT: neither document has one today.** `Clause` is `id · name · standing · says? · missing? · seen?` (`src/lib/promises.ts:32-42`), the arrays carry nothing at the document level, and the page's `Last changed {date(NOW)}` reads from a frozen seed constant (`grep -n "Last changed" src/app/promises/page.tsx`, `src/lib/taxonomy.ts:3`) so it says the same day forever. **An acceptance that does not name a VERSION is an acceptance of nothing, because some clauses of both documents are going to be written later by somebody who is not a builder — so this row gives the documents something to be a version OF, and the shape for it is already in this product: `grep -n "export const FORMS" -A 20 src/lib/content.ts`, where every clause of a contract form carries its own `hash`.**
  ⛔ **AND THE UNWRITTEN CLAUSES ARE NAMED BY ID, NOT BY LINE, BECAUSE A LINE IN `promises.ts` IS THE FIRST THING THIS ROW MOVES.** *Re-drive the set before you start —* `grep -oE 'id: "[a-z-]+", name: "[^"]+", standing: "awaiting"' src/lib/promises.ts` *— and these are the ENDS for the five it returns today, each one thing that must be TRUE when this row closes:*
  - **`liability`** — a member who accepted a version can see that the liability clause was unwritten in the version they accepted, rather than the page reading as though a position on it had been taken.
  - **`governing`** — no acceptance recorded by this round can be read as agreement to a jurisdiction, because the version it names shows that clause standing open.
  - **`fees`** — nothing on `/promises` or in the acceptance can be read as the charge having been agreed, even though `/premium` states what a plan's caps are.
  - **`retention`** — the record of an acceptance never implies a retention period, and stays truthful against `D-COPY`'s file, which is what the product actually keeps.
  - **`processors`** — the acceptance names no third party that touches a member's data, because none exists to name and the version says so.
  ⛔ **And one trap, named and not solved here: `members.consent` already exists and already means WHO MAY SEE YOU AND WHO MAY REACH YOU across its whole shape (`sed -n '/export interface Consent/,/^}/p' src/lib/types.ts`, spent at `grep -n "export function toConsent" -A 12 src/lib/answers.ts`) — a second meaning on that word is a defect waiting.**

- [ ] **`D-ERASE` · A member can end their account, and afterwards the things that were theirs alone are gone while the things two people wrote together survive and no longer carry their name — and the platform can say, to that member, what it removed and what it kept and why it kept it.** ⛔ **This is NOT a `delete from members`, and a row that produced one would contradict the product on every screen that says its rows cannot be deleted** (`grep -rn "cannot be deleted\|nobody can delete" src/app/`) **and in every `on delete restrict` clause put there on purpose** (`grep -rio "on delete restrict" db/migrations/ | wc -l`). An edge in this record exists only where both parties ticked a job; one party cannot unwrite the other's history. ⚑ **The grammar for an act like this already exists**: `ActBtn`'s `decides` kind — *"a `decides` act asks before it commits, because it changes somebody else's position and those are never one click away"* (`src/components/ActBtn.tsx:22-26`). ⛔ **SETTLED, and it is the reference condition this row inherits: when this row closes, the Fresha and DoorDash readings it draws from exist as a notes file on disk with what was seen, TAKEN and REFUSED for each, so the enumerated-consequence pattern is checkable against the image rather than against this brief.** ⛔ **Traps: `credentials.email` is `unique` (`db/migrations/0015_credentials.sql:17`), so what happens to a closed account decides whether that address can ever be used again; the credential row is `references members(id) on delete restrict` (`:14`), so the database will refuse a member delete before any code does; and money that has been agreed and not yet moved cannot be orphaned by an exit.**

- [ ] **`D-COPY` · A member can take away, in one act, everything this platform holds about them — as a file they can open on a machine that has never seen this product — and what the file contains and what the "What we hold" document claims cannot disagree.** ⚑ **HALF of the capability exists and works twice already** (`src/components/ExportSubgraph.tsx:53-64`, `src/components/Calendars.tsx:82-85`): **the quoting rule at `src/components/ExportSubgraph.tsx:37-43` and the Safari revoke race at `:62-64` are solved and must not be re-solved.** ⛔ **The other half does not exist at all: both of those take their rows as a PROP from the server page that mounts them — `grep -rn "<ExportSubgraph\|<Calendars" src/app/` shows both mount sites and both props — and serialise one screen's worth. Nothing in this product assembles one member's whole record on the server, and that assembly is most of this row.** ⛔ **The trap, and it is the whole difficulty: this record is JOINTLY WRITTEN. An export that carried the counterparty's rows out whole would be a way to extract other people's data through your own account, and an export that carried none of them would be a lie about what your record is.** The line between the two is this row's real work.

- [ ] **`D-WHOHOLDS` · A person can find out from any screen who holds what they typed and reach them — and where the answer is a decision the founder has not yet made, the surface names the decision and whose it is, in language written for a member.** ⚑ **Most of the route exists** — the three links are in `Shell` (`src/components/Shell.tsx:121-133`) and both destinations are already public (`/promises` at `src/lib/public.ts:60`, `/help` at `:67`). ⛔ **BUT "ANY SCREEN" IS THE LOAD-BEARING WORD AND IT IS FALSE TODAY: some `page.tsx` files do not mount `Shell`, and the one that matters is `/welcome`, the public front door, which hand-rolls a footer of a tagline and two counts (`grep -n "<footer" src/app/welcome/page.tsx`). The screen a stranger lands on is the screen with no route to either document, so reaching it IS part of this row.** ⛔ **DRIVE THE SET, NEVER INHERIT IT — routes are landing in this tree today:** `for f in $(find src/app -name page.tsx); do grep -q "<Shell" $f || echo $f; done`, and read each file it names before deciding whether it is a screen a member reads or a redirect. ⛔ **What else is wrong today: no Pantara entity is named in `src/` — drive that with the entity grep in the table above and read every hit, because it returns several and none of them is Pantara — and `/help` prints the literal string `PANTARA_SUPPORT_ADDRESS` at a member as body copy** (`src/app/help/page.tsx:74`) **— which is a builder talking to a founder on a member's screen.** ⛔ **BLOCKED AND NOT GUESSED: the company's name, its address, and the address that reaches a person are HIS.** *A support address is a commitment somebody has to answer* (`src/lib/promises-contact.ts:1-5`) — the builder builds the place the values go and what the page honestly says while they are absent. **It writes no legal text, per the ruling at the head of this brief.**

- [ ] **`D-EMAIL` · A member cannot lose their account to a change of address they did not make: when the address on an account moves, the address it moved AWAY FROM is told, and it is told in a way that gets the account back.** ⛔ **READ ⑤ ABOVE AND DRIVE IT BEFORE WRITING A LINE — THE CHANGE ITSELF IS ALREADY BUILT AND THIS ROW IS ONLY THE HALF THAT IS NOT.** *`changeYourAddress` already moves the address, clears `verified_at` in the same statement, refuses a taken address inside the writing transaction, spends the outstanding codes and sends a fresh one to the new address (`src/server/acts/changeYourAddress.ts:59-74`, `:84`), and the surface already exists as a disclosure on the account screen (`src/components/Verify.tsx:113-115`, `:121`).* **Building a second one of those is the failure this row is written to prevent** — start with `grep -rln "update credentials" src/` and read every file it names. ⚑ **The hole, driven: `deliverCode` is called exactly once and the old address hears nothing** (`grep -n "deliverCode" src/server/acts/changeYourAddress.ts`) — and because the act deliberately does not call `mustBeVerified` (`:10-13`, correctly, since it is the one act that must work for somebody who cannot verify) and asks for no password, one stolen session takes the account in a single press with no trace on the member's side. ⛔ **Traps, named and not solved here: a code sent to the OLD address proves nothing about the NEW one, so this is not "move the code" — the new address still has to be proven and already is; whatever reaches the old address has to be useful to somebody who no longer controls the account, which is a different thing from a notification; and `/forgot` is not the shape to reach for — the account screen's second button already points there (`src/app/verify/page.tsx:64`) and it is the PUBLIC no-session door that ends every session on use (`src/lib/db/reset.ts:136`).** ⚑ **His specification for the join still governs the grammar:** *"Email and password and the email gets a one time code for verification of the email."* (`src/server/acts/joinPantara.ts:21-22`), **and the `purpose` discriminator that keeps a verify code from acting as a reset code already exists** (`grep -n "purpose" src/server/acts/joinPantara.ts`, with the reason in the comment directly above the insert) — *a third kind of mail arriving without one is the hole that column was added to close.*

### ⛔ THE TWO SEAMS BETWEEN ROWS, NAMED SO NEITHER IS DISCOVERED LATE

**① `D-ERASE`, `D-COPY` and `D-EMAIL` all want a home on the surface a member thinks of as
their account.** Today that is `/verify`, titled "Your account" (`src/app/verify/page.tsx:43`),
carrying two links onward (`:63-64`) plus the address disclosure `Verify` adds
(`src/components/Verify.tsx:113-115`). ⚑ **So the list has already started, and `D-EMAIL` is
the row that has to live inside it rather than beside it.** **The three are separate ends and
any one is takeable alone** — but **whichever is taken first decides the shape that surface
has**, and the Wise reference above is what that shape should be answering to. *The second and
third rows join a list; they do not each invent one.*

**② `D-AGREED` AND `D-WHOHOLDS` BOTH LAND ON `/promises` AND ON `src/lib/promises.ts`, AND THE
FIRST DRAFT OF THIS BRIEF SAID THEY TOUCHED NOTHING IN COMMON.** *`D-AGREED` gives the two
documents a version; `D-WHOHOLDS` gives them a speaker and a way to reach it.* **Two separate
ends on one file.** ⚑ **Either may be taken first and neither blocks the other — but the one
taken second reads what the first did to `promises.ts` before it writes, rather than assuming
the shape it left behind.** ⛔ **Neither of them touches `/verify`, so seam ① and seam ② never
meet.**

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, and why each:**

**① It writes no legal text, and no row asks for any.** *His ruling, already in the product at
`src/app/promises/page.tsx:3-5`: "It builds the surfaces and marks them plainly as awaiting his
lawyer's words. A placeholder that says so is honest; invented terms are not."* ⛔ **THE CHECK IS
BY CONTENT, NOT BY POSITION, BECAUSE `D-AGREED` EDITS THIS FILE:**
`grep -oE 'id: "[a-z-]+", name: "[^"]+", standing: "awaiting"' src/lib/promises.ts`
**must still return `liability`, `governing`, `fees`, `retention` and `processors` after every
row is closed** — *the earlier draft wrote this check as five line numbers in `promises.ts`,
which is the one file this round is certain to move, so it would have failed for the wrong
reason.* A round that filled them in would have invented a retention position and a liability
position, and both are commitments only he can make.

**② It does not name the company, the jurisdiction or the support address.** *Those are his,
and this desk's recorded fault is guessing on blocked items. The product has already refused
to invent an address three separate times — `PANTARA_MAIL_URL` (`src/lib/db/mail.ts:30`),
`PANTARA_PAYOUT_URL` (`src/lib/money/payout.ts:27`) and `PANTARA_SUPPORT_ADDRESS`
(`src/lib/promises-contact.ts:6`) — and this round follows that precedent rather than breaking
it.*
⚑ **What it DOES demand is that the absence stops being rendered as a variable name.**

**③ It does not decide whether ending an account is reversible, or for how long.** *Both of the
DELETION flows in the reference base — Fresha `2384` and Netflix `10524`, which are two of the
four flows listed, the other two being a sign-up and a preferences edit — hold a window open;
Netflix names a membership end date. Whether Pantara does is a product decision sitting on top
of a money decision (what happens to agreed-and-unmoved funds), and `D-ERASE` names it as a
thing the row must answer rather than as a thing the desk has answered.*

**④ It does not touch retention or the processor list.** *Those are two of the `awaiting`
clauses the check in ① names. The code keeps everything, and the `retention` clause's own
`missing` line already says so honestly — find it with the `awaiting` grep and read the
sentence. A retention SWEEPER built before there is a retention POSITION would be a machine
enforcing a rule nobody has written.*

**⑤ It does not cover the payout tail, KYC, or anything a payments partner will hold.** *No
partner exists — `src/lib/money/payout.ts:31-32` returns false unless BOTH `PANTARA_PAYOUT_URL`
and `PANTARA_PAYOUT_KEY` are set, and neither is — and the `processors` clause is right that the
list "cannot be written before the partners exist."* **That work is the identity-check round,
and its queue row is found by its marker rather than by a position in a file that is rewritten
every day:** `grep -n "R27" /Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md`. **It is a
different brief. Nothing in this one depends on it.**

**⑥ It does not audit access — who inside Pantara can read a member's rows.** ⛔ **And the
honest version of this is not "there is nothing", which is what the first draft said and the
builder would refute in one minute.** *There IS a privileged tier: `members.tier` is
`standard | operator | house` (`grep -n "check (tier in" db/migrations/0025_tier.sql`,
`src/lib/types.ts:221`), `isOperator` is true for the last two (`src/lib/house.ts:850-852`), and
it gates a handful of surfaces — `/clerk` refuses outright at `src/app/clerk/page.tsx:65`, and
others widen for it; drive the set rather than taking a count from here:*
`grep -rn "isOperator" src/app/`. *Society rooms carry a `role` of `'admin'` or `'member'` too
(`db/migrations/0021_societies.sql:57-58`).* ⚑ **But every one of those is a MEMBER tier inside
the market, not a Pantara-side seat that reads somebody else's rows — and that seat is what an
access audit would be about. It does not exist, so there is nothing yet to audit.** ⛔ **It is
a real hole and it belongs on the queue, not in this brief.**

**⑦ It does not re-litigate `on delete restrict`.** *They were put there on purpose and the
reasoning is in the migration that started it (`db/migrations/0005_likes.sql:15-20`) — "the
product says on screen that a member's rows are never deleted, so a CASCADE would contradict the
product". `D-ERASE` is written to work WITH that stance, not to reverse it — because the stance
is the product's central claim about itself, and a round that quietly reversed it would be a
round that changed what Pantara is while appearing to add a button.*
