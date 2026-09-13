# ROUND TWO — his verdict on what you shipped, every word of it

*"I have seen some of the difference and I do like it… it keeps getting better… good job."* **The
direction holds. Finish lines 7 to 12 of `PROGRESS.md` first, then work this list. Tick each line here
in the same commit as the work, exactly as before.**

⛔ **He said it and it governs the whole round: *"a lot more refero needs to be used."* Fresh research
per surface. Take lumps of code from the references and adapt them rather than designing from your own
head. Where a reference has an animation you could not better, copy it.**

---

## A · THE WRITING — IT STILL READS AS AI

- [x] **A1 · `"the rest of the text in the platform is AI jargon 101, and easy sound like AI"`.** The
  titles are mostly fine. **Everything else is not.** Every caption, every helper line, every empty
  state, every tooltip, every button subtitle, every label that explains a label. **Go through all 41
  routes and cut it to plain, direct, specific English.** *If a line could appear on any product, delete
  it. If it explains what the reader can already see, delete it. If it reassures, delete it.*
- [x] **A2 · Delete the small green dot on the home tab reading `"Nobody scores their own work"`.** *His
  word: irrelevant.*
- [x] **A3 · The home headline becomes exactly three lines, the third in the orange:**
      **`Say what you want.`** / **`Take what you want.`** / **`Achieve anything you want.`**
- [x] **A4 · Premium's heading becomes something with his tone, his example:**
      *`"Pay extra to make extra, logical no?"`* **Write it in that register.**

---

## B · THE SMALL CIRCLES AND THE SAMENESS

- [x] **B1 · `"that small circle is AI generated"` — remove the small status circles.** *He has now said
  it twice. Carry the state some other way: the label alone, a rule, a shape, a weight, the card's own
  edge. No small coloured dot anywhere in the product.*
- [x] **B2 · `"a lot of the shapes in the image attached have the same design, and even though their
  colours are different we could do a lot of stuff with their designs"`.** The brick cards are one shape
  in twelve colours. ⛔ **Make the card design itself carry meaning** — state, age, price, urgency,
  whether it is marked down, whether it is frozen. *Different silhouettes, not only different fills.*
- [x] **B3 · BUG: on those cards `"the bar which says disputed or delivered lags out of the boxes"`.**
  *The status chip overflows its card. Fix it and add the case to `npm run walk`.*

---

## C · THE BUGS HE FOUND

- [x] **C1 · The header's cursor light does not track the cursor.** *`"there is a gap between where the
  cursor is and where the effect takes place"`. Fix the offset so the light sits under the pointer.*
- [x] **C2 · NETWORK: filtering by Reach, Rooms, Fields or Growth `"pulls me back up to the top of the
  screen"`.** *Preserve scroll position across an arrangement change.*

---

## D · SURFACES HE NAMED, EACH WITH ITS OWN INSTRUCTION

- [x] **D1 · THE WIRE — `"it looks bland… too text heavy… be more creative for how the wire is designed
  and how it looks"`.** ⛔ **Redesign it from fresh screen research.** *A feed is the most-studied
  surface in the corpus; go and look at the good ones. More motion, less prose, more to look at.*
- [x] **D2 · THE WIRE — people can set a profile picture from any image, and can post images.** *Both
  are missing and both are ordinary.*
- [x] **D3 · THE INBOX — `"the inbox should be the first thing you see centre view, think where the eye
  lands and the stuff refero teaches"`.** *The conversation is the subject. Everything else is around it.*
- [x] **D4 · PANTARA ANALYST — `"the textbox maybe with cool animations centre, with usage and credit on
  some other part which is positioned in the smart manner"`.** *The box you type in is the surface.*
- [x] **D5 · THE SOCIETIES — `"ultra high level animated cards for each society"`, and ⛔ some societies
  show NO data at all** because everything in them is private. *A private society's card must be
  designed as its own thing, not a card with empty fields.*
- [x] **D6 · THE NETWORK GRAPH — `"could still be made cleaner in display and animations"`.**
- [x] **D7 · THE CONSENSUS — `"charts… are often not interactive… a lot more animated data display
  options"`.** *Every chart in the product responds to the pointer and tells you the value under it.
  Research chart interaction specifically.*

---

## E · THE THINGS THAT APPLY TO EVERY SURFACE

- [ ] **E1 · `"the layout of some tabs could be more creative as a lot of them look very similar with
  the same header"`.** ⛔ **Break the sameness.** *A feed, a map, a ledger, a room and a pricing page
  should not share one template. Each place earns a composition that fits what it is for.*
- [ ] **E2 · `"we are still lacking many animations throughout"`.** *This is the third time he has said
  it. Every interaction answers, every arrival moves, every state transitions.*
- [ ] **E3 · `"a lot of the sections in the platform are still text heavy"`.** *Draw the figure, delete
  the sentence.*
- [x] **E4 · `"think about the logo it has chosen and more it can do with that in terms of the
  platform"`.** *The mark and its colours worked into the product deliberately.*
- [ ] **E5 · `"think more creatively in how certain things should be positioned and why"`.** *Placement
  is a decision with a reason, on every surface.*
- [ ] **E6 · `"more visuals and cleaner elements and more unique elements and navigation"`.** *Including
  refero's 3D and hyperrealist material, placed where it earns its place.*

---

## F · HOW TO WORK

⛔ **Do not stop and report. He said you `"stopped for no reason"`.** *Finish 7 to 12, then A through E,
then say what is left and why in one paragraph.*

**Compaction is free: everything is committed with its line ticked, `CLAUDE.md` is re-injected, and you
resume at the first unticked line here or in `PROGRESS.md`.**

**Keep 3300 up. Commit per line. Read the rendered screen at 1440 and 390 before ticking anything.**

---

## G · THE FRONT FACE, AND THE THINGS THAT ARE SIMPLY MISSING

- [ ] **G1 · ⛔ BUILD THE FRONT FACE — the landing page a stranger sees BEFORE they have an account.**
  *His words: "we should be able to see an ultra high level visual front face… think landing page, here
  we can use refero to the max, and add a lot of super cool ultra realistic animations here."*
  ⛔ **THIS IS THE ONE SURFACE WHERE SPECTACLE IS THE CORRECT ANSWER.** A landing page is visited once
  and has to decide somebody. **Nothing about terminal restraint applies here.**
  **Research it hard.** *Driven and waiting for you: `refero_search_styles "3d hyperrealistic landing
  page hero animation"` returns **Lusion · OHZI Interactive Studio · Desktop.fm · Krea · Poly ·
  Anything**, and `"product landing page scroll animation immersive"` returns **Wayfinder · Superlative**.
  `refero_search_screens "landing page hero sign up" platform:"web"` returns **2,698** screens including
  suno.com, lovable.dev and portrait.so.* **Open them. Take the code.**
- [ ] **G2 · A log out control in the bottom left**, in the rail under the account, which takes you to
  the front face. *That is what makes the front face reachable and testable.*
- [x] **G3 · A clear follow button on every profile**, and ⛔ **the profile pictures of who follows this
  person, the way X shows them.** *`refero_search_styles "social profile follow followers avatars"` →
  **X · Threads · Portrait · Zora · Relate dot App**. `refero_search_screens "profile followers list"` →
  **4,649** screens including twitter.com, x.com and medium.com.*
- [ ] **G4 · Moving elements on the Market and anywhere the record is live.** *His words: "there can be
  moving elements on some of the tabs like the market." `refero_search_styles "live ticker moving data
  marketplace"` → **OpenSea · Rarible · Uniswap Cup · Relate dot App**.*

### ⚑ EIGHT MECHANISMS, PROPOSED WITH THEIR EVENT AND THEIR REFERENCE

**Every one is bound to something real happening, which is the only bar. Build these and derive more.**

| the mechanism | the event that fires it | where to look |
|---|---|---|
| **The confirmation strike** — the card's edge draws itself in the confirm colour, from the verifier's side toward the holder's, then settles | somebody other than the holder confirms the work | the seal you already built, raised |
| **The decomposition** — an ask breaks apart and its pieces fly out into the market grid and land as cards | an ask is decomposed into jobs | **Lusion · OHZI** |
| **The mark-down** — the old price strikes through and the new one springs in beneath it as the card cools | `repriceOf()` fires on a job nobody took | **OpenSea · Rarible** |
| **The drain** — the deadline bar depletes continuously and the card's edge warms as it empties | time, against a real deadline | already half-built in My Work |
| **The tape** — settled prices move across the Market as they land | a settlement is written | **Uniswap Cup · OpenSea** |
| **The follow** — the button morphs to Following and your avatar slides into the front of the follower row | you follow somebody | **X · Threads** |
| **The pull** — hovering a node brings its edges forward and dims every other path | pointer over a node | your own Network replay, extended |
| **The assembly** — on the front face, bricks converge out of a field and form the mark, scroll-driven | arrival on the landing page | **Lusion · OHZI · Desktop.fm** |

⛔ **And the empty states are a visual opportunity nobody has taken:**
`refero_search_screens "empty state illustration" platform:"web"` returns **2,625** screens. *A place
with nothing in it should still be worth looking at.*
