# VOICE — THE PANTARA VOICE, DERIVED FROM TWO SENTENCES HE GAVE

**Opened 2026-09-19 for `BRIEF-13.md` §① V1.**

⛔ **This file is not a style opinion. It is derived from one sentence the founder called normal and
one he called jargon. Where a rule below is not traceable to that pair, it does not belong here.**

---

## ① THE PAIR

### ✅ THE SPECIMEN — the only title in the product he calls normal

> # **Pay extra to make extra. Logical, no?**

### ⛔ THE COUNTER-SPECIMEN — the homepage h1, which he says the AI rewrote into jargon

> # **Every job carries a price, a deadline and a name, and it closes only when both sides tick it.**

**Both sentences are TRUE. Both are about the same product. One of them a person would say out loud
and the other one nobody ever has.** *That is the entire subject of this file — truth is not the
variable, and "accurate" is not a defence.*

---

## ② WHAT THE PAIR ACTUALLY DIFFERS ON — measured, not felt

| | ✅ the specimen | ⛔ the counter-specimen |
|---|---|---|
| words | **7** | **18** |
| sentences | **2** | 1 |
| grammatical subject | **you** (imperative — "pay", "make") | **the product's object** ("every job") |
| main verb | **pay / make** — things a person does | **carries** — a thing a record does |
| who it addresses | **the reader** | nobody; it is a statement to the air |
| what it is doing | **making an offer and daring you to disagree** | **reciting a schema** |
| nouns per clause | 0 | **three in a row** — price, deadline, name |
| could it be cut by a third | it already has been | yes, and nothing would be lost |
| turns to read | one | one, twice |

⛔ **THE FINDING: "Every job carries a price, a deadline and a name" IS A DATA MODEL READ ALOUD.**
*`price`, `deadline`, `assignee` are three fields on the `brick` record, and the sentence is those
three fields joined with commas. The clause after it — "it closes only when both sides tick it" — is
the state machine. **The most important sentence in the product was its schema with the punctuation
put back in.***

⛔ **AND "Logical, no?" IS THE THING NO SCHEMA HAS: IT TURNS TO THE READER AND WAITS.** *Seven words,
and two of them are spent on a person rather than on information. That is not waste. That is the
whole difference.*

---

## ③ THE RULE

> # **SAY IT TO SOMEBODY. THEN CUT A THIRD.**

**Written out, the two halves and the one prohibition:**

1. **SAY IT TO SOMEBODY.** The sentence has a listener. It uses *you*, or it is an imperative, or it
   asks something. It may be wry. It may be blunt. It may not be neutral — neutral is what a schema
   sounds like.
2. **THEN CUT A THIRD.** If a third of the words can come out and the meaning survives, they were
   never carrying the meaning. **7 against 18 is the ratio he responded to.**
3. ⛔ **NEVER RECITE THE MODEL.** A sentence whose grammatical subject is a record, a job, a brick, a
   block, a room, a field, the platform or "Pantara" is a sentence about the system and not to the
   person. **Rewrite it with the person as the subject, or delete it.**

---

## ④ THE THREE TESTS — every reader-facing line passes all three

### **(a) WOULD A PERSON SAY THIS OUT LOUD TO ANOTHER PERSON?**

*Read it aloud to a friend in a pub. If you would be embarrassed, it fails.*

- ✅ **"Pay extra to make extra. Logical, no?"** — a person says this.
- ⛔ **"Every job carries a price, a deadline and a name."** — nobody has ever said this to anybody.
- ⛔ **"Confirmed working relationships"** — a phrase from a slide, not a mouth.
- ✅ **"You have worked with 40 of them before."** — the same fact, said.

### **(b) DOES IT SPEAK *TO* THE READER, OR *ABOUT* THE SYSTEM?**

*Find the grammatical subject. If it is a noun from `types.ts`, it fails.*

- ⛔ subject = `brick`: **"Every job carries a price…"**
- ✅ subject = you: **"Name your price. They can argue."**
- ⛔ subject = the platform: **"The market surfaces jobs matched to your record."**
- ✅ subject = you: **"Twelve jobs here want what you already do."**

⚑ **A HEADING IS EXEMPT FROM (b) AND FROM NOTHING ELSE.** *"Owed", "Held", "Settled" are labels on
columns and a label is allowed to be a noun. A SENTENCE is not a label.*

### **(c) CAN IT LOSE A THIRD OF ITS WORDS AND KEEP ITS MEANING?**

*Count the words. Delete a third. Read it again. If nothing is missing, ship the short one.*

- ⛔ 18 → ✅ 7: **"Every job carries a price, a deadline and a name, and it closes only when both
  sides tick it."** → **"Nobody gets paid until both of you say so."**
- ⛔ 14 → ✅ 6: **"Each of the twelve fields is represented with its own dedicated colour."** →
  **"Twelve fields. Twelve colours. Learn them once."**

---

## ⑤ ⛔ THE FOUR SHAPES THAT ARE BANNED OUTRIGHT

**These are CONSTRUCTIONS, not words. A word blacklist cannot see them and that is why `walk` rule 15
reported a clean sheet on 164 lines.** *`scripts/voice.mjs` gates all four.*

### **① THE SCHEMA RECITAL** — a declarative whose subject is a product object
> ⛔ *"Every job carries a price, a deadline and a name."*
> ⛔ *"A block is a set of bricks that settle together."*
> ✅ *"Bundle the jobs. They pay as one."*

### **② THE DEFINITIONAL NEGATION** — "X is not a Y, it is a Z"
> ⛔ *"This is not a marketplace, it is a record."*
> ⛔ *"Not a feed — a ledger."*
> **It is the single most recognisable sentence shape in AI-written product copy.** *It pretends to
> correct a misconception the reader never had, so that the product can name itself twice.*
> ✅ *"Everything here happened. Go and check."*

### **③ THE BECAUSE-NEGATION** — "<claim>, because <negation>"
> ⛔ *"It settles in a day, because nobody is waiting on an invoice."*
> ⛔ *"You will find it, not because it is clever, but because it is honest."*
> ✅ *"It settles in a day. No invoice to chase."*

### **④ THE NOT-X-BUT-Y** — "not because… but because", "it's not about X, it's about Y"
> ⛔ *"Not because we say so, but because 925 settlements do."*
> ✅ *"925 settlements say so."*

⚑ **WHY THESE FOUR AND NOT A LONGER LIST:** *all four survive a word blacklist, all four appear in
the product today, and all four are the product talking about itself instead of to a person. They are
`rule 3` of §③ wearing different clothes.*

---

## ⑥ THE MEMBERS MUST NOT SOUND LIKE EACH OTHER EITHER

⛔ **MEASURED: 17 different members post on the Wire in one cadence, and two of them posted the SAME
SENTENCE four days apart.** *That is not voice slop, it is a cast of one person with seventeen names.*

**A member's line passes §④ AND it is theirs:**

- **Length is a trait.** Somebody writes four words. Somebody writes forty. **The variance between
  members must exceed the variance within one member.**
- **Register is a trait.** Somebody is formal. Somebody swears mildly. Somebody uses no punctuation.
  Somebody types in lowercase. Somebody is always slightly annoyed.
- **Subject is a trait.** A welder does not write about "throughput". A researcher does not write
  "sorted mate".
- ⛔ **NO TWO MEMBERS SHARE A SENTENCE.** *`scripts/voice.mjs` fails on any duplicate reader-facing
  string across two different authors.*

---

## ⑦ WHAT THIS FILE DOES NOT TOUCH

**Numbers, states, field codes, currency, dates, and the eight state labels are DATA and they are
already correct.** *`Open`, `Held`, `Delivered`, `Verified`, `Settled`, `Disputed`, `Expired`,
`Returned` are the product's nouns. Do not make them chatty. §④(b) exempts labels.*

**Comments in source are exempt.** *They are for whoever works on this and they are allowed to be
plain about their own reasoning. `scripts/voice.mjs` skips them, the same way `jargon.mjs` does.*

---

## ⑧ HOW IT IS ENFORCED

| gate | what it holds |
|---|---|
| `scripts/jargon.mjs` | the word blacklist — **it stands, and it was never the problem** |
| `scripts/voice.mjs` | ⛔ **the four banned SHAPES of §⑤ and the duplicate-member-sentence rule of §⑥** — `walk` rule 20 |
| `walk` rule 21 | ⛔ **a heading that LOSES A WORD BOUNDARY when it renders.** *It needs a browser, so it lives in `walk.mjs` and not here* |
| `npm run walk` | runs all three |

⛔ **`scripts/voice.mjs` WAS DRIVEN TO FAIL ON THE OLD HOMEPAGE h1 BEFORE ITS PASS WAS BELIEVED.**
*A gate that has never failed is a gate nobody has tested.*
