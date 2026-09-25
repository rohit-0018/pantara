# BRIEF-38 — THE PRODUCT HOLDS A THOUSAND MEMBERS

> **LIFT:** *Today every list in this product ends at a number somebody typed, with no way past it; the
> Wire reads every post ever written and then walks that whole set eight more times to show forty-two of
> them; when something breaks in production nothing anywhere writes it down; and the member is shown the
> database's own error text and the names of our environment variables. This round makes the product's
> cost stop growing with its content, gives every list an end a member can pass, leaves a durable trace
> when something fails, and stops the product speaking in Postgres.*

⛔ **DRIVEN 2026-09-24 AGAINST `/Users/kirillpovarenkin/pantara-live`, IN THAT TREE, ON THAT DATE.**

> ⚑ **EVERY PATH HERE IS EITHER RELATIVE TO YOUR OWN TREE OR WRITTEN IN FULL FROM `/`.** *A path
> beginning `/Users/kirillpovarenkin/pantara-promptdesk/` is a DESK file and you cannot open it — it is
> quoted, never cited as a target. Anything you cannot open, do not believe: say so in the row and take
> the tree's answer.*

---

## ⛔ HOW TO READ A CITATION IN THIS BRIEF — THE RULE, BECAUSE THE TREE MOVED UNDER THE LAST VERSION

**You are committing to this tree while this brief is being read.** *A typed line number is a stale fact
by construction.* ⛔ **So this brief types a `file:line` in exactly ONE case and derives everything else.**

| | |
|---|---|
| **TYPED** | a single line of **product source under `src/`** that a row must change, or must not break. Those are load-bearing and you need them — **and each carries the `grep` that re-finds it**, because two of them had already drifted by the time this pass ran |
| **DERIVED** | **every count · every range that encodes a count · every position in a list · every "empty" · every line in anything that is not `src/`** — `package.json`, `scripts/`, `db/migrations/`, `motion.theme.ts`, `CLAUDE.md`, `DESIGN.md`, `STILL.md`, and every desk file. **The command is printed. Run it.** |

> ⛔ **THIS IS NOT THEORY — IT IS WHAT THIS PASS FOUND IN THIS BRIEF'S OWN PREVIOUS VERSION, DRIVEN.**
> *It cited `/welcome`'s `FellBack` mount at `:204`; `grep -n "FellBack" src/app/welcome/page.tsx` answers
> **`:232`** — line 204 is now `.slice(0, 8)`. It cited `/help`'s environment-variable render at `:76`;
> `grep -n "SUPPORT_ADDRESS" src/app/help/page.tsx` answers **`:82`** — line 76 is now `</span>`. It said
> `/throw-probe` sits at `src/lib/public.ts:61-66`; `grep -n "throw-probe" src/lib/public.ts` answers a
> **single line, `:66`**. It said twelve of the `console.*` calls are `console.error`; the tree answers
> **ten**. It cited the no-deploy law at `CLAUDE.md:150`; it is at **`:151`**.* **Five citations, all of
> them correct when written. None of them typed here.**

⛔ **AND THE NAME OF THE LIVE BRIEF IS NEVER WRITTEN DOWN ANYWHERE, INCLUDING HERE.** *`CLAUDE.md`'s own
rule says the table is its only home and that the sentence naming it has been wrong five times.* **Derive
it — `grep -- 'LIVE — START HERE' CLAUDE.md | grep -E '^[[:space:]]*[|]'` — before you assume this brief
is the one you are on.**

---

## ⛔ THE ONE FACT THAT DECIDES WHICH ROW IS LOAD-BEARING

**`N2` is the row this round is measured on, not `N1`.** *An index makes a fast query faster; it does not
stop a page shipping a megabyte of HTML to render forty rows.* The desk's architecture record — **a file
you cannot open, quoted not cited**, found with
`grep -n "BANDWIDTH IS THE FIRST REAL BILL" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` —
puts it this way: *"BANDWIDTH IS THE FIRST REAL BILL AND IT ARRIVES AT ROUGHLY 1,700 ACTIVE MEMBERS… about
31,000× more bytes shipped than stored… A database that can serve a billion rows into a UI that renders
sixty has bought nothing."*

⚑ **That record's own supporting count is already stale, and you can watch it be stale.** *Its number:
`grep -oE '[0-9]+ \`\.slice\(\` calls' /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`. The
tree's number: `grep -rnoE '\.slice\(' src --include='*.ts' --include='*.tsx' | wc -l`.* ⛔ **They do not
match, and the gap grows every day. Which is the argument for the rule above, made by the document that
states the thesis.**

---

## ⛔ WHAT WAS DRIVEN — with the command, so you can re-run it

| # | Established | Where, and how to re-drive |
|---|---|---|
| ① | `postsFromDb()` selects **every post ever written** — no `limit`, no `where`, `order by p.at desc` — with two correlated sub-selects per row, one for likes and one for refs | `src/lib/db/posts.ts` · locate with `grep -n "postsFromDb\|order by\|select count" src/lib/db/posts.ts` |
| ② | Its only consumer is the Wire, which reads it **once** per request and then renders a typed `FEED` constant | `grep -n "postsFromDb\|FEED = " src/app/wire/page.tsx` |
| ③ | The cut to `FEED` happens **after** the whole set is folded and sorted | `src/app/wire/page.tsx:131` `const full = applyHouseRules(lensFeed(…))` · `:132` `.slice(0, FEED)` — re-find with `grep -n "const full = \|ordered = full" src/app/wire/page.tsx` |
| ④ | ⛔ **The unbounded set is walked EIGHT times per page view.** `applyHouseRules(lensFeed(…))` once for the feed and **once per lens for the tab counts** · `hotBricks` once per hot window · `notices` once | count them: `grep -n "applyHouseRules\|hotBricks(\|notices(" src/app/wire/page.tsx` · the two list lengths that set the multipliers: `sed -n '/const LENSES/,/^];/p' src/app/wire/page.tsx \| grep -cE '^\s+\{ id:'` and `sed -n '/export const HOT_WINDOWS/,/^];/p' src/lib/wire.ts \| grep -cE '^\s+\{ id:'` — ⛔ *both answer **3** today; do not count the type annotation, it carries an `id:` too* |
| ⑤ | ⛔ **`applyHouseRules` is the quadratic one.** A `while` over a queue with `shift`, a `findIndex` scan inside it, and a `push` that re-queues a post up to `queue.length` times. It dedupes on **`next.body`** — the whole post text | `sed -n '/function applyHouseRules/,/^}/p' src/lib/wire.ts` · the dedupe key: `grep -n "next.body" src/lib/wire.ts` |
| ⑥ | `repliesTo(post.id, rows)` is called **twice per rendered post, on adjacent lines**, the first result thrown away — each a full `.filter` over every row | `src/app/wire/page.tsx:141` `replies: repliesTo(…).length` and `:142` `replyRows: repliesTo(…).map(…)` — re-find with `grep -n "repliesTo(post.id" src/app/wire/page.tsx` · the function: `grep -n "export function repliesTo" src/lib/wire.ts` |
| ⑦ | `notices()` walks every post and calls `BRICKS.find` **inside** the loop, twice, then sorts and cuts | `sed -n '/export function notices/,/^}/p' src/lib/wire.ts` — the finds and the cut are inside that block |
| ⑧ | The `posts` table carries **no index on `at`, `parent`, `author` or `society`** — the four columns the Wire orders and filters by. ⚑ *The one `create index` in that migration is on a **different table**, `post_likes`* | `grep -n "create table\|create index" db/migrations/0002_posts.sql` · and `grep -rn "alter table posts" db/` — ⛔ **driven today: exit 1, no output. An empty result is a hypothesis: re-run it before you believe it** |
| ⑨ | ⛔ **The codebase knows perfectly well how to write an index** — it has them across most of its migrations. It is the `posts` table specifically that has none | `grep -ro "create index" db/migrations/ \| wc -l` and `grep -rl "create index" db/migrations/ \| wc -l` against `ls db/migrations/ \| wc -l` |
| ⑩ | ⛔ **Zero pagination primitives — AND THE OBVIOUS GREP FOR THIS IS A TRAP, DRIVEN.** *`grep -rniE 'offset\|cursor\|paginat' src` is **NOT empty**: it returns SVG gradient `stop offset`, CSS `cursor:`/`outlineOffset`, a `TwoClocks` timezone `offset` prop, and prose in comments.* **The honest grep is the one that names the thing** | `grep -rni "load more\|show more\|paginat" src --include='*.ts' --include='*.tsx'` — ⛔ **driven today: exit 1, no output.** *Re-run it; and run the noisy one too, so you see what the noise is* |
| ⑪ | **Hard numeric caps instead.** `.slice(0, n)` with a literal `n`, across `src/`; a large minority of them sit inside route files | `grep -rnoE '\.slice\(0, *[0-9]+\)' src --include='*.ts' --include='*.tsx' \| wc -l` · total `.slice(`: `grep -rnoE '\.slice\(' src --include='*.ts' --include='*.tsx' \| wc -l` · route files via `find src/app \( -name 'page.tsx' -o -name 'route.ts' \)` |
| ⑫ | ⛔ **There is a precedent in the tree for the answer `N2` asks for, and it is not the desk's idea.** `CAPS` — one record of every rate cap with `why` on each — under its own heading *"THE CAPS, IN ONE PLACE, EACH WITH THE ARGUMENT FOR ITS NUMBER"* and the sentence *"A limit typed at its call site is a limit nobody can compare against the one beside it."* | `grep -n "THE CAPS, IN ONE PLACE" src/lib/db/limit.ts`, then read from there: `sed -n '/THE CAPS, IN ONE PLACE/,/^};/p' src/lib/db/limit.ts` |
| ⑬ | **No health address.** No route named health, status, readiness or liveness exists | `ls -d src/app/api/*/ \| wc -l` and `ls src/app/api/` — none of them one · `grep -rni "health\|liveness\|readiness" src/app` returns only `@/lib/blocks`'s unrelated `readiness()`, which is about a brick, not a server |
| ⑭ | ⛔ **But the probe already exists.** `reachable()` — a real database-reachability check — lives beside the connection rather than in `reached.ts`, and `reached.ts` explains why. **The mechanism is built; only the address is missing** | `grep -n "export async function reachable" src/lib/db/pg.ts` |
| ⑮ | **No structured logging and no error reporting.** Zero Sentry / OpenTelemetry / pino / winston / Datadog. What exists instead: a handful of `console.*` calls, most of them `console.error` in an act's catch | `grep -niE 'sentry\|opentelemetry\|pino\|winston\|datadog' package.json` — ⛔ **driven today: exit 1, no output; re-run it** · the count: `grep -rnE 'console\.(log\|error\|warn\|info\|debug)\(' src --include='*.ts' --include='*.tsx' \| wc -l` · the files: `… -rl … \| wc -l` · the error share: `grep -rnE 'console\.error\(' src --include='*.ts' --include='*.tsx' \| wc -l` |
| ⑯ | ⛔ **The build already owns half a failure ledger and does not know it.** `noteRead`/`fellBack` is a real record of what fell back — it is **in memory on `globalThis`, per process, last-outcome-only by design** — so it dies with the process and is invisible to anyone not looking at that screen | `grep -n "noteRead\|fellBack\|globalThis" src/lib/db/reached.ts`, then read the block around them |
| ⑰ | ⛔ **The raw database error string is rendered to members, verbatim, as the last line of the fallback notice** | `src/components/FellBack.tsx:47` — `{fell.map((f) => f.why).join(" · ")}` — re-find with `grep -n "f.why" src/components/FellBack.tsx` · the string is set at `src/lib/db/reached.ts:31` `L.fell[source] = said.slice(0, 160)` — re-find with `grep -n "slice(0, 160)" src/lib/db/reached.ts` |
| ⑱ | That component is on **every surface that mounts `Shell`** **plus `/welcome`, which mounts it directly and does not use `Shell` at all** — so fixing `Shell` alone leaves the front door printing Postgres | `grep -rl 'from "@/components/Shell"' src/app --include='*.tsx' \| wc -l` · `grep -n "FellBack" src/app/welcome/page.tsx` · ⛔ `grep -c "components/Shell" src/app/welcome/page.tsx` — **driven today: `0`. Re-run it** |
| ⑲ | ⛔ **AND THE NAMES OF OUR ENVIRONMENT VARIABLES ARE PRINTED AT MEMBERS TODAY, ON THREE SURFACES.** `src/app/invites/page.tsx:59` renders `{INVITE_ONLY}` = `PANTARA_INVITE_ONLY` · `src/app/help/page.tsx:82` renders `{SUPPORT_ADDRESS}` = `PANTARA_SUPPORT_ADDRESS` · `src/components/WhereYouArePaid.tsx:82` renders `NO_PARTNER.needs`, built from `${PAYOUT_URL}` and `${PAYOUT_KEY}` — **inside a sentence about money**, on `/money` | re-find all three: `grep -rn "{INVITE_ONLY}\|{SUPPORT_ADDRESS}\|NO_PARTNER.needs" src` · the constants themselves: `grep -rn 'PANTARA_INVITE_ONLY"\|PANTARA_SUPPORT_ADDRESS"\|PANTARA_PAYOUT' src/lib` · the mount: `grep -n "WhereYouArePaid" src/app/money/page.tsx` |
| ⑳ | The `PANTARA_*` variables, and one of them — `PANTARA_DB_DIR` — is a **filesystem path a PGlite error message can carry straight into ⑰**, so the two faults in `N5` can meet on one screen | `grep -rhoE 'PANTARA_[A-Z_]+' src --include='*.ts' --include='*.tsx' \| sort -u` (the list) and `\| wc -l` (the count) · `grep -rn "PANTARA_DB_DIR" src/lib/db/pg.ts` |
| ㉑ | **The full production build is green and complete right now.** Every source route is in the manifest; the edge middleware is compiled into it; `npx tsc --noEmit` exits **0**, re-run today | ⛔ **re-drive both, they change hourly.** Manifest entries: `python3 -c "import json;print(len(json.load(open('.next/app-path-routes-manifest.json'))))"` · source routes: `find src/app \( -name page.tsx -o -name route.ts \) \| wc -l` · the extras are Next's own (`/_global-error`, `/_not-found`, `/icon.svg`) · the edge entry: `grep -o "middleware" .next/server/middleware-manifest.json \| head -1` |
| ㉒ | ⛔ **AND IT WENT STALE AGAIN WITHIN THE HOUR.** The build stamp is `.next/BUILD_ID`; source files newer than it are already many. **Nothing in the repo makes that visible** | `find src db -type f -newer .next/BUILD_ID \| wc -l` · `stat -f "%Sm" .next/BUILD_ID` ⚑ *the desk's number and yours will not agree; that is the finding* |
| ㉓ | The production build has failed this tree before, in a way `tsc` cannot see: *"the chunking context does not support external modules (request: node:fs)"* — a client chunk reached `node:fs` — and *"`npm run dev` had been green on it for twenty minutes"* | `grep -n "node:fs" src/lib/db/reached.ts` and read the comment block around it, in the build's own words |
| ㉔ | `npm run ships` already exists — a production-mode install check, start, and a real row read — and is **deliberately outside `npm run walk`** because it needs a real build | `grep -n '"ships"' package.json` · the whole argument: `sed -n '1,/^import/p' scripts/ships.mjs`, and `grep -n "NOT IN" scripts/ships.mjs` finds the sentence · ⛔ **prove the exclusion, do not take it from here:** `grep '"walk"' package.json \| grep -c "ships"` → **`0` today, which is what "outside the walk" means** |
| ㉕ | **All source routes are `export const dynamic = "force-dynamic"`.** Nothing in this product is statically rendered | `grep -rl 'export const dynamic = "force-dynamic"' src/app \| wc -l` compared against `find src/app \( -name 'page.tsx' -o -name 'route.ts' \) \| wc -l` — **driven today: equal** |
| ㉖ | `signIn()` joins through the real door and returns the cookies; `signedIn()` reuses one session per run. **This is how a signed-in page is measured from inside the tree** | `grep -n "export async function signIn\|export async function signedIn" scripts/_base.mjs`, then read each function from there ⚑ *`scripts/` is being committed to right now — derive, do not type* |

### ⛔ FIVE THINGS THE EARLIER SCOPING OF THIS ROUND ASSERTED THAT ARE **NOT TRUE TODAY**

*Listed so you do not spend an hour proving a row that is already closed.*

1. **"Twelve source routes have never been through a production build, and six are in the public set."**
   ⛔ **Dead — you rebuilt.** *Driven: **zero** source routes are missing from the manifest (㉑). The
   whole catch-up half of `N4` is done; what survives is ㉒, which is a different problem.*
2. **"The last production build predates the source by a day."** ⛔ *It predates it by **minutes**, and
   will predate it again by the time you read this. The fault was never the size of the gap (㉒).*
3. **"`middleware.ts` is newer than the build and has never been compiled."** ⛔ *It is in
   `.next/server/middleware-manifest.json` as an edge entry. It still runs on the edge, which still
   matters for `N3` — but not for the reason that was given.*
4. **"The public allowlist is eleven routes and adding one would be unprecedented."** ⛔ *It is longer
   than that, and the last entry is `/throw-probe`, added in round 30 **for exactly this purpose** — a
   public address an operator gate can reach without a session. The precedent `N3` needs is already in the
   file.* **Derive both rather than believing either:** the size, `grep -cE '^\s*"/' src/lib/public.ts` ·
   the entry, `grep -n "throw-probe" src/lib/public.ts` · why it is there,
   `grep -n "THE DELIBERATE THROW" src/lib/public.ts`.
5. **"`applyHouseRules` is the quadratic sort."** ⛔ *The sorts are `Array.prototype.sort` and are fine.
   `applyHouseRules` is not a sort at all (⑤) — **fix the sort and you fix nothing.***

> ⚑ **AND ONE NUMBER THE DESK COULD NOT DRIVE, WRITTEN AS A QUESTION.** *The desk record quotes `/market`
> at a figure near a megabyte —
> `grep -n "993,994" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`, a file you cannot open —
> but that measurement predates the sign-in wall, and every unauthenticated request now `307`s to
> `/welcome?to=…`, so eight different routes all measured the same **door**.* ⛔ **Nobody has measured a
> real signed-in page since the wall went up.** *It is measurable from inside this tree with ㉖. It is
> named in `N2` as the thing that says whether `N2` worked; it is **not** asserted here as a fact.*

---

## ⛔ THE REFERENCE BASE — NOTHING IS DESIGNED COLD

**`N2` and `N5` change what a member reads and presses. `N3` draws an operator surface that does not
exist.** *Those are DRAWN and take refero's three layers, **with the images opened**. The desk opened them
on 2026-09-24 and what follows is what it saw — a finding, not a citation. **To reopen:**
`refero_get_screen_image` (`image_size: "full"`), `refero_get_screen`, `refero_get_style`, `refero_get_flow`
with the ids below.*

**SCREENS — opened**

- ⛔ **`0a100f8c-87ce-4c90-a343-7d67135b7321`** · Delphi, a knowledge list
  (`https://refero.design/pages/0a100f8c-87ce-4c90-a343-7d67135b7321`) · **opened, full size.**
  *The pager sits **inside** the panel, on its own bottom edge, not floating over the page.* **The total
  is stated on the LEFT in plain words — `500 items` — and the controls sit on the RIGHT:
  `‹ (1) 2 … 9 10 ›`.** The current page is a filled disc, an ellipsis carries the gap, **and first and
  last are always reachable.** ⚑ *The count is not decoration: it is the thing that tells a member the
  list did not end.*
- ⛔ **`50c711bb-ba13-46d8-9432-697d64d32d4c`** · Lovable's log viewer
  (`https://refero.design/pages/50c711bb-ba13-46d8-9432-697d64d32d4c`) · **opened, full size, and it is
  the base for `N3`.** *A collapsed row is **one line**: a disclosure chevron · `15 Jun 17:32:24` ·
  a **level badge** (`INFO`) · the message in monospace, **clipped at the right edge, never wrapped**.*
  Expanding one opens a **`Raw log data`** panel with a `Copy JSON` control and named fields —
  `cf_ray`, `event_message`, `log_level`, `outcome`, `request_method`, `request_url`, `response_status`,
  `script_name`, `source`, `timestamp`. A `Status` control sits at the right of the same band as
  `Download` and `Copy`, under the filters. **The footer is the same grammar as Delphi: `13 logs found`
  on the left, `Show more` on the right.**
  ⛔ **AND THE DETAIL THAT ANSWERS `N5` OUTRIGHT:** *the identifier reads `__lovable_load_id=REDACTED`
  **inside the stored record** — in `event_message` and in `request_url`, not at the place it is
  displayed.* **The redaction happens where the record is written.**

> ⚑ **THE ONE LAYOUT LAW BOTH OPENINGS AGREE ON, AND IT IS THE ONLY ONE THIS BRIEF ASSERTS:** **the total
> on the left, the control on the right, on the container's own bottom edge.** *Two unrelated products,
> the same grammar.*

**STYLE** — `b5596342-d1be-41fa-b436-87e70c9cb073` (Odin's Crow, *"Minimalist ledger, sharp lines"*),
**pulled and read in full.** *Its own words: the design "relies heavily on strong typographic expressions
and precise, thin linear elements to define structure and create rhythm rather than relying on heavy
panels or shadows", with `Graphite Line #535251` for "hairline borders and divider lines".* **Take the
hairline-and-flat-field grammar for a dense list: it is the right register for a ledger.**
⛔ **AND TAKE IT WITH ONE COLLISION NAMED, BECAUSE IT IS REAL AND THE PRODUCT WINS.** *Odin's Crow's
first rule is `border-radius: 0px` everywhere — "Do not use border-radius values other than 0px" — and
its canvas is a cool `#e5e7eb`.* **`DESIGN.md` rules the opposite — *"Nothing sharp"*, 40/20/14px radii,
found with `grep -n "Nothing sharp" DESIGN.md` — and our ground is warm.** ⚑ *Where they disagree,
`DESIGN.md` and `globals.css` are the law. What transfers is the line work and the flat fields,
`grep -n "No shadows" DESIGN.md` already agreeing.*

**FLOW** — `546` (`refero_get_flow`, `https://refero.design/flows/546`), **pulled**: Urban Outfitters,
*Gift Cards → Header Search → Product Results*. ⚑ *Thin, and said plainly rather than padded — it is a
shopping journey, not a pagination journey.* **The one thing it decides for `N2` is in its third step:
the results grid is long-scrolling with page controls, and the sort and filter controls stay put while
the result set changes underneath them.** *Which is the question "does a second page REPLACE the list or
EXTEND it", answered by somebody who shipped it. Pagination is a control; the screens layer carries this
round.*

**ANYTHING THAT MOVES** names **motion.dev / Motion+** for its mechanism and **`motion.theme.ts`** at the
product root for its values. ⛔ **Read the block, do not take the numbers from here** —
`sed -n '/transitions: {/,/^  },/p' motion.theme.ts` prints every named transition, and
`… | grep -c '0.16, 1, 0.3, 1'` against `… | grep -cE '^\s+[a-z]+:'` says how many share the one easing
and how many do not. **Use one of the named transitions; do not add another without writing down why.**

- Rows arriving after a "show more" are the only new motion this round. The values, derived:
  `grep -nE '^\s+(ui|gentle):' motion.theme.ts` · `grep -n "stagger:\|travel:" motion.theme.ts`.
- ⛔ **The theme's own cap governs the stagger:** *"Past about eight items any stagger reads as slowness,
  so the callers cap"* — `grep -n "Past about eight items" motion.theme.ts` — and the theme also records
  that V-H4 caps the visible set at twelve: `grep -n "caps the visible set" motion.theme.ts`. **A stagger
  across a freshly arrived page of rows must not exceed that.**
- ⛔ **`N3` and `N5` are failure states and take NO motion.** *The rule in the product's own words,
  `grep -n "admired" src/components/FellBack.tsx`: **"a failure state that animates is a failure state
  asking to be admired."*** ⚑ *That comment attributes itself to `STILL.md`; driven today,
  `grep -n "admired" STILL.md` exits 1 with no output. **The component is the source you can open; the
  attribution is not. Re-run both before repeating either.***

> **THE GROUND IS PAPER.** ⛔ *Derive the tokens, never type them:*
> `grep -nE '^\s+--color-(paper|ink|brand|sunk):' src/app/globals.css` ⚑ *anchored to the definitions — the unanchored grep returns two hundred uses and is useless*. **Every contrast and
> every motion amplitude is measured THERE.** *On paper the luminance step goes DOWN into `--color-sunk`,
> never up into white — any floor quoted from a dark-ground measurement does not apply and must be
> re-measured here.*

---

## THE ROWS

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *The evidence above
> is driven and exact — spend it. **The construction is yours.** Known traps are NAMED, not solved.*
> ⚑ **Every row is independently takeable; none waits on another.** *`N5` in particular must not wait on
> `N3`: until a durable record exists, "somewhere a member is not" means the server process — whatever
> `console.error` already reaches (⑮). `N3` later gives it a better home; `N5` closes without it.*

- [x] **N1 · THE WIRE'S COST STOPS GROWING WITH THE NUMBER OF POSTS**

**THE END:** *Opening `/wire` costs about the same when the platform holds a hundred thousand posts as
when it holds a hundred. The page shows exactly what it shows today — the same forty-two, the same three
lenses with honest counts on their tabs, the same replies under the same posts, the same three hot-brick
windows, the same notices — and a member cannot tell anything changed except that it is faster.*

⛔ **SETTLED — THE SUBJECT IS THE FIRST SCREEN OF `/wire`, NOT THE WHOLE LIST:** *what must be true is
that the work this product does to serve **one `/wire` request** — the rendered rows, their replies, the
lens tab counts, the hot-brick windows and the notices — stops growing with the total number of posts the
platform holds, while every one of those things still tells the truth; **making the rest of the list
reachable is `N2`'s END and is not this row's.***

⚑ **THE EVIDENCE IS ①–⑨ AND IT IS EXACT.** *Eight whole-set traversals, a redundant reply scan per
rendered post, a duplicate call on adjacent lines, a quadratic fold, and four missing indexes on one
table — each with its command above.*

⛔ **TRAPS, NAMED, NOT SOLVED.**
· *The lens tab counts are **why** the whole set is read. They are the whole set **on purpose** — the
comment above `const FEED` records that the tabs once printed one set of numbers while the feed rendered
another and said nothing about the difference (`grep -n "FEED = " src/app/wire/page.tsx`, then read the
comment above it). **A tab count cannot simply become the rendered count.***
· *`applyHouseRules` dedupes on **post body text**, not id (`grep -n "next.body" src/lib/wire.ts`) —
whatever replaces it must keep that, or the Wire gains twins.*
· *`pushedBack < queue.length` (`grep -n "pushedBack" src/lib/wire.ts`, and read the comment above it) is
that function's **termination proof**. Breaking it hangs the request rather than slowing it.*
· *The `= POSTS` default parameters on `lensFeed`, `hotBricks`, `notices` and `repliesTo` are **relied on
by nothing** — every call site passes `rows` explicitly; check with
`grep -rn "lensFeed(\|hotBricks(\|notices(\|repliesTo(" src`. **But the file's own header argues the
signature stays until Stage 3 (`grep -n "Stage 3" src/lib/wire.ts`), so removing it is a decision to
state, not a cleanup to slip in.***
· *The Wire falls back to the generated array on a failed read **and on an empty table** — find the whole
mechanism with `grep -n "postsFromDb\|catch" src/app/wire/page.tsx`. **Both branches must survive**,
including the empty-table one.*

- [ ] **N2 · NO LIST IN THE PRODUCT ENDS WITHOUT A WAY PAST IT**

**THE END:** *A member who reaches the bottom of a list that is a wall can see the rest of it, and that
list says how many there are in total. At a thousand members nothing on the platform is unreachable
because somebody typed a number. **This is the row the round is measured on.***

⛔ **AND IT CLOSES ON THREE THINGS THAT CAN EACH INDEPENDENTLY FAIL, BECAUSE "no list" ALONE CANNOT BE
TESTED.**
*(a) **One file in the tree names every numeric cap and its class — editorial or wall — and nothing
outside that file decides.** The answer belongs in one place rather than in dozens of call sites (⑪).
Some caps are genuinely editorial — a deliberate "top 3" beside a chart — and those stay; the file is
what makes the difference statable.
(b) **Every cap classed as a wall has a way past it and states its total.**
(c) **The heaviest list's byte weight, for a SIGNED-IN member, is written down before and after.***

⛔ **THE PRECEDENT FOR (a) IS ALREADY IN YOUR TREE AND IT IS NOT THE DESK'S IDEA.** *`src/lib/db/limit.ts`
does this exact thing for rate caps, under its own heading and its own sentence: "A limit typed at its
call site is a limit nobody can compare against the one beside it." (⑫ — open it with
`grep -n "THE CAPS, IN ONE PLACE" src/lib/db/limit.ts`)* **Same shape, one type over.**

⛔ **THE REFERENCE IS OPENED ABOVE AND IT IS SPECIFIC:** *the total on the left in plain words, the
control on the right, on the container's own bottom edge; first and last always reachable; the current
position unmistakable; and — from flow `546` — the surrounding sort and filter controls stay put while
the result set changes.*

⛔ **HOW (c) IS TAKEN, AND IT IS A MEASUREMENT, NOT A CODE REVIEW.** *The bytes a **signed-in** member
receives. `signIn()` mints the session and `signedIn()` reuses it — find both with
`grep -n "export async function signIn\|export async function signedIn" scripts/_base.mjs` (㉖). The desk
could not take this number — see the question block above — **so the first honest one is yours.***

⛔ **TRAPS.**
· ⚑ **`signIn` CANNOT COMPLETE AGAINST A PRODUCTION BUILD, AND THE TREE SAYS SO IN ITS OWN WORDS:**
*`grep -n "shipping(" src/lib/db/mail.ts` — it is true under `NODE_ENV=production`, in which nothing is
sent, `.data/last-code.json` is never written, and the code cannot be read back
(`grep -n "last-code.json" scripts/_base.mjs src/lib/db/mail.ts`); the whole argument is written out at
`grep -n "nothing is sent" src/app/throw-probe/page.tsx`.* **So decide, and say which you did, whether the
before/after is measured in dev or against a build with a cookie carried in by hand.**
· *`/wire` already accepts `?lens=` and validates it against a closed set — `grep -n "isLens\|searchParams"
src/app/wire/page.tsx`, and the refusal it renders is further down the same file. **A second query
parameter must not weaken that** — an unrecognised value gets a refusal that names the real options, not a
silent default.*
· *One capped list is sorted **after** slicing — `src/lib/offers.ts:200`,
`jobs.slice(0, 4).sort(…)` (re-find with `grep -n 'slice(0, 4).sort' src/lib/offers.ts`) — so showing more
there reorders what was already on screen. **Driven today: it is the only one in `src/`**
(`grep -rnE '\.slice\(0, *[0-9]+\)\.sort\(' src` returns that one line and nothing else — re-run it).
**Do not create the second.***
· *Motion on arriving rows is capped by the theme's own eight-item rule, above.*

- [ ] **N3 · WHEN SOMETHING BREAKS, IT IS WRITTEN DOWN WHERE A PERSON WILL LOOK**

**THE END:** *Something fails in production and there is a **durable** record of it — what failed, when,
and enough to act on — that outlives the request and does not depend on anyone watching a terminal. And
**one address answers, honestly, whether the product is alive and whether its database is reachable**,
and can be polled by something that has never signed in, so a failure is noticed before a member reports
it.*

⛔ **SETTLED — THE FLOOR YOU MAY TAKE WITHOUT A FOUNDER DECISION:** *the row closes when a failure that
happened in one request is still readable on this machine after the process that wrote it has gone, from
outside that request, carrying no member's handle, name, address or credential and no third-party
destination — **anything above that floor** (a hosted log destination, a stated retention period, or a
record that can identify a member) **is his and must not be chosen here.***

⚑ **TODAY: no health address (⑬), no structured logging, no error reporting, and a handful of `console.*`
calls standing in for all of it (⑮ — drive the count, it moves).** *`console.log` in a serverless or edge
context is not a log — it is a thing that may or may not have gone somewhere nobody has opened.*

⛔ **AND THE BUILD ALREADY OWNS BOTH HALVES OF THE MECHANISM WITHOUT KNOWING IT.**
*`noteRead`/`fellBack` in `src/lib/db/reached.ts` is a real failure ledger — it is just in memory on
`globalThis`, per process, last-outcome-only, **by design and for a stated reason**, so it dies with the
process (⑯). And `reachable()` in `src/lib/db/pg.ts` is already the database probe a health answer needs
(⑭).* **What is missing is durability and an address, not a mechanism.**

⛔ **THE OPENED REFERENCE IS THE SHAPE:** *one line per event — timestamp, level badge, message clipped
and never wrapped; the structured record underneath on demand; a status control on the same band as the
other actions; the count on the left and the control on the right at the bottom edge.* **`N3` takes no
motion.**

⛔ **TRAPS.**
· *A health check that reads the database on every hit becomes the thing that takes the database down; a
health check that reads nothing is a lie. **Both failure modes are yours to choose between and to say
which you chose.***
· *A pollable address means adding to `src/lib/public.ts`'s list. ⚑ **The precedent is in that file** —
`/throw-probe` was added in round 30 as a public address so a gate could reach it without a session
(`grep -n "throw-probe" src/lib/public.ts` and `grep -n "THE DELIBERATE THROW" src/lib/public.ts`). ⛔
**But the file's own header calls a per-route exception "how a public set becomes an accident"
(`grep -n "becomes an accident" src/lib/public.ts`), so it is a decision to argue for in the file, not a
line to slip in.***
· *The edge runtime cannot load `node:` modules (㉓) — **a logger imported carelessly fails the
production build, not the dev server.** The precedent is in the same file and it cost a shipped 500:
**that file imports NOTHING, on purpose** — `grep -n "IMPORTS NOTHING" src/lib/public.ts` — and
`grep -n "edge\|PGlite" src/middleware.ts` says why.*
· *This is an **operator** surface. ⑰ and ⑲ are about members, and `N5` owns those.*

- [ ] **N4 · THE PRODUCT IS KNOWN TO BUILD IN THE MODE THAT SHIPS, AND STAYS KNOWN**

**THE END:** *At any moment, without running anything for two minutes first, a person can tell whether
every route in the source — the edge middleware with them — has been through a real production build, and
whether that build is older than the code. The next person to change a route finds out in minutes rather
than on a deploy.*

⚑ **TODAY THE BUILD IS GREEN AND COMPLETE (㉑) — AND IT WENT STALE AGAIN INSIDE THE HOUR (㉒), WITH
NOTHING ANYWHERE SAYING SO.** ⛔ *Drive both before you start: the manifest comparison and
`find src db -type f -newer .next/BUILD_ID | wc -l`. **If the second returns 0 when you run it, the row is
about keeping that true, not about making it true.***

⛔ **THIS IS NOT HYPOTHETICAL, AND THE BUILD SAYS SO IN ITS OWN WORDS:** *`grep -n "node:fs"
src/lib/db/reached.ts` and read the comment around it — a client chunk reached `node:fs`, Turbopack failed
the production build outright, and **`npm run dev` had been green on it for twenty minutes.***

⚑ **`npm run ships` already does most of this (㉔) and is outside `npm run walk` on purpose, because it
needs a real build.** *Prove the exclusion yourself —
`grep '"walk"' package.json | grep -c "ships"`, which answers **0** today — then decide whether it stays outside, and what makes the
answer impossible to miss. That is yours.*

⛔ **TRAPS.**
· *`npx tsc --noEmit` exits 0 **today** (㉑) — **a clean typecheck is not a build**, and the failure class
above is a bundling failure the compiler cannot see.*
· *`scripts/ships.mjs` is explicit that it **cannot** prove the host installs what the lock file says, and
names whose job that is — `grep -n "the host installs what the lock file says" scripts/ships.mjs`. **HE deploys** —
`grep -n "never deploy, push or publish" /Users/kirillpovarenkin/pantara-live/CLAUDE.md`. **Do not let a green tick imply a
deploy.***
· ⛔ *A build writes `.next/`. **Another session works in this tree.** Whatever you add must not make an
ordinary edit expensive.*

- [ ] **N5 · A MEMBER NEVER READS THE MACHINE'S OWN WORDS**

**THE END:** *When a read fails, a member is told — in the product's voice — which part of the page is
standing in for real data and what that means for what they are looking at. Nothing a member can see
carries a Postgres message, a filesystem path, a column name, a SQL fragment, a stack trace, or the name
of an environment variable. **The person who can actually fix it still gets every one of those, somewhere
a member is not.***

⚑ **TODAY, TWO FAULTS OF ONE CLASS.** *`src/components/FellBack.tsx:47` prints the raw error string to
members on every surface that mounts `Shell` plus `/welcome` (⑰, ⑱) — and `src/app/invites/page.tsx:59`,
`src/app/help/page.tsx:82` and `src/components/WhereYouArePaid.tsx:82` print `PANTARA_INVITE_ONLY`,
`PANTARA_SUPPORT_ADDRESS`, `PANTARA_PAYOUT_URL` and `PANTARA_PAYOUT_KEY` at people (⑲).* ⛔ **Re-find all
four before you touch them — `grep -rn "f.why\|{INVITE_ONLY}\|{SUPPORT_ADDRESS}\|NO_PARTNER.needs" src` —
two of these four had already moved by the time this pass ran.** ⛔ **And `PANTARA_DB_DIR` is a filesystem
path a PGlite failure carries straight into the first (⑳) — so the two faults can meet on one screen.**

⛔ **THE HALF THAT IS ALREADY RIGHT MUST SURVIVE.** *`src/components/FellBack.tsx` renders **nothing**
when nothing fell back, and it **names the source** rather than saying "an error" — read the whole
component, it is short. And `grep -n "THE FALLBACK IS RIGHT" src/lib/db/reached.ts`: the fallback itself is correct
and has to keep speaking.* **The fault is the last rendered line of that component (`:47`), not its
existence.**

⛔ **THE OPENED REFERENCE ANSWERS WHERE:** *the log redacts the identifier **in the stored record**, not
at the place it is displayed.* ⚑ *And the Wire already solved this exact problem once, for row
identifiers — `rowWords()` turns `posts.likes[p105,ferrous]` into a sentence
(`grep -n "function rowWords" src/app/wire/page.tsx`, and the comment above it says why). **It is the
precedent, not the implementation.*** **`N5` takes no motion.**

⛔ **TRAPS.**
· *`src/lib/db/reached.ts:31` truncates the message to 160 characters
(`grep -n "slice(0, 160)" src/lib/db/reached.ts`). **A truncated Postgres message is still a Postgres
message.***
· *`FellBack` is imported by `Shell` (`grep -n "FellBack" src/components/Shell.tsx`), so it is reachable
from a **client** chunk — and ㉓ is the mistake made by this exact import path. **Anything you pull in
behind it inherits that constraint.***
· *`/welcome` mounts it a second time **without `Shell`** (⑱ — `grep -n "FellBack"
src/app/welcome/page.tsx`, which answers `:232` today and answered `:204` when this brief was first
written), where the reader may not have an account at all. **Fixing `Shell` alone leaves the front door
printing Postgres.***
· *`src/lib/money/payout.ts` builds a sentence about money that a member is meant to read
(`grep -n "needs:" src/lib/money/payout.ts`). **The replacement must still tell them what is missing and
who they are waiting on** — `NO_PARTNER.waitingOn` is "the founder" and the panel says so at
`src/components/WhereYouArePaid.tsx:82`. Removing the variable names must not remove the answer.*

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

- ⛔ **IT NAMES NO COLUMN, INDEX, QUERY SHAPE, LIBRARY OR VENDOR.** *`N1` is where the desk most wanted to
  write `create index on posts (at desc)`.* **The desk established the cost; you own the fix.** ⚑ *Driven
  facts are a better instruction than a guessed index.*
- **IT DOES NOT SET A CACHING, CDN OR RENDERING STRATEGY.** *Driven: every route is `force-dynamic`
  behind a session wall (㉕) — nothing here is statically rendered at all. That is a real question and it
  is **downstream of knowing the page weight**, which nobody currently does. `N2` produces that number.
  Deciding it now would be deciding it blind.*
- **IT DOES NOT TOUCH THE MODEL BILL.** *A desk file you cannot open —
  `grep -n "THE MODEL BILL IS" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` — puts it at
  3×–250× the database bill at every tier and says routing the free tier to a cheaper model "is worth more
  than every architectural argument in these documents combined."* ⛔ **It is a pricing and vendor
  decision, it is HIS, and it is not a scale-and-operations row.**
- **IT DOES NOT ADD A METRICS, TRACING OR DASHBOARD TIER.** *`N3` asks for a durable record and one
  honest address.* ⛔ *This repo's recorded failure is building instruments instead of product. **When the
  fault is that nothing was made, another instrument is the disease.***
- **IT DOES NOT ASK FOR A LOAD TEST OR A SEEDED THOUSAND-MEMBER DATASET.** *Tempting, and it would prove
  `N1` outright. It is its own round.* **The honest first number is the before/after byte measurement
  `N2` names, which costs minutes and needs nothing new.**
- **IT DOES NOT RULE ON RETENTION, PII, OR WHERE LOGS ARE STORED — AND `N3` NOW SAYS EXACTLY HOW FAR IT
  MAY GO WITHOUT HIM.** ⛔ *Logs from a product holding **real money** and a thousand members' addresses
  are a data-protection question with his name on it.* *`N3`'s settled floor — durable past the process,
  on this machine, no member identity, no third-party destination — **is the whole licence; everything
  above it is blocked on him and must not be guessed.*** ⚑ *The standing version is a desk file you cannot
  open — `grep -n "TERMS, PRIVACY AND A DISPUTE POLICY"
  /Users/kirillpovarenkin/pantara-promptdesk/arch/WHAT-HE-MUST-ORGANISE.md` — and **it covers the policy,
  not logs specifically. Nothing anywhere has ruled on log retention, which is exactly why `N3`'s floor is
  stated rather than invented upward.***
- **IT DOES NOT DEPLOY, PUSH OR PUBLISH.** *`grep -n "never deploy, push or publish" /Users/kirillpovarenkin/pantara-live/CLAUDE.md`:
  **"You never deploy, push or publish — he deploys."*** *`N4` proves the thing builds and starts, and
  stops there on purpose.*
- ⚑ **IT CARRIES ONE NUMBER IT COULD NOT VERIFY AND SAYS SO TWICE.** *The desk's `/market` byte figure
  predates the sign-in wall, and the attempt to re-drive it measured the door eight times.* **It is
  written as a question inside `N2`, never as a fact in the table.** *An empty result is a hypothesis,
  never a finding — and so is a stale one.*
- ⛔ **AND IT DOES NOT ASK YOU TO TRUST THE DESK'S REASONING, ONLY ITS COMMANDS.** *Five claims the
  earlier scoping of this round rested on were driven again today and found **dead** — three of them
  because you rebuilt this tree while the brief was being written. **Five more of its own citations had
  drifted by line number**, which is why this version types almost none.* **If a mechanism sentence in
  this brief disagrees with the tree, the tree is right: say so in the row and take the tree's answer.**
