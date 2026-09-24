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

---

## ① WHAT IS ACTUALLY TRUE — DRIVEN 2026-09-24, NOT REMEMBERED

| the fact | where it is |
|---|---|
| **Nothing records that any person agreed to anything.** The funnel's six gates are handle+credential, kind, fields, capital, visibility, first screen — no seventh | `src/components/Onboard.tsx:29` (the six, named) · `:165-169` (`done`, which is what refuses a step) |
| The join POSTs `{ handle, email, password, kind, picked, capital, consent, finishedBy, invite }`. **No agreement travels with the act** | `src/components/Onboard.tsx:468` |
| The member is written in one transaction — `id, label, kind, domains, capital, consent, joined_at`. **No column could hold an acceptance** | `src/server/acts/joinPantara.ts:101-103` |
| ⛔ **`members.consent` IS NOT AGREEMENT.** It is a **nine-field** visibility-and-reachability shape — `recordVisibility`, `cardVisibility`, `contactable`, `mayIntroduce`, `introductionPrice`, `mayTagIntoWork`, `mayNameOnVenture`, `mayListAsReference`, `shownInNetwork`. **Three are asked at the door, all nine are read, and not one of them is agreement to a document** | `src/lib/types.ts:247-256` · `src/lib/answers.ts:17` · `:48-58` |
| **Four `delete from` statements in the entire product.** A like un-liked, an accept withdrawn, a session token, and every session on a password reset. **None touches a person** | `src/server/acts/likePost.ts:35` · `src/server/acts/acceptKind.ts:38` · `src/lib/db/session.ts:151` · `src/lib/db/reset.ts:136` |
| **Twenty `on delete restrict` across the migrations. Zero `cascade`.** The database is built to REFUSE | `grep -rio "on delete restrict" db/migrations/ \| wc -l` → 20 · the same for `cascade` → 0 |
| **Eighteen of the twenty-six migrations carry a reference to `members`** | `0001 0002 0003 0004 0005 0006 0007 0008 0010 0014 0015 0018 0019 0020 0021 0022 0024 0025` · re-drive: `grep -l members db/migrations/*.sql \| wc -l` |
| **The product says out loud, in three places, that its rows cannot be deleted** — *"a row that cannot be deleted"*, *"a row nobody can delete, per act"* | `src/app/welcome/page.tsx:193` · `src/app/trust/page.tsx:215` · `src/app/flows/page.tsx:169` |
| **A member can never change their email.** `email text not null unique`; the only three writes to that table are `verified_at` twice and `password_hash` once — **no statement anywhere writes `credentials.email` after the join** | `db/migrations/0015_credentials.sql:17` · `src/server/acts/verifyEmail.ts:51` · `src/lib/db/reset.ts:132` · `:142` · re-drive: `grep -rn "update credentials" src/` |
| `/verify` is titled **"Your account"** and carries exactly two ways onward: back to the work, and change the password | `src/app/verify/page.tsx:59-60` |
| **No PANTARA legal entity is named anywhere in `src/`.** No company, no registration number, no address, no controller. ⚑ **Two hits look like counterexamples and are not — the builder will meet both:** `src/components/ExportSubgraph.tsx:39` says `Ltd` inside a CSV-quoting comment, and `src/lib/content.ts:1083` names a solicitor and a firm **on a SEEDED CONTRACT FORM between two members, which is not Pantara speaking about itself** | `grep -rniE "\b(Ltd\|LLP\|GmbH\|LLC\|registered\|controller)\b" src/app src/lib src/components` → 12 hits, none of them Pantara |
| `/help` prints the STRING `PANTARA_SUPPORT_ADDRESS` at a member as body copy when the variable is unset | `src/app/help/page.tsx:74-77` · `src/lib/promises-contact.ts:6` |
| **Five of thirteen clauses are `awaiting`** — liability, governing law, fees, retention, processors. `TERMS` is 7 with 3 awaiting, `HELD` is 6 with 2 | `src/lib/promises.ts:66,70,74,101,105` |
| ⛔ **NEITHER DOCUMENT HAS A VERSION.** `Clause` is `id · name · standing · says? · missing? · seen?` — no hash, no revision, no changed-date — and `TERMS` and `HELD` are bare arrays with nothing on the document either. **`grep -niE "version\|revis" src/lib/promises.ts` returns NOTHING** | `src/lib/promises.ts:32-42` |
| ⛔ **AND THE ONE DATE ON THE PAGE IS NOT A DATE OF CHANGE.** `/promises` prints `Last changed {date(NOW)}`, and `NOW` is the frozen seed clock `Date.UTC(2026, 8, 12, 9, 0, 0)` — **the page says 12 Sep 2026 whether or not a word has ever changed** | `src/app/promises/page.tsx:108` · `src/lib/taxonomy.ts:3` |
| ⚑ **BUT THE PRODUCT ALREADY OWNS A GRAMMAR FOR "WHICH WORDS WERE AGREED".** A seeded contract `Form` carries `jurisdiction`, `solicitor`, `firm` and `reviewExpiry`, and **every one of its eleven clauses carries its own `hash`** | `src/lib/content.ts:1082-1098` |
| ⛔ **THE THREE-LINK FOOTER IS NOT ON EVERY SCREEN, AND THE ONE IT MISSES IS THE FRONT DOOR.** The links live in `Shell`; **40 of the 42 `page.tsx` files mount `Shell`.** Of the two that do not, `src/app/record/page.tsx` is a bare `redirect()` that renders nothing — **and the other is `/welcome`**, which has a footer of its own carrying a tagline and two counts and **no `/promises` and no `/help`** | `src/app/welcome/page.tsx:590-595` · re-drive: `for f in $(find src/app -name page.tsx); do grep -q "<Shell" $f \|\| echo $f; done` |

### ⛔ FOUR THINGS THE SCOPE HAD WRONG. They were audited, and the audit went stale.

**① "There is no export of any kind" — FALSE. There are two, and both work.**
`src/components/ExportSubgraph.tsx:53-64` builds a CSV in the browser, names it
`pantara-<handle>-subgraph.csv`, and reports how many rows it wrote.
`src/components/Calendars.tsx:82-85` builds a `.ics` and hands it over the same way.
⚑ **Both already solve the two things that go wrong when a browser WRITES a file:** the quoting
rule at `src/components/ExportSubgraph.tsx:37-43` — *"a member's name can hold a comma — 'Vector & Vale, Ltd'
would otherwise silently shift every column"* — and the Safari revoke race at `:62-64`.
⛔ **BUT DRIVE WHAT THEY EXPORT BEFORE CALLING THIS SOLVED. `ExportSubgraph` is mounted at
`src/app/network/page.tsx:445` with its `rows` handed in as a prop by the server page, and
`Calendars` the same at `src/app/workroom/page.tsx:445`.** *Both serialise what ONE screen was
already holding.* **So the half that exists is the WRITING — quoting, naming, revoking. The
half that does not exist at all is the GATHERING: nothing in this product assembles one
member's whole record server-side, and `D-COPY` is mostly that half.** The builder must not
learn the writing lessons twice, and must not mistake them for the row.

**② "No data controller is identified anywhere … the only route to a human is an unset
environment variable" — HALF FALSE, AND THE HALF THAT IS TRUE IS NOT THE HALF THE SCOPE
NAMED.** *The route mostly exists.* `src/components/Shell.tsx:121-133` puts a footer with three
links — What we promise · What we hold · Reach a person — on **every screen that mounts
`Shell`, which is 40 of the 42 pages**, and both destinations are public so a person can read
them **before** joining (`src/lib/public.ts:60-61`). ⛔ **DRIVEN, AND THIS IS WHERE THE SCOPE
AND THE FIRST DRAFT OF THIS BRIEF BOTH GUESSED: `/welcome` DOES NOT MOUNT `Shell`.** *It hand-
rolls its own footer at `src/app/welcome/page.tsx:590-595` — a tagline and two counts, no
`/promises`, no `/help`.* **So the one screen a stranger actually lands on is the one screen
with no route to either document**, and `/welcome` is where the scope's sentence was true all
along. ⛔ **What is ALSO missing is the ANSWER at the end of the route** — no entity, and a
placeholder where the address goes.

**③ "The terms ship with five of thirteen sections unwritten" — right number, wrong object.**
There are **two** documents on one route — `/promises?d=terms` and `/promises?d=held`: `TERMS`
has 7 clauses with 3 awaiting, `HELD` has 6 with 2 awaiting (`src/lib/promises.ts`). ⚑ **A
"what we hold" document ALREADY EXISTS and four of its six sections are written from the code
that does the thing.** `D-WHOHOLDS` is not writing that document. It is closing the gap
between what it says and who is saying it.

**④ AND A FOURTH THE SCOPE NEVER RAISED, WHICH `D-AGREED` CANNOT BE CLOSED WITHOUT.** *Neither
document has a version.* `Clause` (`src/lib/promises.ts:32-42`) is `id · name · standing ·
says? · missing? · seen?` — no hash, no revision, no changed-date — and the arrays carry
nothing at the document level either. **The one date on the page, `Last changed {date(NOW)}`
at `src/app/promises/page.tsx:108`, reads from the frozen seed clock
(`src/lib/taxonomy.ts:3`), so it prints 12 Sep 2026 forever.** ⚑ **The product does own the
right grammar, one file over:** `src/lib/content.ts:1082-1098`, a contract `Form` whose every
clause carries a `hash`. ⛔ **So "which version they agreed to" is INSIDE `D-AGREED`, not a
precondition for it — the row cannot record a version of something that has none.**

---

## ② THE REFERENCE BASE

⛔ *Nothing here is designed cold. Four screens were searched, and **all four images were
opened and read**, not taken from their descriptions.*

### REFERO · SCREENS — the images opened

**`c23426a2-24db-40c9-93e1-a142d1bbf5ba` — Wise, `/settings`.** ⚑ **Wise is already this
product's named primary reference — `src/app/globals.css:5`, "Primary reference: Wise Design".**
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
from the reference; PALETTE and TYPE come from Pantara** (`src/app/welcome/page.tsx:32-33`
states it, and `:26-30` carries the measurement that made it a rule). *A reference never decides what colour this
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
moment of agreeing · the act is refused until it is ticked, the same grammar as
`src/components/Onboard.tsx:170`'s `canNext`, which reads the `done` array at `:165-169`.*

### REFERO · STYLES

**Reused, not re-searched: `b7df8424` (imgs.so)**, per `notes/promises-sources.md:38-45` (the
`TAKEN` line the sentence below quotes is `:45`) — the same decision, one round ago, on these
same surfaces. *A second search for a settled decision
is the round agreeing with itself.* **TAKEN:** *small functional type, strict vertical rhythm,
one control carrying the only contrast.*

### REFERO · FLOWS

**`2384` Fresha "Deleting account", 8 steps** · **`10524` Netflix "Deleting account", 8 steps**
· **`8625` ElevenLabs "Signing up & onboarding", 29 steps** · **`801` Dribbble "Editing work
preferences", 13 steps, whose step 13 is the data export.** ⛔ **The finding from the TWO
deletion flows — `2384` and `10524`, and it is stated as coming from two rather than four
because the other two are a sign-up and a preferences edit: ending an account is never one
screen. It is a sequence, and every step of it is reversible until the last one.** ⚑ **The
finding from `801`: a data export is reached as the last step of an ordinary settings list,
not as its own destination.**

### MOTION · mechanism from Motion+, values from `motion.theme.ts`

**`motion.theme.ts` (repo ROOT, not `src/`) holds seven transitions at `:101-109` — `snap`,
`ui`, `gentle`, `lively`, `ambient`, `page`, `signature`. Six share the curve
`[0.16, 1, 0.3, 1]`; `ambient` is the only exception at `[0.45, 0, 0.15, 1]`.** Resolve by
NAME. ⛔ *A raw duration in an owned file is a number that will not move when the feel is
retuned — `src/components/Approve.tsx:7-19` is the round-three fault that made this a rule.*

- **The agreement tick → `snap`, 0.14s, damping 76.** Its condition is written into the theme
  at `motion.theme.ts:15-17` and it is exactly this row: *"an overshooting checkbox is a
  checkbox that looks uncertain, and this product's whole argument is that a tick is final."*
  The values are `motion.theme.ts:102`.
- **A consequence panel opening, a confirmation arriving → `ui`, 0.26s** (`motion.theme.ts:103`).
- ⛔ **`lively` and `signature` are FORBIDDEN on every surface in this round, and they are the
  only two tokens in the file that overshoot.** The theme reserves `lively` for *"the two
  events that are genuinely good news"* (`motion.theme.ts:25-28`) and `signature` for *"a thing
  arriving that a stranger will remember"* (`:69-75`). **Closing an account is neither, and
  must not bounce.**
- **Mechanism, with the source already on disk — read it, do not paraphrase it:**
  `notes/motion/exit-animation.tsx`, the verbatim Motion+ source for
  `motion://examples/react/exit-animation` (demo: `https://examples.motion.dev/react/exit-animation`,
  MotionScore S). **Take the `initial`/`animate`/`exit` triple under `AnimatePresence` and
  `initial={false}` on the wrapper** (`notes/motion/exit-animation.tsx:11-14`). ⛔ **Its own
  warning, verbatim at `notes/motion/exit-animation.tsx:15-19`: `initial={{ opacity: 0,
  scale: 0 }}` is rendered into the SERVED HTML, so on a mounted-at-load element it is
  "standing rule 1 broken by the example itself". It is only ever correct for something that
  genuinely mounts after an interaction.** ⚑ **Standing rule ① is `CLAUDE.md:343-345` in this
  repo: *"Every surface is complete, legible and correct AT REST … No figure may display its
  animation start value."*** `src/components/ActBtn.tsx:7-13` and
  `src/components/Approve.tsx:24-30` are the two places this is already documented and done
  correctly; `notes/motion/exit-animation.tsx:20` additionally lists what NOT to take
  (`var(--hue-5)`, `borderRadius: "10px"`, the 100×100 box).
- ⛔ **`/promises` STAYS STILL.** `STILL.md` (repo root) and `src/app/promises/page.tsx:25-26`:
  *"A member looking for the clause about their own money is the last reader who should wait
  for an animation."*

### THE GROUND — paper, and it is measured, not remembered

`src/app/globals.css:10` **brand `#ff4d2e`** · `:18` **paper `#fbf9f7`** · `:19` surface
`#ffffff` · `:20` sunk `#f2eeea` · `:21` **ink `#1b1420`** · the body takes paper at `:230`.
⛔ **Measure every amplitude and every contrast on the ground the surface actually sits on.**
A figure carried in from a near-black reference is a figure measured on a ground this product
does not serve.

---

## ③ THE ROWS

⛔ **Each row states what must be TRUE when it closes. The construction is the builder's** —
columns, indexes, file names and component shapes are not specified here, and where an earlier
brief specified them it got the seams wrong six times out of eleven.

- [ ] **`D-AGREED` · No account can come into existence without the person having agreed, and the record can say which documents they agreed to, in which version, and when.** The agreement is an act the person takes, not a sentence they scrolled past: the join is refused until it is taken, the documents are reachable from the moment of taking it, and a member who joined before this existed is distinguishable from one who joined after. ⚑ **The door is already built for it** — `/promises` is public precisely so *"a person deciding whether to join reads the terms BEFORE they join"* (`src/lib/public.ts:57-60`). ⛔ **THE VERSION IS PART OF THIS ROW, NOT A PRECONDITION OF IT, AND THAT IS THE ROW'S REAL WEIGHT: neither document has one today.** `Clause` is `id · name · standing · says? · missing? · seen?` (`src/lib/promises.ts:32-42`), the arrays carry nothing at the document level, and the page's `Last changed {date(NOW)}` reads from a frozen seed constant (`src/app/promises/page.tsx:108`, `src/lib/taxonomy.ts:3`) so it says the same day forever. **An acceptance that does not name a VERSION is an acceptance of nothing, because five of the thirteen clauses are going to be written later by somebody who is not a builder — so this row gives the documents something to be a version OF, and the shape for it is already in this product: `src/lib/content.ts:1082-1098`, where every clause of a contract form carries its own `hash`.** ⛔ **And one trap, named and not solved here: `members.consent` already exists and already means WHO MAY SEE YOU AND WHO MAY REACH YOU across nine fields (`src/lib/types.ts:247-256`, `src/lib/answers.ts:48-58`) — a second meaning on that word is a defect waiting.**

- [ ] **`D-ERASE` · A member can end their account, and afterwards the things that were theirs alone are gone while the things two people wrote together survive and no longer carry their name — and the platform can say, to that member, what it removed and what it kept and why it kept it.** ⛔ **This is NOT a `delete from members`, and a row that produced one would contradict the product in three places it has already committed to in writing** (`src/app/welcome/page.tsx:193`, `src/app/trust/page.tsx:215`, `src/app/flows/page.tsx:169`) **and in twenty `on delete restrict` clauses put there on purpose.** An edge in this record exists only where both parties ticked a job; one party cannot unwrite the other's history. ⚑ **The grammar for an act like this already exists**: `ActBtn`'s `decides` kind — *"a `decides` act asks before it commits, because it changes somebody else's position and those are never one click away"* (`src/components/ActBtn.tsx:22-26`). ⛔ **Traps: `credentials.email` is `unique` (`db/migrations/0015_credentials.sql:17`), so what happens to a closed account decides whether that address can ever be used again; the credential row is `references members(id) on delete restrict` (`:14`), so the database will refuse a member delete before any code does; and money that has been agreed and not yet moved cannot be orphaned by an exit.**

- [ ] **`D-COPY` · A member can take away, in one act, everything this platform holds about them — as a file they can open on a machine that has never seen this product — and what the file contains and what the "What we hold" document claims cannot disagree.** ⚑ **HALF of the capability exists and works twice already** (`src/components/ExportSubgraph.tsx:53-64`, `src/components/Calendars.tsx:82-85`): **the quoting rule at `src/components/ExportSubgraph.tsx:37-43` and the Safari revoke race at `:62-64` are solved and must not be re-solved.** ⛔ **The other half does not exist at all: both of those take their rows as a PROP from the server page that mounts them (`src/app/network/page.tsx:445`, `src/app/workroom/page.tsx:445`) and serialise one screen's worth. Nothing in this product assembles one member's whole record on the server, and that assembly is most of this row.** ⛔ **The trap, and it is the whole difficulty: this record is JOINTLY WRITTEN. An export that carried the counterparty's rows out whole would be a way to extract other people's data through your own account, and an export that carried none of them would be a lie about what your record is.** The line between the two is this row's real work.

- [ ] **`D-WHOHOLDS` · A person can find out from any screen who holds what they typed and reach them — and where the answer is a decision the founder has not yet made, the surface names the decision and whose it is, in language written for a member.** ⚑ **Most of the route exists** — the three links are in `Shell` (`src/components/Shell.tsx:121-133`) and both destinations are already public (`src/lib/public.ts:60-61`). ⛔ **BUT "ANY SCREEN" IS THE LOAD-BEARING WORD AND IT IS FALSE TODAY: 40 of the 42 `page.tsx` files mount `Shell`, and one of the two that do not is `/welcome`, the public front door, which hand-rolls a footer of a tagline and two counts (`src/app/welcome/page.tsx:590-595`). The screen a stranger lands on is the screen with no route to either document, so reaching it IS part of this row.** ⛔ **What else is wrong today: no Pantara entity is named anywhere in `src/`, and `/help` prints the literal string `PANTARA_SUPPORT_ADDRESS` at a member as body copy** (`src/app/help/page.tsx:74-77`) **— which is a builder talking to a founder on a member's screen.** ⛔ **BLOCKED AND NOT GUESSED: the company's name, its address, and the address that reaches a person are HIS.** *A support address is a commitment somebody has to answer* (`src/lib/promises-contact.ts:1-5`) — the builder builds the place the values go and what the page honestly says while they are absent. **It writes no legal text, per the ruling at the head of this brief.**

- [ ] **`D-EMAIL` · A member can change the address on their account, and the change becomes real only once the new address has been proven — with the old address told that it happened.** ⚑ **His specification, verbatim, and it already governs the join:** *"Email and password and the email gets a one time code for verification of the email."* (`src/server/acts/joinPantara.ts:21-22`). **The machinery exists**: hashed codes with a `purpose` discriminator already distinguishing verify from reset (`src/server/acts/joinPantara.ts:115-117`, and the reason at `:109-114`), and `/verify` is already the surface titled "Your account" (`src/app/verify/page.tsx:39`) carrying exactly two ways onward (`:59-60`). ⛔ **AND ONE OF THOSE TWO IS NOT WHAT ITS LABEL SUGGESTS — drive it before reusing it: the button reading "Change the password" is `href="/forgot"`, the PUBLIC forgotten-password door for someone with no session, which ends every session on use (`src/lib/db/reset.ts:136`). A signed-in change-of-address must not inherit that shape.** ⛔ **Traps: a code sent to the OLD address proves nothing about the new one, and a code sent only to the NEW one with no word to the old one turns one stolen session into a permanent account takeover; and `email` is `unique` (`db/migrations/0015_credentials.sql:17`), so the collision check and the write are the same transaction or they are a race.**

### ⛔ THE TWO SEAMS BETWEEN ROWS, NAMED SO NEITHER IS DISCOVERED LATE

**① `D-ERASE`, `D-COPY` and `D-EMAIL` all want a home on the surface a member thinks of as
their account.** Today that is `/verify`, titled "Your account" (`src/app/verify/page.tsx:39`),
carrying two controls. **They are three separate ends and any one is takeable alone** — but
**whichever is taken first decides the shape that surface has**, and the Wise reference above
is what that shape should be answering to. *The second and third rows join a list; they do not
each invent one.*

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
lawyer's words. A placeholder that says so is honest; invented terms are not."* **The five
`awaiting` clauses stay awaiting when this round closes — `src/lib/promises.ts:66,70,74,101,105`
still read `standing: "awaiting"` after every row is closed, and that is a check.** A round that filled them in would
have invented a retention position and a liability position, and both are commitments only he
can make.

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

**④ It does not touch retention or the processor list.** *Those are two of the five `awaiting`
clauses. The code keeps everything, and `src/lib/promises.ts:101-103` already says so honestly
— "The code keeps everything." A retention SWEEPER built before there is a retention POSITION
would be a machine enforcing a rule nobody has written.*

**⑤ It does not cover the payout tail, KYC, or anything a payments partner will hold.** *No
partner exists — `src/lib/money/payout.ts:31-32` returns false unless BOTH `PANTARA_PAYOUT_URL`
and `PANTARA_PAYOUT_KEY` are set, and neither is — and `src/lib/promises.ts:105-107` is right
that the processor list "cannot be written before the partners exist."* **That work is the
identity-check round, `R27` at `/Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md:39`, and it
is a different brief. Nothing in this one depends on it.**

**⑥ It does not audit access — who inside Pantara can read a member's rows.** ⛔ **And the
honest version of this is not "there is nothing", which is what the first draft said and the
builder would refute in one minute.** *There IS a privileged tier: `members.tier` is
`standard | operator | house` (`db/migrations/0025_tier.sql:36`, `src/lib/types.ts:221`),
`isOperator` is true for the last two (`src/lib/house.ts:850-853`), and it gates four surfaces
— `/clerk` refuses outright at `src/app/clerk/page.tsx:65`, and `/consensus`, `/workroom` and
`/call/[id]` widen for it. Society rooms carry a `role` of `'admin'` or `'member'` too
(`db/migrations/0021_societies.sql:57-58`).* ⚑ **But every one of those is a MEMBER tier inside
the market, not a Pantara-side seat that reads somebody else's rows — and that seat is what an
access audit would be about. It does not exist, so there is nothing yet to audit.** ⛔ **It is
a real hole and it belongs on the queue, not in this brief.**

**⑦ It does not re-litigate `on delete restrict`.** *Twenty of them were put there on purpose
and the reasoning is in the migration that started it (`db/migrations/0005_likes.sql:15-20`) —
"the product says on screen that a member's rows are never deleted, so a CASCADE would
contradict the product". `D-ERASE` is
written to work WITH that stance, not to reverse it — because the stance is the product's
central claim about itself, and a round that quietly reversed it would be a round that changed
what Pantara is while appearing to add a button.*
