# BRIEF-28 — THE THREE THINGS THAT WRITE NOTHING, AND THE BELL THAT NEEDS THEM

> **LIFT:** *He asked for a notification bell, recommended societies, and a trust score designed from
> scratch. All three are surfaces over events — and this product has no way to record that a member
> joined anything, that their standing moved, or that a brick pays in anything but cash. Build the
> three write paths, then the two surfaces they make honest.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, IN THIS TREE — and two premises died on contact, which is why
they are not rows:**

| what the desk believed | what the tree says today |
|---|---|
| `@electric-sql/pglite` sits in `devDependencies`, so a deploy has no database | ✅ **ALREADY FIXED** — it is in `dependencies`. Round 25 closed it. **Not a row** |
| `seed.ts` deals real-looking `SRA 8241173 / FCA 913442` numbers to 18% of members | ✅ **ALREADY FIXED** — `seed.ts:138` now reads `SRA SPECIMEN-0001`. **Not a row** |
| A posted brick can declare what it pays in | ⛔ `src/lib/db/jobs.ts:92` hardcodes `kind: "cash"` and `postBrick()` **takes no kind at all** |
| A society is a thing with a roster, a bar and a cap | ⛔ the `societies` table is `id, label` — **two columns.** Every other property lives in the fixture |
| A member can join a society | ⛔ `src/app/society/[id]/page.tsx:219` is an `ActBtn` with **no `act` prop** — it declares what it would record and records nothing |
| Delivering work moves your standing | ⛔ **`grep -rn "standing" src/server/acts/` returns ZERO.** `standing.ts` reads `STANDING_LOG`, which `seed.ts:1395` declares empty and `:1407` fills from the fixture generator |

> ⚑ **HIS OWN SENTENCE IS WHAT MAKES THE THIRD ONE URGENT, and he said it as reassurance:** *"if their
> trust score is 0 and they have not done any kyc that is normal, **as they use their account things
> will fall into place**."* **Today that is false.** A real member can deliver a real brick and every
> figure about them stays exactly where the fixture left it. **A fresh account looking fresh is
> normal; a fresh account that can never stop looking fresh is a defect.**

---

---

## ⛔ THE REFERENCE BASE — LAW 5, AND IT COMES FIRST

**Two rows here are DRAWN and one of them MOVES. Nothing is designed cold, and the study is the
precondition of the design act rather than a phase before it.**

| what is being drawn | the source, and what to take from it |
|---|---|
| **L5 · the bell, its count, its dropdown** | ⛔ **`refero` — and all three layers, not styles alone.** *Styles explicitly do not cover this; a notification tray is a component and a flow.* **Open the images.** Search the screens for notification trays and inboxes; take the **decomposed numbers** — the tray's width, its row height, where the count sits, how an unread row differs from a read one, what an empty tray says — **never a description of them.** |
| **L5 · the bell's animation** | ⛔ **`motion.dev` / Motion+ for the mechanism, and the product's own curve family for the values.** *His ask is "with its own aniamtion jsut like with the rest of the plaform" — which means it must belong to this product's motion system, not import a stranger's.* **Read the existing components' transitions and match the family.** |
| **L4 · the trust score surface** | ⛔ **`refero` for how a composite figure opens into its parts** — a score that cannot be taken apart on screen is the Uber failure wearing our colours. |

> ⛔ **THE GROUND IS PAPER AND THE DESK GOT THIS WRONG ONCE, SO IT IS STATED RATHER THAN ASSUMED:**
> `globals.css` sets `--color-paper: #fbf9f7`, the ink is `#1b1420`, and the signature is persimmon
> `#ff4d2e`. **Anything measured for contrast is measured on THAT ground.** *A fix derived on the
> wrong ground is a regression on the right one.*

> ⚑ **AND THE TRAP THIS BUILD HAS FALLEN INTO BEFORE: a mechanism rendered below perception is
> shipped dead.** *A bell whose unread state is a 1px ring at low opacity is the same defect class as
> a selector that matches nothing.* **Declare the smallest value at which each state is still
> perceivable on `#fbf9f7`, and measure against it.**

## THE ROWS

- [ ] **L1 · A POSTED BRICK CARRIES WHAT IT PAYS IN**

**THE END:** *a member who has declared they accept equity can post a brick that offers equity, and
the record knows the difference.*

⛔ **THE SELECTOR MATCHES NOTHING.** A member can already declare which of eight asset kinds they
accept — and the one act that creates a job takes `{domain, typeCode, title, price, timing, upfront,
days}` and nothing else, while the reader stamps `kind: "cash"` on every row it returns. **His
ruling — *"1% fee of all cash and cryupto transactions and then for the equity bricks…"* — cannot
begin, because there is nothing in the record that is not cash.**

**DONE WHEN:** the kind is a column on `jobs`, written at post time, chosen by the member from the
kinds they actually accept · the reader returns the stored kind rather than a literal · the Market's
filters and the money figures **split by kind and never sum across them** · a brick paying in
something that is not cash says so **on the card, in the list and on the brick page** · ⛔ **a kind
nobody can yet lock is accepted and marked `PROMISE`, refused entry to any held figure, and says on
screen that nothing is held** · **driven: post one of each kind as a real member, read all three back
from the served page.**

> ⚑ **THIS ROW BUILDS NO ESCROW AND MOVES NO MONEY.** *It builds the one thing every later money row
> needs and none of them can add for themselves: a record that can tell a pound from a share.*

- [ ] **L2 · A SOCIETY IS A ROW, AND A MEMBER CAN JOIN ONE**

**THE END:** *a member finds a society, joins it, and is on the roster when they come back tomorrow —
and a society Pantara curated says so in its own words.*

⛔ **THE SOCIETY IS TWO COLUMNS AND A FICTION.** The admission route, the bar, the cap, whether
members are hidden, whether it is in the directory — **every one of them is a property of a fixture
object, so no act could check a bar even if a join act existed.** And the join control on the society
page is the shape this build has a name for: **it declares what it would record, and records
nothing.**

**DONE WHEN:** a society's shape is stored — route, bar, content wall, directory, cap · **a cap of
none is a real value**, because he ruled *"some socities should not have a cap on members, there can
be unlimited members in each society"*, and a `cap` that is a plain number cannot express it ·
joining is an act that writes a roster row, checks the bar **server-side**, and refuses in the
member's own language when they do not clear it · a member can **create** a society and is its first
member · ⚑ **a Pantara-curated society carries a stored flag and is labelled as curated wherever it
appears** — his words: *"those be clearly labelled pantara curated societies"* · **driven: two
members, one clears a bar and one does not, and the roster after a reload is the proof.**

> ⛔ **THE ROSTER IS THE READ GUARD TOO.** *Round 26 is closing a leak where society rooms bypass the
> membership check on the read path. A roster nobody writes is why that guard had nothing to check.*

- [ ] **L3 · WORK MOVES YOUR STANDING**

**THE END:** *a real member delivers a real brick and a real number changes, in a row that names
which brick moved it.*

⛔ **NO ACT WRITES STANDING. NOT ONE.** The model is good — an append-only event log, a Beta posterior,
the k-th delivery to the same counterparty worth 1/k, and its own comment saying *"completions and
failures are the only inputs. Nothing else writes here — not logins, posts, follows, replies or
calls."* **That discipline is exactly right and it is aimed at an array the fixture fills.**

**DONE WHEN:** the standing event log is a table, not an exported array · **delivering, verifying,
returning and expiring each append an event naming the job that caused it** · the posterior is
computed from the stored log · a member with no events reads as **0 with an honest sentence**, never
as a hidden default · ⛔ **the log is append-only in the database, not by convention** · **driven: a
brand-new member's figure before and after one real delivery, read off the served page both times.**

> ⚑ **AND THE FIXTURE'S EVENTS ARE NOT DELETED — THEY ARE MARKED.** *Per his beta ruling the simulated
> world stays until the last moment. An event carries whether it came from the record or the fixture,
> and no consequence is ever written between a real member and an invented one.*

- [ ] **L4 · THE TRUST SCORE, DESIGNED FROM SCRATCH, AND PUBLIC**

**THE END:** *a stranger can look at any member's trust score, understand in one sentence what it is
made of, and see the rows that made it.*

⛔ **HIS BRIEF, VERBATIM, BECAUSE IT IS THE SPECIFICATION:** *"The trust score is available to everyone
and you need to think very carefully for how to design it from scratch, think about how is it other
subjective scores have failed like in uber and the like and how linked in failed. Think about the
advantage the entire ecosystem of Pantara has and design it."*

⚑ **HE NAMED THE STUDY TARGETS HIMSELF, AND LAW 5 MAKES THE STUDY THE PRECONDITION OF THE DESIGN.**
**Before a line is written:** what Uber's rating actually is and why nearly everyone sits above 4.6 ·
what LinkedIn's endorsements and skills became and why nobody reads them · and the one thing neither
had — ⛔ **Pantara sees the WHOLE transaction: what was asked, what was agreed, what was delivered,
whether it was paid, who else was in the room, and what happened next.** *A rating is an opinion about
a stranger. This is a record of a completed deal.*

**THE SHAPE HE RULED, and it is not open:** ⚑ **`0` at the door · rising toward `50` on identity checks
and a filled profile · and above that it moves on COMPLETING bricks and on PAYING for them.** *Both
sides. A buyer who does not pay is as untrustworthy as a worker who does not deliver, and no existing
product scores that.*

**DONE WHEN:** the score is computed from stored rows and nothing else · **every component is nameable
and every figure opens into the rows behind it** · it is visible on any member's record to any
viewer · a fresh member reads `0` with a sentence saying what would move it · ⛔ **the design names,
in writing, the three ways it could be gamed and what stops each** · ⛔ **no component of it may be an
opinion typed by another member** — this is the whole departure from Uber and LinkedIn, and it is a
constraint, not a preference · **driven: two members at different stages, both read cold by someone
who has not seen this file.**

> ⚑ **IT SITS ON `L3`.** *A score over an event log nobody writes is a fixture with a formula on top.*

- [ ] **L5 · THE BELL**

**THE END:** *a small bell beside the prompt button; press it and see what actually happened to you;
press one of those and arrive where it happened.*

⛔ **HIS WORDS, VERBATIM:** *"Next to the prompt button in the top right iw ant there to be a bell,
whith its own aniamtion jsut like with the rest of the plaform, which is the notifications bell tells
you all things, someone liked your wire post or you got a message in inbox or recommedations like
join a society, etc and all othe rnotification possbilities, just a small bell and a dro pdown menu
for the notificaitons so you can see what they are and then click on them and it takes you to the
respective lcoation."*

⚑ **THE ADDRESS IS EXACT AND NOTHING IS DISPLACED.** The prompt button is `PaletteHandle`, rendered at
`src/components/Shell.tsx:74`. **The bell sits NEXT TO it — his own correction when the desk asked
whether anything should move.** The round-18 palette handle is untouched.

⛔ **AND THE LAW THAT SHAPES IT — §FOUR-F, WHICH IS THE PRODUCT'S WHOLE MOAT:** *a notification that
exists to bring someone back rather than because something happened makes the record it is attached
to suspect.* **Every notice names three things: the row with an id that caused it · what it changed
for THIS member · and then it stops.** ⚑ **The test is one question: *if nobody opened the product for
a week, would this still have happened, at this moment, in this order?* A notice that cannot name its
causing row is refused.**

**THE SOURCES THAT EXIST TODAY AND NEED NO INVENTION:** a like on your post (`post_likes`, unique per
pair) · a message in a room you are in (`messages`, `room_members`) · ⚑ **plus the two this brief
creates: a society you now clear the bar for (`L2`), and your standing moving (`L3`).**

**DONE WHEN:** the bell renders beside the prompt button on every route, at a count a member can read
without hovering · **it animates with the product's own curve family, not a default one, and it is
still legible with `prefers-reduced-motion`** · the dropdown lists notices newest first, each naming
what happened and to what · **clicking one navigates to the thing itself, not to a list of things** ·
read state is stored, so a notice read on one device is read on the other · ⛔ **an empty bell says
something honest and is not hidden** · **driven: two members, one acts, the other's bell fills, and
the click lands on the right row.**

- [ ] **L6 · THE DRIVE — NOTHING ON THIS SCREEN WAS MANUFACTURED**

**THE END:** *the whole round is proved by two real members using the product, and the proof is a
script anyone can re-run.*

⛔ **THIS BUILD'S OWN RULE, AND IT HAS CAUGHT FOUR FALSE GREENS: a reader that draws a verdict without
checking the key exists reports an absence as a pass.** *Every check below is driven to FAIL once,
deliberately, before its pass is believed.*

**DONE WHEN, wired into `npm run walk`:** two brand-new members join through the real front door · one
posts a brick in a non-cash kind and it appears in the Market under that kind · one joins a society
and is on the roster after a reload · one delivers a brick and **both members' standing figures move,
in opposite directions where they should** · the other's bell shows the like, the message, the society
and the standing change, **each naming its causing row** · ⛔ **and one deliberate fault is introduced
— a notice with no causing row — and the check NAMES it rather than passing.**

> ⛔ **THE SECTION THAT MAKES THIS ROUND HONEST: run the bell against §FOUR-F's question and write the
> answer down for every notice type.** *If any of them would not have happened with nobody looking, it
> is engagement machinery and it does not ship.*

---

## § AUDIT

*Late findings land here as `- [ ] ` lines. An open audit line blocks the close.*

---

## WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD

**Named so their absence is a decision rather than an oversight, and each has its own round behind
this one:**

- ⛔ **THE STUDIO** — his *"why cant we have both views and more"*, the blended team trust score, and
  bricks **blocks and batches** · plus his ruling that **how a block is posted is the member's
  choice** (all at once and front the money, or one at a time in order) · plus **time frames on
  bricks, managed in the Studio**. *Three of his rulings, one coherent round, and it needs `L1` and
  `L4` landed first.*
- ⛔ **THE ONBOARDING HE ASKED FOR** — live, animated, conversational, connecting socials, asking once
  from whoever is cheapest. *It is the door, not the desk, and it sits behind the credential work.*
- ⛔ **THE MONEY ARITHMETIC** — the rate that provably clears the card cost at every job size, the
  equity fee, the rails he has to organise. *The desk owes him a list of what to organise before any
  of it can be built.*
