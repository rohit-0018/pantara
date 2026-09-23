# ROUND TWENTY-FIVE — THE LEDGER. **A REAL PERSON GETS A REAL ACCOUNT THAT IS REALLY THEIRS.**

**Closed 2026-09-24. 6 of 6 rows, seven commits.** *`BRIEF-25.md` carries every row's close; this
file carries what the round FOUND.*

> **HIS WORDS, AND THEY WERE THE SPECIFICATION:** *"Email and password and the email gets a one time
> code for verification of the email."* · *"No, everyone must have their own accounts, seeing it
> through someone else's lens is not useful."*
> **Before this round: anyone with the URL could sign in as anyone, Pantara's own house account
> included; every page showed one seeded character's life to everybody; and a deploy would have
> served the invented world with no database and said nothing.**

---

## ⛔ ① THE ROUND'S LESSON, AND IT IS THE FOURTH IN A ROW ABOUT INSTRUMENTS

**Twenty-two: a gate prints more than it asserts. Twenty-three: a gate that swallows an error has
been off. Twenty-four: drive the row's own premise. Twenty-five is the one that cost the most:**

> # ⛔ **A GATE THAT SIGNS IN AS A CHARACTER IS ASSERTING FACTS ABOUT SCENERY, AND IT WILL KEEP PASSING LONG AFTER THE PRODUCT HAS MOVED.**

*Every gate in the suite clicked a seeded member out of a list at the door. `J4` deletes that list,
so `signIn` JOINS a fresh account and proves its address — **and the row's DONE-WHEN does not mention
the harness at all.*** **It was most of the work and it made the gates stronger:**

| gate | what it asserted | what it asserts now |
|---|---|---|
| `life` | a seeded job, and its **invented** issuer had to tick | **two accounts it made**, one posts a brick and the other takes it — a job's whole life with nothing seeded in it |
| `studio` | took a job every run and never gave it back — *"none of 18 projects offers a take to a stranger"* | takes it and **hands it back**, so it is idempotent, and drives a fifth act doing it |
| `mentions` | named `marguerite` and signed in as her | names an account it made, **by typing**, and keeps the seeded one on the picker — one of each |
| `room` | two seeded members in a seeded thread | ⛔ **OUT OF THE WALK, with its reason in its own header** — no member who can sign in is in any room |

⚑ **AND THE INSTRUMENT FOUND THREE PRODUCT FAULTS NOTHING ELSE WOULD HAVE**: a member who joined and
was then named in a post could not see it on their own record · a member who joined cannot be found
in the composer's people search · a member who joined is in no room at all. **The first is fixed; the
other two are `E2`'s and `S12`'s own deferred derivations and are in `FOUND-NOT-FIXED.md` with what
each would take.**

---

## ⛔ ② WHAT THE ROUND BUILT

| | |
|---|---|
| **`J1`** | the database is where a production install looks, and **`npm run ships` starts the BUILT product and reads a row that exists only in the database**. The silent fallback is dead: `lib/db/reached.ts` is one ledger and `FellBack` renders on every surface — **and nothing when nothing fell back** |
| **`J2`** | no credential in the product could belong to a real firm. **The pool is still exactly four long**, because `pick` scales by length |
| **`J3`** | an email, a password, and a code that proves the address. **The credential is its own TABLE and that is the ruling: the absence of a row IS the boundary between real and invented** |
| **`J4`** | the list at the door is gone. **One sentence for both halves of a refusal**, and the work is done either way |
| **`J5`** | signing out deletes the ROW, and **a copy of the token is dead** |
| **`J6`** | the rail is the viewer, My Work and Money read the session, and **`npm run me` is a ratchet at 52** |

**Three migrations · four new gates · `npm run walk` from thirty-six links to THIRTY-EIGHT.**

---

## ⛔ ③ FIVE FAULTS THAT ONLY A DRIVE COULD HAVE FOUND, AND WHERE EACH ONE HID

1. ⛔ **`viewer()` THREW WITH NO DATABASE**, so every private route answered with a stack trace and
   the door never rendered. **A missing database is a visitor, not a five hundred.**
2. ⛔ **`reachable()` IN `db/reached.ts` PULLED `node:fs` INTO A CLIENT CHUNK** — `FellBack` imports
   that file and `Shell` imports `FellBack`. **Turbopack failed the production build outright.**
   *`npm run dev` had been green on it for twenty minutes, which is the whole argument for `ships`.*
3. ⛔ **THE DOOR'S FIRST VERSION WAS A SERVER ACTION AND THE COOKIE NEVER REACHED THE BROWSER.**
   *`POST /enter` 200, and the very next line of the log is `GET /welcome` — the middleware turning a
   cookieless request round.* **Found by reading a log, not by a gate.**
4. ⛔ **A COPY OF THE TOKEN STILL WORKED AFTER LOGGING OUT.** *The middleware checks the cookie and
   not the row, deliberately, and its own comment says so — harmless until something deleted a row.*
5. ⛔ **THE RAIL'S LOG OUT BECAME A SUBMIT BUTTON ON EVERY PAGE**, so a gate reaching for "the submit
   button" got the way OUT while it was trying to come in.

⚑ **AND TWO MORE FOUND BY THE GATES' OWN FAILURE MODES:** *clearing a cookie in a layout answers
**500** — Next allows a cookie write only from an action or a route handler — and checking every path
redirected `/welcome` to itself, **`ERR_TOO_MANY_REDIRECTS`**.*

---

## ⛔ ④ WHAT A CONTRACT COSTS WHEN THE VIEWER CHANGES

**Six `SCREENS.md` rows were written against the protagonist's data and now describe what a member
with no history sees** — `/`, `/make`, `/block/[id]`, `/venture/[id]`, `/work`, `/money/held` — and
each says so in its own row. *`/enter`'s row was rewritten entirely.*

⛔ **AND ONE OF THEM WAS NOT A STALE CONTRACT BUT A STALE CLAIM ON THE PAGE.** *Round 22's `Generated`
panel says "This is Ines's work, not yours — the figures below belong to the member this record was
written around". **True while `/work` read `ME`; false the moment it read the session.*** **It is gone
from the surfaces that moved and kept on the ones that have not.**

---

## ⛔ ⑤ WHAT THE NEXT ROUND INHERITS

| | |
|---|---|
| **`npm run me` at 52** | *the whole problem is 377 references across 59 files and is several rounds.* **The ceiling may only fall, and the gate prints every file.** |
| **no mail provider** | `PANTARA_MAIL_URL` and `PANTARA_MAIL_KEY`. ⛔ **In the mode that ships, nothing is sent and the act refuses by name**; outside it the code goes to the log and to `.data/last-code.json`, which is what lets a machine drive a journey whose middle step is an inbox. **His to put in place.** |
| ⛔ **THE HOST'S INSTALL IS UNPROVEN AND THIS SAYS SO** | *`ships` proves the dependency, the lock file, the client/server boundary and a production-mode read.* **It cannot prove that the host installs what the lock file says, because this session does not deploy** — `CLAUDE.md` §⑦. **His to confirm on the first deploy.** |
| **`npm run room` is out of the walk** | no member who can sign in is in any room, and the derivation that would fix it needs `jobs` to have a project. `FOUND-NOT-FIXED.md`. |
| **the people search cannot find a member who joined** | `E2` put them in `MEMBER_BY_HANDLE` and not in `MEMBERS`, deliberately; the picker reads the population. **Two populations, two readers, and the second reader is missing.** |
| **`S3`, and it is still HIS** | the Workroom ruling. Nothing has been deleted, moved or built while it waits. |
