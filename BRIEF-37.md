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

**THE ONE COMMAND EVERY FIXTURE FIGURE BELOW CAME OUT OF** — it needs no database and no server:

```sh
node --input-type=module -e "import('./scripts/_ts.mjs').then(async()=>{ \
  const s = await import('./src/lib/seed.ts'); \
  const e = await import('./src/lib/escalation.ts'); \
  const val = b => b.consideration.reduce((x,c)=>x+c.gbp,0); \
  const open = s.BRICKS.filter(b=>b.state==='open'); \
  const free = open.filter(b=>e.takeRefusals('newcomer0001', b).length===0); \
  console.log('MEMBERS', s.MEMBERS.length, 'BRICKS', s.BRICKS.length, 'ACTIVE', s.ACTIVE.length); \
  console.log('open', open.length, 'takeable-by-a-newcomer', free.length, \
              'gbp', free.reduce((t,b)=>t+val(b),0), 'issuers', new Set(free.map(b=>b.issuer)).size); \
})"
```

---

## ⛔ WHAT IS DRIVEN

| what is true | where |
|---|---|
| **The invented population is 65 members and 1,470 jobs**, built at module load | `src/lib/seed.ts:84` `MEMBERS` · pushes at `:87`, `:108`, `:150` · `BRICKS` at `:553` · the command above prints `MEMBERS 65 BRICKS 1470 ACTIVE 63` |
| ⛔ **76 of those jobs are OPEN, 64 of them public-visible, carrying £6,876,200 of stated consideration, issued by 46 distinct invented accounts** | driven over `BRICKS`. ⚑ **The incoming scope's row said £5,819,170. It is wrong — corrected here** |
| ⛔ **AND 41 OF THE 76 CARRY NO REFUSAL AT ALL FOR A BRAND-NEW MEMBER — £3,801,840 across 31 distinct invented issuers.** *That subset, not the 76, is the exposure* | `src/lib/escalation.ts:157` `takeRefusals` returns `[]` for each. Driven by the command above |
| ⛔ **The largest a brand-new member can actually take is `CP-0213`, £877,800, issued by `hollowpoint`** — then `CP-0157` £851,880 `ines`, `CP-0122` £554,160 `cadence` | driven over `BRICKS` with `takeRefusals` |
| ⛑ **REFUTED — THE DESK'S OWN FIRST FIGURE.** *`CP-0185`, £1,031,760, `meridian` is the largest OPEN job and is **not takeable**: it is `visibility: "society"`, scoped to `assurance`* | `takeRefusals` returns `["Behind a door"]` — the clause is `src/lib/escalation.ts:260-267`. **A measurement over `BRICKS` alone would have put a figure in this brief the product refuses** |
| **Every one of the 1,470 fixture jobs has a real row in the `jobs` table, and every one of the 65 invented members has a real row in `members`** | `scripts/db-seed.mjs:47-48` mints the identity rows; `:233-234` writes `update jobs set issuer = …, holder = …, state = … where label = …` |
| ⛔ **SO "HAS A `members` ROW" IS NOT THE BOUNDARY.** *The invented accounts are in that table. The boundary is the absence of a `credentials` row* | `db/migrations/0015_credentials.sql:6-11`, in the migration's own words |
| ⛔ **`takeJob`'s statement guards on three clauses and none of them is "the issuer is a real account"** | `src/server/acts/takeJob.ts:26-30` — `where label = $3 and state = 'open' and holder is null and issuer <> $1` |
| ⚑ **AND THE ACT'S ONLY `if` IS ABOUT THE TAKER, NEVER THE ISSUER** | `takeJob.ts:23-24` `mustBeVerified(who)` → `src/server/acts/_shape.ts:66-72`. *A member who has entered the one-time code clears it* |
| ⛔ **AND THE SOCIETY DOOR IS A SCREEN RULE, NOT AN ACT RULE.** *`takeRefusals` refuses `CP-0185`; `takeJob`'s `where` has no society clause, so the statement itself would move it* | `escalation.ts:260-267` against `takeJob.ts:26-30`. **Whatever `N1` adds has to be in the act, or it is decoration** |
| ⛔ **And a job taken from an invented issuer can NEVER close.** The product's thesis, verbatim: *"BOTH PARTIES TICK… **Neither can approve alone and neither can approve for the other.** There is no third party."* | `src/server/acts/tickJob.ts:4-9`, quoting `src/lib/types.ts:122-124` |
| **An invented member can never sign in**, because they have no `credentials` row and never will | `db/migrations/0015_credentials.sql:6-11`; restated in the product's own prose at `src/lib/trust.ts:107-112` |
| ⛑ ⛔ **REFUTED — THE BADGE IS NOT ON SEVENTEEN ROUTES. IT IS ON SEVEN.** *The string lives inside `DoctrineDoor`, reached only when `shape === "doctrine"`* | `src/components/Doorway.tsx:420`, inside the function at `:393`, dispatched at `:96` |
| **SEVENTEEN files import `Doorway`. SEVEN pass `shape="doctrine"`** — `consensus:104` · `evidence/[market]:82` · `premium:170` · `projects:94` · `race:110` · `seo:100` · `trust:181`. **Four pass `shape="state"`** — `work:144` · `workroom:91` · `money:113` · `flows:88`. **Six pass nothing and take the default `ask`** — clerk, life, market, network, onboarding, societies | `grep -rn 'shape=' src/app --include='*.tsx'` and `grep -rln 'from "@/components/Doorway"' src/app \| wc -l` → `17` |
| ⛑ **THE PRODUCT ALREADY OWNS THE HONEST SENTENCE, IN ITS OWN VOICE:** *"This member is part of the record Pantara was seeded with. There is no account behind them and no address to prove."* | `src/lib/trust.ts:121`. **It renders in one place**: `src/components/Trust.tsx:97-98` prints an unheld ground's `would`, reached from `src/app/record/[handle]/page.tsx:348` |
| ⛔ **The real/invented distinction is READ at exactly THREE call sites in three files**, and only one of them renders a sentence about it | `src/app/record/[handle]/page.tsx:85` · `src/lib/match.ts:51` · `src/lib/trust.ts:113` |
| ⛔ **A member who joins is resolvable and is NOT in the population.** `load()` writes them into `MEMBER_BY_HANDLE` and deliberately never pushes to `MEMBERS` | `src/lib/db/members.ts:151` — and `:152` `JOINED.add(r.label)`; the reason, with its gate failure, is written out at `:138-149` |
| **So the derived censuses cannot see them.** `ACTIVE` is computed from `MEMBERS` at module load — **63 handles** — and two things walk it | `src/lib/seed.ts:209` · `src/lib/network.ts:256` (`verticals`) · `src/app/network/page.tsx:121`, the declared figure *"people with no line yet"* |
| **And the follower graph is derived over `MEMBERS` outright**, which is why a real member can never be a follower or a suggestion | `src/lib/social.ts:22` `const live = MEMBERS.filter(…)` · `:134` `suggestions` |
| ⛑ **REFUTED — THE NETWORK MAP IS NOT THE FAULT.** *The map is `graphFor` over `edges()`, built from ticked `BRICKS`, not from `ACTIVE`* | `src/lib/network.ts:356` · `:32-38`. **A real member with a ticked job WOULD get a line; a real member has no line because they have no ticked job, which is correct** |
| **20 import sites take `MEMBERS` or `ACTIVE` straight from the fixture** | run it exactly as written, in one line: `grep -rn 'import {[^}]*\b\(MEMBERS\|ACTIVE\)\b' src \| grep seed \| wc -l` → `20` |
| ⛑ ⛔ **REFUTED — SOCIETY ROSTERS ALREADY COUNT REAL MEMBERS.** The scope says a real member never appears in a society roster. **They do:** the overlay pushes real joins into `MEMBERSHIPS` | `src/lib/db/societies.ts:95` (`MEMBERSHIPS.push`) — landed by round 28 · `L2` |
| ⛑ ⛔ **REFUTED — THE WIRE FEED IS NOT PROTAGONIST-LOCKED.** A comment at `src/app/wire/page.tsx:145-147` still claims *"the feed and the lenses stay on `ME`"*; **the call fourteen lines ABOVE it passes the viewer** | `src/app/wire/page.tsx:131` — `lensFeed(lens, you, rows)`, and `src/lib/wire.ts:27-42` reads `viewer` for both rooms and follows. *The comment is stale; the behaviour is right* |
| ⛔ **A fresh member on `/money` is shown a fabricated settlement, and the desk drove the exact one:** `CP-0577`, **£1,034,760**, issued by `esther`, held by `tomasl`, **both invented** | `src/app/money/page.tsx:90-92` — `cascadeBrick` falls back to the largest settled brick in the whole record; `:390` prints its code and figure under the heading *The cascade*. `you` is the real viewer at `:46`. *926 settled bricks in the fixture* |
| ⛔ **Three £0 pools plus a £0 settled band draw four equal coloured stripes in a 54px bar** — the denominator is floored at 1, every band at 0.06 | `src/app/money/page.tsx:204` filters `settled` out of `pools`; `src/components/MoneyMap.tsx:41` appends it back · `:34` the denominator · `:46` the 54px bar · `:54` the floor |
| ⛔ **The empty-state gate walks SIX places out of FORTY-TWO.** It reads the rail, and the rail's default is six | `scripts/empty.mjs:58` reads `a.rail-item`; `src/lib/rail.ts:38` `DEFAULT_RAIL = ["", "market", "work", "make", "inbox", "wire"]`; `find src/app -name page.tsx \| wc -l` → **42** |
| **THE 42, SPLIT, BECAUSE "EVERY ROUTE" IS NOT A WALKABLE INSTRUCTION WITHOUT IT: 29 are fixed paths and 13 take a parameter** — `block/[id]`, `brick/[code]`, `call/[id]`, `consensus/[view]`, `evidence/[market]`, `life/[handle]`, `market/[lens]`, `money/[view]`, `pair/[handle]`, `record/[handle]`, `record/[handle]/[list]`, `society/[id]`, `venture/[id]` | `find src/app -name page.tsx \| grep -c '\['` → `13` |
| **SEVEN route directories import `Empty` and render it ZERO times** — `brick`, `consensus`, `make`, `network`, `race`, `society`, `workroom` | driven per directory: `grep -rl Empty --include='*.tsx' src/app/<dir>` against `grep -rho '<Empty' --include='*.tsx' src/app/<dir>`. ⚑ **`brick` was missing from the desk's first count** |
| **And at least nine more neither import nor render it** — `trust`, `premium`, `flows`, `seo`, `invites`, `venture`, `inbox`, `clerk`, `analyst`. *A sample, not a census — the same loop prints the rest* | same loop over `ls -d src/app/*/` |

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
VALUES** — the theme holds **seven named transitions at `motion.theme.ts:102-108`**: `snap` `ui`
`gentle` `lively` `ambient` `page` `signature`. ⚑ **Six of the seven are on one curve,
`[0.16, 1, 0.3, 1]`; only `ambient` differs, at `[0.45, 0, 0.15, 1]`.** **Use one of the seven.**
*Named, because the round touches at least one component that hard-codes its own —
`src/components/MoneyMap.tsx:52` writes `duration: 0.62, ease: [0.16, 1, 0.3, 1]` inline.*

> **THE GROUND IS PAPER:** `src/app/globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink:
> #1b1420` · `:10` `--color-brand: #ff4d2e` · and it is on the body at `:230`.
> ⛔ **On paper the luminance step goes DOWN into `--color-sunk: #f2eeea` (`:20`), never up into
> white.** *Any amplitude floor quoted against a near-black ground was measured on a ground we do not
> serve.*

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours, and where the desk has prescribed one before it has
> been wrong about the seams.*

- [ ] **N1 · NOTHING A MEMBER PRESSES CAN BIND THEM TO AN ACCOUNT THAT DOES NOT EXIST**

**THE END:** *a signed-in member cannot enter a commitment whose counterparty has no account — and
where one is refused, the refusal says so in the product's own voice and names what they can do
instead.*

⛔ **THIS IS THE LAUNCH BLOCKER AND IT IS NOT A DISPLAY FAULT.** *Beta moves real money.* A stranger
who joined this morning and entered their one-time code can press one control and take **any of 41
open jobs, £3,801,840 between them, from 31 invented issuers** — the largest being `CP-0213`,
**£877,800**, from `hollowpoint`, an account that **has no credentials row, can never sign in, and can
therefore never tick.** The job reaches `held`, then `delivered`, and **stops there forever** — no
`verified`, no settlement, no standing, and a stated price nobody can pay. *The product's own thesis
is what makes this terminal: there is no third party who can close it.*

⚑ **AND THE GUARD HAS TO BE IN THE ACT, WHICH THE PRODUCT ITSELF PROVES.** *`takeRefusals` already
refuses a society-scoped job on the screen; `takeJob`'s statement has no matching clause, so the same
job would move if the action were reached another way.* **A refusal that only removes a button is not
this row.**

⚑ **THE SAME QUESTION IS ASKED BY MORE THAN ONE ACT.** *`takeJob` is the one the desk drove end to
end. The other acts that create an obligation between two parties are yours to enumerate — **that
enumeration is part of the row**, and the desk deliberately has not listed them, because a list it
got wrong would become the row's ceiling. `src/server/acts/` holds 27 files: 26 acts and `_shape.ts`.*

**DONE WHEN:** a real member attempting a commitment against an account with no credential is refused,
in every act where such a commitment can be made · the refusal is a Pantara sentence, not zero rows ·
**driven: join at the door, enter the code, and try it — and the drive is a script that can be
re-run.** ⚑ *`scripts/real.mjs` already signs two real members in and is already inside `npm run
walk`; `scripts/_funnel.mjs` `fillFunnel` / `finishFunnel` / `proveAddress` already make one. Extend
what exists or say in the round notes why it could not carry this.*

> ⛔ **THE TRAP: THERE IS NO `is_real` COLUMN AND YOU SHOULD NOT ADD ONE CASUALLY.**
> *`0015_credentials.sql:6-11`'s own ruling is that the **absence** of a credentials row IS the
> boundary. A nullable boolean on `members` makes that boundary a value somebody can set by accident.*
> ⛔ **AND A `members` ROW IS NOT THE ANSWER EITHER.** *`scripts/db-seed.mjs:47` gives all 65 invented
> accounts a `members` row.* **`exists (select 1 from members …)` is true for `meridian`.**
> ⛔ **AND `JOINED` CANNOT ANSWER THIS, THOUGH NOT FOR THE REASON IT LOOKS LIKE.** *Driven: the set at
> `src/lib/joined.ts:25` IS refilled after a restart — `load()` re-adds every real member at
> `src/lib/db/members.ts:152` through the overlay at `:188`.* **It is unusable for a different reason:
> it is a process-local cache that is only correct in a bundle which has awaited `hydrate()`, it holds
> handles rather than credential rows, and no SQL statement can join against it.** *Whatever answers
> "does this account exist" must be answerable inside the act's own statement.*
> ⚑ **AND THE FIX IS NOT TO EMPTY THE MARKET.** *What the market shows is `N2`'s subject and is his
> decision, not this row's; this row is about what a press can DO.*
> ⛑ **THE REFUSAL GRAMMAR ALREADY EXISTS AND IS HIS VOICE:** *`src/lib/escalation.ts:157` returns
> `{ rule, why, clears, href }` and `src/app/brick/[code]/page.tsx:890` renders it.* **Do not invent a
> second shape for a refusal.**

- [ ] **N2 · A MEMBER CAN TELL WHAT IS REAL WITHOUT HAVING TO ASK**

**THE END:** *on every surface that renders invented rows, a member can tell that the record was
seeded — in ONE form, in the product's own voice — and no surface claims the opposite.*

⛔ **SEVEN ROUTES CURRENTLY ASSERT THE OPPOSITE, NOT SEVENTEEN, AND THE DIFFERENCE IS THE ROW.**
`src/components/Doorway.tsx:420` prints **"read from the record, live"** — but it sits inside
`DoctrineDoor` (`:393`), which is reached only when `shape === "doctrine"` (`:96`). **So the claim is
made on `consensus`, `evidence/[market]`, `premium`, `projects`, `race`, `seo` and `trust`, and on
nothing else.** *The other ten importers — `work`, `workroom`, `money`, `flows` on `shape="state"`,
and `clerk`, `life`, `market`, `network`, `onboarding`, `societies` on the default — say nothing at
all, which is a different fault with a different answer.* ⚑ **The desk's first draft said seventeen.
It read the import count and inferred the render. Do not inherit that.**

⛑ **THE SENTENCE YOU NEED ALREADY EXISTS AND IS ALREADY HIS VOICE.** `src/lib/trust.ts:121`: *"This
member is part of the record Pantara was seeded with. There is no account behind them and no address
to prove."* **It renders in exactly one place** — `src/components/Trust.tsx:97-98`, reached from
`src/app/record/[handle]/page.tsx:348`. *Do not write a fourth wording of something the product
already says once — `FB6`'s lesson, in this build's own comments at `src/app/page.tsx:368-375`:
"pick one, delete two".*

**DONE WHEN:** no surface asserts that what it shows is live when it is not · a member meets one
disclosure grammar, not several · the invented population is disclosed wherever it is rendered as
fact · **driven as a brand-new member over all 42 page routes — the 29 fixed paths, and the 13
parameterised ones walked once with an invented subject and once with the new member's own.**

> ⛔ **THE TRAP: A BADGE ON EVERY CARD IS A BADGE NOBODY READS.** *Forty-two stickers is decoration,
> and decoration that claims to be a disclosure is worse than none.* **This is a DRAWN decision and it
> needs the reference base above — refero, all three layers, images opened — before the first line.**
> ⛔ **AND ONE STRING IS NOT THE POPULATION.** *`Doorway` is the one the desk drove. Any other place
> that asserts liveness, freshness or "from the record" is inside this row; finding them is part of
> it, and the desk has not listed them for the reason `N1` gives.*
> ⚑ **AND THE ROUND MUST NOT ASSUME HE WANTS THE FIXTURE GONE.** *He has ruled nothing about the
> seeded record. A row that deletes it would be a guess; a row that labels it honestly is true either
> way.*

- [ ] **N3 · A MEMBER WHO JOINS IS COUNTED WHERE THEY ACTUALLY DID SOMETHING**

**THE END:** *a member who joined at the door appears in every population a real event puts them in —
the follower graph, the matcher, their Life profile, the pair ledger, and every census figure that
claims to describe the people on this platform — on their own consent terms, and every declared figure
still equals what renders beneath it.*

⛔ **TODAY THEY ARE STRUCTURALLY INVISIBLE, AND IT WAS DELIBERATE.** `src/lib/db/members.ts:151`
resolves them into `MEMBER_BY_HANDLE` and never into `MEMBERS`; `src/lib/seed.ts:209` computes
`ACTIVE` from `MEMBERS` at module load — **63 handles**. **`src/lib/social.ts:22` builds the whole
follower graph from `MEMBERS`, so a real member can never follow or be followed or be suggested; and
`src/app/network/page.tsx:121` declares "people with no line yet" by counting `ACTIVE`, so a thousand
real members never enter that figure.**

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

⛔ **THE GATE THAT PROVES THIS WALKS SIX PLACES OUT OF FORTY-TWO.** *`scripts/empty.mjs:58` reads its
places off `a.rail-item` — which is right, and its population is wrong: `src/lib/rail.ts:38` defaults
the rail to six.* **Thirty-six page routes have never been measured by it.** And it shows:

- **Seven route directories import `Empty` and render it ZERO times** — `brick`, `consensus`, `make`,
  `network`, `race`, `society`, `workroom`. **At least nine more neither import nor render it** —
  `trust`, `premium`, `flows`, `seo`, `invites`, `venture`, `inbox`, `clerk`, `analyst`. *That second
  list is a sample the desk read, not a census; the loop in the table prints the whole set.*
- **Three £0 pools plus a £0 settled band render as four equal coloured stripes in a 54px bar** —
  `src/components/MoneyMap.tsx:34` floors the denominator at 1, `:54` floors each band at `0.06`.
  *A picture of nothing, painted four colours.*

**DONE WHEN:** every page route answers the question for a member with no rows · the answer is one
grammar, not three · nothing is drawn of an empty set · **and the gate's population is derived from
the route tree rather than typed into the script — with the 13 parameterised routes walked under a
stated rule for what parameter they get, written into the script so the next reader can see it.**

> ⛔ **THE TRAP IS THE INSTRUMENT, NOT THE SCREENS.** *A gate whose population is the rail will keep
> passing while thirty-six routes are unmeasured.* **Fix what it walks before trusting what it says.**
> ⚑ **AND FIVE OF THE 42 ARE THE DOOR, NOT THE PRODUCT** — `enter`, `forgot`, `verify`, `welcome`,
> `onboarding`. *A signed-in member with no rows is not their subject; say so in the script rather
> than letting them fail or quietly dropping them.*
> ⚑ **DRAWN AND IT MOVES:** the empty grammar needs the reference base above, and any motion on it
> takes one of the seven named transitions rather than a fresh literal.

- [ ] **N5 · NO MONEY SURFACE SHOWS A MEMBER SOMEBODY ELSE'S MONEY**

**THE END:** *every figure, settlement and cascade on the money surfaces belongs to the member reading
it, and a member with nothing in play is told so once.*

⛔ **DRIVEN, EXACTLY.** `src/app/money/page.tsx:46` reads the real viewer; `:90-92` picks that member's
own largest settled job — and when they have none, **falls through to the largest settled job in the
entire fixture.** For a member who joined five minutes ago that is **`CP-0577`, £1,034,760, issued by
`esther` and held by `tomasl`, neither of whom exists** — printed with its code and its figure under
the heading *The cascade* at `:390`.

**DONE WHEN:** a brand-new member's money surfaces contain no figure that is not theirs · the absence
is stated once, in words · **driven as a member with no jobs at all.**

> ⛔ **THE TRAP: THE DESK FOUND ONE FALLBACK AND HAS NOT COUNTED THE OTHERS.** *`src/app/money/page.tsx`
> and `src/app/money/[view]/page.tsx` are 569 and 391 lines and the same `?? the-biggest-one-in-the-record`
> shape may sit in more than one of them.* **A fix at one call site is not this row** — find the shape,
> not the line.
> ⚑ **AND `/money`'S DOOR DOES NOT SAY "read from the record, live".** *It passes `shape="state"` at
> `src/app/money/page.tsx:113`, and that string is only in `DoctrineDoor`.* **An earlier draft of this
> brief said it did; that is the `N2` inference fault, and it is corrected rather than carried.**
> ⚑ **AND THIS IS NOT `N4`.** *`N4` is "nothing is drawn of an empty set". This is "nothing shown is
> somebody else's." A page can pass one and fail the other, which is why they are two rows.*

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

- ⛔ **WHETHER THE INVENTED RECORD SURVIVES TO LAUNCH IS HIS, AND IS NOT GUESSED HERE.** *No ruling of
  his on the seeded population has reached this product tree; the desk's own record of his rulings is
  at `/Users/kirillpovarenkin/pantara-promptdesk/arch/`, which a builder in this repo does not need
  and should not go looking for.* **Every row above is true whether he keeps the fixture, hides it or
  deletes it** — `N1` guards a press, `N2` labels what is shown, `N3` counts real acts, `N4` and `N5`
  are about a member's own screen. *A row that deleted the fixture would be the desk ruling on a
  blocked item, which is forgery.*
- ⛔ **WHO DECIDES A DISPUTE IS ALREADY BLOCKED ON HIM AND IS NOT RE-OPENED.** *`BRIEF-27.md:123-124`
  holds it, in this repo.* **Pantara is never the release authority**, so no row here gives the house
  a tick.
- **THE 1,470 JOBS ARE NOT RE-PRICED, RE-SEEDED OR DELETED.** *`scripts/seed.mjs` fails the build on
  any movement of the fixture's hash, and `scripts/seed.mjs:5-8` records what a single added or
  deleted `chance()` draw cost the last time: a door's figure went 11 → 17 with a green build, green
  types and a green walk.* **Nothing above needs the fixture to move.** ⚑ *The desk's earlier draft
  attributed that story to `src/lib/seed.ts:22-26`, which is about an unused generator stream and says
  nothing of the kind.*
- **NO ROW HERE REWRITES THE 205 SYNCHRONOUS `MEMBER_BY_HANDLE` READS.** *`src/lib/db/members.ts:17-23`
  names that as a round of its own and says why: `standingOf`, `mutuals`, `lensFeed` and forty others
  are pure and are called from inside render.* **`N3` is about populations, not about that seam.**
- **THE MARKET'S OWN READ PATH IS NOT REDESIGNED.** *`N1` stops a press; what the Market lists, and
  for whom, is `N2`'s disclosure question plus a founder decision. Two rounds' worth, and mixing them
  is how a row becomes untakeable.* ⚑ *`viewBar` is not touched either: `takeRefusals` does not read
  it, so it is a listing rule and not an act rule.*
- ⛔ **THE DESK DID NOT ENUMERATE EVERY COMMITMENT-CREATING ACT, ON PURPOSE.** *`src/server/acts/`
  holds 27 files — 26 acts plus `_shape.ts`. The desk drove `takeJob` and `tickJob` end to end and
  stopped.* **The enumeration is inside `N1` because a list the desk got wrong would become that row's
  ceiling** — which is the fault three of this desk's last eleven brief faults were.
- **THE `Doorway` BADGE IS NAMED, NOT SOLVED.** *Seven routes, one component, one string, one `shape`
  prop. Whether the answer is a condition, a prop or a different sentence is `N2`'s to decide with its
  references open.*
- **NO ROW DEPENDS ON ANOTHER.** *`N1`–`N5` can be taken in any order by any hand. `N4` and `N5` touch
  the same route and have different ends; the seam between them is written into `N5`'s trap.*
