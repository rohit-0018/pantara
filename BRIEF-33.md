# BRIEF-33 — TWO PEOPLE CAN REACH EACH OTHER

> **LIFT:** *When this round closes, one member can reach another member through the product, and
> everything that happens to a job — a delivery, a dispute, a hand-back, a settlement — reaches the
> person it happened to, naming who did it. Today none of that is true: the guard `sayToRoom` asks is
> a table no act in the product has ever written a row into.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, AGAINST THE PRODUCT TREE — NOT AGAINST AN AUDIT.** *Five premises
were wrong and are corrected below where they sit — two handed to this desk, **three the desk inferred
itself**. The reach problem is real and it is bigger than "messaging": this is the round where the
product stops being a record each member reads alone.*

> ⛔ **HOW TO READ THIS BRIEF.** *Its MEASUREMENTS reproduce; its INFERENCES have failed about once per
> row, and every one caught below was a sentence of the form "therefore X happens" where nobody drove
> X. **Where a row says a mechanism, drive the mechanism, not the evidence under it** — three of the
> five corrections came out of exactly that.*

---

## ⛔ WHAT WAS ESTABLISHED, WITH THE LINE

| driven | where |
|---|---|
| **`sayToRoom` guards on a membership row, inside the statement** — `insert … select … where exists (select 1 from room_members …)`. A member with no row gets zero rows back and the refusal *"That room is not one you are in"* | `src/server/acts/sayToRoom.ts:42-61` |
| ⛔ **EXACTLY ONE LINE IN THE WHOLE TREE INSERTS INTO `room_members`, AND IT IS A SEEDER** — keyed on the `content.ts` THREADS fixture. **Nothing under `src/` inserts one. Not one act.** | `scripts/db-seed.mjs:204-205` · enumerated, and **reproduce it with this exact command** from the product root: `grep -rn "room_members" . \| grep -v node_modules \| grep -v '/\.next/' \| grep -v '/\.git/'` → **27 lines, of which 4 are this brief**. `grep -rn "room_members" src/` → **9, none an insert** — **5 comments** (`sayToRoom.ts:13`, `inbox/page.tsx:74, :86`, `notices.ts:111`, `rooms.ts:10`) and **4 read clauses** (`sayToRoom.ts:47`, `notices.ts:119`, `rooms.ts:30, :51`). ⚑ *`scripts/db-rooms.mjs:47` reads as an insert and is not: it is a `where not exists` inside the SELECT that finds a stranger.* |
| ⛔ **AND NOTHING UNDER `src/` INSERTS A `rooms` ROW EITHER.** The only `insert into rooms` in the tree is a gate's probe | `scripts/db-check.mjs:39` |
| **`openARoom` writes `societies` + `society_members` — two different tables from `rooms` + `room_members`.** A room a member opens through the product has no thread in it | `src/server/acts/openARoom.ts:41-56` vs `db/migrations/0010_rooms.sql:23` |
| **A fresh account gets `members`, `credentials`, `email_codes`, `invite_used` — and no room** | `src/server/acts/joinPantara.ts:101, 105, 115, 128` |
| ⚑ **AND THE INBOX FALLS BACK TO THE FIXTURE WHEN THERE ARE NO ROWS** — `let rooms = THREADS; … if (mine.length) rooms = mine;` — then filters on `t.members.includes(you)`. A member with no rooms and a member whose read just failed draw the same empty screen | `src/app/inbox/page.tsx:78-82`, `:97-99` |
| **`deliverJob` writes `jobs` + `ticks` and nothing else.** The issuer whose tick closes the job and releases the money is not told a delivery landed | `src/server/acts/deliverJob.ts:32-45` |
| ⛔ **THE BELL HAS EXACTLY FOUR SOURCES: `like`, `message`, `bar`, `standing`.** A delivery writes no standing event, so it produces no notice. There is no settlement source and no resolution source | `src/lib/db/notices.ts:38`, `:93-209` |
| ⛔ **AND THE PARTY WHO IS NEVER TOLD ANYTHING ABOUT A JOB IS THE ISSUER.** *Exactly three statements write `standing_events` — `tickJob.ts:92`, `disputeJob.ts:52`, `returnJob.ts:55` — and **every one of them sets `handle_id` to the HOLDER**, so source ③ can only ever ring the holder's bell. **An issuer has no job source at all.*** ⚑ *The corollary, driven and NOT what this desk was handed:* **a tick and a dispute ALREADY reach the holder today** — `tickJob` writes `'completion'` and `notices.ts:142-143` says *"@issuer ticked `JOB` — it counts on your record now"* | `grep -rn "insert into standing_events" src/` → 3 · `tickJob.ts:90-104` · `notices.ts:135-147` |
| ⛔ **THE HAND-BACK NOTICE GOES TO THE MEMBER WHO DID THE HANDING BACK AND NAMES THE ISSUER AS THE ACTOR.** `returnJob` writes `handle_id` = the member handing back, `counterparty` = the issuer's label; the bell turns any `kind='failure'` row into `${job} was handed back by @${counterparty}` **for the member at `handle_id`** | `src/server/acts/returnJob.ts:54-64` → `src/lib/db/notices.ts:144` |
| ⛔ **AND ONE SENTENCE SERVES TWO DIFFERENT EVENTS.** `disputeJob` writes the same `kind='failure'` shape with `handle_id` = the **holder** — so a holder whose delivery was **disputed** is told it *"was handed back"* | `src/server/acts/disputeJob.ts:51-61` |
| **On a settlement, only the presser hears anything.** `sayHowItEnds` writes `resolutions` (`:57-69`), then `settlements` (`:99-111`) and the state change (`:115-116`) in the same transaction, and the only sentence is the `did()` returned to whoever pressed. The party who spoke FIRST got, verbatim, *"Said. Nothing moves until the other side says the same — {outcome}."* and never hears again | `src/server/acts/sayHowItEnds.ts:51-134`, first-speaker sentence at `:127-130` |
| **Ten live `<ActBtn>` controls across six files name a SECOND PERSON who learns something, and carry NO `act=`** — `block/[id]:206`, `brick/[code]:788`, `society/[id]:387` ×2, `workroom:318, :320, :340, :342`, `Frozen.tsx:73`, `Verticals.tsx:192`. Two declarations in `lib/acts.ts` say *"each job's record, and the issuer's inbox"* (`:97, :118`); `Composer.tsx:32` says *"In the issuer's inbox with one decision on it"* and `:103` says *"In the issuer's inbox with one **terminal** decision on it"* — near-identical, not identical | **29 of 48 `ActBtn` across `src/` have no `act=`** — driven and reproducible, but ⚑ **`grep -c` answers 47: `society/[id]/page.tsx:387` carries TWO `<ActBtn` on one line.** Count elements, not lines |
| ⚑ **AND THE TEN ARE A SELECTION, NOT THE WHOLE SET.** *The criterion is a `records=`/`done=`/`ask=` that names a **second person** who is told.* **Five more act-less controls also name one and are NOT in the ten** — `society/[id]:291` *"Sent to the room"*, `workroom:319` *"the request stays open until they answer"*, `workroom:369` *"Asked — waiting on them"*, `trust:424` *"Filed — a person reads it"*, `InboxView.tsx:378` *"for them to accept a time"* | who owns them: `/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md:480` (calls), `:484` (a human queue). **`Frozen.tsx:67` — *"Ticked — the job is closed and the money releases"*, act-less — is `:479`'s, and it is escrow, not a telling** |
| ⛔ **`npm run room` IS OUT OF `npm run walk` FOR EXACTLY THIS REASON**, in its own words: *"NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM, AND THAT IS A DEBT THIS ROUND EXPOSED RATHER THAN CREATED."* The walk chain runs `room.join.mjs` (societies) and `talk.mjs` (the cut conversation) — **neither is about one member reaching another** | `scripts/room.mjs:1-23` (the quote is `:3`) · `package.json:14` |

> ### ⛔ FIVE PREMISES WERE WRONG. EVERY ONE IS CORRECTED IN THE ROW IT BELONGS TO.
>
> **HANDED TO THIS DESK —**
>
> **① "Neither party learns the other proposed an ending" reads as an order to show the other side's
> proposal. That contradicts a ruling already in the tree.** `src/lib/db/endings.ts:9-14`: *"The OTHER
> side's sentence is deliberately not returned — a surface that could read the other party's position
> before saying its own would turn a resolution into a negotiation with one side holding the cards."*
> **The end is that a proposal EXISTS is known. Its CONTENT is not.** See `R-CONVERGE`.
>
> **② The number of controls is ten, not thirteen** — counted, not remembered: `<ActBtn>` ELEMENTS
> whose copy names a second person who is told, with four further promises in `lib/acts.ts` and
> `Composer.tsx`. **29 of 48 `ActBtn` carry no `act=`; the ten are a selection and the criterion is
> stated.** See `R-INBOX-TRUTH`.
>
> **THE DESK'S OWN, DRIVEN AND KILLED —**
>
> **③ "A tick and a dispute tell the other party nothing."** ⛔ **Both already do.** *`tickJob.ts:92`
> and `disputeJob.ts:52` write standing events that reach the holder today.* **The party told nothing
> is the ISSUER, on every job event.** See `R-TELL`.
>
> **④ "There are three job-failure events."** ⛔ **There are two.** *Only `returnJob` and `disputeJob`
> write `kind='failure'`.* See `R-NOTICE-WHO`.
>
> **⑤ "Admit and Refuse render for a room whose `route` is `'application'`."** ⛔ **Route decides
> nothing.** *They render under `isAdmin && apps.length > 0`, both off FIXTURES — so no account made
> through the front door can ever press them.* See `R-INBOX-TRUTH`.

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
VALUES.** *The theme holds **seven named transitions — `snap`, `ui`, `gentle`, `lively`, `ambient`,
`page`, `signature`** — and **six of the seven sit on one curve**, `[0.16, 1, 0.3, 1]`; only `ambient`
differs, on `[0.45, 0, 0.15, 1]`* (`motion.theme.ts:102-108`). **Use one of the seven.** *What moves
this round: the bell's count when a notice arrives, and a message landing in an open room.*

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

- [ ] **R-TALK · A MEMBER CAN REACH A MEMBER, AND A THIRD SEES NOTHING**

**THE END:** *a signed-in member can start a conversation with another member through the product;
both of them see it, it is there after a restart, and a third member sees no trace of it. A room a
member opens with `openARoom` has a thread in it that its members can write in.* ⛔ **And `npm run
room` is back inside `npm run walk`, green, driven against accounts made through the front door —
not against seeded members who cannot sign in.**

**WHY IT IS THE FIRST ROW:** *`R-TELL`, `R-NOTICE-WHO` and `R-CONVERGE` all end in a member being
reached, and the inbox rows of `/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md:481` and
`:498` are downstream of it. **The product has a write path, a read path, a guard and a gate for
messaging — and no way to create the row all four ask about.***
⛔ **A DEPENDENCY THIS DESK ASSERTED AND DROVE FALSE:** *an earlier draft said `M-LOCK` was downstream
of this row. It is not, and a builder could not have opened it to check — **`M-LOCK` is a queue id in a
DIFFERENT repository**, `/Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md:151`, and it asks whether
issuing invitations stays a £320 purchase. It is about the paid ladder, it is BLOCKED on his ruling,
and it has nothing to do with reach.* **Nothing in this brief depends on it.**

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
> says `jobs` has no `block` column; re-driven against every migration on 2026-09-24 — `0001`, `0008`,
> `0009`, `0011`, `0012`, `0020` — **it still has none**.* **A member who takes a job does not join
> the room that job's project made, and nobody owns that derivation.** *Decide whether this round
> touches it or names it again; do not let it silently widen the row.*
>
> ⛔ **TRAP — THIS DATABASE HAS ALREADY BEEN CORRUPTED ONCE BY A SECOND CONNECTION.**
> *`.data/pantara-corrupt-1790115075` is on disk beside `.data/pantara`, and `lib/db/pg.ts:146-149`
> carries what it cost.* **One PGlite against that folder. The desk did not open it to count rows for
> this brief, and said so rather than guessing.**

---

- [ ] **R-TELL · AN ISSUER LEARNS WHAT HAPPENED TO A JOB THEY ISSUED**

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
> ⚑ **TRAP — THE PANEL IS CAPPED AT TWELVE** (`notices.ts:82`) *and it is a window on purpose. A fifth
> source competes with four others for those twelve slots; decide the ordering on purpose rather than
> discovering it.*

---

- [ ] **R-NOTICE-WHO · A NOTICE REACHES THE PERSON IT HAPPENED TO AND NAMES WHO DID IT**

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
returns three statements and only two write `'failure'` — `returnJob.ts:55` and `disputeJob.ts:52`;
`tickJob.ts:92` writes `'completion'`.* **An earlier draft asked for three and there is no third; a
builder looking for it would have stopped.**

**DONE WHEN:** both job-failure events — a hand-back and a dispute — reach the right member with the
right verb and the right actor · **driven by performing both and reading the bell as each party**, not
by inspecting the table.

> ⛔ **TRAP — `standing_events` IS APPEND-ONLY BY RULE AND ITS ROWS ARE THE TRUST SCORE.**
> *`db/migrations/0022_standing.sql:14-19` and `:41`: no `update`, no `delete`, key
> `(handle_id, job, kind)` — one failure **and** one completion per member per job is a real history,
> because a member can fail a job and later retake and complete it.* **`handle_id` is whose standing
> moves. Anything that changes whose row it is changes what the score counts, and `npm run standing`
> asserts the count only ever goes up.** *The reader of a notice and the owner of a standing row are
> not obviously the same question — that is the seam, and it is yours.*
>
> ⚑ **TRAP — DO NOT BACKFILL TO MAKE A SOURCE RICHER.** *`notices.ts:29-31`: the 1,086 seeded likes
> keep their `null` `at` and produce nothing, because a generated like has no moment and inventing one
> is the invented notice the law exists to refuse.* **The same holds for anything else this row is
> tempted to fill in.**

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

- [ ] **R-BOTH-SIDES · NOBODY CAN READ THE OTHER PARTY'S POSITION BEFORE SAYING THEIR OWN**

**THE END:** *no route, page or endpoint hands a member the other party's proposed ending on a job they
are not party to — or before they have said their own — and the gates that depend on that data still
prove what they were written to prove.*

⛔ **DRIVEN:** *`src/app/api/settled/route.ts:19-35` takes a job label off the query string, reads no
session, checks no party, and returns, at `:28-30`,* `select said_by, outcome, back_gbp from
resolutions where job = $1` — **both sides, outcome and figure.**
⚑ **AND "SIGNED IN" IS THREE LINES, NOT ONE — CHECK ALL THREE BEFORE BELIEVING IT.** *`middleware.ts:93`'s
matcher only decides what the middleware SEES. The session requirement is `:79-80` — `isPublic` passes,
then a missing cookie redirects — and `/api/settled` is **absent from the closed set at
`src/lib/public.ts:30-62`**, so it is behind a session.* **Driven true. It does not have to be a
PARTY, and that is the whole leak.**

⛔ **AND THE ROUTE'S OWN COMMENT IS WRONG ABOUT ITS OWN PRODUCT.** *`:10-12` says the rows are "the ones
`/brick/[code]` already draws to whoever can open that page." **Driven false:** `endings.ts:31`
restricts the read to `said_by = case when j.issuer = m.id then 'issuer-side' else 'holder-side' end`
— your own side and no other.* **A comment asserting a property the code does not have is how this one
survived a round.**

**DONE WHEN:** a signed-in member who is not a party to a job gets nothing from it · a party gets no
more than the surface would give them · **driven by calling it as a third account.**

> ⛔ **TRAP — THE ROUTE EXISTS SO A GATE CAN ASK THE PRODUCT INSTEAD OF THE DATABASE**, and that was a
> deliberate ruling (`:3-8`). *Its own note at `:25-27`:* **"a gate that can see only the rows cannot
> tell 'they disagreed' from 'the agreement did not write'."** **Whatever closes this must leave that
> distinction provable.** *Breaking the gate to close the leak trades one silent failure for another.*
> ⛔ **AND THE GATE HAS A NAME — THERE IS EXACTLY ONE CALLER AND YOU CANNOT FIND IT BY READING THE
> ROUTE.** *`grep -rn "api/settled" src/ scripts/` returns two lines, both in **`scripts/refund.mjs`**
> — `:45` inside `settledRows` and `:50` inside `whatWasSaid` — and `npm run refund` is **in the walk
> chain** (`package.json:14`), so breaking it stops the chain.*
> ⚑ **`whatWasSaid` (`:48-52`) IS THE HALF THAT READS BOTH SIDES, AND IT READS THEM FROM ONE PAGE'S
> CONTEXT.** *A party-scoped route gives that one context one side.* **That is the seam, and it is
> yours: the gate's proof must survive, and how it gets both halves is the builder's to decide.**

---

- [ ] **R-INBOX-TRUTH · NO CONTROL PROMISES A TELLING THAT DOES NOT HAPPEN**

**THE END:** *each of the ten controls enumerated below either tells the person it names, or stops
saying it will.* ⛔ **Both are honest closes. A sentence on one of those ten that is false is not.**
⚑ **THE SET IS THE TABLE, NOT A UNIVERSAL.** *Driven: **29 of 48 `ActBtn` in `src/` carry no `act=`**,
and the ten are the ones whose `records=`/`done=`/`ask=` names a **second person who learns something**.
Five more act-less controls also name one and are deliberately OUT* — `society/[id]:291`,
`workroom:319`, `workroom:369`, `trust:424`, `InboxView.tsx:378` — *because
`/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md:480` and `:484` already own them as a `calls`
table and a human queue, each a round of its own.* **Closing those is not this row and does not block it.**

**DRIVEN — TEN LIVE `<ActBtn>` CONTROLS, SIX FILES, NONE WITH AN `act=`:**

| file:line | what it promises |
|---|---|
| `src/app/society/[id]/page.tsx:387` | *"the admin trail, and the applicant is told"* · *"the applicant is told why"* · *"They are told, and may apply again."* |
| `src/app/workroom/page.tsx:318, :320` | *"the call, and they are told"* — Accept and Decline |
| `src/app/workroom/page.tsx:340, :342` | *"their inbox, once"* · *"the request, and they are told"* |
| `src/app/brick/[code]/page.tsx:788` | *"this job's record, and the issuer's inbox"* |
| `src/components/Verticals.tsx:192` | *"the introducer's inbox"* |
| `src/components/Frozen.tsx:73` | its own words, `:78` and `:77` — *records: "this job's record, and {their first name}'s inbox"* · *done: "Asked — it is on the job's record"*. ⛔ **The "writes a row into the issuer's inbox" sentence is a SOURCE COMMENT at `src/lib/frozen.ts:38-39` — it is not the control's copy, so do not grep the surface for it** |
| `src/app/block/[id]/page.tsx:206` | *"This asks to be told when one opens."* (`ask=` at `:210`), `records="this project's watch list"` (`:212`), `done="Written"` (`:211`) |

**And four more promises outside `ActBtn`:** `src/lib/acts.ts:97` and `:118` both declare *"each job's
record, and the issuer's inbox"*; `src/components/Composer.tsx:32` says *"In the issuer's inbox with
one decision on it"* and `:103` says *"In the issuer's inbox with one **terminal** decision on it"*.

**THIS ROW DOES NOT DEPEND ON `R-TALK`.** *Each control can close by wiring, by removing the promise, or
by saying plainly what does happen.* ⛔ **BUT TWO OF THEM CANNOT CLOSE BY WIRING AND YOU SHOULD NOT
TRY:** *`Verticals.tsx:192` and the introducer, and `trust:424` and Trust & Safety, are
`/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md:484` — **"there is no Trust & Safety inbox and
no introducer; the act would write a row into a room nobody opens, which is worse than declaring."***

**DONE WHEN:** each of the ten either performs what it says or no longer says it · **asserted against a
count the page carries AFTER A RELOAD**, never against the pill the press left behind.

> ⛔ **TRAP — `society/[id]:387` CANNOT BE PRESSED BY AN ACCOUNT MADE THROUGH THE DOOR, SO "DRIVE IT"
> IS NOT AVAILABLE FOR THESE TWO. DRIVEN, AND AN EARLIER DRAFT HAD THE MECHANISM WRONG.**
> *The gate is **not** the room's `route` — `:118` is a Chip's label and decides nothing. The pair
> renders under `isAdmin && apps.length > 0` at **`:374`**, where `apps` (`:68`) is the `APPLICATIONS`
> **fixture** (`src/lib/seed.ts:363-376`, generated from `mulberry(0x4a91)`) and `isAdmin` (`:65-67`)
> comes from the `MEMBERSHIPS` fixture, which hands `ME` the `reorg` admin role at `seed.ts:358-361`.*
> ⛔ **A BRAND-NEW ACCOUNT IS IN NEITHER FIXTURE, SO THE CONTROLS NEVER RENDER FOR THEM.** *Drive these
> two as `ME` on a society with a `waiting` application, and say in the close which handle you drove as.*
> ⚑ **AND THERE IS NO APPLICATIONS TABLE ANYWHERE IN `db/migrations/`** — driven 2026-09-24: the only
> hit for "application" across all 26 files is `0021_societies.sql:30`, a `route` column's default.
> **Admitting somebody is a permission model, not a second `sayToRoom`**, and
> `/Users/kirillpovarenkin/pantara-live/FOUND-NOT-FIXED.md:481` already says so. **If this row wires it,
> it is a round of its own. If it does not, the surface must stop promising it.**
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
file-backed PGlite folder, `.data/pantara-corrupt-1790115075` is the corpse of a second connection to
it, and `lib/db/pg.ts:146-149` says what that cost. **An empty result is a hypothesis, never a
finding**, and a count taken by corrupting the builder's database would be worse than no count. *What
replaced it is stronger and is static and complete: **every insert into `room_members` and `rooms` in
the entire tree was enumerated, and none is reachable from the product.** A count says what is true
today; the enumeration says why it cannot become true tomorrow.*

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
column, re-driven against all 26 migrations today; writing that derivation is a schema decision with
its own consequences for the Market and the Workroom, and folding it in here would make `R-TALK`
unfinishable in one sitting.*

⛔ **AND IT DOES NOT TOUCH THE SOCIETY APPLICATION MODEL.** *Named in `R-INBOX-TRUTH` as the trap it is.
A room that admits and refuses people is a permission model, an admin trail and a `Consent` question —
it is a round, and it is not this one.*

⛔ **AND IT DOES NOT DEPEND ON `M-LOCK`.** *An earlier draft said `R-TALK` was upstream of it. Driven
false: `M-LOCK` is a BLOCKED queue row in the DESK's repository —
`/Users/kirillpovarenkin/pantara-promptdesk/QUEUE.md:151` — asking whether issuing invitations stays a
£320 purchase. **It is a citation a builder in this tree cannot open and an answer only he can give**,
and it touches nothing here. `db/migrations/0025_tier.sql:22` and `scripts/house.mjs:8` carry the same
id for the same reason, and both are about the tier, not the inbox.*

**WHAT THIS ROUND IS MEASURED BY, IN ONE LINE:** ⛔ **`npm run room` back inside `npm run walk`,
running against accounts made through the front door.** *It has been out of the chain since round 25
with its reason on its own first line (`scripts/room.mjs:1-23`); `package.json:14` runs
`room.join.mjs` and `talk.mjs` and not it. A gate that rejoins the chain is the only green this desk
trusts.* ⚑ **That line measures `R-TALK` alone.** *`R-TELL`, `R-NOTICE-WHO` and `R-CONVERGE` are
measured by reading the bell as each of two real accounts; `R-BOTH-SIDES` by `npm run refund` staying
green while a third account gets nothing; `R-INBOX-TRUTH` by pressing the ten and reloading.*
