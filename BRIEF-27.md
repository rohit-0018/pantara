# BRIEF-27 — WHAT A REAL MEMBER HITS IN WEEK ONE

> **LIFT:** *He ruled that beta moves real money, to a thousand strangers, through a link anyone can
> forward. Every row here is what that ruling MEANS — and he never had to say any of them, because
> they follow from it.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, IN THIS TREE — four counts, all zero:**

| the question | the answer today |
|---|---|
| Can a member who forgets their password get back in? | ⛔ **0 matches** for reset or forgot anywhere in the door, the acts, the credentials or the API |
| Can anybody be paid? | ⛔ **0 matches** for payout, withdraw or destination across every act and the whole database layer |
| Is there a terms, legal or privacy surface? | ⛔ **0 of 37** routes |
| When a buyer rejects the work, what returns their money? | ⛔ `disputeJob` runs **one statement** — a state change — and `refund` is a settlement kind **no act writes** |

> ⚑ **NONE OF THESE IS A FEATURE REQUEST. Each is the other half of something he already ruled.**
> *Money held until you approve implies a path for when you do not. A credential implies losing it.
> Money held implies money leaving. A thousand strangers on a public link implies a door with a lock
> on it.*

---

## THE ROWS

- [x] **K1 · A MEMBER WHO FORGETS THEIR PASSWORD GETS BACK IN**

> ✅ **CLOSED — `npm run reset` is 10 assertions, driven to fail three ways, and it is in `npm run walk`.**
> *`/forgot`, `/api/forgot`, `/api/reset`, `lib/db/reset.ts`, `lib/db/limit.ts` and
> `0016_reset.sql`.*
>
> ⛔ **THE ROW SAID "THIS IS RE-AIMING WHAT IS THERE, NOT BUILDING IT", AND THAT FRAMING IS EXACTLY
> HOW THE HOLE WOULD HAVE BEEN MISSED.** *`verifyEmail` read **every** live code for the member.
> Mint a reset code into the same table and it proves an address nobody proved; mint a verify code
> and it sets a password.* **Two kinds of secret in one column with no discriminator is the shape of
> an authentication bypass** — so `0016_reset.sql` adds `email_codes.purpose`, both writers name it,
> and `verifyEmail` gained one clause. ⚑ *Driven with a second account left **unverified**, which is
> the one state where a live `verify` code exists.*
>
> ⛑ **THE ROW'S FIVE DONE-WHENs, EACH AS A STATE CHANGE RATHER THAN A SENTENCE THE PRODUCT PRINTS:**
> a known address and an unknown one return byte-identical answers · a wrong code is refused and the
> refusal covers all three ways a code can be no good without naming which · **a browser signed in
> BEFORE the reset can no longer read the record afterwards** · the old password stops working and
> the new one starts · the 6th ask for one address is refused, and the refusal still says nothing
> about whether an account exists.
>
> ⛔ **DRIVEN TO FAIL THREE TIMES, ON THE PRODUCT AND NOT ON THE GATE:** *remove `purpose = 'reset'`
> and the verify code resets the password · remove the `delete from sessions` and the held browser
> still reads the record · remove the limiter and eight asks for one address all pass.* **All three
> fired, and all three were restored.**
>
> ⛑ **AND THE GATE CAUGHT ITSELF TWICE.** *`npm run acts` named `reset.ts` and `limit.ts` as write
> paths outside the one seam on the commit that wrote them — and it was right to; the answer is the
> declared exemption with its reason, not a suppression.* **And the drive's first `purpose` step was
> the instrument describing itself: it read `.data/last-code.json` after an earlier step had already
> asked for a reset, so the "join code" it tried WAS the reset code.** *`ROUND-19` §③ in miniature.*
>
> ⚑ **SOURCES: `notes/reset-sources.md`** — three refero layers, two screen images opened, and the
> one structural decision I would have got wrong: **the form does not go away when the answer
> arrives** (Wealthsimple `79c3c43d`), so a mistyped address can be SEEN rather than reported. *One
> movement, `motion://examples/react/exit-animation` (S), on the answer panel only.*

**THE END:** *losing a password is an inconvenience, not the permanent loss of an account with money
inside it.*

⚑ **THE MACHINERY ALREADY EXISTS AND IS AIMED AT ONE PURPOSE ONLY.** Joining mints a code, stores it
hashed with a lifetime, in one transaction — and there are already acts to send a new code and to
verify one. **This is re-aiming what is there, not building it.**

**DONE WHEN:** a member asks for a reset by email address · a single-use code with a short life
arrives · a wrong or expired code is refused **without revealing whether the address exists** · the
new password invalidates **every existing session for that member** · ⛔ **the endpoint is rate
limited, because a reset path is the cheapest account-takeover surface on a product holding money** ·
**driven: forget, reset, sign in, and confirm the old session is dead.**

- [x] **K2 · A BUYER WHO REJECTS THE WORK GETS THEIR MONEY BACK**

> ✅ **CLOSED — `npm run refund` is 8 assertions over a job built from nothing, driven to fail twice,
> and it is in `npm run walk`.** *`0017_settlements.sql`, `lib/money/resolve.ts`,
> `server/acts/sayHowItEnds.ts`, `lib/db/settled.ts`, `lib/db/endings.ts`, `components/HowItEnds.tsx`.*
>
> ⛔ **THE AUTHORITY IS A PARAMETER AND IT IS EMPTY, AS HE RULED.** *`AUTHORITIES` has one member —
> both parties agreeing — and it appoints nobody: the money moves because the two people whose money
> it is have said the same thing about it.* **`UNDECIDED` is the hole as a VALUE rather than a
> comment, and `/brick/[code]` prints it: what cannot happen, what would make it happen, and that it
> waits on the founder.** *`decided_by` is `not null` with no platform value — not a default of
> `'pantara'`, which would be the product quietly appointing itself.*
>
> ⛑ **AND THE ROW WAS RIGHT THAT A DISPUTE WAS A STATE CHANGE AND NOTHING ELSE — IT WAS WORSE THAN
> THAT. NOTHING IN THE PRODUCT COULD RAISE ONE.** *`disputeJob` has existed since round 23 — one
> statement, guarded, tested — and no surface pressed it: the issuer's panel offered "Tick that it is
> done" and "Re-scope it outward" and no way to say no.* **A tick with no refusal beside it is a form
> with one button.**
> ⛑ **AND THE DISAGREEMENT SECTION WAS GATED ON A FIXTURE ROW.** *`DISPUTES.find(...)` is the
> generated record, so a job two real members disputed through the product reached `disputed` and
> rendered **no disagreement section at all** — no way to end what they had just started.*
>
> ⚑ **DRIVEN TO FAIL TWICE, ON THE PRODUCT:** *stop `agreed()` comparing and two DIFFERENT answers
> settle the job · make the split push one leg and it writes one adjusted row instead of two.* **Both
> fired; both restored.**
>
> ⛔ **AND THE DRIVE WAS WRONG FOUR TIMES BEFORE THE PRODUCT WAS WRONG ONCE**, which is the round's
> own lesson repeating: it asserted on `/Settled|Paid/i` in the page text — **and the job page has
> always carried a timeline row labelled "Paid"** — it clicked a `decides` act without its confirm,
> it filled an `input` where `ActBtn` renders a `textarea`, and it slept 500ms into an `AnimatePresence`
> instead of waiting for the control. *`ROUND-19` §③, four times in one afternoon.*
>
> ⛑ **TWO HONESTY FAULTS THE 1440 RENDER CAUGHT AND NO GATE WOULD HAVE:** the panel said *"£705k is
> held on this job"* eight inches under the page's own **Held £0** and *"Nothing is held — escrow is
> round 26"*; and it printed **"pantara decides nothing"**, the product's own name lower-cased, on the
> panel about who decides its money.

**THE END:** *the refusal path moves money, and it is built with the release rather than after it.*

⛔ **Today a dispute is a state change and nothing else.** The settlement record already declares a
`refund` kind — **no act writes one.** With real money that is a buyer whose funds sit still, with no
mechanism to return them and no authority named to decide.

**DONE WHEN:** a dispute can resolve to the issuer, to the holder, or **split**, each as its own row
carrying **its cause** · the money moves accordingly · **a partial resolution writes two rows, not
one adjusted figure** · every transition is in the same state machine as the release · **driven both
ways, and driven to fail on a resolution nobody is authorised to make.**

> ⛔ **ONE THING IS HIS AND IS NOT GUESSED: WHO DECIDES A DISPUTE.** The money design's governing
> sentence is that *Pantara is never the release authority, for any kind, ever.* **A disputed hold
> therefore needs a named decider, and the desk will not invent one.** *Build the mechanism with the
> authority as a parameter; leave the parameter empty and say so on screen.*

- [x] **K3 · MONEY CAN LEAVE — A MEMBER HAS SOMEWHERE TO BE PAID**

> ✅ **CLOSED — `npm run paid` is 9 assertions, driven to fail twice, and it is in `npm run walk`.**
> *`0018_payouts.sql`, `lib/money/payout.ts`, `lib/db/paid.ts`, two acts, `components/WhereYouArePaid.tsx`.*
>
> ⛔ **THE PARTNER IS A NAMED ENVIRONMENT VARIABLE AND IT IS NOT SET — `PANTARA_PAYOUT_URL` and
> `PANTARA_PAYOUT_KEY`, HIS TO PLACE.** *The row itself says why this is not a library choice: "a
> marketplace that only takes card payments and one that pays money out to third parties are different
> regulated products."* **So the whole outbound mechanism exists and the product says at every point a
> member would otherwise be misled.**
>
> ⛔ **"PROVED, NOT TYPED" IS A COLUMN, NOT A VALIDATOR.** *No checksum turns a typed account number
> into a proved one — a valid IBAN for somebody else's account is valid.* **`proved_at` is nullable,
> an unproved destination can never receive, and only a partner can set it.** ⚑ **And the platform
> stores FOUR CHARACTERS of the reference and nothing else** — the rest belongs to the partner that
> proved it, which is a regulatory position as much as a design one, and the drive asserts the full
> string is nowhere on the page.
>
> ⛑ **THE ROW'S FOURTH LINE IS THE ONE THAT ARRIVES IN TIME TO BE USEFUL, AND THE FIRST DRAFT GOT IT
> EXACTLY WRONG.** *"A member with no destination is **TOLD** before they take paid work" — I appended
> it to `takeRefusals`, which is the list that **DISABLES** the control.* **With no payments partner
> connected that stops every member taking every paid job: the product not working rather than the
> product being honest.** *It is a warning above the act now, and the drive asserts both halves — that
> they are told, and that being told does not block them.*
>
> ⛑ **AND `/money` SHOWED A MEMBER WHO HAD JUST DELIVERED A JOB THAT THEY WERE OWED £0** — `positionOf`
> reads `BRICKS`, built at module load, and the surface whose whole subject is what a member is owed
> had never called `hydrateJobs()`. *Step ⑤, on the page it matters most on, found by the drive
> needing a real figure to ask for.*
>
> ⚑ *Driven to fail twice: make a refused payout return without writing its row, and the silent
> failure the row forbids appears · remove the warning and a member finds out after finishing the
> work. Both fired; both restored.*

**THE END:** *the outbound half of the escrow exists, so "released to the other side" has a side to
be released to.*

⛔ **Every money row on the list describes money ARRIVING and being HELD.** There is no payout
instrument on a member, no destination, no payout act, no minimum, no schedule, and no failed-payout
state.

**DONE WHEN:** a member can hold one or more payout destinations, proved rather than typed · a
release names the destination it went to · a failed payout is **its own state with its own row**,
never a silent retry · a member with no destination is told **before** they take paid work, not after
they finish it.

> ⚑ **AND IT CHANGES WHAT HE MUST GO AND ORGANISE.** *A marketplace that only takes card payments and
> one that pays money out to third parties are different regulated products, with different partners
> and different onboarding.* **This row is why the integrations list must reach him this week.**

- [x] **K4 · THE PRODUCT SAYS WHAT IT IS AND WHAT IT PROMISES**

> ✅ **CLOSED — `npm run promises` is 8 assertions, driven to fail, and it is in `npm run walk`.**
> *`/promises` (two documents on one route), `/help`, `lib/promises.ts`, a footer in the `Shell`.*
>
> ⛔ **EVERY SECTION IS ONE OF TWO KINDS AND SAYS WHICH.** *A `stated` section describes something the
> product ALREADY DOES, from the code that does it, with a door to the surface where it can be seen —
> four of them. An `awaiting` section is a hole with a name on it — three.* **A page where half the
> sections are real and half are placeholders, all in the same type, is worse than one with no
> sections at all**, so an unwritten section is a `Refusal` and is marked in the contents rail too.
>
> ⛔ **§ AUDIT — HIS LIABILITY SENTENCE IS NOT IN THIS TREE AND NOT IN THE DESK'S FILES.** *`grep` for
> `on behalf`, `principal` and `liability` across `FOUNDER-REQUIREMENTS.md` and `MARKET-KNOWLEDGE.md`
> returns nothing that is his sentence.* **`CLAUDE.md`: "the founder's words are the input and a guess
> is a forgery."** *So the SECTION exists, it is marked unwritten, and it names exactly whose words
> are missing — and `npm run promises` asserts in the opposite direction from the row: it fails if a
> builder has written law.* ⚑ **Driven: turning that one section into invented legalese fires two
> findings.**
>
> ⛑ **AND `/help` DOES NOT INVENT A SUPPORT DESK.** *There is no ticket table, no inbox for it to land
> in and nobody staffing one — `lib/db/mail.ts` cannot send an email.* **A form that swallows a
> message into a table nobody reads is worse than no form, and this product has learned that twice
> already** (`ROUND-15`'s dismissal control that stored nothing; round 11's "`Book a call` writes a
> row nobody can open"). *It answers the four things a stuck member is usually asking, each with a
> door, and names an address that is an environment variable he sets.*
>
> ⚑ *The footer is in the `Shell`, not in twenty-one pages — `Rail.tsx` paid for that lesson in round
> 15. Sources: `notes/promises-sources.md`, Refero `52c2dd8e` (Shopify) with the image opened; the
> third column of Twitch `07a5ea39` refused, because a document switcher is a menu for a list of two.*

**THE END:** *terms, privacy and a way to reach a human exist as surfaces, and the liability position
he stated in his own words appears somewhere a member can read it.*

**DONE WHEN:** terms and privacy are routes, reachable from the door and the footer · **a member who
is stuck on money has a door out of the money surface** — today the one screen where money can be
visibly wrong offers no way to reach anybody · **his own liability sentence about agents acting for
their principals is on a surface rather than in a conversation.**

> ⛔ **WHAT THIS ROW DOES NOT DO: it does not write the legal text.** *It builds the surfaces and
> marks them plainly as awaiting his lawyer's words. A placeholder that says so is honest; invented
> terms are not.*

- [x] **K5 · THE PUBLIC DOOR HAS A LOCK ON IT**

> ✅ **CLOSED — `npm run lock` is 7 assertions, driven to fail, and it is link 44 of `npm run walk`.**
> *`0019_invites.sql`, `lib/db/invites.ts`, two acts, `/invites`, `/api/invite`, and caps on all four
> doors.*
>
> ⛔ **ALL FOUR DOORS REFUSE AT THEIR OWN CAP, DRIVEN:** *join at the 4th of 3 · sign-in at the 11th of
> 10 · reset at the 6th of 5 · and code-send is capped per member.* **Each cap carries the argument for
> its number in `lib/db/limit.ts`** — *join is the one that matters on a forwardable link: a thousand
> beta members is a thousand joins in total, not a thousand from one machine in an hour.*
> ⚑ **AND EVERY REFUSAL SAYS WHAT HAPPENED AND WHAT TO DO WITHOUT SAYING WHETHER THERE IS AN ACCOUNT**
> — the sign-in door's cap sentence is asserted for both halves.
>
> ⛔ **THE TOKEN IS REAL: CAPPED PER TOKEN, SPENT IN THE SAME TRANSACTION AS THE MEMBER, AND REVOKED
> RATHER THAN DELETED.** *`used = used + 1 where used < cap` is the guard — not the read above it,
> because two joins on one token can race.* **`/invites` is `sum(used)` of `sum(cap)`, which is what
> makes "the 1000" a number the product knows.**
> ⚑ **WHETHER THE DOOR IS LOCKED AT ALL IS `PANTARA_INVITE_ONLY`, AND IT IS OFF** — the fourth named
> environment variable this round and the fourth for the same reason: *locking the front door of a
> product that has not launched, on a builder's own initiative, is a decision about his launch.*
> **Tokens are counted either way, because a counter that only starts when a flag flips knows nothing
> about the accounts made before it.**
>
> ⛑ **§ AUDIT — THE ROSTER HALF IS NOT DRIVEN END TO END, AND THE REASON IS STRUCTURAL.** *`isHouse`
> reads a tier that lives in the generated record, so **no account a gate can make is ever the
> house**.* **What IS driven is the guard — a member who is not the house is shown the gate and gets a
> refusal from `/api/invite`** — which is the half that can go wrong silently. *The roster's own
> arithmetic is held by `npm run acts` and the types.*

**THE END:** *a forwardable link cannot be turned into unlimited accounts.*

⛔ **The join and sign-in endpoints are public with no cap, no token and no invite check.** The only
thing currently limiting account creation is that mail is not configured — **which stops being true
the moment he sets the two mail variables.**

**DONE WHEN:** join, sign-in, reset and code-send are each rate limited, per address and per source ·
**the invite link is a real token that can be revoked and counted**, so *"the 1000"* is a number the
product knows rather than a hope · a refusal says what happened and what to do · **driven to fail by
exceeding each limit.**

---

## § AUDIT

⛔ **`npm run walk` RULE 11 IS RED AND IT IS ROUND 26's K4 THAT MADE IT SO.** *Four routes share one
design — `/call/call-15`, `/clerk`, `/verify`, `/workroom` — because `K4` changed `/clerk` from
`isOperator(ME)` to `isOperator(you)`, and the gate account is not an operator, so it now renders
`HouseGate` instead of the document.* **The finding is real and the change that surfaced it was
right.** ⛔ **AND I REPORTED THAT ROUND'S WALK AS GREEN WHEN IT WAS NOT: the exit code I read was
`tail`'s, through a pipe.** *`FOUND-NOT-FIXED.md` carries the diagnosis and what a fix would take —
a sourced design pass on one of the four, which is not any of this brief's five rows.*

---

## HOW THIS ROUND IS JUDGED

- **Every row is DRIVEN. Every gate is driven to FAIL once before its pass is believed.**
- ⛔ **THE SOURCES RULE BINDS ANY ROW THAT DRAWS.** Anything drawn names its **refero** source with
  the image opened; anything that moves names its **motion.dev / Motion+** example, its condition and
  its minimum amplitude **on the product's own served ground — warm paper `#fbf9f7`.**
- **Commit by pathspec. Never `git add -A`.** ⛔ **Nothing is deployed, pushed or published — he deploys.**
- ⛔ **NO SECRET IS EVER COMMITTED.** Where a row needs a provider, the code reads a named environment
  variable and the ledger says which. **He places the values.**
- **A row that cannot be finished is marked `§ AUDIT` with what blocks it, and the round continues.**
