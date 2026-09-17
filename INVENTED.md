# §INVENTED

*Things nobody asked for by name, built because somebody would reach for them and
not find them. Each one says what it does and why the surface is better with it.*

---

## 1 · The rail you choose · `src/lib/rail.ts`, `Nav`, `Switcher`

**His words, and the one he named:** *"you should be able to customise what tabs
are displayed on the left, when you click on the rest, you can pin them to the
left hand side or remove."*

Every place in the switcher carries a pin. Pinning puts it in the rail at once —
the rail springs it into position — and pinning again removes it. The default is
the five places most people use daily; it is stored in the browser and reaches no
server, because which tabs somebody keeps is a preference, not a record.

**Why the surface is better:** seventeen places do not fit in a rail, and which
five matter is different for a solicitor, a node operator and somebody running
four ventures. The rail was a guess for everyone. Now it is a guess only until
you change it.

---

## 2 · One search for the whole product · `src/lib/find.ts`, `Switcher`

⌘K opened a list of seventeen places. Somebody reaching for ⌘K is usually after
a **person** or a **job**, not a tab — and finding either was two navigations and
a scroll.

It now finds places, people, rooms and ventures in one box. And a job code typed
straight in resolves to that job: `PR-0412` and return opens `/brick/PR-0412`,
with no index shipped for codes at all, because **a code is the address**.

**Why the surface is better:** the fastest path to a job used to be the Market,
a filter and a scroll. It is now eight keystrokes from anywhere.

---

## 3 · The four positions, itemised · `linesFor()` in `src/lib/money.ts`

Money showed four figures — owed, owing, held, settled — and nothing behind them.
Each is now a page listing the jobs that make it up with the reason each one sits
there.

**Why the surface is better:** a figure with nothing behind it is a claim. These
are the four numbers somebody will argue about, so they are the four that must be
auditable in one click.

---

## 4 · The lens as a page, not a chip · `src/lib/market.ts`, `/market/[lens]`

A filter chip cannot say what it holds or why it is worth a look. A page can. The
Market's nine lenses are pages with a question, a fact and a live count, including
the one he named — **marked down**, a job cut after nobody took it — and the ones
like it found in the record: nobody has looked, came back, paid without cash.

**Why the surface is better:** somebody arrives at a market with a question, not
a filter. The doors are now phrased as the questions.

---

## 5 · The view that counts itself · `Views` in `src/components/react.tsx`

A post's view count ticks up when the post is genuinely on your screen — 60% of it,
once per session, never again however often you scroll past.

**Why the surface is better:** every other number in this product is bound to a
real event. A view count that was a stored integer nobody could account for would
have been the only invented figure on the platform.

---

## 6 · The drain · `Deplete` in `src/components/draw.tsx`

A deadline bar warms as it empties — held, then amber under a quarter left, then
the dispute red once the date has passed — and inside its final tenth it breathes.

**Why the surface is better:** it is the only thing on a card that moves at rest,
so it is the only thing that pulls the eye, and it pulls it at exactly the moment
somebody should look.

---

## 7 · The hero reads the market · `SLOT` in `src/components/Canvas.tsx`

The twelve colour blocks on the front face are not decoration and they are not
arranged. The twelve slots are fixed and ordered by area; the twelve fields are
assigned to them by real open volume. So the largest block on the page is the
busiest field on the record today, and the composition changes when the market
does.

**Why the surface is better:** a landing page that puts the product's own palette
on the screen is one thing; one where the palette is a reading of the product is
another. A stranger who learns nothing else has already seen that Protocol
Engineering is bigger than Design today, and it is true.

**Reverse in one commit:** sort `fields` by id before it reaches `Canvas`.

---

## 8 · The door is navigable without an account · `Canvas`, the rail tiles

Every block in the hero and every tile in the field rail is a link into that
field's market. A stranger can enter Pantara at Security & Audit rather than at
the top, with no account and no form.

**Why the surface is better:** the landing page's job is to get somebody into the
product, and the shortest path into a marketplace is the part of it they already
care about. Asking them to sign up first so they can then find it is a toll, not
an onboarding.

**Reverse in one commit:** swap the `Link` for a `span` in both places.

---

## 9 · A wall of work has a silhouette · `shapeOf` in `src/components/BrickWall.tsx`

A card's WIDTH comes from its money and its HEIGHT from its time. Forty thousand
and over spans two columns; under a week left spans three row units instead of
two. So scanning a wall tells you the shape of the market before you read a
single title: the tall narrow things are about to expire, the wide ones are worth
the most, and the ruled lines at the foot are the small change.

**Why the surface is better:** he said three times that the bricks are "the same
shapes with different colours". They were, because the silhouette carried no
information. Now it carries the two facts a person scanning a marketplace
actually wants.

**Reverse in one commit:** return `{ c: 1, r: 2 }` from `shapeOf` for every card.

---

## 10 · Take a job from the wall · `bw-take`

A job you are eligible for grows a Take control on hover, inside the card, so
claiming does not require opening the job first. It respects the overdue block —
when you are barred from taking work the control is absent everywhere, not
disabled, because a control you cannot use is a question you have to answer twice.

**Why the surface is better:** the most common act on a marketplace was three
clicks away behind a page load. Now it is one, and the rule that stops it is
stated on the same screen.

**Reverse in one commit:** drop the `take` prop from `BrickWall`.

---

## 11 · The lead carries its own comparables · `BrickLead`

A newspaper's lead story is the only item on the page with a picture; that is how
the reader knows it is the lead. Ours has no picture, so the lead carries
something no other tile does: the last three real settlements of its own type,
with their codes. `CAP.SAFE has settled at £618k · £209k · £621k`.

**Why the surface is better:** the extra space a lead takes has to be earned, and
filling it with larger type would only be louder. Filling it with evidence makes
the biggest object on the wall the most informative one.

**Reverse in one commit:** delete the `comps` block from `BrickLead`.

---

## 12 · Nine lenses, nine objects · `src/components/lenses.tsx`

The Market's nine lenses asked nine different questions and drew one grid nine
times. Each now presents its set the way that lens is about:

- **Closing soon** is a deadline grid — day columns, hairline rules, coloured
  slots, and Overdue collected in its own red column that says "none past its
  date" when it is empty. Taken from Rise Calendar (refero screen 220cb346).
- **Nobody has looked** draws the attention itself: a bar per job against the
  market's median opens, with the median as a black tick, sorted most-ignored
  first. Five opens against a median of 205 is a picture, not a number.
- **Paid without cash** and **In your rooms** are banded groups, because the
  grouping is the answer to the question. Each row in the barter bands carries
  what share of it is not cash.
- **Came back** is a ledger with a header rule: row, what it was, who held it,
  what happened, price.
- **Matched to you** is a ranked list carrying its reasons in the row rather
  than under it, with a score bar per rank and the top match tinted.

**Why the surface is better:** `npm run walk` rule 11 found this before anybody
had to argue about it, and it is the difference between a filter and a view. A
deadline set on a time axis tells you something a card wall cannot.

**Reverse in one commit:** return `<BrickWall bricks={rows} />` from every branch
in `src/app/market/[lens]/page.tsx`.

---

## 13 · The rail's numbers do something · `Nav`

The rail's tiles are numbered 01–05 because Raw Materials numbers its sections,
and a number drawn on a thing invites a key. ⌘1 to ⌘5 jump to the numbered
places, ⌘0 goes Home, and each tile's tooltip names its own shortcut. ⌘K still
opens the door to all seventeen.

**Why the surface is better:** a seventeen-place product asks somebody to aim at
a 56px target several dozen times a day. The numbering was going to be drawn
anyway; making it functional costs one keydown handler and turns the whole rail
into a keyboard.

**Reverse in one commit:** delete the digit branch from the keydown effect in
`Nav`.

---

## 14 · Three doorways, not one · `Doorway` shape

Thirteen surfaces were opening with the same composition — mark centred, headline
centred, three figures centred, a row of tinted tiles — so the Market, My Work and
Trust looked identical while being for completely different things. Rule 11 does
not catch it, because what is BELOW the door differs; a person arriving does not
see below the door first.

The door now has a shape, chosen by what the surface is for:

- **ask** — you arrive with a question. Centred, the question large, the ways as
  tiles. Market, Societies, Life, Network, Clerk, Onboarding.
- **state** — you arrive to see where you stand, so the NUMBER is the headline
  and the question is the small line above it. On My Work the news is "17
  overdue", not "Which one bites first". The other figures sit rule-separated
  beneath. My Work, Money, the Workroom.
- **doctrine** — you arrive to be told something. A saturated full-bleed strip
  carries the name and the live figures, the statement is set left and
  monumental, the standfirst sits in a narrow measure beside it, and the ways
  are hairline rows with an arrow rather than tinted cards. Trust, Premium,
  Consensus, the Race.

**Why the surface is better:** a consistent door is not the same as a good one.
Fourteen places sharing one first screen is the complaint he has made three
times, at the one place in the product where a person always looks.

**Reverse in one commit:** delete the `shape` prop from the seven pages that
pass it.

---

## 15 · The Consensus shows a price · `Spread`, `spread()` in `src/lib/consensus.ts`

`/consensus` was titled "What everything actually costs" and its entire content
was four links. Somebody arriving at it reaches for prices and found a menu.

It now plots every settlement in the platform: 913 outlined circles, one per
settled job, each in its field's hue, on a log axis because this market settles
at £400 and at £1.03m and a linear axis would hide eleven of the twelve fields.
The filled marker is the median, the band behind it is the middle half of the
field, and a field under three settlements is left blank rather than given a
number nobody can stand behind.

Reference, image opened: Operate (style a0f473eb) — "a dense abstract data
landscape made from scattered outlined circles, a flowing band, and a trail of
light markers, all floating inside a faint ruled grid with an almost hand-plotted
quality", with bracketed end-caps on its axis. Taken: the dotted rules running
full height, the outlined circles as the data, the soft band for density, the
filled marker for the one value that matters, the end-caps. Not taken: its green.

**Why the surface is better:** you can now read the whole market in one look —
Capital settles around £441k, Security & Audit at £71.3k, Introductions at £3.1k
— which is the product's central claim made visible on the page that claims it.

**Reverse in one commit:** delete the section from `src/app/consensus/page.tsx`.

---

## 16 · The credit ring is also the breakdown · `CreditMeter`

The balance sits bottom-left on every screen as a ring with the number inside it.
The ring is not one arc — it is two, laid end to end: the Analyst's iris and the
Clerk's steel, each sized by what it actually spent. So the thing that tells you
how much is left also tells you where it went, without being opened.

Hovering opens the rest: the two spenders with their own bars, and what a top-up
is called. It turns amber and reads "low" under 15%, and nothing about it behaves
like an alert before that, because a number somebody passes forty times a day
must not shout.

**Why the surface is better:** §X2 pooled two meters into one, and the obvious
cost of pooling is that you stop being able to see which half you used. The ring
gives that back for free.

**Reverse in one commit:** render a single arc from `c.pct` in `CreditMeter`.

---

## 17 · A progression has to be monotone · `progressFor`

The first render of the new switcher showed stage 02 · CHECKED locked and stage
03 · HOLDING reached — which cannot happen. You do not hold forty jobs without
having passed the check; the seed just never set the flag.

Rather than patch the seed, the rule is enforced where it belongs: reaching a
later stage back-fills every stage before it, and the back-filled ones say so —
"two minutes, not done yet — implied by what you have since done".

**Why the surface is better:** a progression that can show a gap is not a
progression, it is a list with padlocks on it. And the back-fill is not a
cosmetic fix: it is true. Holding work IS proof the check happened.

**Reverse in one commit:** delete the back-fill loop at the end of `progressFor`.

---

## 18 · A flow is a path through the product, not a diagram · `FlowCanvas`

Every block in Pantara Flows wears the colour of the part of the platform it
reaches into. A "Post a job" block is the Market's blue, "Draft a reply" is the
Inbox's violet, "Read your figures" is the SEO jade, "Hold for you" is Trust's
flare. The connectors light in the colour of the block they leave.

So a run is legible before it runs: you can see which places it will touch, and
watching it execute is watching a coloured path travel across the product rather
than a token crossing an abstract graph.

**Why the surface is better:** every node-based builder in the world looks the
same because its nodes are generic. Ours cannot be generic — each block IS a
function of a specific surface — so the colour is free information that nothing
else on a canvas gives you.

**Reverse in one commit:** use `SURFACE_HUE.flows` for every node in
`FlowCanvas` instead of `SURFACE_HUE[b.surface]`.

---

## 19 · A House place you have not bought is shown, not hidden · `HouseGate`

W1 says SEO & GEO "does not appear at all otherwise", and the switcher's whole
argument is the opposite: a progression you cannot see is a wall. Both are
satisfied by withholding the DATA rather than the description — the route
answers with a locked page that says exactly what the place does, and
`?preview=1` shows the surface fully with a standing bar reading "You are looking
at House without being on it. Nothing here will run."

**Raised, and taken:** a member on Standard sees the shape of what they would
buy and none of its numbers. Pantara Life already worked this way, so House
follows the rule the product already had rather than inventing a second one.

**Reverse in one commit:** return `notFound()` from both House routes when
`isHouse()` is false.

---

## 20 · An inbox is organised by person, not by service · `src/lib/outside.ts`

§Z2 said the outside messages arrive "as a third choice beside People and
Societies", and then: *think about navigation and how this can be done properly*.

**Raised, and taken:** the service a message arrived on is an ATTRIBUTE OF THE
MESSAGE, not a folder to put it in. So if somebody who emails you is on Pantara,
their email lands in their existing thread marked Gmail — you do not keep two
conversations with one person because they used two apps. The third tab holds
only the people who are NOT on Pantara, which is exactly the list §Z3 asks for
read from the other end, and the four services are a FILTER inside it.

**Why the surface is better:** a folder per service is what every product does
and it is why nobody reads three of the four. And it makes the brief's second
line true rather than decorative: "4 of the people who wrote to you this week are
already on Pantara. Their messages are in their own threads rather than here."

**Reverse in one commit:** drop the `handle` filter from `Outside`'s `outsiders`.

---

## 21 · The brief is the page · `Outside`

§Z8 asks how four external services, a message list, a daily brief, a suggestion
engine and a credit meter live in one place without becoming a control panel.

Nobody needs a fifth inbox. What they need is the READING — four lines saying
what happened — and then the two or three messages actually worth an action. So
the brief is the top of the page with the every-morning switch and its price
beside it, the four services are one plain strip under it, and the list is last.

Every suggestion names its SOURCE before its suggestion — "Read from the Indian
company register, not from the message" — which is the same rule the Analyst's
own working uses: a claim with no row behind it is not shown.

**Reverse in one commit:** move `<section>` order in `Outside`.

---

## 22 · A control that does nothing cannot be shipped · walk rule 13, `Btn`, `Chip`

Three agents walking every route found dead controls by the dozen — My Work's
three actions, the room composer's Send, the two buttons that take the money. The
cause was one line in two components: `Btn` and `Chip` fall back to rendering a
`<button>` when given neither an href nor an onClick, so a decorative control was
the DEFAULT and looked identical to a live one.

Two changes, and between them the class is closed:

- **Walk rule 13** reads React's own props off every button on all 52 routes and
  fails any that has a label, no handler, no submit and no ARIA state. It found
  180.
- **`Chip` with nothing to do renders a `<span>`**, because "Proven", "Person",
  "Paris", "PROTO.SOL.CORE" and "Japan" are facts, not actions — they were taking
  keyboard focus and being offered to screen readers as buttons.
- **`Btn` with nothing to do throws in development**, so it never reaches a page
  at all. It immediately 500'd seven routes that were shipping dead buttons.

**And it exposed a gate gap:** walk reported clean while six routes returned 500,
because `goto()` resolves on an error page and Next's overlay does not always
reach the console. Rule 0 now fails any non-200.

**Reverse in one commit:** delete rule 13 and rule 0 from `scripts/walk.mjs` and
restore the `<button>` fallbacks in `prim.tsx`.

---

## Round seven · the block model

Every one of these is bound to a condition and reversible. Each names the
reference it was built from and what removing it costs.

**The tie on a brick card.** A stub on the card's left rule at the top when
something comes before, at the bottom when something waits behind, and neither
for a solo brick. Taken from Relume's sitemap editor (refero screen
`145ca264`, image opened), whose orthogonal elbows enter the top and leave the
bottom of each node — rotated onto the rule because Pantara's cards are read
down a column. *Bound to:* §AD6, a job saying what it belongs to without being
opened. *Reverse by:* deleting `BlockTie` from `brick.tsx`; the block tag and
the waiting line still say it in words.

**A waiting job cannot be taken, and the market names what it waits on.** The
market's Shape filter asks a question the field and state filters cannot: inside
a project, stands alone, nothing in the way, pays something up front. *Bound
to:* §AD2 and §AD6. *Reverse by:* removing the `k` parameter from
`/market/page.tsx`; readiness is still computed and still shown on the card.

**The block limit is the thing a plan sells.** One, six, uncapped — in the
single CAP table in `escalation.ts`, refused at the point of action with the
block using the slot named. A brick stays free to post at every tier. *Bound
to:* §AD4. *Reverse by:* setting every tier's `blocks` to `Infinity`.

**The three cuts.** `/make` presents one objective cut three ways — one brick,
a block in sequence, a block run wide — with the real cost of each stated. The
decision a person is making is how the work is CUT, not how many jobs it
becomes. Built from Zapier's "Create a new action" (refero `37c85124`, image
opened). *Bound to:* §AE1 and §AE3. *Reverse by:* returning only the `parallel`
shape from `shapes()` in `making.ts`.

**A row whose type has settled under three times carries no price at all.** Not
a low-confidence price, not a range: nothing, with the total excluding it and
the count of unpriced rows stated. *Bound to:* the Analyst's own working trail,
which states this rule and once broke it two elements later. *Reverse by:*
dropping the `thin` branch in `making.ts` — and then the total lies.

**The acceptance declaration is a refusal as much as a preference.** Held in the
browser, seeded from what the member has actually delivered, with a live count
of what it catches. *Bound to:* §AE4. *Reverse by:* deleting `accept.ts`;
matching falls back to `match.ts`, which reads the record rather than a stated
want.

**Chain, the fourth board.** Projects carried, and how many of them landed,
drawn as a rung ladder. It sits beside standing and never inside it: standing
counts confirmed deliveries and stays the one number nobody can inflate.
*Bound to:* §AG4. *Reverse by:* removing `"chain"` from `BoardId`; the count is
still on every record.

**Rule 14 in `npm run walk`: every animation names its source.** A source scan
rather than a browser one, because an unattributed mechanism is a fault in the
file whether or not a route renders it today — which is exactly how five
looping avatar frames survived five rounds. *Bound to:* `BRIEF-8.md` rule 1.
*Reverse by:* deleting the rule-14 block from `walk.mjs`, and then nothing
stops them coming back.

**`raised` · three things in this codebase were called a block.** A project, a
Flows primitive, and the list of members who have blocked each other. Two were
renamed — a flow is built from STEPS, and the pair list is `BLOCKED_PAIRS`.
Nobody decided this; the sweep forced it, because a word that means three
things means none of them.

---

## Round eight · the motion pass

**`motion.theme.ts`, and the argument for every number in it.** Five named
transitions, a stagger scale and a travel scale, mounted once and emitted as CSS
custom properties so a stylesheet hover and a JavaScript spring share one
compiled spring. Travel is halved against the starter because these surfaces are
dense; ambient is slowed because the only perpetual motion here sits on screens
people read for minutes; `lively` is the one token allowed to overshoot, for the
two events that are good news. *Bound to:* `BRIEF-8.md` rule 2. *Reverse by:*
returning `defineTheme()` with no config — Motion's gallery feel.

**The change made inside an installed Motion UI section.** `stagger-reveal`
hides its whole container until `document.fonts.ready` resolves. A hero nobody
can read for the length of a font load is the fault this landing page was
rebuilt over twice, so the installed copy never hides anything: the split runs
on top of readable markup and a failure leaves the served paragraph standing.
*Bound to:* standing rule 1. *Reverse by:* restoring the two `visibility` lines
from the section source — and then the hero is blank on a slow font.

**`AnimateNumber` does not take every figure.** It formats through
`Intl.NumberFormat`, which renders compact numbers as `62M`. This product
renders them as `£62.4m`, in `fmt.ts`, on every surface. Intl cannot produce it,
so compact figures keep Pantara's own formatter and everything else is the real
component. *Bound to:* rule 2, take the movement and never the identity.
*Reverse by:* dropping the `compact` branch in `SpringNum` — and then every
figure in the product changes shape.

**The map is capped at 180 edges and says so.** Your own lines are never
dropped; the rest rank by weight; the count of what is not drawn is stated.
*Bound to:* §M10 — 743 spring-animated lines at the default depth.
*Reverse by:* raising `MAX_LINKS` in `network.ts`, and then measure it again.

**`raised` · rule 15 exists because reading did not hold.** Five rounds of
sweeping jargon by eye, five times undone by the next caption. The word list is
not the point and will never be complete — it keeps the mechanical half swept so
a person can spend their attention on the question it cannot ask.

---

## Round nine · Pantara Flows

**A run is written before it runs, and Stop cannot unwrite it.** Pressing Run
appends the row first — `#25 · now · started by you · 0 of 6 · 0c` — and every
step writes into that row as it fires, so the record and the animation are the
same object. Stop then writes an *outcome* onto a row that already exists
(`stopped by you at step 3 of 6 · 13 credits spent`) instead of erasing the only
copy. Measured before: one press of Stop destroyed every trace line, the spend
and the lit path, and 85 runs were readable nowhere in the product while the
tab's own copy promised that removing a hold "is logged". *Bound to:* the run
reducer being an append to `mine` rather than a single `step` integer, and the
live row being derived from `step` rather than a second copy kept in sync with
it. *Reverse by:* returning `onClick` to `setStep(running ? -1 : 0)` — and then
nothing a run produces survives the button next to it.

**Width is money and colour is place.** In the run ledger each segment's width
is what that step cost and its colour is the surface it reached into, so one
look says that a single step is 70% of what a flow costs you (india: `read-seo`
is 12 of 17, measured at 592px of an 840px ribbon) and *which parts of your
business an automation touched*. Every other product in the reference set draws
spend in one colour because it has only one kind of spend; this one has twelve
fields with a settled hue each. *Bound to:* `src/lib/palette.ts` keeping one hue
per surface, and every step declaring the surface it reaches into
(`STEPS[].surface`). *Reverse by:* giving `.rl-seg` a fixed width — and then the
row is a progress bar, which is what every competitor already has.

**In a preview, a read is real and a do is not, and the doors follow that line.**
The banner says a run reads your real record and posts nothing. So the figures it
read, the answer it got and the people it found are live links out of the row;
the jobs it would have posted are not, and the row says *not carried out* rather
than leaving a dead string or sending someone to look for four postings that were
never made. *Bound to:* `RunSegment.role` — `when`/`read` open, `do` does not.
*Reverse by:* dropping the `dead` test in `Step` — and then a preview links into
work the product did not do.

**Confirm green is not "it worked".** A flow reaching its last step is neither a
delivery nor an agreement, so the ledger writes `ran to the end` in ordinary ink.
Amber — which already means *done, waiting on the other party's tick* — carries
the hold, because that is exactly what a hold is. *Bound to:* SYSTEM-9 §②.
*Reverse by:* pointing `[data-outcome="finished"]` at `--color-verified-deep`,
and then green means two different things in one product.

**`PRICE.flowRun` is deleted rather than wired.** It said a flow run costs 5
credits, was referenced by nothing, and contradicted the surface by 3.4× — the
one file whose comment says a price is "stated once" held a price no surface
read. A run costs the sum of its steps, every step states its own cost, and there
is no per-run overhead to hide. *Bound to:* every step in `STEPS` carrying a
`cost`. *Reverse by:* re-adding the constant and adding it into `flowCost()` —
and then the bar's figure stops being the sum of what the row shows.
