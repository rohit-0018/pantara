# BRIEF-37 — A REAL MEMBER IS IN THE PRODUCT, AND THE PRODUCT KNOWS IT

> **LIFT:** *When this round closes, a person who joined through the front door cannot be bound to an
> account that does not exist, can tell at a glance which rows were invented, is counted on the
> surfaces where they actually did something, and — if they have done nothing yet — is shown a screen
> that looks deliberate rather than broken.*

⛔ **EVERY NUMBER BELOW WAS DRIVEN IN `~/pantara-live` ON 2026-09-24 BY IMPORTING THE FIXTURE AND
READING THE FILES, NOT BY REPEATING AN AUDIT.** *Two premises the incoming scope carried are REFUTED
and are marked. Three the desk itself carried into an earlier draft were refuted by the product on a
second drive and are corrected here, with the drive that killed them.*

⚑ **EVERY PATH IN THIS BRIEF IS RELATIVE TO `~/pantara-live` UNLESS IT BEGINS WITH A `/`.** *Nothing
here cites a file in the desk's own tree; where one is meant, it is written in full.*

**THE ONE COMMAND EVERY FIXTURE FIGURE BELOW CAME OUT OF** — it needs no database and no server.
⛔ **Do not read a fixture figure out of the table below. Run this, and read it off the output** —
every fixture row in this brief names the line of this command's output it came from:

```sh
node --input-type=module -e "import('./scripts/_ts.mjs').then(async()=>{ \
  const s = await import('./src/lib/seed.ts'); \
  const e = await import('./src/lib/escalation.ts'); \
  const val = b => b.consideration.reduce((x,c)=>x+c.gbp,0); \
  const gbp = n => '£' + n.toLocaleString('en-GB'); \
  const open = s.BRICKS.filter(b=>b.state==='open'); \
  const pub  = open.filter(b=>b.visibility==='public'); \
  const free = open.filter(b=>e.takeRefusals('newcomer0001', b).length===0); \
  const by   = a => [a.length, gbp(a.reduce((t,b)=>t+val(b),0)), new Set(a.map(b=>b.issuer)).size+' issuers'].join(' · '); \
  console.log('POPULATION  MEMBERS', s.MEMBERS.length, '· BRICKS', s.BRICKS.length, '· ACTIVE', s.ACTIVE.length, \
              '· settled', s.BRICKS.filter(b=>b.state==='settled').length); \
  console.log('OPEN        ', by(open)); \
  console.log('PUBLIC      ', by(pub)); \
  console.log('NEWCOMER    ', by(free)); \
  free.slice().sort((a,z)=>val(z)-val(a)).slice(0,3).forEach(b=>console.log('  TAKEABLE  ', b.code, gbp(val(b)), b.issuer)); \
  open.slice().sort((a,z)=>val(z)-val(a)).slice(0,1).forEach(b=>console.log('  LARGEST-OPEN', b.code, gbp(val(b)), \
              b.issuer, '·', b.visibility, '· refusals:', JSON.stringify(e.takeRefusals('newcomer0001', b).map(r=>r.rule)))); \
})"
```

⚑ **WHAT IT PRINTED ON 2026-09-24, SO YOU CAN SEE WHETHER IT HAS MOVED UNDER YOU** — *this block is a
dated reading, not a fact, and the fixture's hash gate below is what makes it stable:*

```
POPULATION  MEMBERS 65 · BRICKS 1470 · ACTIVE 63 · settled 926
OPEN         76 · £6,876,200 · 46 issuers
PUBLIC       64 · £5,544,140 · 39 issuers
NEWCOMER     41 · £3,801,840 · 31 issuers
  TAKEABLE   CP-0213 £877,800 hollowpoint
  TAKEABLE   CP-0157 £851,880 ines
  TAKEABLE   CP-0122 £554,160 cadence
  LARGEST-OPEN CP-0185 £1,031,760 meridian · society · refusals: ["Behind a door"]
```

---

## ⛔ WHAT IS DRIVEN

⛔ **THE RIGHT-HAND COLUMN IS MOSTLY COMMANDS, NOT FACTS. Where a figure appears beside one it is dated
— that is a reading somebody took, and the command is what is true.** ⚑ *Copy every command out of the
RAW file, never out of a rendered view: a `\|` inside these table cells is a real backslash-pipe the
shell needs, and a renderer eats it.*

| what is true | where |
|---|---|
| **The invented population is built at module load — the command's `POPULATION` line is the count, not this cell** | `src/lib/seed.ts:84` declares `MEMBERS` and `:553` declares `BRICKS`; **the fill sites are wherever `grep -n 'MEMBERS.push' src/lib/seed.ts` prints them** — three on 2026-09-24 |
| ⛔ **MOST OPEN JOBS ARE ISSUED BY INVENTED ACCOUNTS, AND THE PUBLIC SUBSET IS SMALLER THAN THE OPEN ONE** | the command's `OPEN` and `PUBLIC` lines. ⚑ **The incoming scope's row said £5,819,170 of open consideration. It matches neither line — corrected by running the command** |
| ⛔ **AND A LARGE SUBSET OF THE OPEN JOBS CARRY NO REFUSAL AT ALL FOR A BRAND-NEW MEMBER.** *That subset, not the whole open set, is the exposure — and it is the `NEWCOMER` line* | `src/lib/escalation.ts:157` `takeRefusals` returns `[]` for each. **The size, the money and the issuer count are the command's `NEWCOMER` line** |
| ⛔ **The largest jobs a brand-new member can actually take are the command's three `TAKEABLE` lines** — *code, figure and invented issuer, in order* | driven over `BRICKS` with `takeRefusals`, inside the same command |
| ⛑ **REFUTED — THE DESK'S OWN FIRST FIGURE. THE LARGEST OPEN JOB IS NOT THE LARGEST TAKEABLE ONE.** *The command's `LARGEST-OPEN` line prints its visibility and its refusals beside it, and on 2026-09-24 they were `society` and `["Behind a door"]`* | the clause is `src/lib/escalation.ts:259-267`. **A measurement over `BRICKS` alone would have put a figure in this brief the product refuses — which is why the command prints the refusals, not just the figure** |
| **Every fixture job has a real row in the `jobs` table, and every invented member has a real row in `members` — *the counts are the command's `POPULATION` line*** | `scripts/db-seed.mjs:47-48` mints the identity rows; `:233-234` writes `update jobs set issuer = …, holder = …, state = … where label = …`. ⚑ *If those two line numbers have moved, `grep -n 'update jobs set issuer' scripts/db-seed.mjs` finds the write* |
| ⛔ **SO "HAS A `members` ROW" IS NOT THE BOUNDARY.** *The invented accounts are in that table. The boundary is the absence of a `credentials` row* | `db/migrations/0015_credentials.sql:6-11`, in the migration's own words |
| ⛔ **`takeJob`'s statement guards on three clauses and none of them is "the issuer is a real account"** | `src/server/acts/takeJob.ts:26-30` — `where label = $3 and state = 'open' and holder is null and issuer <> $1` |
| ⚑ **AND THE ACT'S ONLY `if` IS ABOUT THE TAKER, NEVER THE ISSUER** | `takeJob.ts:23-24` `mustBeVerified(who)` → `src/server/acts/_shape.ts:66-72`. *A member who has entered the one-time code clears it* |
| ⛔ **AND THE SOCIETY DOOR IS A SCREEN RULE, NOT AN ACT RULE.** *`takeRefusals` refuses the society-scoped job; `takeJob`'s `where` has no society clause, so the statement itself would move it* | ⚑ **DRIVEN, BECAUSE AN ABSENCE IS NOT A FINDING UNTIL IT IS RUN:** `grep -n 'society\|visibility' src/server/acts/takeJob.ts` **printed nothing and exited 1 on 2026-09-24.** If it prints something when you run it, a clause has landed since and this row is out of date — read what it prints. `escalation.ts:259-267` against `takeJob.ts:26-30`. **Whatever `N1` adds has to be in the act, or it is decoration** |
| ⛔ **And a job taken from an invented issuer can NEVER close.** The product's thesis, verbatim: *"BOTH PARTIES TICK… **Neither can approve alone and neither can approve for the other.** There is no third party."* | `src/server/acts/tickJob.ts:4-9`, quoting `src/lib/types.ts:122-124` |
| **An invented member can never sign in**, because they have no `credentials` row and never will | `db/migrations/0015_credentials.sql:6-11`; restated in the product's own prose at `src/lib/trust.ts:107-112` |
| ⛑ ⛔ **REFUTED — THE BADGE IS NOT ON EVERY ROUTE THAT IMPORTS `Doorway`.** *The string lives inside `DoctrineDoor`, reached only when `shape === "doctrine"`* | `grep -rn 'read from the record, live' src` finds the string — **one hit on 2026-09-24, `src/components/Doorway.tsx:420`** — inside the function `grep -n 'function DoctrineDoor' src/components/Doorway.tsx` prints, dispatched where `grep -n 'shape === "doctrine"' src/components/Doorway.tsx` prints |
| **THE SPLIT IS FOUR COMMANDS, AND THE LAST THREE NUMBERS MUST ADD UP TO THE FIRST** — *importers, doctrine, state, and the rest take the default `ask`* | ⚑ **RUN ALL FOUR; a route added to this tree lands in one of them:**<br>`grep -rln 'from "@/components/Doorway"' src/app \| wc -l`<br>`grep -rln 'shape="doctrine"' src/app \| wc -l`<br>`grep -rln 'shape="state"' src/app \| wc -l`<br>`for f in $(grep -rln 'from "@/components/Doorway"' src/app); do grep -q 'shape="' $f \|\| echo $f; done`<br>**On 2026-09-24: 17 · 7 · 4 · 6.** ⛔ *Do not use a bare `grep -rn 'shape='` — it also matches `<Withheld shape="rows"`, which is not a door* |
| ⛑ **THE PRODUCT ALREADY OWNS THE HONEST SENTENCE, IN ITS OWN VOICE:** *"This member is part of the record Pantara was seeded with. There is no account behind them and no address to prove."* | `src/lib/trust.ts:121`. **It renders in one place**: `src/components/Trust.tsx:97-98` prints an unheld ground's `would`, reached from `src/app/record/[handle]/page.tsx:348` |
| ⛔ **The real/invented distinction is READ at very few call sites, and only one of them renders a sentence about it** | `grep -rn 'JOINED.has' src` — **three hits on 2026-09-24, in `src/app/record/[handle]/page.tsx`, `src/lib/match.ts` and `src/lib/trust.ts`.** ⚑ *Run it: the number is the point of the row, and a fourth reader would change what `N2` has to cover* |
| ⛔ **A member who joins is resolvable and is NOT in the population.** `load()` writes them into `MEMBER_BY_HANDLE` and deliberately never pushes to `MEMBERS` | `src/lib/db/members.ts:151` — and `:152` `JOINED.add(r.label)`; the reason, with its gate failure, is written out at `:138-149` |
| ⛑ ⛔ **REFUTED — THE DESK'S OWN SECOND FIGURE. `ACTIVE` IS NOT WALKED BY TWO THINGS.** *An earlier draft said two; the command prints **ten call sites in nine files**, driven 2026-09-24* | `src/lib/seed.ts:209` declares it from `MEMBERS` at module load — *the command's `POPULATION` line prints its size.* ⚑ **The walkers are whatever this prints, and it must be run, not read:**<br>`grep -rnE 'ACTIVE\.\|of ACTIVE' src \| grep -v 'src/lib/seed.ts'`<br>**On 2026-09-24: `src/app/page.tsx`, `src/app/societies/page.tsx`, `src/app/network/page.tsx`, `src/app/life/[handle]/page.tsx`, `src/components/WorkActs.tsx`, `src/lib/content.ts`, `src/lib/network.ts`, `src/lib/places.ts`, `src/lib/race.ts`.** ⛔ *Do not grep the bare word — it matches a comment about an `ACTIVE TILE` in `Nav.tsx`, which walks nothing. `N3`'s surface is this list, not the two the desk first saw* |
| **And the follower graph is derived over `MEMBERS` outright**, which is why a real member can never be a follower or a suggestion | `src/lib/social.ts:22` `const live = MEMBERS.filter(…)` · `:134` `suggestions` |
| ⛑ **REFUTED — THE NETWORK MAP IS NOT THE FAULT.** *The map is `graphFor` over `edges()`, built from ticked `BRICKS`, not from `ACTIVE`* | `src/lib/network.ts:356` · `:32-38`. **A real member with a ticked job WOULD get a line; a real member has no line because they have no ticked job, which is correct** |
| **Import sites take `MEMBERS` or `ACTIVE` straight from the fixture, and the number is the row's size** | run it exactly as written, in one line — **the command is the citation, the figure is a date:**<br>`grep -rn 'import {[^}]*\b\(MEMBERS\|ACTIVE\)\b' src \| grep seed \| wc -l`<br>**It read `20` on 2026-09-24 and the builder is adding import sites to this tree** |
| ⛑ ⛔ **REFUTED — SOCIETY ROSTERS ALREADY COUNT REAL MEMBERS.** The scope says a real member never appears in a society roster. **They do:** the overlay pushes real joins into `MEMBERSHIPS` | `src/lib/db/societies.ts:95` (`MEMBERSHIPS.push`) — landed by round 28 · `L2` |
| ⛑ ⛔ **REFUTED — THE WIRE FEED IS NOT PROTAGONIST-LOCKED.** A stale comment still claims *"the feed and the lenses stay on `ME`"*; **the call ABOVE it passes the viewer** | ⚑ **Put the two side by side yourself — the gap between them is the point, and both move:** `grep -n 'lensFeed\|stay on' src/app/wire/page.tsx` **printed the call above the comment on 2026-09-24.** `src/lib/wire.ts:27-42` reads `viewer` for both rooms and follows. *The comment is stale; the behaviour is right* |
| ⛔ **A fresh member on `/money` is shown a fabricated settlement, and the desk drove the exact one:** `CP-0577`, **£1,034,760**, issued by `esther`, held by `tomasl`, **both invented** | `src/app/money/page.tsx:90-92` — `cascadeBrick` falls back to the largest settled brick in the whole record; `:390` prints its code and figure under the heading *The cascade*. `you` is the real viewer at `:46`. *The command's `POPULATION` line prints how many settled bricks that fallback is choosing from* |
| ⛔ **Three £0 pools plus a £0 settled band draw four equal coloured stripes in a 54px bar** — the denominator is floored at 1, every band at 0.06 | `src/app/money/page.tsx:204` filters `settled` out of `pools`; `src/components/MoneyMap.tsx:41` appends it back · `:34` the denominator · `:46` the 54px bar · `:54` the floor |
| ⛔ **The empty-state gate walks the rail, not the route tree — a handful of places out of all of them.** It reads the rail, and the rail has a default | `scripts/empty.mjs:58` reads `a.rail-item`; `src/lib/rail.ts:38` declares `DEFAULT_RAIL`. ⚑ **NEITHER SIDE OF THAT RATIO IS TYPED HERE. Run both:**<br>`node -e "console.log(require('fs').readFileSync('src/lib/rail.ts','utf8').match(/DEFAULT_RAIL = \[.*\]/)[0])"`<br>`find src/app -name page.tsx \| wc -l`<br>**On 2026-09-24: six places against 43 routes, and the builder is adding routes to this tree** |
| **THE ROUTE TREE, SPLIT, BECAUSE "EVERY ROUTE" IS NOT A WALKABLE INSTRUCTION WITHOUT IT: some take a parameter, the rest are fixed paths** | ⛔ **THE SPLIT IS THREE COMMANDS AND NO TYPED LIST — a typed list of routes is stale the moment the builder adds one:**<br>`find src/app -name page.tsx \| wc -l` *(all)*<br>`find src/app -name page.tsx \| grep '\[' \| sort` *(the parameterised ones, by name)*<br>`find src/app -name page.tsx \| grep -v '\[' \| sort` *(the fixed ones)*<br>**On 2026-09-24: 43 in total, 13 parameterised, 30 fixed** |
| ⛑ ⛔ **AND ONE OF THEM IS NOT A PRODUCT ROUTE AND CANNOT BE WALKED LIKE ONE: `/throw-probe` THROWS WHEN ASKED, ON PURPOSE.** *It exists so the error boundary can be driven against a production build* | `src/app/throw-probe/page.tsx:1-14`, in its own words. **The desk's earlier draft said 42 and 29 fixed — it had silently dropped this route rather than naming it. Any walk this round builds must give it a stated rule, not an accident** |
| **Some route directories import `Empty` and render it ZERO times, and more neither import nor render it** | ⛔ **ONE LOOP PRINTS BOTH SETS — run it; do not read the names out of a brief:**<br>`for d in src/app/*/; do n=$(basename $d); i=$(grep -rl Empty --include='*.tsx' $d 2>/dev/null \| wc -l); r=$(grep -rho '<Empty' --include='*.tsx' $d 2>/dev/null \| wc -l); [ "$i" -gt 0 ] && [ "$r" -eq 0 ] && echo "IMPORTS-NEVER-RENDERS $n"; [ "$i" -eq 0 ] && echo "NEITHER $n"; done`<br>**On 2026-09-24 it printed seven `IMPORTS-NEVER-RENDERS` — `brick`, `consensus`, `make`, `network`, `race`, `society`, `workroom` — and 21 `NEITHER`.** ⚑ *`brick` was missing from the desk's first count, which is why this is a loop and not a list* |

> ⛑ **AND ONE THING IS ALREADY RIGHT AND MUST NOT BE BROKEN.** *`src/lib/db/members.ts:33-36`:
> **the hydrate never touches the fixture's hash** — `npm run seed` imports `src/lib/seed.ts` under
> plain Node with no database.* **Anything this round does to the population must keep that true**, or
> every gate in the build moves under it. *Driven this morning: `npm run seed` prints
> `6690fc37698a8d63 · 13808 rows across 20 chapters`. That string must not change.*

---

## ⛔ THE REFERENCE BASE

**Two of these rows DRAW: `N2` (how a member is told what is invented) and `N4` (what an account with
nothing in it looks like).** ⛔ **Their base is `refero`, ALL THREE LAYERS, with the images actually
opened — flows, screens, and styles — and the base is assembled BEFORE the first line is written.**
*Styles alone are a colour opinion and explicitly do not cover a dashboard; a screen you have not
opened is a description of a design, not a design.* **Write the base into this round's notes file
under `notes/` as it is assembled, so the cold read can check it.**

⛔ **ANYTHING THAT MOVES NAMES `motion.dev` / Motion+ FOR ITS MECHANISM AND `motion.theme.ts` FOR ITS
VALUES.** ⚑ **READ THE NAMED TRANSITIONS OUT OF THE THEME, NOT OUT OF THIS PARAGRAPH — a transition
added or retuned moves every line number in that block:**

```sh
sed -n '/transitions: {/,/^  },/p' motion.theme.ts     # the names, the durations and the curves
```

**On 2026-09-24 it printed seven — `snap` `ui` `gentle` `lively` `ambient` `page` `signature` — six of
them on `[0.16, 1, 0.3, 1]` and only `ambient` on `[0.45, 0, 0.15, 1]`.** ⛔ **Use one of whatever it
prints when you run it.** *This matters because components hard-code their own curves instead;*
`grep -rn 'ease: \[' src/components --include='*.tsx' | wc -l` **printed `52` on 2026-09-24, including
`src/components/MoneyMap.tsx:52` — and the most common literal among them, `[0.26, 0.02, 0.23, 0.94]`,
is not one of the theme's seven at all.** ⚑ *That is a fact about the tree, not a row of this brief;
it is here so a new component does not add the fifty-third.*

> **THE GROUND IS PAPER.** ⚑ **Read the four tokens rather than four line numbers — adding one token
> to this file moves the other three:** `grep -n 'color-paper\|color-ink\|color-brand\|color-sunk' src/app/globals.css`
> **On 2026-09-24: `--color-paper: #fbf9f7` (`:18`) · `--color-sunk: #f2eeea` (`:20`) · `--color-ink:
> #1b1420` (`:21`) · `--color-brand: #ff4d2e` (`:10`)**, and the ground is put on the body where
> `grep -n 'html, body' src/app/globals.css` prints — `:230` on 2026-09-24. ⛔ *Do not grep
> `background: var(--color-paper)` for this: it printed fourteen hits, and thirteen of them are
> components sitting ON the ground, not the ground itself.*
> ⛔ **On paper the luminance step goes DOWN into `--color-sunk`, never up into white.** *Any amplitude
> floor quoted against a near-black ground was measured on a ground we do not serve.*

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours, and where the desk has prescribed one before it has
> been wrong about the seams.*

- [x] **N1 · NOTHING A MEMBER PRESSES CAN BIND THEM TO AN ACCOUNT THAT DOES NOT EXIST**

**THE END:** *a signed-in member cannot enter a commitment whose counterparty has no account — and
where one is refused, the refusal says so in the product's own voice and names what they can do
instead.*

⛑ **SETTLED — AND IT IS AN END, NOT A CONSTRUCTION.** *An earlier draft of this row ended with
"whatever answers *does this account exist* must be answerable inside the act's own statement", which
is a `where` clause wearing an END's clothes and would have made the row untakeable by any other
means.* **THE END IS THIS:** *the refusal holds on every path into the act — including a request that
rendered no screen, read no cache and was made by a process that has just started — so two members
attempting the same commitment get the same answer whatever the caller did first.* ⛔ **How you make
that true is yours, and the desk is wrong about the seams often enough that naming one here would
cost the row.**

⛔ **THIS IS THE LAUNCH BLOCKER AND IT IS NOT A DISPLAY FAULT.** *Beta moves real money.* A stranger
who joined this morning and entered their one-time code can press one control and take **every job on
the command's `NEWCOMER` line** — the largest being its first `TAKEABLE` row, issued by an account
that **has no credentials row, can never sign in, and can therefore never tick.** ⚑ **Run the command
before you size this: the money on that line is the exposure, and it moves when the fixture moves.**
The job reaches `held`, then `delivered`, and **stops there forever** — no `verified`, no settlement,
no standing, and a stated price nobody can pay. *The product's own thesis is what makes this
terminal: there is no third party who can close it.*

⚑ **AND THE GUARD HAS TO BE IN THE ACT, WHICH THE PRODUCT ITSELF PROVES.** *`takeRefusals` already
refuses a society-scoped job on the screen; `takeJob`'s statement has no matching clause — driven, and
the command is in the table above — so the same job would move if the action were reached another
way.* **A refusal that only removes a button is not this row.**

⚑ **THE SAME QUESTION IS ASKED BY MORE THAN ONE ACT.** *`takeJob` is the one the desk drove end to
end.* **The other acts that create an obligation between two parties are yours to enumerate — that
enumeration is part of the row**, and the desk deliberately has not listed them, because a list it got
wrong would become the row's ceiling. ⛔ **TAKE THE POPULATION FROM THE COMMAND, NEVER FROM A
SENTENCE:**

```sh
ls src/server/acts                 # every act, plus the shared _shape.ts
ls src/server/acts | wc -l         # 28 on 2026-09-24 — 27 acts and _shape.ts
```

⚑ *That directory grew by one during the day this brief was written: `changeYourAddress.ts` landed in
`43e916d`, and `git log --oneline -5 -- src/server/acts` will show you whether it has grown again
since.* ⛔ **A count typed into a brief is stale before the builder reads it. The enumeration is over
whatever that `ls` prints when YOU run it.**

**DONE WHEN:** a real member attempting a commitment against an account with no credential is refused,
in every act where such a commitment can be made · the refusal is a Pantara sentence, not zero rows ·
**driven: join at the door, enter the code, and try it — and the drive is a script that can be
re-run.** ⚑ *`scripts/real.mjs` already signs two real members in and is already inside `npm run
walk`; `scripts/_funnel.mjs` `fillFunnel` / `finishFunnel` / `proveAddress` already make one. Extend
what exists or say in the round notes why it could not carry this.*

> ⛔ **THE TRAP: THERE IS NO `is_real` COLUMN AND YOU SHOULD NOT ADD ONE CASUALLY.**
> *`0015_credentials.sql:6-11`'s own ruling is that the **absence** of a credentials row IS the
> boundary. A nullable boolean on `members` makes that boundary a value somebody can set by accident.*
> ⛔ **AND A `members` ROW IS NOT THE ANSWER EITHER.** *`scripts/db-seed.mjs:47` gives EVERY invented
> account a `members` row — the command's `POPULATION` line is how many.* **`exists (select 1 from
> members …)` is true for the issuer the command prints on its `LARGEST-OPEN` line.**
> ⛔ **AND `JOINED` CANNOT ANSWER THIS, THOUGH NOT FOR THE REASON IT LOOKS LIKE.** *Driven: the set at
> `src/lib/joined.ts:25` IS refilled after a restart — `load()` re-adds every real member at
> `src/lib/db/members.ts:152` through the overlay at `:188`.* **It is unusable for a different reason:
> it is a process-local cache that is only correct in a bundle which has awaited `hydrate()`, and it
> holds handles rather than credential rows.** ⚑ *That is a NAMED trap, not a prescription — the END
> this row has to meet is in its END above, and it is that the refusal does not depend on what the
> caller happened to load first.*
> ⚑ **AND THE FIX IS NOT TO EMPTY THE MARKET.** *What the market shows is `N2`'s subject and is his
> decision, not this row's; this row is about what a press can DO.*
> ⛑ **THE REFUSAL GRAMMAR ALREADY EXISTS AND IS HIS VOICE:** *`src/lib/escalation.ts:157` returns
> `{ rule, why, clears, href }`, and a page computes that list and maps it onto the screen.*
> ⚑ **That file is being edited as this is read — find both ends with
> `grep -n refusals 'src/app/brick/[code]/page.tsx'` rather than trusting a line number.** *It printed
> eight hits on 2026-09-24; the two that matter are the `takeRefusals` call and the `.map(` that
> renders them.* **Do not invent a second shape for a refusal.**

- [ ] **N2 · A MEMBER CAN TELL WHAT IS REAL WITHOUT HAVING TO ASK**

**THE END:** *on every surface that renders invented rows, a member can tell that the record was
seeded — in ONE form, in the product's own voice — and no surface claims the opposite.*

⛔ **FAR FEWER ROUTES ASSERT THE OPPOSITE THAN IMPORT THE DOOR, AND THAT DIFFERENCE IS THE ROW.**
`src/components/Doorway.tsx:420` prints **"read from the record, live"** — but it sits inside
`DoctrineDoor`, which is reached only when `shape === "doctrine"`. ⛔ **THE POPULATION THIS ROW ACTS ON
IS THE SECOND COMMAND, NOT THE FIRST, AND YOU RUN BOTH:**

```sh
grep -rln 'from "@/components/Doorway"' src/app          # imports the door  — 17 on 2026-09-24
grep -rln 'shape="doctrine"' src/app                     # ASSERTS LIVENESS  —  7 on 2026-09-24
grep -rln 'shape="state"' src/app                        # says nothing      —  4 on 2026-09-24
for f in $(grep -rln 'from "@/components/Doorway"' src/app); do grep -q 'shape="' $f || echo $f; done
                                                          # default `ask`     —  6 on 2026-09-24
```

*The importers that pass `shape="state"` or nothing say nothing at all about liveness, which is a
different fault with a different answer, and the last two commands are how you tell which is which.*
⚑ **The desk's first draft said all seventeen assert it. It read the import count and inferred the
render. Do not inherit that — and do not inherit these four numbers either: run them.**

⛑ **THE SENTENCE YOU NEED ALREADY EXISTS AND IS ALREADY HIS VOICE.** `src/lib/trust.ts:121`: *"This
member is part of the record Pantara was seeded with. There is no account behind them and no address
to prove."* **It renders in exactly one place** — `src/components/Trust.tsx:97-98`, reached from
`src/app/record/[handle]/page.tsx:348`. *Do not write a fourth wording of something the product
already says once — `FB6`'s lesson, in this build's own comments at `src/app/page.tsx:368-375`:
"pick one, delete two".*

**DONE WHEN:** no surface asserts that what it shows is live when it is not · a member meets one
disclosure grammar, not several · the invented population is disclosed wherever it is rendered as
fact · **driven as a brand-new member over every route `find src/app -name page.tsx` prints — the
fixed paths, and the parameterised ones (`find src/app -name page.tsx | grep '\['`) walked once with
an invented subject and once with the new member's own.** ⚑ *Those two commands read 43 and 13 on
2026-09-24; the walk is over what they print when the builder runs them, and the count is not a fact
of this brief.* ⛔ **`/throw-probe` is out of this row's subject — it asserts nothing about liveness
and it throws on request — so skip it and say in this round's notes that you did.** *That is this
row's own call and it waits on nothing.* **Do not walk a typed list — the builder is adding routes to
this tree.**

> ⛔ **THE TRAP: A BADGE ON EVERY CARD IS A BADGE NOBODY READS.** *Forty-two stickers is decoration,
> and decoration that claims to be a disclosure is worse than none.* **This is a DRAWN decision and it
> needs the reference base above — refero, all three layers, images opened — before the first line.**
> ⛔ **AND ONE STRING IS NOT THE POPULATION.** *`Doorway` is the one the desk drove. Any other place
> that asserts liveness, freshness or "from the record" is inside this row; finding them is part of
> it, and the desk has not listed them for the reason `N1` gives.*
> ⛑ ⛔ **REFUTED — AND IT IS THE DESK'S OWN ASSERTION THAT WAS WRONG. HE HAS RULED ON THE SEEDED
> RECORD, AND THE RULING IS IN THIS REPO.** *An earlier draft of this row said "he has ruled nothing
> about the seeded record". That is an empty result nobody drove.* **Drive it:**
> `grep -rn 'simulated accounts' --include='*.md' . | grep -v node_modules | grep -v BRIEF-37` —
> **it printed two hits on 2026-09-24, not zero** *(the `grep -v` is there because this paragraph is
> now a third hit and would otherwise cite itself).* ⚑ **HIS WORDS, VERBATIM, AT `BRIEF-21.md:204-205`
> — find them with `grep -n 'simulated accounts' BRIEF-21.md` rather than the line number:** *"when someone is
> onboarded they should be able to see the simulated accounts there for the meantime and we can always
> remove them there is no rush in that regard."* **RULED: the seeded world STAYS VISIBLE, and removing
> it is a later, unhurried act.** *`BRIEF-22.md:419` carries the same ruling, dated 2026-09-22.*
> ⚑ **THIS STRENGTHENS THE ROW RATHER THAN CHANGING IT.** *Labelling the fixture honestly is exactly
> what a world he has ruled STAYS requires; a row that deleted it would now contradict him outright,
> not merely guess.*

- [ ] **N3 · A MEMBER WHO JOINS IS COUNTED WHERE THEY ACTUALLY DID SOMETHING**

**THE END:** *a member who joined at the door appears in every population a real event puts them in —
the follower graph, the matcher, their Life profile, the pair ledger, and every census figure that
claims to describe the people on this platform — on their own consent terms, and every declared figure
still equals what renders beneath it.*

⛔ **TODAY THEY ARE STRUCTURALLY INVISIBLE, AND IT WAS DELIBERATE.** `src/lib/db/members.ts:151`
resolves them into `MEMBER_BY_HANDLE` and never into `MEMBERS`; `src/lib/seed.ts:209` computes
`ACTIVE` from `MEMBERS` at module load — *the fixture command's `POPULATION` line prints how many.*
**`src/lib/social.ts:22` builds the whole follower graph from `MEMBERS`, so a real member can never
follow or be followed or be suggested; and `src/app/network/page.tsx:121` declares "people with no
line yet" by counting `ACTIVE`, so a thousand real members never enter that figure.**

⛔ **AND THE SURFACE IS WIDER THAN THOSE TWO — THE DESK'S OWN COUNT WAS WRONG AND THIS ROW IS SIZED BY
A COMMAND, NOT BY THIS PARAGRAPH:** `grep -rnE 'ACTIVE\.|of ACTIVE' src | grep -v 'src/lib/seed.ts'`
**printed ten call sites across nine files on 2026-09-24**, the front page and the societies page
among them. ⚑ *Run it before you scope the row; every one of those is a census that cannot see a real
member.*

⛑ **REFUTED, AND IT NARROWS THE ROW: THE NETWORK MAP IS NOT PART OF THIS.** *`graphFor`
(`src/lib/network.ts:356`) walks `edges()` (`:32-38`), which is built from bricks both parties ticked
— not from `ACTIVE`.* **A real member has no line because they have finished no work, which is the map
telling the truth.** *`verticals` at `:256` is the one function in that file that walks `ACTIVE`.*

⛑ **AND REFUTED AGAIN, WITH A WORKING PATTERN TO COPY: SOCIETY ROSTERS ALREADY DO THIS.**
*`src/lib/db/societies.ts:95` pushes a real join into `MEMBERSHIPS`.* **There is a working pattern in
this codebase for exactly this problem. Read it before designing another.**

**DONE WHEN:** a brand-new member who follows somebody, takes work or joins a room is visible in the
populations that describe that act · no declared count disagrees with the list under it · **driven
with two real members, and `npm run seed` still prints `6690fc37698a8d63`.**

> ⛔ **THE TRAP THAT ALREADY BIT ONCE, IN THE FILE'S OWN WORDS:** a first version that pushed into
> `MEMBERS` **broke `npm run job` on `/record/bea/followers` — declared 53, rendered 57** — because the
> social graph is derived over `MEMBERS`, so five people who joined at a door became followers of
> somebody they had never heard of. *`src/lib/db/members.ts:138-149`.*
> ⛔ **AND SILENCE IS REFUSAL.** *`shownInNetwork` defaults to FALSE for a member who has only answered
> the door.* **A member who consented to nothing appearing nowhere is correct, not a bug** — so
> "appears" is conditional, and the checker must not assert the unconditional.
> ⛔ **AND THE FIXTURE'S HASH IS UNTOUCHABLE.** `src/lib/db/members.ts:33-36`.

- [ ] **N4 · AN ACCOUNT WITH NOTHING IN IT LOOKS DELIBERATE, ON EVERY ROUTE**

**THE END:** *on every route in the product, a member with no history is shown one true thing in one
grammar — and no chart, band, bar, table or figure is drawn of nothing.*

> **HIS RULING, VERBATIM, AND IT IS THE SPECIFICATION:** *"if they sign on and they have some gaps
> becasue they ahve a fresh account that is normal. If their trust score is 0 and they have not done
> any kyc that is normal, as they use their account things will fall into place."*
> ⚑ **A fresh account LOOKING fresh is not a defect. Looking BROKEN is.**

⛔ **THE GATE THAT PROVES THIS WALKS THE RAIL, NOT THE ROUTE TREE.** *`scripts/empty.mjs:58` reads its
places off `a.rail-item` — which is right — and its population is wrong: `src/lib/rail.ts:38` defaults
the rail to a handful.* ⛔ **BOTH SIDES OF THAT RATIO ARE COMMANDS, AND NEITHER IS A NUMBER IN THIS
SENTENCE:**

```sh
node -e "console.log(require('fs').readFileSync('src/lib/rail.ts','utf8').match(/DEFAULT_RAIL = \[.*\]/)[0])"
find src/app -name page.tsx | wc -l
```

**On 2026-09-24: six places measured, 43 routes in the tree, so thirty-seven have never been measured
by it — but the builder is adding routes, so run both rather than subtracting these.** And it shows:

- **Route directories import `Empty` and render it ZERO times, and more never import it at all.**
  ⛔ *The names are not listed here on purpose — the loop in the DRIVEN table prints both sets, and it
  printed seven and twenty-one on 2026-09-24. `brick` was missing from the desk's first hand-read
  list, which is why this is a loop.*
- **Three £0 pools plus a £0 settled band render as four equal coloured stripes in one short bar** —
  `src/components/MoneyMap.tsx:34` floors the denominator at 1 and `:54` floors each band at `0.06`.
  *A picture of nothing, painted four colours.* ⚑ *Confirm the two floors with
  `grep -n 'Math.max' src/components/MoneyMap.tsx` if the line numbers have moved.*

**DONE WHEN:** every page route answers the question for a member with no rows · the answer is one
grammar, not three · nothing is drawn of an empty set · **and the gate's population is derived from
the route tree rather than typed into the script — with the parameterised routes (whatever
`find src/app -name page.tsx | grep '\['` prints at run time) walked under a stated rule for what
parameter they get, written into the script so the next reader can see it.** ⛔ *A script that types
its own route list is the fault this row exists to end; if it reads 43 today and the builder adds a
route tomorrow, the gate must find it without anyone editing the gate.*

> ⛔ **THE TRAP IS THE INSTRUMENT, NOT THE SCREENS.** *A gate whose population is the rail will keep
> passing while every other route is unmeasured.* **Fix what it walks before trusting what it says.**
> ⚑ **AND SOME ROUTES ARE NOT A SIGNED-IN MEMBER'S SCREEN AT ALL.** *The door — `enter`, `forgot`,
> `verify`, `welcome`, `onboarding` — plus `throw-probe`, which throws when asked so the error
> boundary can be driven.* **That list is this row's own stated RULE, not a measurement, so it is
> written out here on purpose — but the tree it is subtracted from is not:** the script derives the
> whole population from `find`, names these as excluded, and fails loudly on any route that is in
> neither set. ⛔ *Quietly dropping one is exactly how this brief's own first draft came to say 42
> routes when the tree held 43 — an exclusion nobody stated is indistinguishable from a route nobody
> found.*
> ⚑ **DRAWN AND IT MOVES:** the empty grammar needs the reference base above, and any motion on it
> takes one of the seven named transitions rather than a fresh literal.

- [ ] **N5 · NO MONEY SURFACE SHOWS A MEMBER SOMEBODY ELSE'S MONEY**

**THE END:** *every figure, settlement and cascade on the money surfaces belongs to the member reading
it, and a member with nothing in play is told so once.*

⛑ **SETTLED — WHAT HAPPENS TO A FIGURE THAT IS THE PLATFORM'S AND NOT THE MEMBER'S.** *The END above
did not say, and a money surface legitimately carries both: the record's own totals, the take rate,
what the market holds.* **THE END IS THIS:** *a figure that describes the platform or the whole record
may stand on a money surface, but only where a member reading it would answer "that is Pantara's"
rather than "that is mine" — so no such figure appears inside a heading, band, bar or total that
answers what the member has, and none is ever the thing shown when the member's own answer is
nothing.* ⛔ **That is a WHAT. Whether it is achieved by a separate region, a different label or by
not drawing it at all is yours.**

⛔ **DRIVEN, EXACTLY.** `src/app/money/page.tsx:46` reads the real viewer; `:90-92` picks that member's
own largest settled job — and when they have none, **falls through to the largest settled job in the
entire fixture.** For a member who joined five minutes ago that is **`CP-0577`, £1,034,760, issued by
`esther` and held by `tomasl`, neither of whom exists** — printed with its code and its figure under
the heading *The cascade* at `:390`. ⚑ *That figure is not the platform's either; it is a third
member's. It fails the END above on both counts.*

**DONE WHEN:** a brand-new member's money surfaces contain no figure that is not theirs · the absence
is stated once, in words · **driven as a member with no jobs at all.**

> ⛔ **THE TRAP: IT IS NOT ONE FALLBACK. THE DESK DROVE IT AND THERE ARE TWO, CHARACTER FOR CHARACTER.**
> *An earlier draft said the second one "may" exist. It does — asserting it either way without the
> command was the fault.* **Drive it and read what it prints:**
> `grep -rn 'state === "settled"' src/app/money --include='*.tsx'`
> **On 2026-09-24 it printed four lines — the same `own-largest ?? the-biggest-one-in-the-record` pair
> at `src/app/money/page.tsx:90-92` AND at `src/app/money/[view]/page.tsx:100-102`.**
> ⚑ *Those two files are the size `wc -l src/app/money/page.tsx 'src/app/money/[view]/page.tsx'`
> prints — around 960 lines between them on 2026-09-24 — so reading them end to end is not the
> method.* **A fix at one call site is not this row, and two is not proven to be all of them** — find
> the shape, not the line.
> ⚑ **AND `/money`'S DOOR DOES NOT SAY "read from the record, live".** *It passes `shape="state"` at
> `src/app/money/page.tsx:113`, and that string is only in `DoctrineDoor`.* **An earlier draft of this
> brief said it did; that is the `N2` inference fault, and it is corrected rather than carried.**
> ⚑ **AND THIS IS NOT `N4`.** *`N4` is "nothing is drawn of an empty set". This is "nothing shown is
> somebody else's." A page can pass one and fail the other, which is why they are two rows.*

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

- ⛔ **WHETHER THE INVENTED RECORD SURVIVES TO LAUNCH IS HIS — AND HE HAS ALREADY RULED, WHICH AN
  EARLIER DRAFT OF THIS SECTION DENIED.** ⚑ **DRIVEN:** `grep -rn 'simulated accounts' --include='*.md' . | grep -v node_modules | grep -v BRIEF-37`
  **printed two hits in this repo on 2026-09-24, not zero** — his words at `BRIEF-21.md:204-205`, and
  the same ruling restated at `BRIEF-22.md:419`: **the seeded world stays visible, and removing it is
  a later, unhurried act.** *The desk's fuller record of his rulings is at
  `/Users/kirillpovarenkin/pantara-promptdesk/arch/` and in
  `/Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md`, which a builder in this repo does not need
  and should not go looking for — the two hits above are in this tree and are enough.* **Every row
  above is true whether he keeps the fixture, hides it or deletes it** — `N1` guards a press, `N2`
  labels what is shown, `N3` counts real acts, `N4` and `N5` are about a member's own screen. *A row
  that deleted the fixture would now contradict a standing ruling, not merely guess at one.*
- ⛔ **WHO DECIDES A DISPUTE IS ALREADY BLOCKED ON HIM AND IS NOT RE-OPENED.** ⚑ **Find the row rather
  than trusting a line number — sibling briefs are being edited as this is read:**
  `grep -rn 'release authority' BRIEF-*.md | grep -v BRIEF-37` **printed one hit on 2026-09-24, in
  `BRIEF-27.md`.** **Pantara is never the release authority**, so no row here gives the house a tick.
- **THE FIXTURE'S JOBS ARE NOT RE-PRICED, RE-SEEDED OR DELETED.** *`scripts/seed.mjs` fails the build
  on any movement of the fixture's hash, and it records in its own header what a single added or
  deleted `chance()` draw cost the last time: a door's figure went 11 → 17 with a green build, green
  types and a green walk.* ⚑ **Find that story with `grep -n '11 → 17' scripts/seed.mjs` rather than a
  line number.** **Nothing above needs the fixture to move.** ⚑ *The desk's earlier draft attributed
  that story to `src/lib/seed.ts:22-26`, which is about an unused generator stream and says nothing of
  the kind.*
- **NO ROW HERE REWRITES THE SYNCHRONOUS `MEMBER_BY_HANDLE` READS, AND THERE ARE MORE OF THEM THAN THE
  DESK LAST TYPED.** ⚑ **DRIVEN:** `grep -rn 'MEMBER_BY_HANDLE' src | wc -l` **read `220` on
  2026-09-24; an earlier draft of this line said 205, which was true when somebody wrote it and is the
  exact fault this pass exists to remove.** *`src/lib/db/members.ts:17-23` names that as a round of its
  own and says why: `standingOf`, `mutuals`, `lensFeed` and dozens of others are pure and are called
  from inside render.* **`N3` is about populations, not about that seam.**
- **THE MARKET'S OWN READ PATH IS NOT REDESIGNED.** *`N1` stops a press; what the Market lists, and
  for whom, is `N2`'s disclosure question plus a founder decision. Two rounds' worth, and mixing them
  is how a row becomes untakeable.* ⚑ *`viewBar` is not touched either: `takeRefusals` does not read
  it, so it is a listing rule and not an act rule.*
- ⛔ **THE DESK DID NOT ENUMERATE EVERY COMMITMENT-CREATING ACT, ON PURPOSE.** *`ls src/server/acts`
  printed 28 files on 2026-09-24 — 27 acts plus `_shape.ts` — and that directory grew by one act
  during the round it was written in. The desk drove `takeJob` and `tickJob` end to end and stopped.*
  **The enumeration is inside `N1` because a list the desk got wrong would become that row's
  ceiling** — which is the fault three of this desk's last eleven brief faults were. ⚑ **And the same
  reasoning applies to the number itself: run the `ls`.**
- **THE `Doorway` BADGE IS NAMED, NOT SOLVED.** *One component, one string, one `shape` prop, and a
  set of routes that `grep -rln 'shape="doctrine"' src/app` prints — seven on 2026-09-24, and not a
  figure this brief is entitled to fix.* **Whether the answer is a condition, a prop or a different
  sentence is `N2`'s to decide with its references open.**
- **NO ROW DEPENDS ON ANOTHER.** *`N1`–`N5` can be taken in any order by any hand. `N4` and `N5` touch
  the same route and have different ends; the seam between them is written into `N5`'s trap.*
