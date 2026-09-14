# ROUND THREE — functionality changes, and a facelift he says you did not use refero for

**Finish anything unticked in `BRIEF-2.md` first, then work this file top to bottom. Tick each line in
the same commit as the work. Do not stop and report.**

⛔ **HIS CENTRAL CHARGE, AND IT GOVERNS EVERYTHING BELOW:** *"the animation of the landing page and the
analyst is rubbish compared to the platform… the animation looks like AI generation. **That is not
refero as a fact.** I know it didn't."* **Where you designed from your own head instead of from the
references, it shows, and he can tell which is which.** *He can also tell where you did use them —
"when you click on a like it has an animation and is smoothly designed" is his example of the standard.*

---

## H · THE VERIFICATION MODEL CHANGES — READ THIS BEFORE ANYTHING ELSE

> ⛔ **THIS SECTION IS A PLATFORM-WIDE SWEEP AND IT IS THE ONE PLACE A COMPACTION CAN LEAVE THE PRODUCT
> HALF-CHANGED.** **Before you start it, commit everything else.** Then either land the whole sweep in
> ONE commit, or, if it must be split, keep `H-SWEEP.md` at the repo root listing every file touched and
> every file still to touch, updated as you go. *A half-applied verification model is worse than the old
> one, because the product would then state two different rules on two different screens.*

⛔ **REMOVE THE THIRD-PARTY VERIFIER ENTIRELY, EVERYWHERE IN THE PLATFORM.** *"Let's remove the segment
where a third party verifies, apply that throughout the platform and remove that functionality
throughout."*

**IT IS REPLACED BY LAYERED MECHANISMS:**

- [x] **H1 · BOTH PARTIES TICK.** *"Similar to Fiverr, both parties have a tick of approval, which means
  that both parties are happy with the result delivered and that it works with the contract or verbal
  reason which they agreed to."* **Two approvals close a job. Neither party can approve alone.**
- [x] **H2 · ESCALATION IS GATED AND IT IS A PRODUCT REASON TO PAY.** *"They can only escalate with
  Pantara if they have Operator tier **and** have signed a contract with the other party."* **Both
  conditions, not either.** *"So for safety people are more likely incentivised to purchase the
  Operator. Think of it as protection."* **Design it as protection, and say so on the surface.**
- [x] **H3 · WITHOUT THAT, THEY REPORT.** *"Otherwise they need to report if there is a conflict and deal
  with that element themselves."* **A report path that is honest about what Pantara will and will not do.**
- [x] **H4 · ⛔ THE BLAST RADIUS, AND IT IS LARGE — HANDLE IT IN ONE PASS.** *Third-party verification is
  written into the spec, the manifest, the copy, standing, the Race, My Record and the Network's own
  definition of an edge.* **Every one of those changes meaning: a confirmation is now MUTUAL rather than
  third-party.** *The product's sentence still holds — nothing counts until the other party agrees — but
  every line that says "somebody other than the person who did the work" is now wrong and must be
  rewritten. Update `SPEC.md` and `MANIFEST.tsv` in the same pass so the record and the product agree.*

---

## I · THE CLERK BECOMES A CALL PRODUCT

- [ ] **I1 · The Clerk takes notes within meetings**, and can produce a summary, or a basis for contract
  formation, from what was discussed on the call.
- [ ] **I2 · It is optional and configured BEFORE you join the call.** *Not started mid-call, not on by
  default. A choice made at the door.*
- [ ] **I3 · Usage is a fixed amount per call PLUS a per-minute amount.**
- [ ] **I4 · ⛔ The Clerk and the Analyst have SEPARATE usage amounts.** *Two meters, shown separately,
  never pooled.*

---

## J · THE WIRE'S RIGHT-HAND COLUMN

- [ ] **J1 · HOT BRICKS** — a short section with a one-line description: the most referenced jobs, over
  **15 minutes**, **4 hours** or **24 hours**. *His word: this is useful.*
- [ ] **J2 · BREAKING NEWS** — a live, rotating section. **Clicking an item takes you to the outlet
  publishing it.** *Updated live and rotated.*
- [ ] **J3 · ⛔ REMOVE THE DEMAND SECTION from the Wire.** *"It's something which should be only within
  the Consensus."* **Confirm it is actually present in the Consensus before deleting it from the Wire,
  and build it there if it is not.** *Removing it from one place and finding it in neither is the
  failure.*
- [ ] **J4 · PEOPLE WORTH FOLLOWING stays, but the people must be RELEVANT TO YOU.** *Derived from your
  own record, fields and connections, not a global list.*

---

## K · THE THINGS THAT ARE SIMPLY WRONG

- [ ] **K1 · ⛔ THE INBOX IS PEOPLE AND SOCIETIES, NOT PEOPLE AND ROOMS.**
- [ ] **K2 · ⛔ BUG: a custom profile picture does not appear anywhere else.** *"It needs to be visible
  throughout the platform as it currently does not work."* **Every avatar in every surface reads the
  same source.**
- [ ] **K3 · ⛔ BUG: there is an invisible square** on the landing page or the Analyst. *Find it and kill
  it, and add the class to `npm run walk`.*

---

## L · PANTARA LIFE, REDESIGNED

- [ ] **L1 · Two cards on your profile: GENERAL PROFILE and LIFE PROFILE.** **Both customisable and
  editable FOR FREE.** *The profile halves cost nothing.*
- [ ] **L2 · ⛔ The Pantara Life TAB unlocks only on the OPERATOR tier.** *The cards are free; the place
  is paid.*
- [ ] **L3 · The tab is a MATCHING place** — *"similar to the market in what it does, but designed in a
  manner which matches the purpose of Pantara Life."* ⛔ **Answer his two questions in the design: what
  should you be able to do there, and how does it work?** *Research matching products specifically. It
  is not the Market with different rows.*

---

## M · PREMIUM

- [ ] **M1 · Animated profile pictures you can equip when you buy a tier.**
- [ ] **M2 · A mark beside the profile showing the person is premium.**

---

## N · THE MARKET, AGAIN

- [ ] **N1 · ⛔ Still too heavy with information.** *"I want the market tab rethought… more layered, and
  think of a way it can be redesigned to make it clean."* **The nine lenses were the right instinct and
  the surface is still dense. Research it again and cut what a person does not need in the first look.**

---

## O · THE LOGICAL SCAN

- [ ] **O1 · Walk the whole platform for functionality that does not make sense**, and fix it. **His
  example: you cannot take on more work while you have something overdue, until that is resolved.**
  *Find the rest yourself — the rules a real marketplace would enforce and this one does not.*

---

## P · THE FACELIFT — AND IT IS DONE THROUGH REFERO, NOT FROM YOUR HEAD

- [ ] **P1 · ⛔ THE ENTIRE LANDING PAGE IS REDESIGNED.** *He says the current one reads as AI-generated
  and was not built from the references. **Do it again through the skill and the MCP**: styles, screens
  with the images opened, flows. Take the code. `Lusion`, `OHZI Interactive Studio`, `Desktop.fm`,
  `Krea`, `Wayfinder`, `Superlative` are already named for you, and `refero_search_screens "landing page
  hero sign up" platform:"web"` holds 2,698 screens.*
- [ ] **P2 · ⛔ THE ANALYST'S ANIMATION IS REDESIGNED** the same way, from references rather than from
  taste.
- [ ] **P3 · ⛔ THEN THE WHOLE PLATFORM GETS THE SAME TREATMENT, IN LAYERS, AGAIN AND AGAIN.** *"Several
  layers of more animations, more interactions and logical functionality improvements… several layered
  visual makeovers again and again."* **Every pass takes fresh references. A surface you have already
  touched gets touched again if it is not at the level of the like animation.**
- [ ] **P4 · AND EVERYTHING ELSE COMES FROM THERE TOO — HIS EMPHASIS: NAVIGATION.** *"Stunning
  animations and layouts and interactions and everything else (INCLUDING EVERYTHING ELSE NAVIGATION
  ETC)."* **Navigation, layout, composition and interaction all come from the references.**
- [ ] **P5 · CLEAN UP THE SECTIONS HE DID NOT NAME.** *"Clean up the design and layouts of some sections
  aside from those which I noted, where it thinks it's not perfect."* ⛔ **Your judgement. Find what is
  below the bar and fix it without being told.**

---

**THE BAR IS YOUR OWN LIKE ANIMATION.** *He named it as the thing that is right. Every interaction in
the product should be at that level, and where one is not, it was designed from memory rather than from
a reference.*

**Keep 3300 up. Commit per line. Read the rendered screen at 1440 and 390. DO NOT STOP.**
