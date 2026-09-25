# BRIEF-33 — TWO PEOPLE CAN REACH EACH OTHER

> **LIFT:** *When this round closes, one member can reach another member through the product, and
> everything that happens to a job — a delivery, a dispute, a hand-back, a settlement — reaches the
> person it happened to, naming who did it. Today none of that is true: the guard `sayToRoom` asks is
> a table no act in the product has ever written a row into.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, AGAINST THE PRODUCT TREE — NOT AGAINST AN AUDIT.** *Six premises
were wrong and are corrected below where they sit — two handed to this desk, **four the desk inferred
itself**. The reach problem is real and it is bigger than "messaging": this is the round where the
product stops being a record each member reads alone.*
⚑ **AND ONE OF THE SIX WENT STALE RATHER THAN BEING WRONG WHEN WRITTEN.** *The builder is committing to
this tree while the brief is being read. **Where a line number and a quoted string disagree, the string
wins — grep for it.***

> ⛔ **HOW TO READ THIS BRIEF.** *Its MEASUREMENTS reproduce; its INFERENCES have failed about once per
> row, and every one caught below was a sentence of the form "therefore X happens" where nobody drove
> X. **Where a row says a mechanism, drive the mechanism, not the evidence under it** — three of the
> five corrections came out of exactly that.*
>
> ⛔ **AND A SECOND READING RULE, ADDED BECAUSE A SIBLING BRIEF WAS MARKED FAULTY FOR A NUMBER THAT WAS
> CORRECT WHEN IT WAS WRITTEN.** *A `file:line` survives here **only** where it points at the line of
> product source the row is about. **Everything countable is a command instead** — every script index,
> every total, every position in the walk chain, every row of the desk's queue. Where a number appears
> beside a command it is **what that command answered on this drive, 2026-09-24**, never a fact to
> assert.* ⚑ **Run the command. If it disagrees with the number, the command is right and the brief is
> old — that is the brief working, not the brief failing.**
>
> ⛔ **NOTHING HERE NAMES THE BRIEF THE QUEUE IS CURRENTLY RUNNING.** *Which round is live is a marker,
> and the marker moves while this file sits still. Find it, never remember it:*
> `grep -n '| \*\*LIVE\*\* |' /Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md | grep 'BRIEF-'`
> ⚑ *Driven on 2026-09-24: **one row**, and it named a brief older than the round the product tree's
> own log is on — `git -C /Users/kirillpovarenkin/pantara-live log --oneline -3`. **The two disagree,
> and that is exactly why a typed name is forbidden here.***

---

## ⛔ WHAT WAS ESTABLISHED, WITH THE LINE

| driven | where |
|---|---|
| **`sayToRoom` guards on a membership row, inside the statement** — `insert … select … where exists (select 1 from room_members …)`. A member with no row gets zero rows back and the refusal *"That room is not one you are in"* | `src/server/acts/sayToRoom.ts:42-61`, the guard clause at `:47` |
| ⛔ **EXACTLY ONE STATEMENT IN THE WHOLE TREE INSERTS INTO `room_members`, AND IT IS A SEEDER** — keyed on the `content.ts` THREADS fixture. **Nothing under `src/` inserts one. Not one act.** | **Do not take this from a line number — the seeder is a script and scripts are being committed to.** *Find the statement:* `grep -rn "insert into room_members" scripts/ src/` → **one hit, in `scripts/db-seed.mjs`** (this drive). ⚑ **AND DO NOT MATCH A TREE-WIDE TOTAL AGAINST THIS ROW** — the briefs and `FOUND-NOT-FIXED.md` are in the tree and this file is one of the hits, so `grep -rn "room_members" . \| grep -v node_modules \| grep -v '/\.next/' \| grep -v '/\.git/'` moves every time anybody writes about it. *What is load-bearing is the next clause, and it is stable:* `grep -rn "room_members" src/` → **9 lines, none an insert** — **5 comments** (`sayToRoom.ts:13`, `inbox/page.tsx:74, :86`, `notices.ts:111`, `rooms.ts:10`) and **4 read clauses** (`sayToRoom.ts:47`, `notices.ts:119`, `rooms.ts:30, :51`). ⚑ *One line in `scripts/db-rooms.mjs` reads as an insert and is not — `grep -n "room_members" scripts/db-rooms.mjs` shows it is a `where not exists` inside the SELECT that finds a stranger.* |
| ⛔ **AND NOTHING UNDER `src/` INSERTS A `rooms` ROW EITHER.** The only `insert into rooms` in the tree is a gate's probe | `grep -rn "insert into rooms" src/ scripts/` → **one hit, in `scripts/db-check.mjs`** (this drive) |
| **`openARoom` writes `societies` + `society_members` — two different tables from `rooms` + `room_members`.** A room a member opens through the product has no thread in it | `src/server/acts/openARoom.ts:41-56` vs `db/migrations/0010_rooms.sql:23` |
| **A fresh account gets `members`, `credentials`, `email_codes`, `invite_used` — and no room** | `src/server/acts/joinPantara.ts:101, 105, 115, 128` |
| ⚑ **AND THE INBOX FALLS BACK TO THE FIXTURE WHEN THERE ARE NO ROWS** — `let rooms = THREADS; … if (mine.length) rooms = mine;` — then filters on `t.members.includes(you)`. A member with no rooms and a member whose read just failed draw the same empty screen | `src/app/inbox/page.tsx:78-82`, `:97-99` |
| **`deliverJob` writes `jobs` + `ticks` and nothing else.** The issuer whose tick closes the job and releases the money is not told a delivery landed | `src/server/acts/deliverJob.ts:32-45` |
| ⛔ **THE BELL'S SOURCES ARE THE ARMS OF ONE UNION TYPE, AND THERE IS NO SETTLEMENT ARM AND NO RESOLUTION ARM.** A delivery writes no standing event, so it produces no notice | *Read the type, do not count from memory:* `grep -n "NoticeKind =" src/lib/db/notices.ts` → `"like" \| "message" \| "bar" \| "standing"` — **four arms** (this drive). The derivations that fill them are `notices.ts:93-209` |
| ⛔ **AND THE PARTY WHO IS NEVER TOLD ANYTHING ABOUT A JOB IS THE ISSUER.** *`grep -rn "insert into standing_events" src/` → **three statements** (this drive) — `tickJob.ts:92`, `disputeJob.ts:52`, `returnJob.ts:55` — and **every one of them sets `handle_id` to the HOLDER**, so source ③ can only ever ring the holder's bell. **An issuer has no job source at all.*** ⚑ *The corollary, driven and NOT what this desk was handed:* **a tick and a dispute ALREADY reach the holder today** — `tickJob` writes `'completion'` and `notices.ts:142-143` says *"@issuer ticked `JOB` — it counts on your record now"* | `grep -rn "insert into standing_events" src/` · `tickJob.ts:90-104` · `notices.ts:135-147` |
| ⛔ **THE HAND-BACK NOTICE GOES TO THE MEMBER WHO DID THE HANDING BACK AND NAMES THE ISSUER AS THE ACTOR.** `returnJob` writes `handle_id` = the member handing back, `counterparty` = the issuer's label; the bell turns any `kind='failure'` row into `${job} was handed back by @${counterparty}` **for the member at `handle_id`** | `src/server/acts/returnJob.ts:54-64` → `src/lib/db/notices.ts:144` |
| ⛔ **AND ONE SENTENCE SERVES TWO DIFFERENT EVENTS.** `disputeJob` writes the same `kind='failure'` shape with `handle_id` = the **holder** — so a holder whose delivery was **disputed** is told it *"was handed back"* | `src/server/acts/disputeJob.ts:51-61` |
| **On a settlement, only the presser hears anything.** `sayHowItEnds` writes `resolutions` (`:57-69`), then `settlements` (`:99-111`) and the state change (`:115-116`) in the same transaction, and the only sentence is the `did()` returned to whoever pressed. The party who spoke FIRST got, verbatim, *"Said. Nothing moves until the other side says the same — {outcome}."* and never hears again | `src/server/acts/sayHowItEnds.ts:51-134`, first-speaker sentence at `:127-130` |
| **Ten live `<ActBtn>` ELEMENTS across six files name a SECOND PERSON who learns something, and carry NO `act=`** — the table under `R-INBOX-TRUTH` lists them by line, because those ARE the lines each row is about. Two declarations in `lib/acts.ts` say *"each job's record, and the issuer's inbox"*; `Composer.tsx` says *"In the issuer's inbox with one decision on it"* and, elsewhere in the same file, *"…with one **terminal** decision on it"* — near-identical, not identical. *Find both with* `grep -n "In the issuer's inbox" src/components/Composer.tsx` *and* `grep -n "each job's record, and the issuer's inbox" src/lib/acts.ts`, *never by line: both files are being committed to* | ⛔ **NEVER COUNT `ActBtn` WITH `grep -c`** — *it answers one fewer, because one line in `src/app/society/[id]/page.tsx` carries TWO `<ActBtn` on it.* **Count ELEMENTS:** `node -e 'const cp=require("child_process"),fs=require("fs");let t=0,n=0;for(const f of cp.execSync("grep -rl \"<ActBtn\" src/").toString().trim().split("\n")){const s=fs.readFileSync(f,"utf8");let i=0;while((i=s.indexOf("<ActBtn",i))!==-1){t++;let e=s.indexOf(">",i);if(!/\sact=/.test(s.slice(i,e)))n++;i+=7;}}console.log(n+" of "+t)'` → **29 of 48** (this drive) |
| ⚑ **AND THE TEN ARE A SELECTION, NOT THE WHOLE SET.** *The criterion is a `records=`/`done=`/`ask=` that names a **second person** who is told.* **Five more act-less controls also name one and are NOT in the ten** — `society/[id]:291` *"Sent to the room"*, `workroom:319` *"the request stays open until they answer"*, `workroom:369` *"Asked — waiting on them"*, `trust:424` *"Filed — a person reads it, and the row is permanent"*, `InboxView.tsx:378` *"for them to accept a time"* | who owns them, **found by the row's own subject and not by a line index into a file other agents are editing**: `grep -n "a call has a time\|a person reads it\|money moves" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md` → the calls row, the human-queue row, and the escrow row (three hits, this drive). **`Frozen.tsx:67` — *"Ticked — the job is closed and the money releases"*, act-less — is the escrow row's, and it is escrow, not a telling** |
| ⛔ **`npm run room` IS OUT OF `npm run walk` FOR EXACTLY THIS REASON**, in its own words: *"NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM, AND THAT IS A DEBT THIS ROUND EXPOSED RATHER THAN CREATED."* The walk chain runs `room.join.mjs` (societies) and `talk.mjs` (the cut conversation) — **neither is about one member reaching another** | *Take the quote from* `grep -n "NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM" scripts/room.mjs` *and the round it was written in from the same header.* ⛔ **NEVER CITE A `package.json` LINE — a script was added to that file mid-read today.** *Derive the chain:* `node -p "require('./package.json').scripts.walk.split('&&').map(s=>s.trim())"`, *and ask it directly:* `node -p "/scripts\/room\.mjs/.test(require('./package.json').scripts.walk)"` → **`false`** (this drive) |

> ### ⛔ SIX PREMISES WERE WRONG. EVERY ONE IS CORRECTED IN THE ROW IT BELONGS TO.
>
> **HANDED TO THIS DESK —**
>
> **① "Neither party learns the other proposed an ending" reads as an order to show the other side's
> proposal. That contradicts a ruling already in the tree.** `src/lib/db/endings.ts:9-14`: *"The OTHER
> side's sentence is deliberately not returned — a surface that could read the other party's position
> before saying its own would turn a resolution into a negotiation with one side holding the cards."*
> **The end is that a proposal EXISTS is known. Its CONTENT is not.** See `R-CONVERGE`.
>
> **② The number of controls is ten, not thirteen** — counted with the element counter above, not
> remembered: `<ActBtn>` ELEMENTS whose copy names a second person who is told, with four further
> promises in `lib/acts.ts` and `Composer.tsx`. **The act-less share is 29 of 48 on this drive; the ten
> are a selection and the criterion is stated.** See `R-INBOX-TRUTH`.
>
> **THE DESK'S OWN, DRIVEN AND KILLED —**
>
> **③ "A tick and a dispute tell the other party nothing."** ⛔ **Both already do.** *`tickJob.ts:92`
> and `disputeJob.ts:52` write standing events that reach the holder today.* **The party told nothing
> is the ISSUER, on every job event.** See `R-TELL`.
>
> **④ "There are three job-failure events."** ⛔ **There are two.** *Of the three
> `insert into standing_events` statements, only `returnJob` and `disputeJob` write `kind='failure'`.*
> See `R-NOTICE-WHO`.
>
> **⑤ "Admit and Refuse render for a room whose `route` is `'application'`."** ⛔ **Route decides
> nothing.** *They render under `isAdmin && apps.length > 0`, both off FIXTURES — so no account made
> through the front door can ever press them.* See `R-INBOX-TRUTH`.
>
> **⑥ "`/api/settled` reads no session and checks no party."** ⛔ **It does both, since the commit that
> made private things private** — *find it with*
> `git -C /Users/kirillpovarenkin/pantara-live log --oneline -S'partiesOf' -- src/app/api/settled/route.ts`.
> *A stranger already gets a `401` or a `403`, and `npm run private` already drives it inside the walk
> chain. **What is left is narrower and is the thing the ruling is about: a PARTY reads BOTH sides'
> outcome and figure before saying their own.*** See `R-BOTH-SIDES`.

---

## ⛔ THE REFERENCE BASE

**Five of these six rows change no layout.** *They are repairs to logic that already exists, and the
surfaces they feed — the bell panel, `InboxView`, `/brick/[code]` — are drawn.*

⛔ **THE ONE THING DRAWN NEW IS THE CONTROL THAT STARTS A CONVERSATION WITH A MEMBER, AND THE EMPTY
STATE BEFORE THE FIRST MESSAGE.** *Its base is **refero, all three layers, with the images opened** —
styles, screens **with the screen image actually opened**, and the flow. **Styles alone do not cover an
inbox**, which is this desk's own recorded fault: every earlier pass used styles only and the result
reads as generated.* ⛔ **Nothing is designed cold. The base comes first and the notes file is written
as it is assembled.**

⛔ **ANYTHING THAT MOVES NAMES `motion.dev` / Motion+ FOR ITS MECHANISM AND `motion.theme.ts` FOR ITS
VALUES.** ⚑ *The file is at the repo ROOT, not under `src/`.* **Read the tokens, never a list of them:**
`grep -nE '^\s+\w+:\s+\{ duration' motion.theme.ts` *— **seven named transitions** on this drive
(`snap`, `ui`, `gentle`, `lively`, `ambient`, `page`, `signature`) — and ask which sit off the common
curve:* `grep -nE '^\s+\w+:\s+\{ duration' motion.theme.ts | grep -v '0.16, 1, 0.3, 1'` → **one,
`ambient`, on `[0.45, 0, 0.15, 1]`** (this drive). **Use one of the named tokens; do not invent an
eighth.** *What moves this round: the bell's count when a notice arrives, and a message landing in an
open room.*

> **THE GROUND IS PAPER:** `src/app/globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink:
> #1b1420` · `:10` `--color-brand: #ff4d2e`.
> ⛔ **On paper the luminance step goes DOWN into `--color-sunk: #f2eeea` (`:20`), never up into
> white.** *Any amplitude floor quoted against a near-black ground was measured on a ground we do not
> serve — re-measure it here or do not cite it.*

---

## THE ROWS

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. Tables, columns, keys and seams are the builder's — the last brief that
> prescribed them got six of eleven faults for it.* **Every row is independently takeable.**

---

- [x] **R-TALK · A MEMBER CAN REACH A MEMBER, AND A THIRD SEES NOTHING**

**THE END:** *a signed-in member can start a conversation with another member through the product;
both of them see it, it is there after a restart, and a third member sees no trace of it. A room a
member opens with `openARoom` has a thread in it that its members can write in.* ⛔ **And `npm run
room` is back inside `npm run walk`, green, driven against accounts made through the front door —
not against seeded members who cannot sign in.**

**WHY IT IS THE FIRST ROW:** *`R-TELL`, `R-NOTICE-WHO` and `R-CONVERGE` all end in a member being
reached, and two rows of `/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md` are downstream of
it — find them by their own words, not by line:*
`grep -n "a room admits somebody\|NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md`
*(two hits, this drive).* **The product has a write path, a read path, a guard and a gate for
messaging — and no way to create the row all four ask about.**
⛔ **A DEPENDENCY THIS DESK ASSERTED AND DROVE FALSE:** *an earlier draft said `M-LOCK` was downstream
of this row. It is not — **`M-LOCK` is a queue id in a DIFFERENT repository**, and it asks whether
issuing invitations stays a £320 purchase. It is about the paid ladder, it is BLOCKED on his ruling,
and it has nothing to do with reach.* ⚑ **The queue is a table other agents are editing, so its rows
have no stable line — find it, do not cite it:**
`grep -n '^| `M-LOCK`' /Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md`.
**Nothing in this brief depends on it, and you do not need to open it.**

**DONE WHEN:** two brand-new accounts made through the door reach each other · a third account, also
brand-new, sees nothing of it on any surface · it survives a process restart · `npm run room` runs
inside the walk chain and can fail.

> ⛔ **TRAP — THE FIXTURE FALLBACK HIDES THE RESULT.** *`inbox/page.tsx:78-82` falls back to the
> `THREADS` fixture whenever `roomsFor` returns nothing **AND whenever it throws** — the `catch` at
> `:82` is silent.* **So "no rooms" and "the read threw" draw the identical empty screen, and a
> half-working row will look exactly like a working one.**
> ⚑ **AND THE FILTER HAS TWO BRANCHES, NOT ONE — DRIVE BOTH.** *`:97-99` is
> `t.members.includes(you) || (t.kind === "society" && !!t.society && myRoomIds.includes(t.society))`,
> and `myRoomIds` at `:52` is the `MEMBERSHIPS` **fixture**.* **A brand-new account is in neither, so
> both branches are false and the screen is empty — which is why this row's end is driven with
> brand-new accounts and not with `ME`.** *Read as `ME` the fixture pours through the second branch and
> the row looks finished.*
>
> ⛔ **TRAP — A PROJECT ROOM'S MEMBERSHIP CANNOT BE DERIVED AGAINST THIS SCHEMA.** *`scripts/room.mjs`
> says `jobs` has no `block` column; re-driven on 2026-09-24 against every file in `db/migrations/` —
> **it still has none**. Reproduce it with* `grep -rn "block" db/migrations/*.sql | grep -i jobs` *,
> which returned **zero lines** on this drive; if it returns any, say what is there rather than
> repeating this sentence. Count the migrations yourself —* `ls db/migrations/*.sql | wc -l` *— rather
> than trusting a number in a brief; they are being added.* **A member who takes a job does not join
> the room that job's project made, and nobody owns that derivation.** *Decide whether this round
> touches it or names it again; do not let it silently widen the row.*
>
> ⛔ **TRAP — THIS DATABASE HAS ALREADY BEEN CORRUPTED ONCE BY A SECOND CONNECTION.**
> *A corpse folder sits on disk beside `.data/pantara` — `ls -d .data/pantara-corrupt-* 2>/dev/null`
> returned **one** on this drive — and `lib/db/pg.ts:146-149` carries what it cost.* **One PGlite
> against that folder. The desk did not open it to count rows for this brief, and said so rather than
> guessing.** ⚑ *If that command now returns more than one, a second connection has happened again and
> that is a finding of its own.*

---

- [x] **R-TELL · AN ISSUER LEARNS WHAT HAPPENED TO A JOB THEY ISSUED**

**THE END:** *a holder declares a job delivered and the issuer learns it — without the holder having to
message them — and a holder hands a job back and the issuer learns that too. The notice names the row
that caused it and takes the issuer to that job.*

⛔ **THE JOB CANNOT CLOSE TODAY AND THIS IS WHY.** *`deliverJob` sets `state='delivered'` and writes
the holder's tick. **The money releases on the issuer's tick** — and nothing anywhere tells the issuer
there is one waiting. The product's own copy on that control says* **"waiting on the issuer"**
*(`deliverJob.ts:51`), and the issuer is not waiting, because the issuer does not know.*

> ⛔ **AND HALF OF WHAT THIS DESK FIRST WROTE HERE WAS ALREADY TRUE. DRIVEN, BECAUSE IT DECIDES THE
> ROW'S SIZE.** *An earlier draft asked for a notice on a delivery, a tick **and** a dispute. **Two of
> those three already fire**: `tickJob.ts:90-104` writes a `'completion'` event on the transition that
> closes the job and `notices.ts:142-143` tells the **holder** "@issuer ticked `JOB` — it counts on
> your record now"; `disputeJob.ts:51-61` writes a `'failure'` event that reaches the holder too.*
> ⛔ **SO AN ACCEPTANCE WRITTEN AS "a tick produces a notice for the other party" COULD NOT FAIL, AND A
> BUILDER OBEYING IT WOULD BUILD A SECOND SOURCE SAYING WHAT SOURCE ③ ALREADY SAYS.** **The dispute's
> WORDING is wrong and it is `R-NOTICE-WHO`'s, not this row's. This row is the issuer's side alone.**

**DONE WHEN:** a delivery and a hand-back each produce a notice **for the issuer** · each names its
causing row · pressing one lands on that job · a tick still produces exactly ONE notice for the holder,
not two · **driven end to end with two real accounts, read as each, not asserted from the table.**

> ⛔ **TRAP — AND IT IS A LAW, NOT A PREFERENCE. READ `notices.ts:7-21` BEFORE WRITING A LINE.**
> *His ruling, carried there verbatim:* **"The moment a notification exists to bring someone back
> rather than because something happened, the record it is attached to becomes suspect. Every notice
> names the row with an id that caused it · what it changed for THIS member · and then stops."**
> ⛔ **THERE IS DELIBERATELY NO `notices` TABLE AND NOTHING WRITES A NOTICE.** *Every notice is DERIVED
> in one query from the row that caused it, and `causedBy()` at `:68` **throws** if any part is empty —
> an orphan notice is unconstructible rather than filtered.* **A new source is a new derivation. A row
> that adds a notices table fails its own gate.**
> ⚑ **AND `db/migrations/0024_notices.sql` IS NOT A COUNTEREXAMPLE, THOUGH ITS NAME READS LIKE ONE.**
> *It creates `notice_read` (`:37-42`) — one row per notice per member, storing only WHICH the member
> has read — and its key is the derived id **as text, with no foreign key**, because the causes live on
> different tables (`:34-36`).* **So a fifth source's ids land in a shared text key: name them so two
> sources can never mint the same string.**
>
> ⚑ **TRAP — THE PANEL IS CAPPED, AND THE CAP IS A CONSTANT WITH A NAME.** *Read it rather than
> quoting a number:* `grep -n "HOW_MANY" src/lib/db/notices.ts` *— `const HOW_MANY = 12;` on this
> drive, applied as a `limit` on every source query and again on the final sort.* **It is a window on
> purpose. A fifth source competes with four others for those slots; decide the ordering on purpose
> rather than discovering it.**

---

- [x] **R-NOTICE-WHO · A NOTICE REACHES THE PERSON IT HAPPENED TO AND NAMES WHO DID IT**

**THE END:** *no member is told something that did not happen to them. The member who reads a
hand-back notice is not the member who did the handing back; the actor a notice names is the member who
acted; and a dispute does not read as a hand-back.*

> ⛔ **THE SEAM WITH `R-TELL`, SO THE TWO ROWS DO NOT BOTH OWN IT.** ***`R-TELL` owns GIVING THE ISSUER
> A NOTICE that does not exist today. This row owns the notices that ALREADY FIRE and are wrong*** —
> the reader, the actor and the verb. **Either row can be taken first**; if `R-TELL` lands first, the
> first line of the table below reads as one defect instead of two.

⛔ **DRIVEN, AND IT IS WRONG IN BOTH DIRECTIONS AT ONCE:**

| the event | who gets told | what they are told | true? |
|---|---|---|---|
| **a holder hands a job back** | the **holder**, who just did it | *"`PR-2327` was handed back by **@the-issuer**"* | ⛔ **wrong reader, wrong actor.** The issuer, whose job just went back on the market, is told **nothing** |
| **an issuer disputes a delivery** | the **holder** | *"`PR-2327` was **handed back** by @the-issuer"* | ⛔ **right reader, right actor, wrong event.** It was disputed. Nobody handed anything back |

*`returnJob.ts:54-64` and `disputeJob.ts:51-61` write the same `kind='failure'` row shape with
different meanings, and `notices.ts:144` has one sentence for both — it is the `else` of
`e.kind === "completion"` at `:142`, so it catches **every** non-completion kind, present and future.*

⛔ **AND THERE ARE EXACTLY TWO OF THEM, NOT THREE.** *`grep -rn "insert into standing_events" src/`
returned **three** statements on this drive and only two of them write `'failure'` — `returnJob.ts:55`
and `disputeJob.ts:52`; `tickJob.ts:92` writes `'completion'`. **Run the grep and read each hit's
`kind` rather than taking the split from here.*** **An earlier draft asked for three failure events and
there is no third; a builder looking for it would have stopped.**

**DONE WHEN:** both job-failure events — a hand-back and a dispute — reach the right member with the
right verb and the right actor · **driven by performing both and reading the bell as each party**, not
by inspecting the table.

> ⛔ **TRAP — `standing_events` IS APPEND-ONLY BY RULE AND ITS ROWS ARE THE TRUST SCORE.**
> *`db/migrations/0022_standing.sql:14-19` states the rule and `:41` carries the key —
> `unique (handle_id, job, kind)`: one failure **and** one completion per member per job is a real
> history, because a member can fail a job and later retake and complete it.* ⚑ **The prose at `:14-19`
> describes a two-part key and the constraint at `:41` is three-part — trust `:41`, and drive it with**
> `grep -n "unique (handle_id" db/migrations/0022_standing.sql`. **`handle_id` is whose standing
> moves. Anything that changes whose row it is changes what the score counts, and `npm run standing`
> asserts the count only ever goes up.** *The reader of a notice and the owner of a standing row are
> not obviously the same question — that is the seam, and it is yours.*
>
> ⚑ **TRAP — DO NOT BACKFILL TO MAKE A SOURCE RICHER.** *`notices.ts:29-31` carries the rule in its own
> words: a seeded like keeps its `null` `at` and produces nothing, because a generated like has no
> moment and inventing one is the invented notice the law exists to refuse.* ⚑ *That comment quotes a
> count of the generated pairs; it is the comment's number, not the desk's, and nothing here depends on
> it.* **The rule holds for anything else this row is tempted to fill in.**

---

- [ ] **R-CONVERGE · BOTH SIDES OF A DISPUTE LEARN A PROPOSAL IS WAITING, AND BOTH LEARN WHEN THE MONEY MOVED**

**THE END:** *after one party says how a disputed job should end, the other learns **that** a proposal
is waiting and where to answer it — **without learning what it is**. When the two sentences agree and
the money moves, **both** parties learn it, including the one who spoke first.*

⛔ **READ THIS BEFORE ANYTHING ELSE IN THE ROW.** *`src/lib/db/endings.ts:9-14` is a standing decision
and it is right:* **"The OTHER side's sentence is deliberately not returned — `agreed()` inside the act
is the only thing that compares them, and a surface that could read the other party's position before
saying its own would turn a resolution into a negotiation with one side holding the cards."**
⛔ **SO THIS ROW IS ABOUT THE FACT OF A PROPOSAL, NEVER ITS CONTENT.** *The desk was handed "neither
party learns the other proposed an ending" as if it were an order to show it. It is not. Anything that
reveals an outcome or a figure before the reader has said their own fails this row.*

**AND THE SECOND HALF IS A HOLE WITH REAL MONEY IN IT:** *the settlement rows land at
`sayHowItEnds.ts:99-111`, the job leaves `disputed` at `:115-116` — and the only sentence produced is
the `did()` at `:132-134`, returned to whoever pressed. **The party who spoke first is told nothing,
ever.** With real money, that is a member whose funds moved and who found out by reloading a page.*
⚑ *A split writes TWO settlement rows and a one-sided outcome writes one (`:96-98`), so "both learn it"
is a statement about members, never about rows.*

**DONE WHEN:** party A proposes and party B learns a proposal is waiting, and B's screen shows no part
of A's position before B has said their own · agreement moves the money and **both** members learn it ·
**driven with two accounts, each read as itself.**

> ⛔ **TRAP — `/api/settled` IS THE FRONT DOOR TO THE THING THE RULING FORBIDS.** *See `R-BOTH-SIDES`;
> it is its own row and it can be taken first, last, or by someone else. **Closing this row without it
> ships a surface that obeys the ruling and an endpoint that does not.***

---

- [ ] **R-BOTH-SIDES · NOBODY READS THE OTHER PARTY'S POSITION BEFORE SAYING THEIR OWN**

**THE END:** *no route, page or endpoint hands a member the other party's proposed ending before that
member has said their own — and the gates that depend on that data still prove what they were written
to prove.*

> ⛔ **HALF OF THIS ROW WAS CLOSED BY THE BUILDER WHILE THE BRIEF WAS BEING WRITTEN, AND THE DESK'S
> EVIDENCE WENT STALE INSIDE A DAY. RE-DRIVEN AGAINST THE TREE, 2026-09-24.** *An earlier draft said
> `/api/settled` "reads no session, checks no party". **It does both now** — find the commit with*
> `git -C /Users/kirillpovarenkin/pantara-live log --oneline -S'partiesOf' -- src/app/api/settled/route.ts`:
> `src/app/api/settled/route.ts:40-41` refuses a request with no session `401`, and `:43-50` refuses a
> member who is not a party `403`, through the lens at `src/lib/db/parties.ts`.*
> ⛔ **SO "A STRANGER GETS NOTHING" IS AN ACCEPTANCE THAT CANNOT FAIL, AND IT IS ALREADY GATED.**
> *`scripts/private.mjs` drives the forged cookie and then a real member who is not a party — find both
> with* `grep -n "forged\|stranger\|nonsense" scripts/private.mjs` *— and `npm run private` is **in the
> walk chain**:* `node -p "require('./package.json').scripts.walk.split('&&').map(s=>s.trim()).filter(s=>/private\.mjs/.test(s))"`
> *returned one entry on this drive.* **Do not rebuild it. Keep it green.**

⛔ **WHAT IS STILL OPEN, AND IT IS THE HALF THE RULING IS ACTUALLY ABOUT.** *Driven: the route returns
`said` at `:57-59` —* `select said_by, outcome, back_gbp::text as back_gbp from resolutions where job = $1::text`
— **every row for that job: both sides, outcome and figure, to EITHER party, whether or not the reader
has said their own.** *`src/lib/db/endings.ts:9-14` forbids exactly that:* **"a surface that could read
the other party's position before saying its own would turn a resolution into a negotiation with one
side holding the cards."**
⛔ **AND THE SURFACE ALREADY OBEYS IT WHILE THE ENDPOINT DOES NOT.** *`endings.ts:31` restricts the
read to `said_by = case when j.issuer = m.id then 'issuer-side' else 'holder-side' end` — your own side
and no other.* **Two doors onto one table, one of them ruled and one of them not: that is the row.**

**DONE WHEN:** a party who has not yet said their own ending learns nothing of the other party's
outcome or figure from any route, page or endpoint · a stranger's refusal is unchanged and
`npm run private` still passes · **driven by calling it as BOTH parties, before and after each has
spoken** — four reads, not one.

> ⛔ **TRAP — THE ROUTE EXISTS SO A GATE CAN ASK THE PRODUCT INSTEAD OF THE DATABASE**, and that was a
> deliberate ruling (`:3-8`). *Its own note, now at `:54-56`:* **"a gate that can see only the rows
> cannot tell 'they disagreed' from 'the agreement did not write'."** **Whatever closes this must leave
> that distinction provable.** *Breaking the gate to close the leak trades one silent failure for another.*
> ⛔ **AND THERE IS MORE THAN ONE CALLER — AN EARLIER DRAFT SAID THERE WAS EXACTLY ONE AND IT WAS
> WRONG. DO NOT TAKE THE NUMBER FROM HERE EITHER; THE GATE SCRIPTS ARE BEING COMMITTED TO.** *Drive
> it:* `grep -rn "api/settled" src/ scripts/` *— **seven lines across three files** on this drive:
> `scripts/refund.mjs` twice (`settledRows` and `whatWasSaid`), `scripts/private.mjs` four times, and
> the header comment in `src/lib/db/parties.ts`.* **Both `npm run refund` and `npm run private` are in
> the walk chain —** `node -p "require('./package.json').scripts.walk.split('&&').map(s=>s.trim()).filter(s=>/refund\.mjs|private\.mjs/.test(s))"`
> **— so breaking either stops the chain.**
> ⚑ **`whatWasSaid` IS THE HALF THAT READS BOTH SIDES, AND IT READS THEM FROM ONE PAGE'S CONTEXT** —
> `grep -n "whatWasSaid" scripts/refund.mjs`. *An order-scoped route gives that one context one side.*
> **That is the seam, and it is yours: the gate's proof must survive, and how it gets both halves is
> the builder's to decide.**

---

- [ ] **R-INBOX-TRUTH · NO CONTROL PROMISES A TELLING THAT DOES NOT HAPPEN**

**THE END:** *each of the ten controls enumerated below either tells the person it names, or stops
saying it will.* ⛔ **Both are honest closes. A sentence on one of those ten that is false is not.**
⚑ **THE SET IS THE TABLE, NOT A UNIVERSAL.** *Driven with the element counter in the table above —
**29 of 48 `ActBtn` in `src/` carry no `act=`** on this drive — and the ten are the ones whose
`records=`/`done=`/`ask=` names a **second person who learns something**. Five more act-less controls
also name one and are deliberately OUT* — `society/[id]:291`, `workroom:319`, `workroom:369`,
`trust:424`, `InboxView.tsx:378` — *because two rows of `FOUND-NOT-FIXED.md` already own them as a
`calls` table and a human queue:*
`grep -n "a call has a time\|a person reads it" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md`.
**Closing those is not this row and does not block it.**

**DRIVEN — TEN LIVE `<ActBtn>` ELEMENTS, SIX FILES, NONE WITH AN `act=`.** ⚑ *These line numbers stay
typed because each one IS the line the row is about; every one was re-driven on 2026-09-24 and every
one reproduced. **Where a line and its quoted string disagree, grep the string.***

| file:line | what it promises | does it render for an account made through the door? |
|---|---|---|
| `src/app/society/[id]/page.tsx:387` (**two elements on one line**) | *"the admin trail, and the applicant is told"* · *"the applicant is told why"* · *"They are told, and may apply again."* | ⛔ **NO — fixture-gated.** See the trap |
| `src/app/workroom/page.tsx:318, :320` | *"the call, and they are told"* — Accept and Decline | ⛔ **NO — fixture-gated. SETTLED BELOW** |
| `src/app/workroom/page.tsx:340, :342` | *"their inbox, once"* · *"the request, and they are told"* | ⛔ **NO — same gate as `:318`/`:320`** |
| `src/app/brick/[code]/page.tsx:795` | *"this job's record, and the issuer's inbox"* — the `Hand it on` branch. ⛔ **DO NOT READ `:791`, WHICH IS FOUR LINES UP AND IS `Hand it back`, AND HAS AN `act=`.** *An earlier draft cited a comment inside that other control, and the sentence "none with an `act=`" reads FALSE at that line* | **not driven — drive it before assuming** |
| `src/components/Verticals.tsx:192` | *"the introducer's inbox"* | **not driven — and it cannot close by wiring, see below** |
| `src/components/Frozen.tsx:73` | its own words at `:78` and `:77` — *records: "this job's record, and {their first name}'s inbox"* · *done: "Asked — it is on the job's record"*. ⛔ **The "writes a row into the issuer's inbox" sentence is a SOURCE COMMENT in `src/lib/frozen.ts` — `grep -n "issuer's inbox" src/lib/frozen.ts` — it is not the control's copy, so do not grep the surface for it** | **not driven — drive it before assuming** |
| `src/app/block/[id]/page.tsx:206` | *"This asks to be told when one opens."* (`ask=` at `:210`), `records="this project's watch list"` (`:212`), `done="Written"` (`:211`) | **not driven — drive it before assuming** |

⛔ **SIX OF THE TEN ARE BEHIND FIXTURE GATES AND FOUR ARE UNDRIVEN.** *The desk drove reachability for
the society pair and the four Workroom controls and for nothing else. **"Not driven" is not "reachable"
— it is a hypothesis, and four of them are yours to drive before you plan the row.***

**And four more promises outside `ActBtn`:** *two declarations in `src/lib/acts.ts` both say "each
job's record, and the issuer's inbox", and `src/components/Composer.tsx` says "In the issuer's inbox
with one decision on it" and, elsewhere in the same file, "…with one **terminal** decision on it".*
⚑ **Take all four from the strings, never from a number — both files are being committed to and an
earlier draft's line numbers were already two out:**
`grep -n "each job's record, and the issuer's inbox" src/lib/acts.ts` *and*
`grep -n "In the issuer's inbox" src/components/Composer.tsx` *(two hits each, this drive).*

**THIS ROW DOES NOT DEPEND ON `R-TALK`.** *Each control can close by wiring, by removing the promise, or
by saying plainly what does happen.* ⛔ **BUT TWO OF THEM CANNOT CLOSE BY WIRING AND YOU SHOULD NOT
TRY:** *`Verticals.tsx:192` and the introducer, and `trust:424` and Trust & Safety, are the
human-queue row of `FOUND-NOT-FIXED.md` —*
`grep -n "a person reads it" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md` *—* **"there is
no Trust & Safety inbox and no introducer; the act would write a row into a room nobody opens, which is
worse than declaring."**

⛔ **SETTLED, BECAUSE THE TABLE AND THE TRAP CONTRADICTED EACH OTHER — `workroom:318` AND `:320`.**
*They are in `society/[id]:387`'s unreachable class, not the reachable one: they render only inside the
`pending` block at `workroom/page.tsx:297`, which is fed from the `CALLS` fixture at `:41` and narrowed
at `:43` — `CALLS` is generated in `src/lib/content.ts:825-832` from `mulberry(0xca11)` over `ME` and
`seed.ts:210`'s `HANDLES`, and a brand-new handle is in neither —* **so what must be TRUE of them when
this row closes is what must be true of `society/[id]:387`: no member who can reach that surface is
promised there that the other side is told, and `:340` and `:342`, which sit behind the same `:297`
gate, close on the same terms.**

**DONE WHEN:** each of the ten either performs what it says or no longer says it · **the four that
render are asserted against a count the page carries AFTER A RELOAD**, never against the pill the press
left behind · **the six behind fixture gates are closed on what the page SAYS, read on a reload.**

> ⛔ **TRAP — `society/[id]:387` CANNOT BE PRESSED BY AN ACCOUNT MADE THROUGH THE DOOR. DRIVEN, AND AN
> EARLIER DRAFT HAD THE MECHANISM WRONG.** *The gate is **not** the room's `route` — `:118` is a Chip's
> label and decides nothing. The pair renders under `isAdmin && apps.length > 0` at **`:374`**, where
> `apps` (`:68`) is the `APPLICATIONS` **fixture** and `isAdmin` (`:65-67`) comes from the
> `MEMBERSHIPS` fixture, which hands `ME` the `reorg` admin role. Find both fixtures by name rather
> than by line —* `grep -n "export const APPLICATIONS\|export const MEMBERSHIPS\|mulberry(0x4a91)" src/lib/seed.ts`
> *— because `seed.ts` is generated code under active commit.*
> ⛔ **A BRAND-NEW ACCOUNT IS IN NEITHER FIXTURE, SO THE CONTROLS NEVER RENDER FOR THEM.**
> ⛔ **SETTLED — AN EARLIER DRAFT ORDERED "drive these two as `ME`", AND THIS ROW'S OWN LINES REFUTE
> THAT ORDER.** *A press as `ME` can only ever produce the pill this row forbids asserting against
> (`society/[id]:96` and `:236` carry what that cost last time, and `scripts/talk.mjs:8-13` carries the
> rule), because there is no applications table for it to move a count in —* `grep -rn "application" db/migrations/`
> *returned **one line**, a `route` column's default, on this drive.* **So the END for this pair is
> stated about the page and not about a press: when this row closes, nobody who can reach
> `society/[id]` is promised there that the applicant is told, and that is read off the surface after a
> reload rather than driven through a control.**
> ⚑ *Run the migrations grep rather than trusting the count — migrations are being added, and*
> `ls db/migrations/*.sql | wc -l` *is how you check how many there now are.* **Admitting somebody is a
> permission model, not a second `sayToRoom`**, and the room-admits row of `FOUND-NOT-FIXED.md`
> (`grep -n "a room admits somebody" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md`) already
> says so. **If this row wires it, it is a round of its own. If it does not, the surface must stop
> promising it.**
>
> ⚑ **TRAP — `ActBtn` WITH `records=` AND NO `act=` IS A KNOWN SHAPE WITH A KNOWN COST.**
> *`society/[id]/page.tsx:96` and `:236` carry what it cost the last time: a control that "declared what
> it WOULD record and recorded nothing," and a pill that said "Accepted" over a page that had not moved
> a pixel (`scripts/talk.mjs:8-13`).* **Assert against a count the page carries after a reload, never
> against the pill the press left behind.**

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

⛔ **NO SCHEMA.** *No table, no column, no key, no index is named as an instruction anywhere above.
Where a table is named it is a fact that was driven, with its line. **The construction is the
builder's** — six of eleven faults in an earlier brief were this desk prescribing columns and getting
the seams between its own rows wrong, and the builder has refuted this desk's means twice while
delivering the end better.*

⛔ **NO ROW COUNTS FROM THE LIVE DATABASE.** *The desk was handed "of 920 real accounts ZERO have a
membership row." **It is not repeated above, because the desk did not drive it.*** `.data/pantara` is a
file-backed PGlite folder, the corpse of a second connection to it sits beside it
(`ls -d .data/pantara-corrupt-* 2>/dev/null` → one, this drive), and `lib/db/pg.ts:146-149` says what
that cost. **An empty result is a hypothesis, never a finding**, and a count taken by corrupting the
builder's database would be worse than no count. *What replaced it is stronger, static and complete:
**every insert into `room_members` and `rooms` in the entire tree was enumerated by grep, and none is
reachable from the product.** A count says what is true today; the enumeration says why it cannot
become true tomorrow.*

⛔ **NO COUNT, INDEX OR MARKER IS ASSERTED — ONLY DERIVED.** *This is the pass's own subject. Every
number above sits beside the command that produced it and is dated to this drive; no `package.json`
line is cited anywhere, because a script was added to that file mid-read today; no queue row is cited
by line, because other agents are editing that table; and nothing here names whichever brief the queue
currently calls LIVE. **A citation you cannot re-run is a citation this brief does not make.***

⛔ **NO *ROOM* READ MARKS** — and the word *room* is load-bearing. *`lib/db/rooms.ts:68-76` stands an
honest stand-in in for a ROOM's read state — a room reads as read to the instant it was opened
(`:76`) — and names the debt in its own comment: **"a real read mark is a row somebody writes, and it
is not this round's."** It still is not. Unread counts on a working inbox are the next round's subject.*
⚑ **A NOTICE's read mark is a different thing and it DOES exist** — `notice_read`, at
`db/migrations/0024_notices.sql:37-42`. **Do not read "no read marks" as "nothing about reading is
stored"**; the two were confused in an earlier draft.

⛔ **NO PUSH, NO EMAIL, NO DIGEST.** *Every notice this round produces is derived and read in the
product, by the law at `notices.ts:16-21`. **A channel that leaves the product is a channel that can
carry a notice nothing caused**, and it needs his ruling before it needs a brief.*

⛔ **NO PROJECT-ROOM DERIVATION.** *Named as a trap in `R-TALK` and left there. `jobs` has no `block`
column, re-driven against every file in `db/migrations/` today with a grep that returned zero lines;
writing that derivation is a schema decision with its own consequences for the Market and the Workroom,
and folding it in here would make `R-TALK` unfinishable in one sitting.*

⛔ **AND IT DOES NOT TOUCH THE SOCIETY APPLICATION MODEL.** *Named in `R-INBOX-TRUTH` as the trap it is,
and settled there on the page rather than on a press. A room that admits and refuses people is a
permission model, an admin trail and a `Consent` question — it is a round, and it is not this one.*

⛔ **AND IT DOES NOT WIRE THE WORKROOM'S CALLS.** *Settled in `R-INBOX-TRUTH`: those four controls sit
behind the `CALLS` fixture, and a `calls` table with a proposed time, an acceptance and a refusal is
its own round — `grep -n "a call has a time" /Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md`
carries it, and the row it points at says there is no calendar integration either.*

⛔ **AND IT DOES NOT DEPEND ON `M-LOCK`.** *An earlier draft said `R-TALK` was upstream of it. Driven
false: `M-LOCK` is a BLOCKED row in the DESK's repository —
`grep -n '^| `M-LOCK`' /Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md`, given as a command
because that table is being edited — asking whether issuing invitations stays a £320 purchase. **It is
an answer only he can give**, and it touches nothing here. `db/migrations/0025_tier.sql:22` and
`scripts/house.mjs:8` carry the same id for the same reason, and both are about the tier, not the
inbox.*

**WHAT THIS ROUND IS MEASURED BY, IN ONE LINE:** ⛔ **`npm run room` back inside `npm run walk`,
running against accounts made through the front door.** *It is out of the chain today —*
`node -p "/scripts\/room\.mjs/.test(require('./package.json').scripts.walk)"` *returned `false` on this
drive — with its reason on its own first lines (`grep -n "NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM" scripts/room.mjs`);
the chain runs `room.join.mjs` and `talk.mjs` and not it. A gate that rejoins the chain is the only
green this desk trusts.* ⚑ **That line measures `R-TALK` alone.** *`R-TELL`, `R-NOTICE-WHO` and
`R-CONVERGE` are measured by reading the bell as each of two real accounts; `R-BOTH-SIDES` by
`npm run refund` AND `npm run private` both staying green while a party who has not yet spoken reads
nothing of the other's — ⚑ not by "a third account gets nothing", which `private.mjs` already proves
and which therefore cannot fail; `R-INBOX-TRUTH` by pressing the four that render and reloading, and by
reading the copy of the six that do not.*
