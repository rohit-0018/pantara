# ROUND 21 · D6 — THE REFERENCE BASE, ASSEMBLED BEFORE A LINE WAS WRITTEN

**§LAW 5: the base is assembled FIRST, captured, decomposed to numbers, and the session's own
ledger shows it. A design act with no reference base is INCOMPLETE.** *This file is D6's.*

⛔ **ALL THREE REFERO LAYERS, NEVER `styles` ALONE** — `styles` is visual direction and explicitly
does not cover dashboards; `screens` is the concrete pattern; `flows` is the journey.

---

## ① SCREENS — the concrete pattern, image OPENED

| screen | what it is | what I took |
|---|---|---|
| **`76eab7dd-1e39-4dce-9832-4c3b21e4239f`** · Cushion, `cushion.so` — *"Centered modal composer … with tags and mention autocomplete"* · **image opened at full size** | The composer's footer carries three controls in one row: an audience/category pill (`💬 General ⌄`), a **`⊕ Tag someone`** button, and the primary `Post` beside a quiet `Save draft`. Pressing *Tag someone* drops a **small search popover under the control** — one `Search people…` field over a list of one row per person, each an avatar square and a name. | ⛔ **TAGGING IS A CONTROL, NOT A SYNTAX.** The decisive borrow. A product where the only way to name somebody is to know that `@` does something has not shipped the feature — which is `npm run reach`'s own rule, and the argument `PostCard.tsx:385` already made for the Analyst tag. The popover sits **under the control that opened it**, not in a corner. |
| `5bc943cb-b9b6-4160-8306-119c180509fb` · Nextdoor | mention and attachment icons sit in the composer's footer beside Post | confirms the position: the tag control belongs in the **act row**, beside the audience, not above the text |
| `70e76d3e-b157-4494-8142-652bfe1bbec9` · Dropbox comments · `e76c66ba-…` Huddlekit | mention autocomplete inside a comment drawer | ⚑ **REJECTED for the composer**: both are type-`@`-to-summon with no visible control. That is the pattern this product's own reach rule refuses. |

## ② FLOWS — the journey

**Flow `12512` · Cushion · "Channel Post Creation" · 7 steps.** *Draft → **open Tag someone** →
**search a person** → **the person is added and shown as a tagged participant in the composer** →
confirm the destination channel → Post → the post appears in the timeline with a confirmation.*

⛔ **STEP 5 IS THE ONE THE PRODUCT DID NOT HAVE: *the selected person is shown as a tagged
participant in the composer*.** Pantara's composer already has steps 1, 6 and 7 — the draft, the
audience selector, and the `Posted` card that names the rows it wrote. **What was missing is the
whole middle: choosing a person, and seeing before the press who the post will name.**

⚑ **AND WHERE PANTARA DEVIATES, DELIBERATELY: Cushion's tagged participant is a chip and nothing
else.** Ours says what will be STORED and what will stay as words — because this product's
composer has said what act writes what row since round three, and a reference that silently fails
to resolve is exactly the defect D6 exists to fix. *Round fifteen's rule: the consequence is the
label, stated before the press, in figures.*

## ③ STYLES — visual direction

- **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991` · 19–86** — *"crisp 1px horizontal rules, tight tabular
  alignment … small dot markers and thin dividers as understated interface details"*. **Taken: a
  named thing inside prose is a RULED token, not a coloured pill.** The mention wears a 1px
  underline in the member's own ink and nothing else — no ground, which is `BRIEF-14`'s rule
  (*a ground on every member of a set distinguishes nothing*) applied to a run of text.
- **`a0f473eb-…` · Operate** — *"ledger-like … thin and inset borders, flat yet tactile"*.
  Confirms the popover: a flat surface, one hairline, no drop shadow.
- ⛔ **NOT TAKEN: every palette decision.** `src/app/globals.css` and `src/lib/palette.ts` are
  settled and §④ of the law file forbids a reference deciding what colour this product is.

## ④ MOTION — the popover, from the codex and not from memory

**`motion://examples/react/base-menu` — "Base UI: Dropdown menu", MotionScore S**, fetched as
source through the Motion+ MCP (`search-motion-source` → `ReadMcpResourceTool`). Its numbers,
taken exactly:

```
initial {opacity: 0, scale: 0.85} → animate {opacity: 1, scale: 1} → exit {opacity: 0, scale: 0.85}
transition { duration: 0.2 }              style { willChange: "transform, opacity" }
items: whileHover/whileFocus → highlight ground · whileTap { scale: 0.95 }
```

⚑ **THE PACKAGE IS NOT INSTALLED AND THE PATTERN IS.** *Base UI is the example's harness, not its
motion.* **Runtime dependencies stay where `BACKEND.md` prices them** — the popup is a plain
element under `AnimatePresence` with those five numbers on it.
⛔ **AND `whileFocus` IS KEPT, WHICH IS THE HALF A COPY USUALLY DROPS** — the list is arrowable, so
the highlight has to follow the keyboard as well as the mouse.

**Also returned and NOT used, named so the choice is a choice:** `radix-dropdown` (MotionScore A —
lower, and the same shape), `radix-context-menu` (no exit animation; its own note says
`ContextMenu.Root` cannot be controlled), `swipe-actions` (a gesture, not a menu).

---

⛔ **WHAT IS FORBIDDEN IS INVENTING FROM A BLANK PAGE, NEVER DEVIATING FROM THE REFERENCE.** Two
deviations are recorded above and both are Pantara's own answer beating the reference's: the chip
row states what will be stored, and the mention is a ruled token rather than a pill.
