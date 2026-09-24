# ROUND 27 · K1 · THE REFERENCE BASE, ASSEMBLED BEFORE A LINE WAS DRAWN

⛔ **`CLAUDE.md` §③: all three refero layers, never `styles` alone, and the base is assembled FIRST.**
*This file is written as the LAST act of the research so a half-finished pass never looks finished —
§⑥.*

---

## ① FLOWS — the journey, and it settled the SHAPE of the surface

**Searched:** `forgot password reset with emailed verification code` · `platform: "web"` · 16 results.

| flow | what it is | what it decided here |
|---|---|---|
| **`8522`** Wealthsimple — *Password reset with two-step verification* | 13 screens, a money product | **the confirmation pattern** — §② |
| **`3738`** Glorify — *Password reset via email code* | 6 screens | **code and new password on ONE screen** |
| `10489` Manus · `10903` Gladia · `1079` Peerlist · `1057`/`1059` TikTok | the same six beats | read, not taken |

⛔ **THE ONE STRUCTURAL DECISION THE FLOWS MADE AND I WOULD NOT HAVE:** *five of the six put the code
and the new password on ONE screen.* **The sixth — Wealthsimple — splits them and it is the worst of
the six to copy here**, because it sends the member to a page from a link in the email and this
product delivers a CODE, not a link. *A member with the email open should type six digits and a new
password once.*

⛑ **AND THE ONE I REFUSED, from TikTok `1057` step 5: "Unregistered email error".** *It is the exact
thing `whoOwns` was written to stop at the sign-in door — "a form that answers differently for a
known address is a membership list with a search box".* **Two of the six leak existence on this
screen. This one does not.**

---

## ② SCREENS — the concrete pattern, with the image OPENED

### ⛔ `79c3c43d-9204-4f17-bb8c-5c5961ae870e` — Wealthsimple, *Reset request confirmation*

*Opened. A back link, an H1, one card. Inside it: a **green-tinted panel above the form**, then the
form's own instruction, then the email field — **still filled, still visible**. The primary action
below the card has become **Resend email**.*

> ⛔ **THREE THINGS TAKEN, AND THE FIRST IS THE ONE I WOULD HAVE GOT WRONG:**
> 1. **THE FORM DOES NOT GO AWAY.** *My instinct was to replace it with a confirmation. Keeping it
>    means a member who mistyped the address can see the typo and fix it — **without the product
>    saying a word about whether either address exists.***
> 2. **IT QUOTES THE ADDRESS BACK, in bold, inside the panel.** *Same reason. The product asserts
>    nothing; the reader checks their own typing.*
> 3. **THE ACT CHANGES RATHER THAN DISAPPEARING** — "Send" becomes "Send it again".

⚑ **ITS SENTENCE IS ALMOST OURS ALREADY:** *"If an account exists with your email address, … we just
sent you an email with instructions to reset your password."* **Ours says the same and adds the two
facts a member actually needs: ten minutes, and once.**

⛔ **REFUSED: the card.** *A panel inside a card inside a page is three nested surfaces for one form.
This product's `Shell` is the frame and `Panel` is the tint — two, not three.*

### ⛔ `9ac3167f-cfb8-4c6c-9756-03ef974fab8f` — Glorify, *Enter code and new password*

*Opened. A dark column at left: "Go to back to Sign in", "Reset password", "Check your email for
code", then **Reset code** and **New Password** stacked, the password rule stated under the field
with a small info mark, one wide button, and at the foot "Didn't receive an email? Check your spam
folder too. Didn't get the code? **Resend the code**".*

**TAKEN:** *the two fields in one step; the rule stated **under the field it governs** rather than in
a tooltip; and the resend affordance **at the foot**, out of the way of the act.*
⛔ **REFUSED: the split-screen with a laptop mock and a five-star testimonial.** *A person locked out
of an account with money in it is not being sold to.*

---

## ③ STYLES — the visual direction, and **rule 5** picked it

**Searched:** `warm paper minimal authentication form with a tinted status panel`.

> ⛔ **RULE 5 — BUILD FROM THE REFERENCE FURTHEST FROM WHAT THIS PRODUCT ALREADY LOOKS LIKE.**
> *Four of the ten results are warm parchment, serif display, airy centred editorial — Delphi,
> Claude, Perplexity, Symbolic.* **Every one of them is a description of Pantara.** *Choosing one
> would be the "seventeen surfaces converged on a single template" failure, with a citation.*

### ⛔ `b7df8424-4714-4bb8-a4e1-48760f76d909` — **imgs.so**, *Sign in*

*"A stark white canvas and a tiny, centered login form floating in a large field of negative space …
a quiet command-line or utility-shell feel … typography small, compact, and highly functional …
pale gray input fields … the primary action compact and dark charcoal, the strongest contrast on the
screen without feeling heavy … almost no ornament."*

**TAKEN:** *the tiny cluster in a large field; small functional type; fields that recede; one
control carrying the only contrast; a monospaced detail as a system signal — which is this product's
`--font-mono` doing what it already does for codes and figures.*

⛔ **REFUSED, AND §④ IS THE REASON: its monochrome and its 8px radius.** *"Take structure,
composition, motion and code from a reference. Take palette, type and identity from Pantara. A
reference may never decide what colour this product is."* **Warm paper `#fbf9f7`, `--r-sm 14px`, and
the brand fill on the one act.**

---

## ④ MOTION — searched before a line of animation was written

**`search-motion-source` · react · `AnimatePresence height opacity panel enter`.**

| returned | MotionScore | taken |
|---|---|---|
| `motion://examples/react/exit-animation` | **S** | ✅ **the answer panel** |
| `motion://examples/react/base-toast` · `radix-toast` | S · A | ✗ — a toast is a thing that leaves; this answer stays |
| `use-presence-data` · `radix-context-menu` | A · S | ✗ |

⛔ **ONE MOVEMENT ON THIS SURFACE AND NO MORE.** *`STILL.md` already rules the door: "a sign-in form
that performs is a sign-in form asking to be admired, and the one thing a member wants here is to be
through it." **A reset is that with the stakes raised.***

**THE ONE:** *the answer panel arriving above the form is a real state change — the form did not
move, and something is now true that was not.* `exit-animation`'s `initial`/`animate`/`exit` on
height and opacity, set as that example sets them.
**CONDITION:** the request has been answered. **AMPLITUDE:** height 0 → auto, opacity 0 → 1, 200ms.
**AT REST:** ⛔ *the panel's resting state is its full height with its text served in the markup —
the animation is the transition INTO it, and under `prefers-reduced-motion` it is an instant swap.*
**GROUND:** warm paper `#fbf9f7`, which is what this surface is served on — not near-black.
