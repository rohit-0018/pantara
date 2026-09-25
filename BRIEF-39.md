# BRIEF-39 — THE PRODUCT STOPS CLAIMING WHAT DID NOT HAPPEN

> **LIFT:** *Two untruths, both about things a member is entitled to rely on. The control that sells a
> paid plan confirms a charge that was never made — it closes its own dialog, prints "it starts on the
> 1st", and nothing anywhere in this product can move a plan. And a professional registration that
> nobody has confirmed already opens licensed work and already raises a public score. This round makes
> the product stop saying either.*

⛔ **DRIVEN 2026-09-25 AGAINST `/Users/kirillpovarenkin/pantara-live`, IN THAT TREE, ON THAT DATE.**
**This is the FOURTH pass. Three cold reads scored the wider round 5/5/4 and killed its other two rows;
those two needed a founder ruling that does not exist yet, and they are CUT, not deferred silently.**

## ⛔ HOW TO READ A CITATION HERE

**You are committing to this tree while this brief is read, so a typed line number is a stale fact by
construction.** A typed `file:line` appears ONLY for a single line of product source under `src/` that a
row must change or must not break, and each carries the command that re-finds it. **Every count, every
"empty", and every line outside `src/` is DERIVED — the command is printed. Run it.** ⛔ **Anything you
cannot open, do not believe: say so in the row and take the tree's answer.**

---

## ⛔ HIS RULINGS THIS ROUND EXECUTES — VERBATIM, 2026-09-25

| | |
|---|---|
| **N2 stands on this** | **"Somebody else must confirm it"** — his words on the option he chose: *"a declared number gets recorded but opens nothing until confirmed."* |
| **N1 needs no ruling** | it rests only on his standing one: **beta moves REAL money** |

> ⛔ **WHAT HE HAS *NOT* RULED, AND NEITHER ROW MAY ASSUME: who performs an identity check.** *He asked
> for the tradeoff first. **Any row needing an identity vendor is out of scope for this round** — that is
> why this brief is two rows and not four.*

---

## ⛔ THE REFERENCE BASE — NOTHING IS DESIGNED COLD

**Both rows change what a member SEES, so neither may be drawn cold. These were opened, not listed.**

### For N1 — a control that commits you to money · refero

**ClassPass, "Update your plan" — `https://refero.design/pages/0860c4d3-992b-43d2-800e-1bc039d1549f`**
*(image opened 2026-09-25; refero page types: Confirmation · Billing & Plans)*

**What is actually on it, and it is the whole answer to this row:** the modal carries the plan, the
price, the credits, then **`Next cycle: Effective March 23, 2023`**, then a dense paragraph —
*"You will be charged monthly on the 23rd… By tapping the button below, you agree to the details
above…"* — and only then the button, whose label is **`Confirm plan change`**.

> ⛔ **THE COMMITMENT AND ITS DATE SIT IMMEDIATELY ABOVE THE CONTROL THAT MAKES IT, AND THE LABEL NAMES
> THE ACT RATHER THAN ANNOUNCING A RESULT.** *Ours does the opposite: it announces `Moving to {name} — it
> starts on the 1st` as a completed fact, after nothing happened.* **The reference does not tell us to
> build a charge. It tells us where the truth belongs relative to the button** — which is what this row
> can deliver today, with the truth being "this cannot be started yet, and here is what is waited on".

### For N2 — a claim that is shown but unearned · refero

**DoorDash, "Profile badges" — `https://refero.design/pages/d7c5c752-9d6b-4b2f-b811-44205818b867`**
*(image opened 2026-09-25; refero UX patterns: Empty State · Achievements & Awards)*

**What is actually on it:** two badge cards of identical shape. The first carries a **lock mark in a
circle**, a full-weight title, and its criteria listed in normal weight. The second is the same card
**rendered entirely at a reduced weight** — mark, title and every criterion in light grey.

> ⛔ **AN UNEARNED CLAIM KEEPS ITS FULL STRUCTURE AND ITS POSITION. IT IS MARKED AND DIMMED, NEVER
> HIDDEN, AND THE CRITERIA THAT WOULD EARN IT STAY LEGIBLE.** *That is exactly the shape for a
> registration a member has declared and nobody has confirmed: it is kept, it is visible on their own
> record, it is plainly marked as their own claim, and what would confirm it is readable.*
> ⚑ **AND IT SETTLES THE TRAP:** the dimmed card **still occupies its slot and is still counted on
> screen as a badge that exists** — while opening nothing. *Shown is not the same as earned, and this
> product currently conflates them.*

### What moves · motion.dev / Motion+

**Both rows change a control's or a card's content in place, so both cross a state boundary.**
⛔ **NO NEW EASING MAY BE INVENTED.** The only permitted source of a transition is the tree's own named
set — **derive it, do not type it:** `grep -n "cubic-bezier\|ease" motion.theme.ts` and
`grep -c "" motion.theme.ts`. **Use the named transition already used for a control changing state; if
none of them fits, say so in the row and stop rather than inventing one.**

**The condition:** the movement fires **only** on the member's own press or on the state actually
changing — never on load, and never on a value merely being read.
⛔ **THE AMPLITUDE FLOOR IS MEASURED ON THE GROUND WE SERVE, WHICH IS PAPER.** Derive it:
`grep -n "color-paper\|color-sunk\|color-ink" src/app/globals.css`. **On paper the luminance step goes
DOWN into the sunk tone, never up into white** — any figure quoted as measured on a near-black ground is
measured on a ground this product does not serve and must be refused.
⚑ **Open the Motion+ entry for a control whose content changes in place before drawing either state.**
*If the codex does not hold that pattern, record that it does not — round 37 already found and recorded
one pattern refero does not hold, and saying so is a result, not a failure.*

---

## THE ROWS

- [x] **N1 · THE CONTROL THAT SELLS A PLAN STOPS CONFIRMING A CHARGE NOBODY MADE**

  **THE END.** The control that offers a paid plan either starts it, or says plainly that it cannot be
  started yet and what is being waited on. **That holds in both directions — moving up to a paid plan and
  moving back down.** A member who presses it, signs out, and comes back the next day finds the same
  thing still true of their account.

  **WHY, DRIVEN.** Its confirm handler's entire body closes the dialog and flips screen state —
  `grep -n 'setDone(true)' src/components/Switch.tsx` — and the screen then renders *"Moving to
  {name} — it starts on the 1st"*, after a dialog that told the member *"It starts on the 1st and is
  charged monthly from then."* That file imports React, a portal, the motion library and the price
  table, and **nothing else: no act, no form, no network call.** Nothing in the product can move a plan
  either: `grep -rn "set tier" src scripts db` returns four lines and **all four are founder-run
  command-line scripts**, none an act a member can reach; every hit in `src/server/` only READS it. And
  there is no payment rail at all — every hit for a billing provider is the word meaning something else.
  ⛔ **On a beta he has ruled moves REAL money, this is the sharpest untruth in the product.**

  **ACCEPTANCE — it must be able to fail, and today it does.** Drive it as an ordinary free account.
  Open the premium room, press the control that starts a paid plan, and read exactly what is left on
  screen. **Then, and only then, use the two-phase procedure the traps name to put that same account on the
  top plan, sign back in, and press the control that moves down** — ⛔ *there is no downgrade control on
  screen for a free account: it sits at the bottom of the order, so nothing is below it to lose.* Then sign out, sign back in, and open the
  premium room and the step list again. Finally run `node scripts/act.mjs` and read its exit code
  **directly, never through a pipe**.
  · It FAILS if the screen ever said the move had happened, or named a date on which it would.
  · It FAILS if what the member was told does not match what is true of the account when they return.
  · It FAILS if the member is left without a plain statement of what is being waited on.
  · It FAILS in either direction — up or down.
  · It FAILS if `node scripts/act.mjs` does not exit 0 — **today it exits 0 at 24 WRITE · 25 DECLARE
    THEY DO NOT, against a ceiling of 27. ⛔ The ceiling may not be raised.** *Two of headroom is
    deliberate: the product's own declared-honest control shape is a legitimate answer here and this row
    does not pick between it and a refusal.*

  **TRAPS — NAMED, NOT SOLVED.**
  · ⛔ **This row must NOT add a way to grant a plan.** Whether issuing invitations stays something a
    member can buy is **BLOCKED on the founder**; building a control that grants the top plan decides it.
  · **There is ONE price table** — written after two plans were found priced twice, 41% and 78% apart.
    A price typed into a surface, or into this brief, is the fault that table exists to prevent.
  · **The product already owns the honest shape** for a control that cannot act: the money-out path names
    what is missing, says paying third parties is a different regulated product with different onboarding,
    and names who it waits on. A second way of saying the same thing is the fault, not the fix.
  · **The control census has a blind spot:** it sees the product's own act button and not a raw `<button>`,
    so the gate can be green through the gap rather than through the fix.
  · **Granting a plan by hand costs the two-phase procedure the last round paid for:** the embedded
    database will not take the write while the dev server holds its folder — sign in, stop the server, set
    the plan, start it, reuse the session.
  · **The paid steps of the step list read the plan column and the premium room draws from that same
    list.** Changing what the control SAYS is not a change to what the plans sell. **This row does not
    touch the second thing.**

- [ ] **N2 · A DECLARED REGISTRATION IS KEPT, AND OPENS NOTHING UNTIL SOMEBODY ELSE CONFIRMS IT**

  **THE END.** A member working in a field the law licenses can put their own registration number on
  their own record, **it is kept, and they can read it back there.** Until somebody other than the member
  has confirmed it, it opens **nothing**: it does not let them take the licensed work, it does not move
  their public score, and every place showing it says plainly it is the member's own claim that nobody has
  confirmed. **That is as true of the registrations already sitting on seeded records as of one typed
  today.** What the product tells members about how a registration reaches a record says the same thing
  the product actually does. ⚑ **And no job a member could READ before this round becomes unreadable** —
  the registration is removed from the score only if that stays true; otherwise name it for him and stop.
  ⛔ **AND HIS STANDING RULING SURVIVES: the profile half's own total stays 30 and its six grounds stay
  six — the registration ground REMAINS, simply unheld until somebody else confirms it.** *It FAILS if the
  checks-plus-profile figure a member can reach is no longer 50.* ⚑ **Driven: the two halves are 20 and 30,
  and the profile half is exactly six grounds of five. Deleting the sixth caps it at 25 of a stated 30 —
  permanently unreachable — and drops his figure to 45.**

  **WHY, DRIVEN.** The product does the opposite in both directions at once. **A string nobody confirmed
  already opens the work:** ask the product's own take-refusal list for the seeded member `pieter`, whose
  record carries `SRA SPECIMEN-0002`, against an open Legal job — it returns **zero refusals**, he is
  offered it; the same call for a member with no registration returns *"Legal is licensed"*, whose stated
  way out is *"A registered credential on your profile"*. Meanwhile `node scripts/credentials.mjs` exits
  0 saying of those very strings that **none is the shape a real register issues** — *"invalid on sight
  and could not belong to anybody"* — and **15 members wear one**. ⛔ **In the other direction no real
  member can ever hold one:** the record loader hardcodes an empty registration list for every account
  that walked in, the update path never revisits it, and the profile act refuses the field outright. **So
  the refusal's own instruction points at something no member in this product can do.** ⚑ **And nowhere to put one: no
  migration adds a professional-registration column — derive it, `ls db/migrations/ | tail -3` — so the
  sign-in `credentials` TABLE is not it and a new migration is needed. This is not a loader-only fault.**

  **ACCEPTANCE — bounded to what the product can actually perform.** ⛔ **Bound it to Legal and Security
  & Audit** — driven, those are the two licensed fields with takeable work, 9 open jobs each, while
  **Compliance is shut at 0 takeable of 43, so no Compliance refusal can be reached and no acceptance may
  name it.**
  · Ask the product, for each of the 15 members wearing a registration today and each open job in those
    two fields, whether the take is offered. It FAILS if it is offered to anybody whose registration
    nobody has confirmed.
  · ⛔ **PIN THE POPULATION FIRST, or the comparison reads green against different people.** The fifteen
    wearing a registration today are `ines priya chidinma mateo pieter anand meera finn esther rania
    kasper arjun thameside blackwater meridian`. **It FAILS if they are not the same fifteen afterwards.**
  · **Read the public score of each of those 15 before and after.** It FAILS if any still counts an
    unconfirmed registration as a filled ground. **Read `ines`'s trust card specifically** — it FAILS if
    its profile half still counts that registration toward the public figure.
  · Then, as an account that walked in through the front door, put a registration for one of those two
    fields on your own record and read three things — the record, the refusal on an open job in that
    field, and the trust card. It FAILS if the registration is not kept. **It FAILS if it is not visible
    on that account's own record.** It FAILS if any of the three shows it as anything but the member's own
    unconfirmed claim. It FAILS if it opens the work. It FAILS if the public score moves.
  · Read what the product tells members about how a registration reaches a record. It FAILS if it still
    says a member cannot write one.
  · **It FAILS if any job a member could read before this round has become unreadable.**

  **TRAPS — NAMED, NOT SOLVED.**
  · ⛔ **THE FIXTURE DEALS REGISTRATIONS OFF THE SHARED RANDOM STREAM WITH TWO DRAWS** — a coin flip and
    a pick. **The draw COUNT may not change**: a marker goes on the value, never into the roll. *This is
    the same mechanism that got the seeded-identity row CUT from this round, and it is live here too.*
  · ⛔ **The word "credentials" names THREE unrelated things in this tree:** the sign-in table of email,
    password hash and when the emailed code was entered · the list of professional registrations on a
    record · **and `Credential.tsx`, the exportable proof a member makes FROM delivered work, whose button
    is the primary action on the very page this row drives.** A row written into the table clears nothing.
  · ⛔ **THE LICENCE TEST IS THREE REGULAR EXPRESSIONS AND THEY ARE NOT THE SAME SHAPE — the desk got this
    wrong and a reader caught it.** Two are anchored to the FRONT of the string; **the third, which governs
    Security & Audit — one of the exactly two fields this acceptance drives — is NOT anchored and matches
    anywhere in free text.** *So a member typing "I have audited books for ten years" clears that gate
    today.* **The looser case is the worse one. Derive all three before touching any:**
    `grep -n "sra:\|fca:\|audit-firm" src/lib/escalation.ts`
  · **The gate that fails on credential-shaped literals measures the FIXTURE, not the database**, and
    passes today only because every seeded registration is a specimen. A real-shaped string a member types
    is outside what it can see.
  · **The trust card is split against itself on this exact point:** its identity half tells the member
    *"Checks somebody else ran. Nothing here is self-declared"*, while its profile half counts a non-empty
    registration list as a filled ground worth points. **His ruling settles it against the profile half.**
  · ⚑ **Money leaving the product is already built on this distinction — follow it rather than invent
    one:** the payout destination's proof field stays empty until a partner sets it, and its own note is
    that a valid account number for somebody else is still valid.
  · ⛔ **WHO may confirm a registration is NOT settled and is NOT this row's to settle.** The row ends at
    *recorded, shown as the member's own claim, opening nothing*.
  · **The eight-field profile act and the member-facing disclosure sheet are two homes for the same rule
    and they currently agree.** His ruling overturns BOTH. Changing one leaves the product telling a
    member something it no longer does.

---

## ⛔ CUT FROM THIS ROUND, AND WHY — SO NOBODY THINKS IT WAS FORGOTTEN

| cut | why |
|---|---|
| **The seeded records claiming an identity check** | 47 of 65 seeded members say their identity is checked and **no check was ever run on any of them**. He has RULED the answer — *"say plainly it was seeded"* — but three cold reads killed the row: the fixture's random stream is consumed in call order, so editing its draws re-rolls unrelated seeded data, and the product's own boundary between invented and real cannot be read on a cold process. **It returns as its own round.** |
| **The identity check standing in front of money-touching acts** | He RULED *"at the first money-touching act"*, but the product cannot answer whether an act touches money — 26 of 29 acts stand behind ONE gate that proves an email address, not a person. **And the row cannot be written until he rules WHO performs the check.** The tradeoff paper he asked for is written and waiting. |

## § AUDIT

*Late findings land here as `- [ ] § AUDIT` lines. An open audit line blocks the round's close.*
