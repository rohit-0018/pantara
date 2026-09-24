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

- [ ] **K1 · A MEMBER WHO FORGETS THEIR PASSWORD GETS BACK IN**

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

- [ ] **K2 · A BUYER WHO REJECTS THE WORK GETS THEIR MONEY BACK**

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

- [ ] **K3 · MONEY CAN LEAVE — A MEMBER HAS SOMEWHERE TO BE PAID**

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

- [ ] **K4 · THE PRODUCT SAYS WHAT IT IS AND WHAT IT PROMISES**

**THE END:** *terms, privacy and a way to reach a human exist as surfaces, and the liability position
he stated in his own words appears somewhere a member can read it.*

**DONE WHEN:** terms and privacy are routes, reachable from the door and the footer · **a member who
is stuck on money has a door out of the money surface** — today the one screen where money can be
visibly wrong offers no way to reach anybody · **his own liability sentence about agents acting for
their principals is on a surface rather than in a conversation.**

> ⛔ **WHAT THIS ROW DOES NOT DO: it does not write the legal text.** *It builds the surfaces and
> marks them plainly as awaiting his lawyer's words. A placeholder that says so is honest; invented
> terms are not.*

- [ ] **K5 · THE PUBLIC DOOR HAS A LOCK ON IT**

**THE END:** *a forwardable link cannot be turned into unlimited accounts.*

⛔ **The join and sign-in endpoints are public with no cap, no token and no invite check.** The only
thing currently limiting account creation is that mail is not configured — **which stops being true
the moment he sets the two mail variables.**

**DONE WHEN:** join, sign-in, reset and code-send are each rate limited, per address and per source ·
**the invite link is a real token that can be revoked and counted**, so *"the 1000"* is a number the
product knows rather than a hope · a refusal says what happened and what to do · **driven to fail by
exceeding each limit.**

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
