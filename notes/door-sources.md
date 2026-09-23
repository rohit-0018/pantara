# ROUND 22 · E1 — THE REFERENCE BASE, ASSEMBLED BEFORE A LINE WAS WRITTEN

**§LAW 5: the base is assembled FIRST and the session's ledger shows it.** ⚑ **The brief names the
layer this round lives in and it is the one this build has used least: `flows`.** *A stranger moving
through eight questions into a product is a JOURNEY, not a screen.*

---

## ① FLOWS — the journey, which is this round's layer

**Flow `799` · Dribbble · "New user signup and onboarding" · 18 steps.** *The longest sign-up flow in
the set and the closest in shape to ours: landing → account → **username validation** → profile
basics → **two intent questions** → recommended follows → **the profile itself, in a limited
account state**, with a banner saying what is still missing.*

⛔ **THE THREE THINGS TAKEN, AND EACH ANSWERS A CLAUSE IN `E1`:**

| step | what it does | what Pantara takes |
|---|---|---|
| **5 · "Username validation error"** | the handle is checked and refused **inside the form**, not at the end | ⛔ **`E1`'s own clause — "checked AT THE MOMENT OF TYPING, not on submit"** — *"a funnel that takes eight answers and then refuses the first one is the worst failure this surface can have."* The reference does it one step in; ours does it one keystroke in |
| **11–14 · the intent questions** | *"Are you here to hire?"* → *"Are you a designer?"* — **two questions that change what the product shows you**, asked in the funnel rather than in settings | our eight are the same kind of question, and **three of them already decide which rooms a member clears** — `Onboard.tsx` computes that live and correctly, and it is not touched |
| **17 · "Profile landing (limited account)"** | the funnel ends **on the member's own profile**, in a state that says what is not finished yet | ⛔ **the arrival is the record, not the Market.** *The final control is a plain `href="/market"` link today — it lands a brand-new member in somebody else's marketplace instead of on the row they just created.* **`E5` is the "what is still locked" half of the same screen** |

⚑ **AND WHERE WE DEVIATE, DELIBERATELY: Dribbble creates the account FIRST and asks afterwards.**
*Ours asks first and creates at the end, because three of the answers decide what the member may see
and `Onboard.tsx` already computes that from live answers.* **The cost is that the last press has to
do more, and that is what `E1` is: the last act, not a link.**

## ② SCREENS — the concrete pattern, image OPENED

**`4c8c0436-a18c-4ba0-a603-81d00548d80c` · Dribbble, "Sign up to Dribbble" · opened at full size.**

⛔ **THE REFUSAL IS SAID TWICE AND IN TWO REGISTERS, AND THAT IS THE BORROW.** *A summary line above
the whole form — **"Username has already been taken"**, in the error hue, where a reader who pressed
the button is looking — **and** the field itself carrying a mark beside its label and a tinted
ground.* **One tells you the form failed; the other tells you which field.** *Neither alone is
enough: the summary without the field is a hunt, and the field without the summary is a change you
can scroll past.*

⚑ **WHAT WE DO NOT TAKE: the tinted ground.** *`BRIEF-14`'s rule — a ground on every member of a set
distinguishes nothing — and this product's own idiom is a rule in the state hue, not a fill.* **The
mark and the sentence stay; the wash goes.**
⛔ **AND THE REFUSAL SAYS WHAT WOULD MAKE IT PASS (§G11), WHICH THE REFERENCE DOES NOT** — *"taken"
is a verdict; "taken — try another" is a verdict with a door in it.*

## ③ STYLES — visual direction

**Not re-derived.** `src/app/globals.css` and `src/lib/palette.ts` are settled, and §④ of the law file
forbids a reference deciding what colour this product is. *The state hues this row spends —
`--color-delivered` for a refusal that is not an error and `--color-verified` for a handle that is
yours — are the product's own, already carried by `StateMark` and the `Approve` tick.*

## ④ MOTION — from the codex, not from memory

**Searched:** *"inline field validation state change"* and *"progress bar steps and arrival
confirmation"* both returned **nothing** in the Motion codex, which is worth writing down: **the
codex has no pattern for a form verdict**, so the honest answer is the product's own.

✅ **`motion://examples/react/animate-presence-modes` — MotionScore S.** *`mode="wait"` swaps one
child for another and waits for the exit before the enter — which is exactly a field's verdict moving
through **checking → taken → yours**, and it is the same mechanism `WireClock` already uses for the
word beside its figure and `Tally` uses with `popLayout`.* **One grammar for a figure or a word that
replaces another, already in this tree.**

⚑ **ALSO RETURNED AND NOT USED, named so the choice is a choice:** `usePresenceData` (A — the verdict
carries no direction), `toast-stack` (S — a stack of notifications is not one field's answer),
`ios-app-folder` (B).

⛔ **AND THE RULE THAT DECIDES THE REST: the funnel's motion is PROGRESS and ARRIVAL, and both are
earned events.** *`Onboard.tsx` already lands a tick on a completed step, sourced in its own header.
Nothing new moves until the member exists.*

---

⛔ **WHAT IS FORBIDDEN IS INVENTING FROM A BLANK PAGE, NEVER DEVIATING FROM THE REFERENCE.** Three
deviations are recorded above, each with the reason it beats the reference here: the arrival is the
member's own record rather than a marketplace, the refusal carries what would clear it, and the
tinted field loses its wash.

---

# ROUND 22 · E4 — THE EDITOR'S BASE

## SCREENS — searched *"profile settings edit fields inline save confirmation"*

| screen | what it does | what Pantara takes |
|---|---|---|
| **`911db660`** · Fingerprint | *"stacked form cards … **save each section independently**"* | ⛔ **the shape of the API**: one field per request, named. A whole-object write would let a caller send a key nobody put on the form |
| **`c64d43f5`** · Rox | a side sheet listing **labelled profile fields whose values are edit inputs in place** | the row IS the control — which is what lets the editor be the answer sheet rather than a second screen |
| `d146bb41` Netflix · `c7341752` Kickstarter · `b9b45bd2` HBO Max · `cbdd8b5b` Medium | all four send the member to a separate `/settings/profile` | ⛔ **NOT taken, and this is the deviation worth naming.** *A settings screen is a second place the same facts live, and it can disagree with the first.* **Pantara's record already draws every answer as a labelled row, so the row becomes the control** |

⚑ **AND ONE THING THE REFERENCES ALL HAVE THAT WE REFUSE: a single `Save` for the whole form.**
*Fingerprint's per-section save is the closer pattern and even that batches.* **Here each row writes
one column and says which — `Written · members.bio` — because this product has named the rows an act
writes since round three.**

## MOTION

**`motion://examples/react/animate-presence-modes`, MotionScore S**, already the base for `E1`'s
handle verdict: `mode="wait"` swaps one child for another and waits for the exit. *A row's state
moves through **idle → saving → saved**, which is the same shape as a verdict moving through
**checking → taken → yours**.* **One grammar for both, and it was already in the tree.**

## AND THE ONE THING THE SCREENSHOT FOUND THAT NO GATE DID

⛔ **At 390 the label column was 200px of a 350px column.** *Every input truncated mid-word and the
twelve field chips stacked one per line down a 130px gutter.* **`.prow` stacks below 560.** *Rule 2:
look at the rendered screen at 1440 and 390 before calling anything done.*
