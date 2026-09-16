@AGENTS.md

# ⛔ PANTARA — READ THIS FIRST, EVERY SESSION AND AFTER EVERY COMPACTION

**`BRIEF.md` is round one and `PROGRESS.md` is where it stands. `BRIEF-2.md` is round two and carries its own checklist.** Read all three before acting. **`BRIEF-3.md` is round three.** ⛔ **Order: anything unticked in `PROGRESS.md`, then `BRIEF-2.md`, then `BRIEF-3.md` top to bottom.**

⛔ **ROUND THREE CHANGES THE PRODUCT, NOT ONLY ITS LOOK: third-party verification is REMOVED everywhere and replaced by both parties ticking, with escalation gated on Operator tier plus a signed contract. `SPEC.md` and `MANIFEST.tsv` are updated in the same pass.**

Read them before acting. Continue at the
first unticked line and never re-derive a ticked one. **Tick a line in the same commit as the work.**

**THE FIVE STANDING RULES**

1. ⛔ **`refero-design` plus the live Refero MCP is the design authority and the only one.** Fresh
   research for every surface you touch: styles, screens with the image OPENED, and flows. **`refero_search_screens`
   and `refero_search_flows` both require `platform: "web"`** or they return only an error.
2. ⛔ **Every surface is complete, legible and correct AT REST** — before any scroll, hover, click or
   observer fires. Motion enhances a visible resting state; it never gates one. No figure may display
   its animation start value.
3. ⛔ **Look at the rendered screen at 1440 and 390 before calling anything done.** A green build, clean
   types and a 200 have all been green while the page was invisible.
4. ⛔ **Do not stop, do not ask, do not report and wait.** A false premise is refuted in one line and you
   continue. A decision nobody has made is taken, marked `raised`, and you continue.
5. ⛔ **Keep the dev server up on 3300 and the index honest.** It is the founder's only window.

## ⛔ AFTER A COMPACTION, ORIENT FROM THE REPO AND NOT FROM THE SUMMARY

    git status --short          # what you were mid-way through
    git log --oneline -6        # what actually landed
    npm run walk                # what is broken right now
    cat H-SWEEP.md 2>/dev/null  # only exists if a verification sweep is part-done — finish it FIRST

**Then continue at the first unticked line in `PROGRESS.md`, `BRIEF-2.md`, `BRIEF-3.md`, `BRIEF-4.md`, `BRIEF-5.md`, then `BRIEF-7.md`, then `BRIEF-8.md`, in that order. **Rounds one to five are fully ticked and `BRIEF-6.md` is DISCHARGED — do not work either.**

⛔ **`BRIEF-7.md` IS THE LIVE FILE: bricks and blocks, the place where work is made, and payment timing. `BRIEF-8.md` IS THE MOTION PASS AND IT RUNS LAST, so that the surfaces `BRIEF-7.md` creates get the motion pass too.**

⛔ **NO AI GENERATION. EVERY SURFACE COMES FROM REFERO AND EVERY MOVEMENT COMES FROM MOTION+. Nothing is invented at your own desk. Take as much code from both as is useful.**

⛔ **FROM ROUND SIX THE WORK IS SPLIT ON PURPOSE. `BRIEF-6.md` IS FUNCTIONALITY WITH NO MOTION IN IT AT ALL. `BRIEF-7.md` IS THE MOTION PASS AND NOTHING ELSE. Do not mix them: in every mixed round the polish was dropped and the features were kept.**

⛔ **MOTION+ IS LIVE. The `motion-plus` MCP returns the SOURCE of 450+ premium examples via `readMcpResource "motion://examples/react/<name>"`, Motion UI sections install with `npx shadcn@latest add @motion/<section>`, and `MOTION_TOKEN` is set. NO ANIMATION IS INVENTED ANY MORE: every one names its source in a comment, and `npm run walk` fails any that does not.**

⛔ **AND TAKE THE MOVEMENT, NEVER THE IDENTITY. Motion UI ships shadcn tokens and this product has none — restyle every section to Pantara's palette, radii and type on arrival.** **Rounds one to four are fully ticked; `BRIEF-5.md` is the live work.**

⛔ **`BRIEF-5.md` STATES WHAT MUST BE TRUE AND NEVER HOW IT SHOULD LOOK. Every design and navigation decision in it is YOURS, taken through the refero skill and MCP. Do not ask which option to take — take one, mark it `raised`, and continue.**

⛔ **`BRIEF-4.md` §T IS A STANDING INSTRUCTION, NOT A TICKABLE LINE. It binds every surface you touch from now on: two decisions of your own per surface, build from the reference FURTHEST from what this product already looks like, sameness is machine-checked by `npm run walk`, never ask, never stop to report, and functionality is yours to add.**

⛔ **PRECEDENCE, SO FIVE FILES CANNOT CONTRADICT EACH OTHER: A LATER BRIEF ALWAYS OVERRIDES AN EARLIER ONE. A TICKED LINE MAY BE REOPENED BY A LATER BRIEF, AND WHEN IT IS, THE LATER BRIEF SAYS SO BY NAME — obey the later one and ignore the tick.**

⛔ **AND THE BOUNDARY THAT KEEPS FAILING: TAKE STRUCTURE, COMPOSITION, MOTION AND CODE FROM REFERENCES. TAKE PALETTE AND TYPE FROM PANTARA. A reference may never decide what colour this product is.**
**Never re-derive a ticked line. Never re-open a surface whose line is ticked unless a later line names it.**

**THE STANDARD:** a stranger comparing your screen against the reference screen beside it should not be
able to tell which is the serious product.

## ⛔ NOTHING GOES LIVE WITHOUT HIM

**Never deploy, publish, push to a production host, or make anything reachable outside `localhost:3300`.**
*Not a preview URL, not a staging link, not a one-off share. The founder has asked whether anything had
been pushed live, and the answer must always be no unless he asked for it in that session.*

**Committing to the local git repository is normal work and is not a deployment.**
