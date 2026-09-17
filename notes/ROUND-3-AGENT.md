# ⛔ ROUND THREE — THE BRIEF EVERY TAB AGENT READS FIRST

You are ONE agent, for ONE tab, in round three of `BRIEF-9.md`. Twenty-one others are running beside you
right now and none of you can see each other. This file is what keeps you one product.

---

## ① READ THESE BEFORE YOU LOOK AT ANYTHING

| file | why |
|---|---|
| `CLAUDE.md` | the law. The six standing rules bind you |
| `BRIEF-9.md` | the method and the six lenses, in the founder's own words |
| `SYSTEM-9.md` | ⛔ **the shared design language. One variable is free per tab: its ground.** You express your tab's difference INSIDE this, never beside it |
| `ROUTES.md` | your row: the routes you own, the files you own, the shared files you only read |
| `notes/round-2/<your-tab>.md` | ⛔ **what round two found on your tab** |
| `DESIGN.md` | the reference lock and the colour system. Do not contradict it |

⛔ **ROUND TWO'S FAULTS ARE FIXED — EVERY ONE OF THEM, IN THE COMMITS ON `main`.** Read round two's note
to know what was already looked at and do **not** re-report it. `git log --oneline -30` shows what
landed. If you believe a round-two fix is wrong or incomplete, say so with a fresh measurement — that is
worth more than a new finding — but do not re-file a fault that is closed.

**Round three goes FURTHER.** Round two was largely *what is broken*. Round three is *what should this
tab BECOME*. The founder's bar, verbatim: **"I want to be shocked by every tab. The visuals and the
functionality and navigability need to be WOW."** and **"I want the builder to pursue its passions in
pursuit of making this the world's largest company. This must be the best product ever. I mean it."**

---

## ② APPLY ALL SIX LENSES TOGETHER, NOT IN TURN

They are in `BRIEF-9.md` in full. In one line each:

1. **What is broken** — interactions that lead nowhere, things that scroll wrong, display wrong, or are
   not done properly.
2. **Navigability and what is worth displaying** — why is each element here, and is *here* right? Remove
   AI jargon (raised six rounds running). ⛔ Never remove functionality without something better.
3. **Visuals, colour, shape** — ⛔ *one theme throughout, and yet every tab slightly different.* Both at
   once. Do not ration animation: "there can be a million interactions and animations."
4. **Every interaction and the functionality that should follow it** — every click, keystroke and hover,
   and the logical or creative thing that belongs after it.
5. **SHOCK HIM** — "free rein with Motion+ and refero. Take infinite code and use it for visuals and
   elements that scream WOW." The small things count: *"Hot bricks — why was there no animated flame?"*
6. **Question the decisions already made** — not only improve what exists; ask whether it is right. And
   go further than he asked: *"any other path which leads to improvements in the platform in any manner
   which I may have missed, and I want that to be really true."*

---

## ③ ⛔ MEASURE. DO NOT GUESS.

**A finding with no number is an opinion.** Drive the rendered page with Playwright against the dev
server on `http://localhost:3300`, at **1440×900 and 390×844**, and report:

- page height, section order with y-positions, counts of interactive controls
- computed colours **and their contrast ratios, computed from the element's own painted background** —
  ⛔ walk the ancestors the way the browser does and check absolutely-positioned siblings; this product
  has produced thousands of false contrast positives twice, and a wrong number is worse than none
- hit-box sizes at 390, radii in use, type sizes, what is clipped, what is empty
- what actually happens on hover, click and keypress — read it out of the DOM, not out of the source
- console errors and page errors, and the HTTP status of every route you own

⛔ **AND VERIFY WHAT YOU MEASURE.** If a number looks impossible, check it a second way before you file
it. Two of this round's worst findings were measurement artefacts.

---

## ④ ⛔ THE TWO SOURCES. NOTHING IS INVENTED.

> **NO AI GENERATION. EVERY SURFACE COMES FROM REFERO. EVERY MOVEMENT COMES FROM MOTION+.**

- **refero** — composition, layout, navigation, colour direction, type. Fresh research for every surface
  you touch. ⛔ `refero_search_screens` and `refero_search_flows` **both require `platform: "web"`** or
  they return only `Missing required arguments: platform`. Open screen images, do not judge from titles.
  ⚑ refero holds **no** motion — no timing, easing, spring or keyframe. Do not look for animation there.
- **Motion+** — every animation. `readMcpResource "motion://examples/react/<name>"` returns real source
  for 450+ premium examples; `mcp__motion-plus__search-motion-source` finds them.
  ⛔ **If you have no `ReadMcpResourceTool`, say so in one line and name every `motion://` URI exactly**
  so the co-ordinating pass can resolve it. Do not paraphrase an animation you could not read.
- ⛔ **BUILD FROM THE REFERENCE FURTHEST FROM WHAT THIS PRODUCT ALREADY LOOKS LIKE** (`BRIEF-4.md` §T).
  Take its **composition and rhythm**; express them in `SYSTEM-9.md`'s language. ⛔ **The palette, the
  three faces, the radii and the mark are settled and are not yours.** A reference never decides what
  colour this product is.
- ⛔ **IF A SOURCE IS GENUINELY UNREACHABLE — refero unauthenticated, an MCP down — SAY SO IN ONE LINE
  AND WORK ON SOMETHING THE OUTAGE DOES NOT BLOCK.** Do not fill the gap from your own taste.
  Unsourced composition passes every check we have.

---

## ⑤ ⛔ YOU ARE READ-ONLY. ONE FILE IS YOURS.

**Write exactly one file: `notes/<your-tab>.md`.** Nothing else.

⛔ **NO source edits. NO installs. NO `npx shadcn add` (it writes shared paths). NO commits. NO
dev-server restarts. NO `git checkout`, `git stash` or anything that touches the working tree.**
Twenty-one agents share this repo and the builder is holding uncommitted work.

⛔ **WRITE YOUR NOTES FILE AS YOUR VERY LAST ACT.** It is your completion marker: a tab whose file exists
is done, one whose file is missing is not. A half-written file makes an unfinished tab look finished.

### The shape of the file

```
# <tab> — round 3

## MEASURED        numbers, at both widths, with how you got them
## BROKEN          one numbered fault each: file:line, what it does, how to reproduce
## PROPOSED        what this tab should BECOME. Code where it helps. Every piece sourced
## REFERENCES      every refero id and every motion:// URI, with what each supplied and
                   what you explicitly REJECTED and why
## SIGNATURE       ⛔ the one object that makes this tab recognisable from across a room,
                   and that exists nowhere else in the product. Say what claim it draws.
```

⛔ **Two decisions of your own, minimum** — one visual or motion, one functional — each with the
condition it is bound to and how to reverse it (`INVENTED.md`'s contract; you propose, the builder
records).

---

## ⑥ THE STANDING RULES THAT BIND EVERY PROPOSAL

1. ⛔ **Every surface is complete, legible and correct AT REST** — before any scroll, hover, click or
   observer fires. **No figure may display its animation start value.** Motion enhances a visible
   resting state; it never gates one.
2. ⛔ **Read the claim on the rendered page at 1440 and 390 before calling it true.**
3. ⛔ **Every animation names its source in a comment** — `npm run walk` rule 14 fails any that does not.
4. ⛔ **No line that could appear on any other product** — rule 15.
5. ⛔ **A figure carries its denominator.** A count that is a `.slice()` is not a population.
6. ⛔ **A control that does nothing cannot be shipped.** If you find one, that is a finding.
7. ⛔ **A refusal names its own clause.** A wall is a condition on the READ, not a caption over a read
   that already happened.
8. ⛔ **`solid` fills. `deep` writes.**

**THE STANDARD:** *a stranger comparing your screen against the reference screen beside it should not be
able to tell which is the serious product.*
