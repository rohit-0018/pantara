# ⛔ THE ORDER — everything outstanding, in the sequence it happens

**LIFT:** *every piece of work that exists anywhere — in a brief, in a founder message, in an audit, in
a bug report — with what triggers it, what blocks it, and what is sent when it is due. Nothing is
outstanding unless it is on this page.*

> ⛔ **THIS IS THE FILE THE DESK READS WHEN THE FOUNDER PASTES A BUILDER REPORT.**
> **§① is the state — what is outstanding and what is waiting on him. §⑤ is the gate — which paste
> to send for the state §① names.** *Everything else is context.*
>
> ⚑ **THIS POINTER USED TO SEND A READER TO §⑤ FOR "THE CURRENT STATE", AND §⑤ HOLDS NO STATE** — it
> is a routing table. *A cold reader arriving from the start hook was sent to §① by the hook and to
> §⑤ by this line.*

**Opened 2026-09-18. Rewritten, never appended to — a plan that is only ever added to becomes a plan
that disagrees with itself.**

---

## ① WHERE IT IS RIGHT NOW

> # ⛔ **NO BRIEF IS LIVE. SIX THINGS ARE WAITING ON THE FOUNDER — AND TICK LINES ARE STILL OPEN ON DISK.**
>
> ### ⛔ **ROUND 27 ADDED FOUR OF THEM AND EVERY ONE IS A NAMED VARIABLE THE PRODUCT ALREADY READS.**
> *The mechanism is built in each case; the value is his. Nothing here is a feature request — each is
> a decision about what this company is, and `ROUND-27.md` §④ is the argument.*
>
> | what | where it is read | what it turns on |
> |---|---|---|
> | `PANTARA_PAYOUT_URL` · `PANTARA_PAYOUT_KEY` | `lib/money/payout.ts` | **money can leave.** *Paying out to third parties is a different regulated product from taking money in — a different partner and different onboarding.* |
> | `PANTARA_SUPPORT_ADDRESS` | `lib/promises-contact.ts` | **`/help` reaches a person.** *An address is a commitment somebody has to answer.* |
> | `PANTARA_INVITE_ONLY` | `lib/db/invites.ts` | **the front door locks.** *Tokens are counted either way; this decides whether one is REQUIRED.* |
> | `PANTARA_MAIL_URL` · `PANTARA_MAIL_KEY` | `lib/db/mail.ts` | **a code can be sent at all** — round 25's, still unplaced. |
>
> ### ⛔ **AND TWO THAT ARE NOT VARIABLES, BECAUSE A BUILDER MAY NOT WRITE THEM.**
> 1. **WHO DECIDES A DISPUTED HOLD.** *His money design's governing sentence is that Pantara is never
>    the release authority, for any kind, ever. `lib/money/resolve.ts`'s `AUTHORITIES` has one member
>    — both parties agreeing — and `UNDECIDED` is rendered on every disputed job saying what is
>    missing. **An arbitrator, a panel, or a term in the Clerk's contract: all three are decisions
>    about what this company is.***
> 2. **HIS LIABILITY SENTENCE ABOUT AGENTS ACTING FOR THEIR PRINCIPALS.** *`BRIEF-27` K4 asked for it
>    to be on a surface. It is not in this tree and it is not in the desk's files.* **`/promises`
>    carries the SECTION, marked unwritten and naming whose words are missing — and `npm run promises`
>    FAILS if a builder ever writes law there.**
>
> ### ⛑ **THE TWO OLDER ONES STILL STAND, UNCHANGED:**
> **Nothing is blocked on the desk and there is no live round, so a session arriving now has NO NEXT
> LINE TO WRITE.** *The correct first action is to say that out loud and stop — not to pick a brief
> off the table below. Every row in it is a closed round kept for its finding.*
>
> ⛔ **THIS HEADLINE USED TO READ "THERE IS NOTHING TO DO. Every brief on disk is closed. Nothing is
> half-built" — AND THE COMMAND PRINTED 25 LINES BELOW IT REFUTES THAT, TODAY.** *Three briefs carry
> unticked lines whose rounds this page records as closed.* **A verdict a file's own command refutes
> is the exact fault this whole page exists to stop, and "no live brief" is not the same sentence as
> "nothing is half-built".**
>
> ⚑ **SO THE TICKS ARE AN OPEN QUESTION AND THEY NEED AN OWNER** — *either the work landed and nobody
> ticked, or it did not land. Nobody has driven which, and the rows below cannot answer it because a
> row is a record of its own date.* **Derive it; never read the number off this page:**
>
>     for f in BRIEF*.md; do o=$(grep -c '^- \[ \]' "$f"); [ "$o" -gt 0 ] && echo "$f: $o OPEN"; done
>     cat BRIEF*.md | grep -c '^- \[ \]'      # the total
>
> **THEM, in plain language:**
> 1. **THE WORKROOM — does it disappear, or stay?** *The cross-project diary of calls; nothing has
>    been deleted pending his word.* **`S13`, and the row near the bottom of this table carries the
>    measurement that makes it his rather than a measurement problem.**
> 2. **THE GEO CONTROL SET — is it worth doubling what a round costs to make it able to fail?**
>    *Ten held-out questions cannot falsify a forty-question result; only a forty-question control
>    could, and that is a second full scan.* **`ROUND-12.md` §⑦.1, in his own figures.**
>
> ⚑ *This said "ONE QUESTION… Nothing else" while a row below named the second — the same defect as
> the LIVE copies, smaller: a count and its rows are two homes for one fact.*

> ### ⛔ **WHICH BRIEF IS LIVE IS NOT STATED IN THIS FILE AND MUST NEVER BE AGAIN.**
> **Its one home is the row in `CLAUDE.md` §① carrying the marker `LIVE — START HERE`** — *read by
> `session-start.sh`, `stop-guard.sh` and `on-write.sh`, none of which read this file.* **Derive it;
> never quote it:**
>
>     grep -- 'LIVE — START HERE' CLAUDE.md | grep -E '^[[:space:]]*[|]'    # no output ⇒ no live brief
>     git log -1 --format= --name-only -- 'ROUND-*.md' | head -1            # the last round's ledger
>     for f in BRIEF*.md; do printf '%s %s done %s open\n' "$f" \
>       "$(grep -c '^- \[x\]' "$f")" "$(grep -c '^- \[ \]' "$f")"; done      # and the ticks themselves
>
> ⛔ **WHY.** *On 2026-09-21 this file claimed a live round in THREE places: §① said `BRIEF-12` closed
> 24 of 24, §② said **LIVE, 0 of 12**, §⑥ said **LIVE**. The ticks say 24 done, 0 open — §① was right
> and the other two were copies nobody updated.* **The counts in the rows below are a RECORD of what
> was true on the date beside them, never a reading. Run the commands for a reading.**

| | |
|---|---|
| **live brief** | ⛔ **NONE — and that is derived, not remembered.** *No row in `CLAUDE.md` carries `LIVE — START HERE`, which is the only place the question has an answer.* **Last closed: `BRIEF-20B.md`, 2026-09-22 — 4 of 4.** *`ROUND-20B.md` is the ledger; `BRIEF-20` closed the same day with ten W-rows.* ⛔ **ITS ONE OPEN ROW IS `S3` AND IT IS THE FOUNDER'S; see the row below.** *The last round's ledger is derived by the block above, never named here.* |
| **`BRIEF-12` the GEO module** | ✅ **CLOSED 2026-09-21 — 24 of 24.** *The first round in six that BUILT a subject rather than correcting one.* **`house.ts:94` — three literals and a draw under the word "visibility" — died in the same commit as the 2,560 observations that replaced it; India still reads 4%, and it reads 4% because 6 of 151 answers that came back named the business.** *The Analyst proposes against a FOOTPRINT and prices from settled medians; the Clerk countersigns on four arithmetic checks and its fourth is a linter that caught the Analyst on its first run; a machine drafts and only he signs; the second tick is the world.* ⛔ **Its finding is about every round after it: `ROUND-12.md` §① — the round-seventeen landmine has THREE forms, a shifted DRAW, a shifted POOL and a shifted POSITION, and two of them were found this round** |
| **what `BRIEF-12` left for him** | ⚑ **ONE decision, written down where he will meet it: `ROUND-12.md` §⑦.1.** *Ten held-out control questions cannot falsify a forty-question result — measured, the control moved 12.8 points and can only resolve 15. A control that could is a second full scan and doubles what a round costs. The surface says so in his own figures rather than pretending the control was clean.* **The scan and the retest stay dark meanwhile: £4.80 a market a round, £38.40 for eight, named on the control before the press** |
| **`BRIEF-17` the three he answered** | ✅ **CLOSED 2026-09-21 — 10 of 10, 4 commits.** *The Clerk tells and never asks; the Board's ARITHMETIC followed it into the Consensus a round late; a tier buys **places, never position**, because the Market's default sort is a count of real rows and a paid boost there would make a true figure lie.* ⛔ **Its finding is about THIS FILE: `FB9` sat blocked for three rounds and ROUND FOURTEEN HAD ALREADY DONE IT — a blocker is a claim about the product, and it goes stale.** `ROUND-17.md` is the ledger |
| **`BRIEF-16` the screen's job** | ✅ **CLOSED 2026-09-20 — 9 of 9, 8 commits.** ⛔ **The answer to the complaint he made three times: clutter is a QUANTITY problem and `BRIEF-14` solved it; his was an ORGANISATION problem. `npm run job` — the question thirty-seven instruments never asked — opened at 78 findings and closed at 0.** *Sixteen of twenty-seven surfaces had NO primary action above the fold; four controls wore the brand fill on a filter, a lens, a tab and a lit selection; sixteen objects named a place and went somewhere else. `SCREENS.md` is now a contract the gate holds every surface to, and `ROUND-16.md` is the ledger* |
| **`BRIEF-15` the machinery** | ✅ **CLOSED 2026-09-20 — 9 of 9, 17 commits.** ⛔ **`MANIFEST.tsv` 18 incomplete → 5, and the round added the two gates that make that number mean anything: `npm run spec` reads the manifest and drives 14 probes against the objectives' own claims, `npm run reach` walks from `/` in three clicks on one account — 20 of 20.** *Its finding, eleven times over: **a rule in the record that nothing reads is not a rule**, and the eleventh was the inverse — `/consensus` refusing the policy overlay while holding four dated registry items. `ROUND-15.md` is the ledger* |
| **`BRIEF-10` the profile split, the company tree, attachments, the view-bar and Swipe** | ✅ **CLOSED 2026-09-19 — 22 of 24.** *`ROUND-10.md` is the ledger. `walk` clean across 63 routes at two widths, `contrast` at zero, `MECHANISMS.md` 25 of 25. **His profile complaint closed BELOW where he found it: 6.5 screens → 5.8 desktop, 11.6 → 9.7 on a phone, and "Pantara Life" is now the first labelled control above the fold on a phone*** |
| **`BRIEF-13` the door, the subtraction and the voice** | ✅ **CLOSED 2026-09-19 — 15 of 15.** *Motion+ mechanisms 5 → 25 and `walk` now FAILS under 25 · `walk` 63 routes × 2 widths clean · `contrast` every string clears its floor · the F3 table for nine surfaces is in `ROUND-13.md` §②* |
| **`BRIEF-14` the sweep** | ✅ **CLOSED 2026-09-19 — 8 of 8.** *Twenty-one tabs and six in-between places. **Words fell on all twenty-seven surfaces and whitespace rose on all twenty-seven**; `clutterPer100` fell on twenty and the seven crosses are named with their reasons in `ROUND-14.md` §⑤. `walk` clean across 63 routes at two widths, `contrast` at zero* |
| **what `BRIEF-14` left** | ⚑ **nothing of its own. Three things it NAMED rather than fixed:** `/make`'s `clutterPer100` is flat because a `border-left` passes the instrument's border test · `/onboarding` reads `0/0/0` because its form is a client component the clicker's first candidate does not reach · `/race`'s board cannot animate its reorder while the sort lives in a query param (`FOUND-NOT-FIXED.md`) |
| **`BRIEF-9V` the visual round** | ✅ **CLOSED 2026-09-18 — 23 of 23.** *Verified by the desk: 24 signature commits, tree clean, and `walk` driven here — `vars` every `var()` resolves and 21 keyframes all exist · `at-rest` 26 routes nothing hidden · `walk` 63 routes × 2 widths clean* |
| **what it left open** | ⚑ **V-P4, the type scale — deliberately, with its reason. It is now `BRIEF-11` §① and it runs FIRST and ALONE** |
| **blocked on the desk** | **nothing** |
| **`BRIEF-18` the map and the Studio** | ✅ **CLOSED 2026-09-21 — 16 of 16.** *He asked for two things: a front page that answers **where do I go** and nothing else, and a place where you can see a whole piece of work being built.* ✅ **Both are on disk.** `lib/atlas.ts` gives all twenty-one places one LIVE fact each and the rail, the map and the palette now read the same function; the build report is deleted; `/projects` is the index of the projects you are in, sorted so the job waiting on YOU is first; and `/block/[id]` became the Studio — where the money is, when it lands, who is on it, and the room the work made, **which already existed and was reachable only from the Inbox.** ⛔ **AND ITS OWN FINDING: `reach` pointed at PLACES **DID NOT FAIL FIRST** — driven against the pre-map index it reported 22 of 22 at one press. The eighteen doorless places were doorless from the RAIL; the index had carried twenty chips since round eleven. So `--selftest` injures the gate two ways instead, and it fails on both.** |
| **⚑ ONE QUESTION `BRIEF-18` RAISES AND DOES NOT ANSWER** | ⛔ **`S13` — THE WORKROOM. Does it disappear, or stay as a thin cross-project diary? Nothing was deleted pending his word.** *Driven: **28 calls; 17 have a brick as their subject and only 3 of those belong to a brick inside a project.** Eight are about a society, three about a venture — neither has a project to fold into at all.* **So the brief's premise, "its calls belong to a project", is true of three calls in twenty-eight.** ⚑ **Which makes it his and not a measurement problem: the eleven society-and-venture calls are either a thing Pantara does — in which case the Workroom has a subject nothing else covers — or a thing it should stop doing.** |
| **`BRIEF-19` the workspace you could only watch** | ✅ **CLOSED 2026-09-22 — 7 of 8.** *He asked for a place where you can **manage and see** a whole piece of work; round eighteen built the seeing and mounted no act at all.* **`lib/acts.ts` gives the Studio AND the venture page the five acts `/brick` already settles — nothing invented — and each hero now carries the act that CLOSES something rather than a stranger's.** ⛔ **Its instrument half was not tidiness: `contrast` had no non-zero exit at all, `at-rest` was outside the chain and RED, `reach` could be killed at 600s having printed nothing, the dev address was typed into 30 scripts, and `job` and `SCREENS.md` both held 29 against a tree of 35 — agreeing with each other.** *`ROUND-19.md`* |
| **`BRIEF-20` the Workshop, the Studio and the Gantt** | ✅ **CLOSED 2026-09-22.** *The Workshop takes the rail slot — `/make` had 20 call sites and no tile, `/projects` a tile and zero inbound links — and twelve dynamic routes get a name.* ⛔ **The Gantt puts ORDER and TIME on one axis, so the page stops dating a job seventeen days before the job it waits on.** *Time is quoted from the record (2 → 6 weeks a job) instead of a constant; a project's money is one arithmetic; a job nobody takes reads as being REFUSED at a price; 22 of 35 blocking jobs are an empty seat rather than a slow person.* ⚑ **`W9`, `W11` and `W13` are SETTLED, never shipped — all three create data or turn on a signed-in member, and there is none.** |
| **`BRIEF-20B` Pantara Studio** | ✅ **CLOSED 2026-09-22 — 4 of 4.** *He asked twice for the Workshop and the Studio to become one tab called **Pantara Studio**; round twenty built both halves and never joined them.* **One tab at `/make` — 23 inbound links made a new slug impossible — and the half with something in it LEADS: a member running work opens onto what is running, a member running nothing gets the bench at full height.** ⛔ **Its finding: `/projects` was already reachable and the grep that said otherwise cannot see a template.** ⚑ *And the Studio now says, before any press, that its acts write and move nothing yet — 0 `onAct`, 0 API routes, 0 server actions in its whole stack.* |
| **✅ THE WORKROOM IS RULED — LEFT ALONE** | **His words, 2026-09-22: *"i want the functioanlity of the pantara workroom to be left alone."*** *`BRIEF-19` S3 is closed after three rounds, and the answer is that the question was aimed at the wrong room — he meant the WORKSHOP.* ⚑ **Nothing in `notes/workroom-ruling.md` is wasted: the finding it carries — the brick page counts its calls and sends you to the Workroom — is still true and still filed.** |
| **⚑ RAISED, NOT TOUCHED** | **`.claude/settings.json` line 80 binds a permission to the typed dev address. The gates no longer type it, so that entry may stop matching and a builder will start stopping to ask for permission it already had.** ⛔ *A permission entry is the founder's, and no peer may ask a builder to edit one.* |
| **blocked on the founder** | ⛔ **THE TWO NAMED AT THE TOP OF §① — `S13` the Workroom, and the GEO control set.** *This cell read "ONE QUESTION… Nothing else" while a row above it named the second one. **The count lives at the top of §① and nowhere else now; this cell points at it.*** **He ruled on everything else, 20 September, and round seventeen spent every ruling.** *`D2` the consent rule — retracted, tell-don't-ask built. `D3` the tiers — he asked the desk to decide and `lib/places.ts` carries the answer AND its reasoning, overrulable on sight in one line. `D4` GEO — draft for signature, and it is `BRIEF-12`'s opening sentence. `D1`, `D5` and `D6` no longer block anything: the two titles never arrived and `BRIEF-13` derived `VOICE.md` from two of his own sentences instead, one builder was the answer, and §③'s bug list now says which three are verified fixed and which three were never re-driven* |

---

## ② THE QUEUE — what happens next, and what triggers it

> # ⛔ **ONE ROW IS WAITING TO START — `H1`, A HOOK REPAIR. NO ROUND IS.**
> **Every round that was ever in it has closed** — `9V`, `10`, `11`, `12`, `13`, `14`, `15`, `16`,
> `17`, `18`. **§① is the state; the per-round closure notes that used to fill this section were a
> second copy of §①'s rows and are gone.** *Each round's own `ROUND-*.md` carries its finding.*
>
> ⛔ **NOTHING JUMPS THE QUEUE EXCEPT §③'s BUGS, AND ONLY ON HIS WORD.**
>
> ### ⛔ **`H1` — THE START HOOK READS AN EMPTY OR UNREADABLE `CLAUDE.md` AS A FINISHED ROUND.**
> **OWNER: whoever owns `.claude/hooks/`. NOT the desk, and NOT a law file — which is why it is a row
> here rather than a repair.** *Driven 2026-09-21. With `: > CLAUDE.md`, and again with
> `chmod 000 CLAUDE.md`, `session-start.sh` prints the SAME four lines as the healthy no-live-brief
> state: exit 0, zero stderr. A MISSING law file is loud — "THE LAW FILE … DOES NOT EXIST" — an EMPTY
> one is silent.*
>
> ⛔ **AND IT IS LIVE RATHER THAN THEORETICAL:** *`CLAUDE.md` rule 3 tells a cold builder that that
> exact message "is right" and to stop on it. So a failed write to the law file — the one file that
> survives a compaction — ends the session quietly and correctly-looking.* **It is the hook's own
> header fault one level up: it already lists "A MISSING BRIEF READ AS A FINISHED ONE" as fixed.**
>
> **WHAT CLOSES IT:** *a size-and-readability assertion before the live-row read, in all three hooks
> (the read is byte-identical across them and `hooks-fixture.sh` enforces that, so the assertion goes
> in all three or the fixture fails), **driven to FAIL on a zero-byte and on a `chmod 000` law file
> before any pass of it is believed.*** **Reproduce in three lines:**
>
>     cp CLAUDE.md /tmp/c.bak && : > CLAUDE.md
>     CLAUDE_PROJECT_DIR=$PWD .claude/hooks/session-start.sh; echo EXIT=$?
>     cp /tmp/c.bak CLAUDE.md; diff -q /tmp/c.bak CLAUDE.md && echo RESTORED
>
> ⚑ **THIS SECTION HELD THE SECOND OF THREE "WHICH ROUND IS LIVE" CLAIMS** — a heading reading
> *"NOW · `BRIEF-12` — LIVE from 2026-09-21, 0 of 12"*, wrong on both halves: the brief holds 24
> ticked lines and none open. *It also still called `BRIEF-10` blocked on `D2` and `D3`, both ruled
> on 20 September.* **Live/closed is §①'s command and `CLAUDE.md`'s marker, never a heading here.**

### ⛔ THE STANDING RULINGS THAT OUTLIVED THEIR ROUND — these do NOT belong to a closed brief

**GEO, ruled with `D4` and built in `BRIEF-12`:**
- **Architecture is `COUNTERSIGN`.** *The **Analyst proposes** — a gap becomes priced, ordered bricks.
  The **Clerk countersigns** — it refuses any brick whose acceptance criterion its own contract could
  not settle.* **They never talk to each other: two stages, two vetoes, two questions —** *is it worth
  doing* · *can it be written down.*
- ⛔ **THE CRITERION IS THE ACT, NEVER THE NUMBER.** *"Ostium is cited in 40 prompts by 12 November"
  asks a stranger to guarantee what four models decide to say.* **"The twelve pages and the schema are
  published and crawlable by 12 November"** is the contract. **The measurement stays; it stops
  deciding whether someone gets paid.**
- ⛔ **DRAFT FOR SIGNATURE. NEVER AUTO-POST. NO TIER BUYS AUTONOMY.** *"On your behalf" is a spam
  cannon; "for your signature" is the product — same mechanism, opposite trust outcome.*
- **The retest mark lands on the BRICK and the ISSUER. Never on the holder.**
- ⛔ **`visibility = mentions ÷ eligible observations`.** *An observation table added BESIDE a literal
  ships the evidence walk-back and passes it on invented evidence — worse than not building it,
  because it looks honest.*
- **Only the scan and the retest cost money** — ~160 API calls per market per round.

## ③ ⛔ THE SIX BUGS — audited 2026-09-18 · THREE VERIFIED FIXED, THREE NOT RE-DRIVEN

| # | status | what it was, and where | cost |
|---|---|---|---|
| **B1** | ✅ **FIXED in `BRIEF-11`** | **THE LAG HE COMPLAINED ABOUT** — the Market ticker rewrote its whole `style` attribute 60×/sec forever: 74 DOM writes/sec at rest, a filter click freezing the main thread 0.8s. *786ms → 283ms blocked once fixed, and `ROUND-11`'s own finding was that `BRIEF-9V`'s `V-F1` sweep had caused it* | was small |
| **B4** | ✅ **FIXED** | **The paid Clerk was free if you found it** — `/clerk` gated, the Workroom toggle not. *`app/workroom/page.tsx` passes `paid={isOperator()}` in both places now* | was small |
| **B6** | ✅ **FIXED** | **`ClerkDoc.tsx` used `find` where it needs `some`** — the Sign button gated on THE FIRST blocking check, so a contract whose first check passes could be signed while a later one failed. *It uses `.some()` now, with the reason above it* | was one line |
| **B2** | ⚑ **NOT RE-DRIVEN** | The field filter **collapses the only chart to one blank rectangle**; the five lens routes drop it entirely — `.fb-track` | small |
| **B3** | ⚑ **NOT RE-DRIVEN** | **"Pantara Life" goes to two different places** — `/premium` in ⌘K, `/life` in the mobile menu, and four other rows the same — the switcher. *`npm run reach` is green across its walk, which covers this CLASS of fault but is not a test of B3* | small |
| **B5** | ⚑ **NOT RE-DRIVEN** | **The Wire certifies something untrue about itself** — footer says *"6 posts above the fold"*, measured ZERO; the check counts position in a LIST, not on screen | ⚑ *a false green, so worth more than its size* |

> ⛔ **THE THREE MARKED NOT RE-DRIVEN ARE CLAIMS, NOT FACTS. Anybody who needs them current must
> DRIVE them, not read this table.** *That is round seventeen's rule applied to this file's own
> contents — `FB9` sat here marked blocked for three rounds while round fourteen had already done it.*
> ⚑ **And the three marked FIXED are written in the PAST TENSE on purpose: they read as live defects
> in this file for three days after they were repaired.**

*Five found by a driven ten-agent audit, one by the desk. **They are the only things in this file that
may jump the queue, and only on his word.***

> ⚑ **B1 and B6 are the two worth interrupting for.** *B1 because it is the thing he keeps feeling;
> B6 because it is correctness in a money-bearing flow.*

**Smaller, real, and carried into `BRIEF-11`:** every browser tab on all 18 pages reads just *"Pantara"* ·
the home sparkline's tooltip sticks after mouse-up on desktop · the block pill looks like a button and
is inert · the Analyst page prints one sentence twice.

---

## ④ ✅ THE SIX DECISIONS `D1`–`D6` — ALL RULED OR DEAD AS OF 2026-09-21

> ⚑ **THIS HEADING ENDED "NOTHING IS BLOCKED ON HIM" AND THAT IS NOT THIS SECTION'S TO SAY.**
> *It was true of `D1`–`D6` and false of the file — §① names TWO questions waiting on him.* **What
> is waiting on the founder has one home and it is §①; this section rules only on `D1`–`D6`.**

> ⛔ **HE RULED ON D2, D3 AND D4 ON 20 SEPTEMBER AND ROUND SEVENTEEN SPENT ALL THREE.** *Kept below
> with what he said, because a decision with its reasoning deleted is a decision that gets re-taken.*

| | ruled | what happened |
|---|---|---|
| **D2** | ✅ **"You do not need to ask permission."** | **TELL, DON'T ASK is built.** *The mutual-consent rule was the DESK's, not his, and it lived in four files each carrying its own argument — all four retracted. The notice moved out of the Scribe's drawer into a band across the room, because a notice behind a control somebody has to open is not notice.* `ROUND-17.md` §①–② |
| **D3** | ✅ **"Have a think about what is best."** | **`lib/places.ts` — a tier buys PLACES, never POSITION, and the file carries the reasoning so he can overrule it on sight.** *1 · 2 · 4 fields. The Market's default sort is "most looked at", a count of real rows: a paid boost there would not bend a display rule, it would make a TRUE FIGURE LIE. `/premium`'s eight promises stand unretracted.* `ROUND-17.md` §④ |
| **D4** | ✅ **DRAFT FOR SIGNATURE. Never auto-post.** | **It is `BRIEF-12.md`'s opening sentence and the module is now live.** *"On your behalf" is a spam cannon; "for your signature" is the product — same mechanism, opposite trust outcome* |
| **D1** | ⚑ **NEVER ANSWERED, AND NO LONGER BLOCKING.** | *The two titles never arrived. `BRIEF-13` derived `VOICE.md` from two of his own sentences instead and armed `walk` rules 20 and 21 on the CONSTRUCTION he named, which is the gateable half. **If he sends the titles the voice file gains its intended specimen; nothing waits on them.*** |
| **D5** | ⚑ **MOOT.** | *B1, B4 and B6 are fixed; B2, B3 and B5 are marked NOT RE-DRIVEN in §③ rather than left reading as live* |
| **D6** | ⚑ **SETTLED IN PRACTICE — one builder, seven rounds.** | *The measurement still holds: 36 of 85 components are shared and `globals.css` is read by 104 files, so a parallel round trades rework for wall-clock* |

<details>
<summary>The original six, as put to him on 2026-09-18</summary>

| | the decision | what it blocks | why it is his |
|---|---|---|---|
| **D1** | ⛔ **THE TWO TITLES.** *"Look at the title I gave you for the premium tab / the home page"* — **they are in an earlier conversation and nowhere in the repo.** Send them | **FB5**, the house voice | *Derive the rule from a guess and every piece of copy in the product inherits the guess.* **164 jargon lines across 24 of 27 pages, and it is one voice, not stray slop — 17 "members" write in the same cadence and two post the SAME sentence four days apart** |
| **D2** | ⛔ **THE CLERK'S CONSENT RULE.** He said *"you do not need to ask permission from the other party."* **That rule is written in three places with its reason, and one-sided call recording is the part that gets a product sued in the UK/EU** | **nothing any more — §AO2's other four are BUILT** | ⚑ **2026-09-19: the notice-kept-veto-dropped version IS BUILT and shipped.** `components/CallScribe.tsx` is in the call, bottom left, with the mark, clickable, visibly taking notes — and it tells the other side rather than asking them. **What is left for him is one line of copy: whether the NOTICE goes too.** *One line deleted if he says yes, nothing else changes* |
| **D3** | ⛔ **HE IS OVERRULING HIS OWN PREMIUM PAGE.** ⚑ **AND A THIRD FACT ARRIVED 2026-09-19: §AL built a BAR TO VIEW — position on the market that is EARNED rather than bought, set by the issuer against a track record, stated on the tile and clearable by anybody who does the work. If what he wants is "House gets further up the feed", the question to put to him is whether a bar does it.** It says in print, under *"8 things money can never buy"*: **"A tier buys capacity and places, never position on anybody's screen"** and **"No match, search result or board moves."** *That second line uses the word **board** — it blocks the Operator gate; the "search result" clause blocks the House lift.* **And Consensus is currently advertised FREE on a cold account** | **FB8** and **FB9** | ⚑ **And one mechanical consequence: the Market's default sort is "most looked at", a count of REAL rows. A paid boost applied there would not be a display rule — it would make a true figure lie** |
| **D4** | **GEO: draft or auto-post?** *(My answer and the panel's: **draft, always, no tier buys autonomy** — if a scan is wrong the cost lands on the stranger who spent two hours pricing a bid.)* Confirm or overrule | **`BRIEF-12`** | *It is the difference between a tool and a machine that spends his money and puts his name on work in a live market* |
| **D5** | **Which of the six bugs, if any, get pulled forward now** | §③ | *Interrupting the visual round is his call, not mine* |
| **D6** | **One builder, or a second in a worktree on `BRIEF-10`** | parallelism | ⚑ **Measured: 36 of 85 components are shared, `globals.css` is read by 104 files, and the visual round propagates THROUGH those shared files by design.** *My answer is one builder. The worktree-plus-`BRIEF-10` split is the only variant that damages nothing, and it trades rework for wall-clock* |

</details>

---

## ⑤ THE GATE — what the desk sends, for each state

> ⛔ **READ THIS TABLE WHEN HE PASTES A BUILDER REPORT. Match the state, send the paste.**

| the builder's report says… | what is true | **SEND** |
|---|---|---|
| a tab is done, fewer than 23 rows ticked | it stopped between tabs | **`continue`** — *and if it stopped ON a tab boundary, remind it: `BRIEF-9V.md`'s header says a tab is not a stopping point, 23 of 23 is* |
| it is at a context boundary | compaction is free | **`/compact` then `continue`.** *Nothing else. `CLAUDE.md` is re-injected and carries the live file, lens 1 shut, and the stopping rule* |
| **the live brief reads N of N and `job` + `walk` are clean** | ⛔ **the round is CLOSED** | **the desk WRITES the next brief first, then sends *"open `BRIEF-nn.md`. It is live."*** ⚑ **Do not send a paste that opens a file that is not written** — *which is why `BRIEF-12` was written on 20 September and sat on disk until 17 closed* |
| it asks a question | rule 3 says it must not | **answer in one line and say `continue`.** *A false premise is refuted in one line; a decision nobody has made is taken and marked `raised`* |
| it reports a fault it did not fix | correct — lens 1 is shut | **`continue`.** *Check the fault reached `FOUND-NOT-FIXED.md`; if not, that is the desk's write, not its work* |
| it has drifted into work no brief names | a file disagrees with a file | ⛔ **find the file that sent it there and FIX THE FILE, then `continue`.** *This happened once already — `ROUND-9.md`'s NEXT IN ORDER still pointed at cancelled rounds four and five* |

---

## ⑥ NOTHING IS MISSED — the full inventory, and where each thing lives

*If a piece of work is not in this list, it does not exist. **Checked 2026-09-18.***

| source | items | where it lives now |
|---|---|---|
| **every `BRIEF*.md`** | the voice and the door · the sweep · the machinery · the screen's job · the three he answered · GEO · profiles, the company tree, attachments and Swipe · the map and the Studio | ⛔ **STATE IS §①'s, NEVER A CELL HERE.** *These rows were a THIRD home for brief status inside one file, and a fourth answer — this cell called `BRIEF-12` **LIVE** while §① said closed, and `BRIEF-10` "on disk, queued" while §① said closed* |
| **`FOUND-NOT-FIXED.md`** | 7 entries — Market chrome · a call has no page · countersignature index · Home above-the-fold · three money formatters · **B6 the signing defect** · **the GEO visibility trap** | on disk |
| **`FOUNDER-FEEDBACK-2026-09-18.md`** | FB1–FB10, verbatim | on disk |
| **the ten-agent audit** | 5 live bugs · 10 status verdicts · the things he did not ask about | ⚑ **§③ and §④ of this file** |
| **the GEO specification** | the whole module | ⚑ **§② `BRIEF-12`, architecture ruled** |
| **`BRIEF-9.md` rounds four and five** | ⛔ **CANCELLED.** Only the coherence pass survives, as `BRIEF-9V` §F | recorded in `CLAUDE.md` and `ROUND-9.md` |
| ⛔ **the SEO/GEO research document** | ✅ **ARRIVED and read** — 6,620 words, assessed | ⚑ §② |

**AND THE FOUR THINGS THE AUDIT FOUND THAT HE DID NOT ASK ABOUT, so they are not lost:**
1. **The Board is on the WIRE, not the Market** — FB9 is a **move**, not a delete, and it is already
   fully interactive (177 links, cells drill in), so that behaviour travels with it.
2. **The home page copy he wants already exists three times over and the three versions disagree** —
   one in code rendering nowhere, one in the ⌘K overlay *(genuinely good, in his tone, 0px tall at
   rest)*, one on the locked pages. ⚑ **A placement job, not a writing job — somebody picks one and
   deletes two.**
3. **Every card on the Market carries the identical button** — *"Clear DS-0199"* appears **58 times**
   on one page, and it visually swamps the block/solo tag he is asking to make clearer.
4. **The Market on a phone is 32,682px tall** — 38 screens for 61 cards, **and shows no listings at
   all on the first screen.** ⚑ *And his Wire complaint is about the ENTRANCE, not the body: the Wire
   is already **92% social by length**, so any fix measured on total page composition passes while the
   fault stands.*

---

## ⑦ THE STANDING RULES THAT DO NOT CHANGE

**Nothing goes live without him** — never deploy, never publish, nothing reachable outside
`localhost:3300`. *Committing locally is not a deployment.* · **Install nothing new** · **No AI
generation — refero for every surface, Motion+ for every movement** · **The mark, the palette, the
twelve hues, the three faces and the radii are settled** · **No functionality removed unless replaced
by something better** · **The builder makes the design choices, not the desk.**

⛔ **THE STOPPING RULE IS NOT RESTATED HERE. ITS ONE HOME IS `CLAUDE.md` §⑤ RULE 3**, which is the
file the builder's session actually re-reads after every compaction. *This file's copy said "a tab is
not a stopping point, 23 of 23 is" — a count belonging to one closed round, still being quoted as a
standing rule two rounds after that round shut.*
