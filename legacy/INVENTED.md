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

---

## Round nine · SEO & GEO

**The dead track is the finding.** Every bar in this product had been drawn as a
fill toward a maximum nobody stated, so the empty part of the track meant
nothing. Here the empty part IS the object: the wall draws each market at its
true share and leaves the shortfall as a void with the missed volume written
across it, and the voids are the reason to read the page at all — 284px minimum,
787px on India, the whole column at 390. *Bound to:* the median being drawn as a
tick on the same axis, so the void has an edge to be a void against. *Reverse
by:* dropping the `.seo-void` layer and the tick — and then the tab is eight
bars that say a bigger number is better.

**A tab that prices an act has to offer the act.** The panel said "a full read of
every market is 12 credits… you have 189 left" and no control on the page could
spend one; the only thing that runs a read is a flow step. It is a real control
now, and it declares what it is: it does not re-read the markets — nothing on a
preview can — so it says where it WRITES instead of printing a confirmation for
something that did not happen. *Bound to:* `PRICE.seoScan` being the same
constant the flow canvas quotes, now asserted at load across the cycle boundary.
*Reverse by:* returning it to an anchor into `/flows` — and then the price is a
number beside a door.

---

## Round nine · The Front Door

**The door counts itself, and it refuses to guess.** Every figure on the front
door is read from the live record — open jobs, committed value, settled value,
members — and where a figure would be a claim rather than a count the door prints
the refusal instead of the number. *Bound to:* the seed being the same object the
Market reads. *Reverse by:* hard-coding any one of them — and then the first
screen a stranger sees is the one screen in the product that is not the record.

**Twelve hues at once, on the door and nowhere else until the Board.** The front
door is the one place that paints the whole palette, because its job is to say
*this is a market with twelve fields in it* before a word is read. `walk` rule 12
checks exactly that, on the door alone. *Bound to:* rule 12. *Reverse by:*
reducing the door to the brand — and then the product's signature is invisible
until the third click.

---

## Round nine · Home, the index

**The index is a reading, not a menu.** It answers "what has changed since you
last looked" with figures from the record rather than listing places you could
go. *Bound to:* every tile carrying a live count. *Reverse by:* replacing the
counts with names — and then it is the rail, twice.

**`SURFACE_HUE.home` exists.** The index belonged to no field, so it fell through
to the brand and the rail's active tile put white on Persimmon at 3.31:1. The
index belongs to no field — that is the point of it — so the brand IS its colour,
and `inkOn` decides what may be written on it rather than a reflex. *Bound to:*
`inkOn` in `palette.ts`. *Reverse by:* deleting the key — and then the fall-through
returns and takes the contrast with it.

---

## Round nine · The Market

**A verb, on the surface that enforces the rule.** `.bw-take` was not hidden, it
was NOT IN THE DOM: one member's three overdue jobs switched the market's only
verb off on 70 listings across ten routes, and nothing said so. It renders at
rest on every listing, and where the rule blocks it, it renders as its own
refusal naming the job that blocks it. *Bound to:* `canTakeWork(ME)`. *Reverse
by:* returning the control to a hover-only child — and then the market has no
verb again and does not say why.

**A figure is the count of what is under it.** Two headlines contradicted what
they drew (`soon` printed 11 over 18, `fields` printed 70 over ten cards) and the
door printed one fact twice. The correction lives in `lensCount` — already the
one place every count on the door goes through — rather than at the three call
sites, because a count that can be computed two ways will be. *Bound to:*
`lensCount` staying the single reduction. *Reverse by:* reading `rows().length`
at a call site — and then the rail and the head disagree again.

**And the room is the one thing that should vary.** All nine lens heads were the
same azure room, 258–328px, around nine different objects. There is no room: a
monumental figure over 1px rules, 19–86 (`7a8c99db`), the lens's own accent as a
3px rule. Four of the nine ARE states and take that state's colour; the five that
are questions take ink, because a question is neither a field nor a state.
*Bound to:* `LENSES[].accent` being declared for all nine. *Reverse by:*
returning `LayerHead` to a filled room — and then nine views read as nine pages.

---

## Round nine · My Record

**What the people who paid for it wrote.** 58 people had written 143 sentences
about this member's work and the record showed the number 58 — `Approval.note`
was computed, discarded and rendered nowhere. Every quotation now carries the job
it is about and who wrote it. *Bound to:* the seed carrying 300 acceptance notes
rather than 5. *Reverse by:* taking `.size` again — and then the wall is a
counter.

**A credential that does not contradict its own clause.** The one object this
product makes FOR PEOPLE OUTSIDE IT stated a disclosure rule and broke it four
lines later. The clause and the disclosure are read from one place. *Bound to:*
the disclosure list being derived from the clause rather than written beside it.
*Reverse by:* separating them — and then the product's only external artefact
argues with itself.

---

## Round nine · The Workshop

**Every headline figure in the product has an accessible value.** `draw.tsx` is
read by eighteen tabs and the ARIA snapshot of a band tile was "Ready now nothing
free to start" — the number absent. One attribute, `data-figure`, on every
figure. *Bound to:* `walk`'s own reading of `data-figure`. *Reverse by:* removing
it — and then eighteen tabs go silent to a screen reader at once.

**A card that states four figures states this card's four figures.** The cut
cards froze while the draft moved: the selected card asserted four numbers and
three of them were the previous selection's. *Bound to:* the card deriving from
the selected shape rather than holding a copy. *Reverse by:* caching the figures
— and then the Workshop lies in four places at once.

---

## Round nine · The Workroom

**Twelve diary rows that were unreachable by keyboard AND mouse.** 0 → 10 tab
stops, and every row is a door into the job or into the call's subject. *Bound
to:* each row carrying a real href. *Reverse by:* returning them to `<div>` — and
then the tab's only list is furniture.

**An overdue deadline does not read "now".** *Bound to:* `until()` returning a
signed day count. *Reverse by:* clamping it at zero — and then the one state that
needs saying is the one state that is not said.

---

## Round nine · Trust & Safety

**The causal chain this tab exists to teach happens in the record.** Seven
reports said "restricted" and none of their subjects was; the only restricted
member had no report. The seed now contains report → restriction → removal as one
chain, with dates that run forwards. *Bound to:* `SANCTIONED` being seeded from
the reports rather than beside them. *Reverse by:* seeding them independently —
and then the tab teaches a mechanism the record cannot show.

**A ladder's rungs count one thing.** Its four rungs counted three different
quantities and its bars were four hardcoded constants that rose smoothly while
the data went 1 · 22 · 1 · 1. *Bound to:* every rung reading the same predicate
over the same set. *Reverse by:* hardcoding a bar — and then the chart is a
drawing of a chart.

---

## Round nine · The Wire

**THE BOARD — a wire service has three registers and this tab had one.** The tape
says what printed, the copy says what people said, and the BOARD says where the
market is. There was no board: 9 982px of copy with a tape bolted on top, which
is why the headline asked a question its 42 posts could not answer. Twelve fields
× twelve months of settlements, Bloomberg Live (`ce1eb55d`), with margins that
make every figure carry its own denominator. ⛔ **The granularity was measured and
it changed the design twice:** 12 × 24 hours is 99% empty, 12 × 13 weeks — what
the research proposed — is 0.35 per cell and two thirds blank, 12 × 12 months is
2.1 per cell with 23 of 144 empty. *Bound to:* the settlement rate of the seed;
`board(n)` takes the window so the granularity moves with the data. *Reverse by:*
passing 13 weeks — and then it is a scatter of dots, not a matrix of figures.

**An empty cell is content.** It is the only place in the product that says where
the market is thin, which is the one thing both sides of it need to know. *Bound
to:* the cell drawing `--color-sunk` and a mark rather than nothing. *Reverse
by:* skipping empties — and then the board answers only the question you already
knew to ask.

**A selection lives in the address.** A cell, a row label and a column header are
links; the drill-down panel names what is in that cell. Both parameters are
checked against the board's own axes — the same fault as the unvalidated lens,
not repeated. *Bound to:* `board()` exposing its axes. *Reverse by:* moving the
selection into component state — and then a cell cannot be shared or reloaded.

**And an offer is a claim about the person making it.** Every offer on the Wire
said the identical sentence from thirty different people, several with no wall at
all. Offers are written from the author's record — their real accepted count in
the brick's own field, and how many different counterparties ticked it. The
fourth shape is the one that matters: somebody with nothing behind them can say
so and still bid. *Bound to:* `BRICKS` carrying `holder` and `state`. *Reverse
by:* returning it to a sentence pool — and then the loudest thing on the tab is
that it was generated.

---

## Round nine · My Work

**An act that cannot legally happen is ABSENT, not disabled.** A disabled button
still teaches a reader that the act exists here. The set is derived from the
state on both sides, and where a state has one move left the card says what it is
waiting on instead of offering three things it cannot do. *Bound to:*
`HELD_ACTS` and `ISSUER_ACTS` being keyed by `BrickState`, so a state added to
the model has to be given a set. *Reverse by:* passing the same three to every
card — and then fourteen closed jobs offer to be declared done.

**Only the five acts that really move a state move anything.** Chasing somebody
is not a state and extending a deadline is not a state; those eight write a row
and leave every figure alone. A product that flashed a change after every press
would be teaching the opposite of what it means. *Bound to:* `MOVES` naming the
five. *Reverse by:* moving the card on every act — and then the tab's feedback
means nothing.

**Urgency is weight, not colour.** Four of the six bands are TIME, and this
product does not spend colour on time any more than on up and down. The two bands
that really are states keep their state's hue, because there it is the same fact
the StateMark is stating. *Bound to:* SYSTEM-9 §②. *Reverse by:* giving the time
bands state inks — and then three uses of two state colours mean three different
things within 300px.

**And hands on the keys.** A work list is the one surface where somebody goes
down a column making decisions, and its first control was the twelfth tab stop.
The cursor is an OUTLINE ON THE ROW rather than a focus ring on a control,
because the row is the object and the controls inside it are not. *Bound to:*
every card carrying `data-job` and `data-href`. *Reverse by:* removing the
listener — and the page is exactly what it was, which is the point: nothing here
gates anything.

---

## Round nine · The Inbox

**THE PAIR — what is open between you and one named person.** Two obligations
with the same counterparty rendered 200px apart in different pastel grounds with
no relation drawn, and nothing in the product answered *"what is open between me
and this person?"* — the only question a both-parties-tick market is actually
about. A list of unread messages is not that; a ledger of loops, each with its
clock and its money, is. ⛔ **No new data:** `REQUESTS`, `THREADS` and `BRICKS`
filtered to two handles — and `approvals`, which has always stored the two ticks
SEPARATELY and which no surface had ever drawn, is what makes *who is waiting on
whom* exact rather than guessed. *Bound to:* `Brick.approvals` keeping the two
halves apart. *Reverse by:* deleting `/pair` — the Inbox is exactly what it was,
because it is reachable only from a name.

**The two ticks, drawn as two marks.** Filled or hollow, eighteen pixels, on
every job row of the pair. It is the entire mechanism of this product and no
surface had ever shown the asymmetry. *Bound to:* the same field. *Reverse by:*
collapsing them to one state chip — and then "both ticked" and "one of you
ticked" look the same.

**A refusal that leaves you on a dead page is half a refusal.** `/pair/<you>` is
an address somebody can type, so it refuses — a balance with yourself is always
nil — and then lists everybody you DO have an open loop with, biggest first.
⚑ The walk's sameness rule caught the first version of it sharing a skeleton with
three other routes, which is how the second half got built. *Bound to:*
`openPairs()`. *Reverse by:* returning it to a bare refusal — and rule 11 fails.

**And unread is one fact, so it is one colour.** The outline carried unread in the
SERVICE hue, so five stacked rows wore four different outline colours while the
dot carried the service hue whether read or not — two encodings of one fact, one
of them meaningless, and the row with the loudest label had no frame at all.
*Bound to:* ink meaning "not yet read" and nothing else on the tab. *Reverse by:*
returning the outline to `svc.hue` — and then the loudest row is the quietest
frame again.

---

## Round nine · shared, across every tab

**`--color-brand-ink`.** #ff4d2e is 3.31:1 as type on paper — it is a GROUND
colour and a MARK colour, and every place the product set it as type sat under
the floor, including the house account's own name wherever the institution
speaks. #a32c17 is the same Persimmon two steps down at 6.8:1. **The brand is
unchanged and still owns every ground it owned.** *Bound to:* the four rules in
the contrast commit. *Reverse by:* pointing the token back at `--color-brand` —
and then 3.31:1 returns on five surfaces at once.

**A `lit` step on the earned tiers.** The tier colours are chosen to read on
paper, so on the leaderboard's dark room the highest-earning member's name
measured 2.43:1 — **a tier somebody EARNED made their name less readable than no
tier at all**, on the one surface the tier exists for. `ink` fills the face,
`write` writes on paper, `lit` writes on the dark room. *Bound to:*
`earnedFace()` returning all three. *Reverse by:* using `ink` on a dark ground —
and the fault returns exactly where it was.

**`--r-2xs: 4px`.** There was no rung below `--r-xs`, so 75 raw `borderRadius`
numbers across about 40 files were each deciding for themselves what a small
corner is. *Bound to:* nothing — it is a token, and the walk cannot see a radius
under 24px. *Reverse by:* deleting it and writing 3 again.

**`scripts/vars.mjs`, a gate.** Eight custom properties were referenced by name
across the tree and defined NOWHERE — including one written in the same session,
which made a verified job card's seal rule render at zero width in no colour
while the commit said it was there. A `var()` with no fallback and no definition
resolves to `currentColor` for a colour and to nothing for a background: it fails
silently and looks almost right, which is why five of the eight survived every
sweep this product has. It runs first in `npm run walk`. *Bound to:* the
definitions living in `globals.css`. *Reverse by:* removing it from the walk
script — and the class becomes invisible again.

**Four meters, not two.** `/seo` prices a full read out of the credit pool and a
flow step spends from it, and neither could appear in the account of where the
credits went. The scan price is now asserted across the `credits.ts` ↔
`content.ts` cycle boundary and THROWS if the two places holding it drift.
*Bound to:* `Meter` having one member per place that can spend. *Reverse by:*
returning `Meter` to two — and the tab that takes the credits and the tab that
accounts for them disagree again.

**Heather, `#8a5589`.** `palette.ts` gave the ONBOARDING surface `#12b76a` —
`STATE_HUE.verified` exactly, name and all — and on this platform that colour
means one thing: both parties ticked the work. A surface cannot own it, least of
all the door you meet BEFORE you have delivered anything. The solid is chosen so
`inkOn` clears the floor rather than landing in the mid-tone trap where neither
ink nor white passes. *Bound to:* `inkOn`. *Reverse by:* returning it to confirm
green — and a promise about a thing that has not happened wears the colour of a
thing that has.

**And the record no longer contains things that have not happened.** 36 bricks
carried a lifecycle stamp in the FUTURE — up to 34 days ahead — because the chain
is a sum of forward offsets from a `postedAt` that can be three days old. It
surfaced on the Wire's breaking strip: "£38k settled on RS-0164", dated
thirty-four days from now, under a live dot. Each brick slides back by exactly
its overshoot rather than re-drawing anything, so the ORDER of the random draws
is untouched and no other figure in the product moves. *Bound to:* the slide
being applied to every stamp on the brick, including the escrow release. *Reverse
by:* dropping `slide` — and every surface that reads a date inherits it again.

## Round 9V · The Wire

### ⛔ THE MINUTE — the masthead clock, and its origin
**Visual / motion.** The Wire's masthead line was a server-rendered string on a
`force-dynamic` route, under a headline reading *"What just happened"* — true at
the instant of render and wrong from the next second on. It is now a clock: the
age of the newest post, a state word that reads **Live** or **Quiet**, and a
second hand that crosses the rule once per minute.

**The condition it is bound to:** that the Wire's subject is time. It is the only
tab in the product ordered by *when* rather than by field, member or value. If
the Wire ever becomes a ranked surface rather than a dated one, the clock is
decoration and comes out.

**⚑ And the decision inside the decision:** the clock's origin is `NOW` from
`lib/taxonomy.ts` — `Date.UTC(2026, 8, 12, 9, 0, 0)` — and **not** `Date.now()`.
The first version used the wall clock and the band immediately read *"Newest 6
days ago"* beside rows that said `4m` and a day mark that said **Today**. This
product's present is a fixed constant and sixty-three routes measure against it;
a live clock that disagrees with the fixture does not make the page honest, it
makes it argue with itself. The clock therefore CONTINUES the record's present
rather than contradicting it.

*Reverse by:* dating the seed against the wall clock, at which point `NOW`
becomes `Date.now()` in one file and `WireClock.tsx` needs no change at all —
which is the test that the origin is held in the right place.

### ⛔ THE STATE WORD — a masthead that can admit a quiet hour
**Functional.** The band says **Live** or **Quiet** in a word, and the threshold
is one hour against the newest post in the feed. Round three made exactly this
argument about the Breaking dot — *a strip that cannot admit a quiet day is a
strip nobody will believe on a loud one* — and then left the line above it
unable to admit one. On the current seed the Wire is **Quiet**: newest five
hours ago, two posts today. The masthead now says so.

*Reverse by:* deciding an hour is the wrong threshold. It is one constant,
`HOUR`, in `WireClock.tsx`, and nothing else reads it.

### ⛔ ONE FIGURE MECHANISM, CHOSEN BY THE TYPE OF THE VALUE
**Functional, and it is a SHARED fix.** `Tally` swapped a whole figure while
`SpringNum` rolled its digits, and both were called "a figure that changed" —
two grammars for one job, which is exactly what §F's coherence pass exists to
catch. `Tally` now routes a **number** to `SpringNum` and keeps the swap for a
**string**, because a value that is a word has no digits to roll and can only be
exchanged. Neither call site changed a line.

*Reverse by:* passing a number as a string — which is the escape hatch, and also
the way to tell the split is working.

### ⛔ `ScrambleText` ON THE BREAKING HEADLINE, AND NOWHERE ELSE
**Visual / motion.** A scramble is a teleprinter. This is the one object in
twenty-three tabs that is literally a wire service — a strip that replaces its
own lead every few seconds with whatever the record just did — so the mechanism
is the metaphor rather than decoration on a ledger.

**The condition it is bound to:** `active={rotated}`, false until the strip has
turned over once. `ScrambleText` runs on mount as well as on change, so left at
its default the Wire's lead headline would arrive as a field of nonsense — V-H1's
fault in letters instead of opacity.

*Reverse by:* deleting the component and restoring the plain `<span>`; the text
is the child either way.

## Round 9V · My Work

### ⛔ THE RUN-OUT — every deadline on one axis, with now as a rule
**Visual / motion.** The tab's headline asks *"Which one bites first"* and the
door answered with ONE card while twenty-seven jobs were open. The lane places
all of them by when they bite, in their fields' own hues, with **now** as a hard
rule down the middle.

**The condition it is bound to:** that a job has a deadline and that deadlines
are what this tab is about. If work ever becomes open-ended here, the lane has
no axis and comes out.

**⚑ The decision inside it:** the axis is **symmetric-log**, `sign · log1p(|days|)`.
Measured off the record, this member's deadlines run from 250 days overdue to
years out; on a linear axis the next fortnight — the only part anybody can act
on — collapses into four pixels and the object becomes a picture of the far
future. *Reverse by:* replacing `place()` with a linear map, one function.

### ⛔ HOLLOW MEANS TICKED, AND IT IS WHAT MAKES THE LANE AGREE WITH THE DOOR
**Functional.** The door counts **3 overdue**; sixteen marks sit behind the rule.
Both are true and they answer different questions — the door counts work still
running and late, the lane places every deadline — and 200px apart they read as
a contradiction. A job already ticked is drawn hollow: it is money owed, not
work late. **Measured: 27 marks, 16 behind now, exactly 3 of those still
running.** The test is the same `RUNNING` array the tab's own `atRisk` figure
uses, because two definitions of "still running" on one page is R3-2 again.

*Reverse by:* dropping `biting` from the job shape; the lane still draws.

### ⛔ COLLIDING MARKS STACK INTO THREE ROWS
**Visual.** At 390, twenty-seven deadlines across three hundred pixels put eleven
inside twelve pixels of each other — one smudge with ten unreachable links under
the top one. Marks closer than 2.2% of the lane take the next of three rows, so
every mark keeps its own 32px target **and the density becomes legible**: where
the lane is three deep, three things bite at once.

*Reverse by:* setting `ROWS = 1`.

### ⛔ `Money` NOW SPRINGS, AND IT IS THE PRODUCT'S BIGGEST F1 LEVER
**Functional, shared.** `Money` in `prim.tsx` renders almost every money figure
in Pantara and it rendered a string. `SpringNum` had 32 files; this one function
has more call sites than all of them together. The figure goes to `SpringNum`
and `money()`'s unit rides as its `suffix`, so **the product's money grammar —
a smaller, dimmer unit beside the figure — is preserved exactly** rather than
letting `compact` re-format several hundred figures in one commit. Decimals are
read off the string, never assumed, which is the fault the Doorway's own parser
had this round.

*Reverse by:* restoring the `Fig` call; the two are the same four values.

## Round 9V · The Inbox

### ⛔ THE CUT — the thread marks what the job is cut from
**Functional and visual.** The form under a thread said *"Criteria, deadline and
counterparty come from what you agreed above"* — and showed you nothing. Press
"Cut a job" now and the lines carrying a term stay lit while the rest of the
conversation steps back, each marked **cut from this line**, and the price
arrives filled from the last figure anybody agreed to.

**The condition it is bound to:** that a term is a sentence with a number in it.
A line carries a term when it names one — depth, criteria, deadline, price,
lines, days — **and** carries a quantity, in either order, in digits or in
words. ⚑ The first version required a digit immediately before the word and
found **one line in six**: "Depth 128 or depth 64" puts the number after the
word and "Four lines of criteria" spells it. Both are terms and both were
invisible. After the fix: **four of six.**

**⚑ And the price is the LAST figure, not the first.** A thread that moves
£11,200 → £18,400 settled at £18,400; a draft that lands on the opening number
quietly re-opens a price both sides had closed.

*Reverse by:* deleting `readTerms` — the form still works, with two empty inputs,
which is what it was.

### ⛔ ONE SELECTION THAT TRAVELS DOWN THE THREAD LIST
**Visual / motion.** The list is a column of twenty and the open thread was a
ground colour cross-fading out in one place and in at another — two events where
there is one. One `layoutId` element, re-parented to whichever row is open, so
the dark card slides to the thread you picked.

**The condition it is bound to:** the ground is a SIBLING behind the content, not
the content's own background — a `layoutId` element carrying text re-measures
the text on every move.

*Reverse by:* deleting the `motion.span` and restoring `background` on the row.

## Round 9V · My Record

### ⛔ THE LEDGER — the standing replayed from its own log
**Visual / motion.** The dial read **92** with "84–98 at 90%" and the sentence
"the wide arc is the credible interval", while the append-only log those two
numbers are computed from sat on disk undrawn. `standingSeries()` folds the same
accumulator `standingOf` already runs and emits the posterior at every prefix.

**Measured:** the first accepted delivery reads **60, interval 25–90**. The
thirty-third reads **92, 84–98**. The figure moved thirty-two points; **the
interval closed by fifty-one**, and the second number is the one that says
whether to trust the first.

**The condition it is bound to:** that `STANDING_LOG` is append-only and the
posterior is a pure fold over it. If standing ever gains an input that is not an
accepted or refused delivery, the replay is a lie and the chart comes out.

**⚑ The axis is EVIDENCE, not time** — one step is one delivery. Two jobs a year
apart are adjacent because what the posterior knows changed twice, not because
fifty-two weeks passed; spacing them by date would draw a flat line through a
quiet year and call it evidence. *Reverse by:* using `at` for x.

### ⛔ THE ONE HANDED BACK IS A MARK
**Functional.** Thirty-three events, one failure. On a record whose entire claim
is that it is honest, that is the point a reader is hunting for, and it is drawn
— a ring, not a dot, in the disputed tone — with a caption that leads on the
event rather than on the count. ⚑ The first caption read *"After 24 accepted
deliveries … this is the one that was handed back"*, which is true and
confusing: `delivered` does not increase on a failure, so the sentence opened on
a count the event did not change.

### ⛔ ONE PARSER FOR A FIGURE THAT ARRIVES AS A STRING
**Functional, shared.** Half this product's figures cross the server boundary
already formatted — "£387k", "14mo", "43". `Doorway` grew a parser for it while
the Market's door was built and `KeyLine` needed the same one an hour later;
two copies of a number parser is how £6.71m became £6.7m the first time. It is
`FigText` in `draw.tsx` now, and `Doorway` aliases it.

**⚑ And the refusal path carries the type, which the first version dropped.**
"14mo" takes the non-numeric branch — the unit is two letters — and rendered at
the inherited size beside nine figures at 19px. A fallback that changes how a
value LOOKS is not a fallback, it is a second design.

## Round 9V · Money

### ⛔ THE NET, BUILT — a waterfall under the headline figure
**Visual.** The door read **−£1.22m** with the caption *"net · settled plus
owed, minus owing"* — **the arithmetic spelled out in words beside a figure that
did not show it.** A difference is the one kind of figure a single digit cannot
explain. A zero rule, the terms stepping from it in the state hues they already
own on this tab, and the landing as its own bar.

**The condition it is bound to:** that the net is a sum of exactly three signed
terms. Add a fourth and the chart must gain a bar in the same commit, or it is
drawing an arithmetic the page does not believe.

*Reverse by:* passing `terms={[]}`, which draws the empty state and says so.

### ⛔ THE VALUE IS SIGNED AND THE COMPONENT DOES NOT DECIDE ITS DIRECTION
**Functional.** The first version took a magnitude plus a `sign`, and the door
passed `Math.max(0, p.settled)` — borrowed from the "paid in what" bar, where
clamping IS right — which drew **£0 settled** on a position whose settled term
is **−£530k**, because settling is netted both ways. **A waterfall whose first
bar silently drops half a million is worse than no waterfall.** One number, its
own sign, and the running total is the sum by construction.

### ⛔ `held` IS DRAWN BESIDE THE SUM AND NEVER INSIDE IT
**Functional.** Escrow is money "committed, in contracts Pantara cannot reach" —
the page's own words — and it is in neither side of the net. A reader who sees
four bars and a total will assume four terms, and that assumption is wrong by
£346k. It has its own line, with the reason attached.

*Reverse by:* dropping the `aside` prop; the sum is unaffected, which is the
point.

## Round 9V · Pantara Analyst

### ⛔ THE DEAD INDICATOR, AND WHAT IT SAYS ABOUT THE GATES
**Functional.** `.thinking` was three CSS rules, a keyframe reference and a
provenance note in the file's header calling it one of the file's "two
mechanisms" — for a class nothing in the tree rendered. Round three deleted the
spinner and left its costume on.

**⚑ Why no gate caught it.** Every machine check this round added asks the
opposite question: `vars.mjs` fails an animation naming a keyframe that does not
exist, `provenance.mjs` fails an animation with no source named. Both pass a
fully-sourced rule for a class nobody uses. **A machine can see a mechanism
without provenance; it cannot see provenance without a mechanism.** That is why
the header comment was the thing that had to be corrected and not the rule.

*Reverse by:* nothing to reverse — it was already not running.

### ⛔ THE CREDITS FIGURE TRAVELS
**Visual.** It is the one number on the Analyst's hero that changes while you are
looking at it — every question spends one — so it is the one that most deserves
to travel rather than be replaced.

**The condition it is bound to:** that asking costs a credit. If the Analyst ever
becomes free, the figure is a constant and the mechanism is spent on nothing.

## Round 9V · The Workshop

### ⛔ THE SHAPE, MORPHED — the same nine jobs, rearranged in front of you
**Visual / motion.** The Workshop's whole claim is three figures on three cards:
the same nine jobs take **20 weeks in order** and **9 weeks run wide**, for the
same £281,000. That is the product's argument about ordering work, and it was
three numbers a reader had to compare from memory across two hundred pixels.

The nine jobs are drawn once, as tiles on a dependency axis, and switching cut
MOVES them — a stable `layoutId` per job, so the tile in column four IS the tile
that arrives in column two. **Measured: 4 columns / 3 at once / 9 weeks becomes
9 columns / 1 at once / 20 weeks, on the same nine elements.**

**The condition it is bound to:** that a cut's jobs share sequence numbers across
cuts. They do, because all three shapes are built from the same `base()` rows.

### ⛔ IT SITS OUTSIDE THE `AnimatePresence`, AND THAT IS THE WHOLE MECHANISM
**Functional.** The configuration section below is `mode="wait"` keyed on the
cut, so everything inside it unmounts when the cut changes — right for a section
that is genuinely replaced, and **fatal for a shared-layout animation**, whose
entire premise is that the element persists. Inside, the nine jobs would be
destroyed and rebuilt. Outside, they travel.

*Reverse by:* moving it back in, which turns the morph into a cross-fade and is
the test that the placement is load-bearing.

### ⛔ EACH TILE WEARS ITS FIELD'S HUE
**Visual.** Twelve domain hues are this product's signature and a plan of nine
jobs is exactly where they earn their keep: a reader can see that the two Legal
jobs land in different steps without reading a word. The Workshop's own brown
was on all nine and said nothing. ⚑ And the type code had to move from ink-3 to
ink-2 — 4.39:1 against a 4.5 floor on a 13% tint — **because a label on a ground
that can be any of twelve hues cannot take a colour that assumes one of them.**

## Round 9V · The Network

### ⛔ THE ROUTE, DRAWN — the panel said it in words beside a picture that could show it
**Visual / functional.** The detail panel has carried **"How you get to them"** as
a numbered list since round three, and the map has carried every node's position
since round two, and the two never met. The tab's own subtitle is *"A line exists
only where both parties ticked the job"* — drawn for the graph at large and
written in prose for the one person you had selected.

Select somebody past your first ring and the chain you → each via → them is drawn
in the brand over the canvas, with the hop numbered **on the node that makes the
introduction**, because a list of numbers is only a route if the numbers are on
the thing they describe.

**The condition it is bound to:** that `route` is a real path through people who
have both ticked a job together. It comes from the same reach computation the
depth control uses.

### ⛔ THE CHAIN IS DRAWN IN ITS OWN RIGHT, NOT BY LIGHTING EXISTING EDGES
**Functional, and the rendered page found it.** The canvas draws **180 of the 705
lines** inside your reach — it says so in its own header — so a hop can sit on an
edge that was never drawn. **Measured: a person two introductions away lit two
segments of a three-segment route.** A route with a missing middle is worse than
no route: it shows a shorter path than the one that exists. The route now draws
every segment it claims, over whatever the canvas chose to show. After the fix:
**3 segments, 2 hop badges**, for the same person.

*Reverse by:* dropping the explicit chain lines and keeping only the per-edge
override — which is the version that was wrong.

## Round 9V · The Consensus

### ⛔ THE PRICE, PLACED — the tab could not be asked anything
**Functional and visual.** This surface is titled "What everything actually
costs" and it drew every settled price in every field — **and there was nothing
you could ask it.** A consensus is not a picture of a distribution; it is the
thing you check a number against, and somebody arrives here holding a price.

Name one and it lands on the plot: a rule down all twelve fields, and every row
says where the figure sits in ITS OWN market. **Measured with £24,000: 0%, 13%,
22%, 31%, 47%, 45%, 64%, 68%, 84%, 100% across the ten fields that have a
distribution.** The same figure is the whole of one field and nothing in
another, and twelve answers to one question is the only honest reading this page
can give.

**The condition it is bound to:** that the percentile is COUNTED over the
field's real settled points, never modelled. A field too thin to price answers
nothing, exactly as its row already says.

### ⛔ V-H2 · A PRECISION A STYLESHEET CANNOT HOLD
**Functional, and it is the hydration finding of the round.** Making this file a
client component to carry the instrument turned an invisible problem into a
console error. `at()` returned a raw double — `40.834022408040006` — into an
inline `left`. Two things then disagree: **the browser parses the declaration
and rounds it to six significant digits**, so the DOM reads `40.834%` while
React's client value is still the long string; and **Node and the browser print
the same double's last digit differently** (`…04001` against `…040006`).

Three decimals is finer than a pixel at any width this product renders at.
**Zero console errors after.** ⚑ And the same commit longhanded every inline
`background` and `border` shorthand in the plot — a shorthand in an inline style
is a hydration hazard the moment a server component becomes a client one.

## Round 9V · Premium

### ⛔ THE CEILING — a pricing page arguing a distance in prose
**Visual.** The door says "3 caps you are against" and the section under it read:
*"Projects running: 2 running, 1 allowed. Operator allows 6."* One bar per cap
now — what you are running, your plan's ceiling as a hard rule, and the next
plan's ceiling on the same axis — so the upgrade is a distance rather than a
claim. The sentences stay underneath: they are the accessible reading.

**⚑ Over the cap is drawn as OVER.** This member runs **13 ventures against an
allowance of 2**. A bar clamped at 100% draws that identically to somebody
exactly at their limit, which flatters the plan and lies about the breach. The
axis runs to whichever is largest of the three.

*Reverse by:* deleting the component; the prose it sits above is unchanged.

### ⛔ AND A REFUSAL RETRACTED WHERE IT LANDED
`STILL.md`'s Home row sent `Carousel` here in writing. **Checked at the
destination, it is wrong**: three plans fit side by side at 1440 and stack at
390, and a pricing page's one job is letting you compare all of them at once.
**A refusal that names a destination has to be checked at the destination** —
recorded in `STILL.md` as a retraction rather than quietly dropped.

### ⛔ ONE COLOUR FAILED TEN STRINGS AT ONCE
`--color-disputed` reads 4.02:1 on this panel's tint against a 4.5 floor at
15px — and `AnimateNumber` renders a **digit ladder**, so the contrast lens
measured every digit 0–9 and reported ten failures for one token. ⚑ Worth
knowing generally: **an animated figure multiplies a colour mistake by ten.**

## Round 9V · The Race

### ⛔ YOUR FOUR PLACES — the door answered one of its own four questions
**Functional and visual.** The door read **"10th — you, on height"** beside the
line *"Four shapes, not one table with four filters."* It answered one of the
four about you; the other three were four clicks away, one board at a time —
which is precisely the one-table-with-filters reading the headline refuses.

All four axes at once, your mark on each. **Measured: 4th on one quantity and
28th on another.** That spread is the only evidence the headline's claim has,
and it was not on the page.

**The condition it is bound to:** *"Only the other party moves you."* Every mark
here moves when a counterparty confirms and never when the member does anything.
Unranked on a board draws no mark and says why.

*Reverse by:* deleting the component; the door's three figures are unchanged.

### ⛔ TWO GUARDS THE SEED WILL EVENTUALLY NEED
`pos()` returns 0 for a board of one, because 1st of 1 is both ends of an axis —
a board of one is a real state in a market this size. And the far label was
hardcoded `{of}th`, which prints **"61th"** the day a board reaches sixty-one;
the suffix function was already in the file.

## Round 9V · The Societies

### ⛔ THE NINE DOORS — where the 184 went
**Visual / functional.** The door said **"184 jobs that never reached the open
market"** under a headline reading *"Rooms that decide who gets in"* — the tab's
whole argument as a bare number with nothing behind it. Nine doors, one per
room, each in that room's own colour: the five you are inside stand open and
carry their work; the four you are not are shut and say how you get in.

**The condition it is bound to:** being let into a room. Join one and its door
opens and its work appears — not because anything animated, but because the
record now says you may see it.

### ⛔ A SHUT DOOR GIVES NO COUNT, NOT A ZERO
**Functional.** The page's own sentence, eighty lines below the object: *"An
outsider gets no count, not a zero."* A shut door drawing "0 jobs" would be this
object contradicting the rule it exists to illustrate, so a walled room's door
carries its ROUTE where an open one carries its figure — and the two are the
same size, because one is not a lesser version of the other.

### ⛔ `inkOn` DECIDES THE INK, NOT THE COMPONENT
**Functional.** The first version drew the figure in `--color-paper` on the
room's own hue and **the contrast lens failed forty strings at once**: several of
the twelve hues are pale, and white on a pale yellow reads 2.05:1 against a 4.5
floor. Which ink a hue takes is a measurement, and `palette.ts` already owns the
arithmetic — a component that guesses it is a second opinion about the palette.
⚑ Second time this round `AnimateNumber`'s digit ladder multiplied one colour
mistake by ten.

## Round 9V · Pantara Life

### ⛔ THE MEETING — the door's own sentence, drawn
**Visual / functional.** The door says: *"The Market matches a brief to whoever
can fill it. This matches two people to each other — what you are looking for
against what somebody else is offering."* **That is a picture of two columns and
the lines between them**, and the page drew five identical cards in a row.

Your card's wants on the left, who is offering the mirror on the right, and a
line where the two meet — drawn only where the record says somebody is there.

**The condition it is bound to:** `intentSupply()`, which counts people offering
the mirror of each intent right now. A want nobody answers has no line and says
so, which is the honest half of a matching product and the half a marketing page
always leaves out.

### ⛔ BOTH DIRECTIONS, AND THE FIRST VERSION HAD ONE
**Functional.** This member's card carries a single want, so a wants-only object
was **one row** — a heading and a line, presented as the tab's signature. The
sentence it illustrates is *"two people to each other"*, which is symmetric.
**Measured now: "A collaborator → 11 people open to collaborating" and "Building
a team → 10 people looking for somebody to hire".** A one-sided drawing of a
two-sided claim is the claim half-made.

### ⛔ IT SITS ON THE GATED DOOR, AND SHOWS COUNTS AND NEVER NAMES
**Functional.** `/life` renders the paywalled door by default — that is the
surface a visitor lands on — and the honest argument for paying is that the other
side of your card is already there. ⚑ Showing an actual named match would be the
most persuasive thing on the page and would reveal a person their match has not
agreed to reveal. Counts, never names.

## Round 9V · The Workroom

### ⛔ THE TWO CLOCKS — the one object in Pantara that happens in two places at once
**Visual.** Everything else in this product has one time; a call has two. Two
dials, one per party, showing the same instant on each person's own wall clock —
clock FACES and not two numbers, because what a reader is checking is whether
11:00 there is a reasonable hour, and a hand pointing at the top of the morning
says that faster than four digits.

**⚑ And an awkward hour is drawn.** A face outside 08:00–20:00 takes the
delivered tone. **Measured on this seed: 2 of the 7 faces are awkward** — 21:00
and 20:00 in Dubai — which is exactly the thing the person booking needs to see
and the thing four digits hide.

**The condition it is bound to:** a call having two parties in two zones. Book
with somebody in the same city and the second dial does not appear.

### ⛔ ONE CLOCK WHEN THERE IS ONE CLOCK
**Functional.** The door rendered **"11:00 Paris   11:00 Paris"** — the same time
twice under the tab's next event. The cause is in the call site: a DEADLINE has
no counterparty, so the old component was handed `b={myTz}` and dutifully drew
it twice. **A component that draws whatever it is given cannot be blamed for
that; a component that knows what it means can refuse.** It takes `deadline` now
and a deadline draws one clock, because a deadline is not a meeting. Measured:
**1 one-clock, 3 two-clock.**

### ⛔ V-H2 AGAIN, AND `npm run walk` CAUGHT IT THIS TIME
The dial's coordinates were raw doubles in SVG attributes — the same class of
fault the Consensus's plot hit an hour earlier, and the gate failed it at both
widths before the browser was opened. **A precision the DOM cannot hold is a
precision that will disagree with itself the moment anything hydrates.** Two
decimals on a 40px dial is finer than a device pixel.

## Round 9V · The Clerk

### ⛔ WHAT IS BEHIND A GATE — and it is a SHARED fix, worth three tabs
**Functional and visual.** The gate's own paragraph promises *"nothing about
what it does is a secret, and you can read all of it before you decide"* — and
it kept that promise with three sentences and three buttons over **four hundred
pixels of empty ground**. A paywall that will not say how much is behind it is
asking to be trusted on exactly the point it is being paid for.

`HouseGate` takes `behind` now: figures counted from the record. The Clerk's
read **1 contract already drafted from a call · 3 standing forms it fills · 6
questions it asks before it drafts.** The same prop is waiting for `/seo` and
`/flows`, which are the other two callers.

**⚑ FIGURES, NEVER CONTENT.** A count says the thing exists and how much of it
there is without giving away the work. A contract drafted from a call contains
what two people agreed, and a paywall is not a reason to publish it. ⚑ Pantara
Life reached the same shape an hour earlier from the opposite direction —
counts of who is on the other side of your card, never who.

*Reverse by:* omitting `behind`; the gate renders exactly as it did.

### ⚑ AND THE PRICE WAS THE ONE STRING DIMMED
White at 80% on the gate's own solid reads **3.74:1** against a 4.5 floor at
11.5px. On a paywall, the price is the one string that has to be readable.
Pre-existing, fixed here because it is in the component the same commit is
editing and the gate is shared by three tabs.

## Round 9V · SEO & GEO

### ⛔ THE GATE SAYS WHAT IS BEHIND IT — 8, 3.8m, 5
**Functional.** The second caller of `HouseGate` gets the same treatment as the
Clerk: **8 markets already measured · 3.8m monthly searches you never appear in ·
5 jobs drafted and not yet posted.** ⚑ The middle figure is the one round three
corrected — the tab used to print 872k under a label naming 3.8m — so the gate
now carries the right quantity under the right words, which is the version a
visitor sees first.

### ⛔ THE GATE'S HEADER BAR IS THE HUE'S `deep` STEP, AND IT TOOK TWO ATTEMPTS
**Visual, and it is shared by three tabs.** Hard white on SEO's `solid` read
**4.02:1** against a 4.5 floor while clearing on the Clerk's slate — the same
bar, two tabs, one passing and one failing, because the gate is shared and the
hues are not. `inkOn` then chose dark ink and got **4.48:1**, two hundredths
short: Jade `#0e8f7a` is the **mid-tone trap** the Board already documented,
where neither ink nor white clears.

**The answer is not a better chooser, it is a better ground.** Every hue's
`deep` step exists so white can sit on it, and a paywall header reading as a
seal rather than a swatch is the better drawing anyway. One decision, three tabs.

### ⚑ AND A REFUSAL BOUND TO A RECORDED TRAP
No motion goes on the visibility figures. `house.ts:94` computes them as
`0.22 + seeded-random × 0.5` for six of eight markets — legitimate today, and
recorded in `FOUND-NOT-FIXED.md` entry 7 as a trap for the GEO work. **Motion on
a number is a claim that the number is being watched**, and that claim would be
the first half of the exact fault entry 7 exists to prevent.

## Round 9V · Pantara Flows

### ⛔ THE GATE'S THIRD CALLER — 85, 1 of 2, 610
**Functional.** `HouseGate`'s third and last caller: **85 runs already on the
sheet · 1 switched on, of 2 built · 610 credits they have spent between them.**
⚑ The middle figure is the honest one: two flows are built and only one is on,
which a paywall would ordinarily round up. Counted from the record, as written.

⚑ **The rule the three gates arrived at together:** a count says the thing
exists and how much of it there is. A run's STEPS are the work; the count of
runs is not. A contract's CLAUSES are the work; the count of contracts is not.

### ⛔ NO RUN APPEARS ON THE DAY RULE AS IT FIRES
**The most tempting animation in the product and the most dishonest.** A mark
arriving with a flourish says the page is watching the flow execute. It is not:
the sheet is read at request time, and an arriving mark would be a claim about
liveness the page cannot keep. Every mark sits at its true hour in the served
HTML. Recorded in `STILL.md`.

## Round 9V · Onboarding

### ⛔ WHERE THE ANSWER LANDS — a promise kept by a sentence
**Functional and visual.** The headline is *"Six answers, and none of them are
decoration"*, and under it: *"Each answer is a field something later reads: what
you are shown, which doors you clear, how you settle."* **That is a promise
about six answers and it was kept by a sentence.** Nothing on the page said
which field, or what reads it.

Eleven destinations now, each a real route that genuinely reads the field —
*every row you ever appear on · how you are named on the wire · whether a job may
be issued to you · how a settlement is written · which of the twelve fields you
are shown first · the boards you have a place on · the rooms whose stated bar
you clear · the caps you are against · what a stranger reads on your record ·
the screen you land on · what is waiting when you arrive.* Each lights the
moment the answer that feeds it is given.

**⚑ And they are all drawn from the first frame, unlit.** A reader can see the
whole of what six answers reach before giving the first one. Destinations that
APPEARED as you went would make the promise look invented to match what you
happened to type — which on the tab whose headline is that answers are not
decoration is the last claim to fake.

*Reverse by:* emptying `READS`; the steps are unchanged.

## Round 9V · Trust & Safety

### ⛔ THE LINE — the safety model's most important sentence, drawn
**Visual.** The headline is *"Two things a machine may never conclude"* and the
line under it names them: removing a member, and releasing held money. **That is
the most important sentence in this product's safety model and it was a
sentence.** Nothing drew the boundary, so a reader could not see what the
machine DOES do, or how much stands on the far side waiting for a person.

Everything automatic runs left and stops — **22 rate limits hit and held · 12
pairs blocked on request · 34 reports filed and routed · 9 disagreements opened
· money held the moment a job is claimed · an undeletable row for every act.**
A hard rule. Then: **a person, from here** — and the two conclusions with what
is queued behind them, 1 restricted and £134k frozen.

**The condition it is bound to:** that these two decisions stay human. If either
is ever automated, the object is a lie and comes out in the same commit.

*Reverse by:* deleting the component; the door's three figures are unchanged.

### ⛔ AND THE SHAPE-MISTAKE OF THE ROUND, NOW A RULE
A label positioned *outside* a coloured rule but written as a CHILD of it
inherits that rule's ground and reads **1:1** to the contrast lens — while
looking perfectly legible in the browser. **Four times this round:** the Wire's
clock, My Work's NOW, Premium's cap, Trust's boundary. Written into `STILL.md`
as a standing rule: *a figure positioned outside its parent is still measured
inside it.*

## Round 9V · The Front Door

### ⛔ THE PROOF SPRINGS
**Visual.** `£62.9m settled and paid · 75 open right now · 60 with a record ·
807 confirmed lines` are the four figures a stranger reads before anything else
in this product, and they were four strings. `FigText` routes them through
`AnimateNumber` and leaves anything it cannot parse untouched.

**The condition it is bound to:** these are live counts over the record. If the
front door ever prints a marketing number rather than a measured one, the motion
becomes a claim the figure cannot keep and comes off.

### ⛔ `Cursor`'s REVERSAL CONDITION IS MET, AND IT STAYS REFUSED
**A decision about a decision.** `STILL.md`'s product-wide refusal of `Cursor`
named its own escape: *"deciding the front door is a marketing surface after all
and giving it to `/welcome` alone."* It **is** the marketing surface, so the
condition is met.

It stays refused on the half of the argument the condition never touched: **V-D2
makes a magnetic cursor desktop-only, and this product is read at 390** — the
single most-cited premium mechanism in the catalogue would be invisible to the
person judging it. ⚑ And a new reason found by looking: the hero is a field of
overlapping LINKS, and replacing the pointer on the one page whose job is to be
entered is a flourish charging admission.

**A reversal condition being met is not the same as the reversal being right.**
Recorded rather than quietly skipped, because the next reader will check.

## Round 9V · The Brick

### ⛔ WHAT IS LEFT — the answer was in two places that never appear together
**Functional and visual.** This page is the object the whole product points at,
and the answer to *"what still has to happen before this pays"* lived in **two
separate sections**: the criteria a third of the way down, and the five stages
further down again. A reader had to assemble it themselves.

One object at the door, in order: every criterion, the holder's tick, the
issuer's tick, the release. **Measured on `SC-0122`: six things left, and the
page had never said six.** A settled brick says *"Nothing is left"* and why,
rather than drawing an empty list.

**The condition it is bound to:** these six being the whole of what closes a
job. If a seventh condition is ever added to settlement, it belongs in this list
in the same commit or the object is lying by omission.

### ⛔ AND A MECHANISM THAT HAS NEVER RUN, FOUND IN THE CONSOLE
`Approve.tsx` animated the tick's kick as `scale: [1, 1.34, 1]` with `T.ui` — a
**spring**. Motion, in the browser console: *"Only two keyframes currently
supported with spring and inertia animations."* It refused the animation
outright, so the kick on **the product's most important act — ticking a job** —
has been landing with nothing at all.

⚑ The same kick exists in `react.tsx` and `Working.tsx` with a duration and an
easing, and both have always worked. **One mechanism, three call sites, one
silently dead** — and no gate can see it: `provenance.mjs` checks that a source
is NAMED, not that the animation RUNS. The console is the only place it showed,
and only on the page where the control appears.

### ⚑ AND A GROUND COLOUR USED AS INK, twice on one page
`--color-verified` reads **2.27:1** as 11.5px type and `--color-disputed` is the
same trap — the one Premium hit an hour earlier. **Every state hue has a `deep`
step and it exists for exactly this.** Two swaps on the settled brick: the
criterion status and *"Closed by both parties"*.

---

## ROUND 13 · §① V3 · THE MEMBER IDIOLECT — `src/lib/idiolect.ts`

**INVENTED, not briefed.** `BRIEF-13.md` §① V3 says *"the members must stop sounding like each other
as well as stop sounding like a machine"* and names the symptom. It does not say how.

**What it is:** every member handle is hashed to one of five speaking habits — `lower`, `terse`,
`punchline`, `asker`, `plain` — and two things follow from it. The habit is applied to whatever they
say (`speak`), and the member draws their source sentence from the LENGTH BAND their habit sits in
(`bandOf`, `band`).

**Why both halves, and this is measured rather than argued:** the surface transform alone was
refused by `npm run idiolect` at a between/within length ratio of **0.82**, under the 1.0 `VOICE.md`
§⑥ requires. A terse member dealt a forty-word thought and a six-word thought varies more against
themselves than against anybody else, so the habit disappears under the noise of what they were
given. Banding the source took it to **1.56**, and capitals to **1.65**.

**Bound to:** `VOICE.md` §⑥ and the fact that authors and bodies are drawn independently in
`content.ts`. **To reverse:** delete `src/lib/idiolect.ts`, replace `say(author, saysD)` with
`saysD()`, and restore the single un-banded `deal(rr, SAYS)`. Nothing else reads it.

**A second decision inside it:** the used-body `Set`. Growing the pools makes a collision unlikely;
recording every body at the moment it is SPOKEN — after the habit, because that is the string a
reader sees — and redrawing makes it impossible. `npm run idiolect` counts it and it reads **0**.

## ROUND 13 · §① V2 · THE SWEEP RANKING — `scripts/voice.mjs --sweep`

**INVENTED.** The brief asks for a gate on four shapes; it does not ask for a ranking. But the sweep
it also asks for covers **1,752 reader-facing strings**, and "would a person say this out loud" is
not decidable, so it cannot be a gate. Every signal in `score()` is one half of a `VOICE.md` §④ test
made countable, and the output is a list somebody can actually read, worst first.

**Bound to:** `VOICE.md` §④. **To reverse:** delete `score()` and the `--sweep` branch; the gate does
not read them.

---

## ROUND 13 · THE INSTRUMENT — `scripts/measure.mjs`

**INVENTED.** `BRIEF-13.md` F3 names three numbers — words above the fold,
bordered small objects per 100 text nodes, whitespace share — and says a tab
whose numbers did not move in those directions is not done. It does not say how
to get them. Reading a page cannot produce any of the three.

It grew three more metrics during the round, each because the existing ones
could not see a mechanism that was plainly there: `movedOnScroll` (three scroll
samples), `aliveAtRest` (two samples 1.4s apart, text as well as style, for
clocks and tickers), and `aliveOnClick` (press the first control that is not
navigation, never one that files, pays, deletes or leaves).

**Bound to:** `BRIEF-13.md` F2 and F3. **To reverse:** delete the script and the
`notes/measure/*.json` baselines; nothing in `src/` imports it.

⚑ **`clutterPer100` was added and `borderedPer100` was NOT changed**, so the
round's before-numbers stay comparable end to end. The first counts any painted
box under 340×220 — a 15×18px minimap segment is one. The second requires the
box to carry text and to be at least 24px on its short side, which is closer to
what "clutter" means.

## ROUND 13 · §④ · THE WALL WINDS THE DIAL — `/record`

**INVENTED.** The Ledger scrubbed on pointer and the wall it scrubs through sat
two thousand pixels below it, so nobody ever connected them. The wall's scroll
position now drives the dial: descend the accepted deliveries and the standing
winds back to what it was when that one landed. **The scroll is not decorating
the page — it is the query.**

**Bound to:** `/record` having both objects, and the wall carrying `id="rec-wall"`.
**To reverse:** drop the `scrollTarget` prop from the `Ledger` call; the pointer
scrub is untouched and the effect is a no-op without it.

## ROUND 13 · §④ · THE ORDER OF A CREDENTIAL IS THE OWNER'S — `/record`

**INVENTED.** `picked` was written in toggle order and the issued document
printed it that way, so the first entry a counterparty read was whichever row
got tapped first. Which entry leads a credential is the most consequential thing
about it and nothing in this product let anybody choose. `Reorder.Group` on the
picked list, and the document reads in that order.

**To reverse:** delete the `Reorder.Group` block in `Credential.tsx`; `picked`
still drives the document.

## ROUND 13 · §④ · WHAT CAN BE TAKEN TODAY — `/block`

**INVENTED.** The page's own subheading says *"Everything in step one can begin
today"* and then printed all six steps at equal weight. One control, and it does
not render at all on a block where nothing is takeable — a filter that promises
work on a page with none is a lie with a radius.

**To reverse:** render `ranks.map(...)` straight into a div again; `Steps.tsx`
has no other caller.

## ROUND 13 · §④ · HOW FAR PAST THE BAR YOU ARE — `/society`

**INVENTED.** A door is a set of numeric thresholds and the only question at one
is how far off you are. `92 / 70` left the arithmetic to the visitor. The sweep
travels from the bar's position to yours, so **the length of the animation is
the surplus.**

**To reverse:** restore the deleted `Clause` component and swap the two
`BarGauge` calls back.

## ROUND 13 · §④ · THE VENTURE'S TAPE — `/venture`

**INVENTED.** 4,540px of wall, 44 bricks, and no way to know where you are once
you are inside it. A 30px sticky strip that is the whole venture, with a pin
that travels as you descend.

**To reverse:** delete the `<VentureTape>` call; the wall is unchanged.

## ROUND 13 · §④ · A DEADLINE THAT RUNS — `/brick`, `/call`

**INVENTED.** `until()` rounds to the nearest day, so eleven hours left read
"today" and thirteen read "1 day left" — and a holder deciding whether to claim
needs the difference the record already held. On `/call` it appears only when
the call is still ahead: a running counter on a call that finished last week is
noise with a decimal point.

**To reverse:** both call sites already pass the server-rendered string as
`fallback`; delete the component and render the fallback.

## ROUND 13 · §④ · THE CLERK DOING THE THING IT SELLS — `/clerk`

**INVENTED.** A paywall whose argument was three counters and a paragraph
promising you could read everything, which showed none of it. One worked
example, both halves read from the record — a real call note and the real
contract schedule line it produced, which concern the same fact because that is
what happened. `HouseGate` gained an optional `demo` slot; the other two gates
that share it pass nothing and are unchanged.

**To reverse:** stop passing `demo`.

## ROUND 14 · THE GROUND BECOMES A RULE — twelve surfaces

**INVENTED, and it is the round's one visual decision applied over and over
rather than twelve separate ones.** *His verdict on the visual round was that it
added and did not clean, and `clutterPer100` said where: **a tinted box around
every item in a list.** Sixty rows on `/race`, forty-four on `/venture`, a
hundred and forty-three on `/record`, five society cards, eight plan chips, nine
struck pills, four graph nodes, eight rail pills.*

**The rule: a ground is a DISTINCTION, so a ground on every member of a set
distinguishes nothing and is pure paint.** What replaces it is whatever the
object already had — a 3px rule in its own hue, a hairline under each row, or
the colour moved onto a word. **Only the one item a reader is scanning for keeps
a ground:** your row on a board, your job on a wall, the selected filter, the
node you can actually pick up, the room you are in.

**To reverse, per surface:** each call site carries the original
`background:` value in the comment above it.

## ROUND 14 · THE DOOR ON EVERY SOCIETY CARD OPENS — `/societies`

**INVENTED.** *The tab whose entire subject is doors measured `movedOnScroll 0`.*
A 15px door glyph on each card whose leaf swings as the card rises to the middle
of the viewport, and **how far it swings is the room's route** — invitation opens
to a crack, a stated bar stands open. At rest it sits at 68% of its angle, so a
page that never scrolls still shows three visibly different doors.
`motion://examples/react/scroll-linked-with-spring`.

**Bound to:** the three-route model in `Society["route"]`. If a fourth route
arrives it needs an angle in `OPEN` or it will read as one of the three.

**To reverse:** put `<Icon name={…} size={13} />` back in the door line and
delete `DoorSwing` and `OPEN` from `SocietyCard.tsx`.

## ROUND 14 · PAY FOR THE YEAR, PAY TEN MONTHS — `/premium`

**INVENTED, and it is a price nobody had set.** *`measure` read `aliveOnClick 1`
on the pricing tab: nothing a pointer could change.* Every product that charges
monthly offers the year, and a person looking at £320 a month reaches for it. A
segmented toggle with a `layoutId` pill, prices exchanged with a blurred
`popLayout` swap — `motion://ui/react/pricing-tiers-morph`.

**The decision inside the decision:** the discount is **two months free**, not a
percentage. `perMonthYearly = round(monthly × 10 / 12)`. A saving stated as a
percentage is a marketing number; two months is a fact a person can check
against their own calendar.

**Monthly is the default,** so the doorway's three price tiles and this table
still agree before anybody touches anything.

**To reverse:** delete `<Period>` and `perMonthYearly` from `Tiers.tsx` and
render `t.price` and `t.per` directly again. `TierView.monthly` is then unread.

## ROUND 14 · ONE BEAM PER SURFACE, AND IT IS ON THE ALARM — `/premium`

**INVENTED.** The border beam
(`motion://ui/react/pricing-border-beam`) lived on the RECOMMENDED plan card,
which already carried a brand ground, a radial haze and a chip spelling out why
it was recommended — a fourth way of saying one thing, 1,900px down a page whose
first screen measured `aliveAtRest 0`. It is on the panel that says **you are
over a limit**, which is the only statement on that tab that is true right now.

**To reverse:** `components/BorderBeam.tsx` is standalone; wrap the tier card in
it again and drop the wrapper in `premium/page.tsx`.

## ROUND 14 · WHAT A LOCKED PAGE SHOWS — `/seo`, `/flows`

**INVENTED.** Both gates measured `0 / 0` over two thirds of a screen of empty
paper. `components/Withheld.tsx` draws **the shape of what is behind the door** —
a table of markets, a canvas of chained steps — as shimmering bones that never
resolve. `motion://ui/react/skeleton`, which Motion UI ships as a LOADING state;
it is used here as a WITHHELD state, the same drawing with a different truth
behind it.

**Bound to the gate's own rule — figures and shape, never content.** No bone
carries a string, so nothing is leaked and nothing has to be redacted.

**To reverse:** stop passing `withheld` from the two callers. `/clerk` passes a
`demo` and never rendered it.

## ROUND 14 · THE STATE BAR IS THE FILTER — `/venture`

**INVENTED.** *`/venture` was the only route in the product where `measure`
reported `aliveOnClick 0` — nothing a pointer could reach changed anything.* A
venture is 44 jobs in six states and the state bar was in the hero, counted and
coloured and completely inert. Its legend is the filter: press a state and the
wall below is that state, press it again and it is the whole wall. The tape
narrows with it.

**The hero figures never change,** because they are the venture and not the view.

**To reverse:** drop the `searchParams` argument, render `jobs` instead of
`wall`, and make the legend `<span>`s again.

## ROUND 10 · §AN · THE LOADING LANGUAGE'S AMPLITUDE IS MEASURED — every route

**INVENTED: `scripts/suspend.mjs`.** §AN2 asks for a duration *"derived from how
long a route actually suspends — measure it, do not choose it"*, and there was
no instrument that could. It drives a real client-side navigation into all
twenty routes and records how many milliseconds the loading boundary is
**mounted** — sampled per animation frame, not per mutation, because a
`MutationObserver` batches to the end of a microtask and a boundary that mounts
and unmounts inside one task is invisible to it. The first version reported
**0 of 20** for exactly that reason.

**Shortest 220ms · median 360ms · p90 1000ms · longest 1750ms.** `--warm`
changes almost nothing, so it is the server component's seed work rather than
compilation.

**Bound to:** the three durations in the `.ld-*` CSS. If the seed work gets
faster or slower, re-run it and move them; they are not taste.

**To reverse:** delete the script and hard-code a duration, and accept that
nobody will know whether it is right.

## ROUND 10 · §AI1 · THE GROUND IS ON THE HALF YOU ARE NOT IN — `/record`, `/life`

**INVENTED.** `BRIEF-14` proved that a ground is a distinction and belongs on the
thing a reader is scanning for. On a two-half switch the obvious reading is that
the OPEN half is the important one — and it is wrong. You are already looking at
the open half; the whole page below is it, in its hue, for six screens. **The
thing being scanned for is the other half**, which is literally what the founder
complained he could not find.

**Bound to:** there being exactly two halves. A third would need a different
rule, because "everything except where you are" stops being one object.

**To reverse:** swap the two blocks in `.half` / `.half[data-open]`.

## ROUND 10 · §AJ4 · A TREE NODE'S SECOND LINE IS CONFIRMED WORK, NOT A TITLE — `/record/<company>`

**INVENTED, against the reference.** The Org's org chart (refero 9152c827) puts a
JOB TITLE under every name. **A title is a claim nobody checked**, and this is
the one product whose entire argument is that the only claim that counts is one
another party ticked. A company tree that ranked people by self-declared
seniority would be the first surface in Pantara to rank anybody on anything but
the record.

So the second line is **confirmed deliveries**, in that member's own identity
hue, and the role is present at the weight this product gives every declared
thing.

**To reverse:** swap the two spans in `.ctree-line`.

## ROUND 10 · §AK2 · THE REACH IS A WORD, AND A CONTROL ONLY FOR ITS OWNER

**INVENTED.** §AK3 asks for *"all the functionality there"* without *"too much on
a screen"*. The obvious build is a dropdown on every attachment row — five
options, a chevron, a popover, twenty things on a profile with four files.

**So the reach is a word in the row's meta line, and it becomes a control in
place — no popover — only on the owner's screen.** Nobody else's screen carries
the mechanism at all. A visitor reads who may open each file in the same breath
as what it is; the owner presses the word to walk it.

**Bound to:** the five values being few enough to walk. A sixth would make the
walk worse than a menu and the menu should arrive with it.

**To reverse:** render `REACH_WORD[reach]` for everybody and delete `Walk`.

## ROUND 10 · §AL1 · A BARRED JOB IS DRAWN, AND IT IS SIZED BY WHAT IT SAYS

**INVENTED — the choice §AL1 handed over.** Visible and locked, never hidden,
because **the market has a count at the top of it**: a market that omits rows
must either print a number that disagrees with its own list, or print a smaller
one and teach every member that what they see is everything. The second is the
worse lie because it is invisible.

**And the tile takes the SMALL shape.** `shapeOf` sizes a tile by money and the
largest jobs are exactly the ones an issuer bars — so the first version gave a
four-line locked card the 2×3 lead slot and drew 400px of empty dashes.

**To reverse:** `canView` always returns ok, and `Barred` is unreferenced.

## ROUND 10 · §AM1 · PASSING IS FREE AND REVERSIBLE — the swipe deck

**INVENTED, and it is the clause *"not a dating app's"* made mechanical.** No
super like, no streak, no scarcity, no undo you have to pay for. The count of
what you passed is on screen with a control to bring it all back, and the two
verdicts are named for what they DO here — "Ask for a call", "Keep it" — never
yes/no. **And the arrow keys work**, because a deck that only answers a pointer
is not degraded for a keyboard, it is unusable.

**Bound to:** the deck being a way of reading a list that is also readable as a
list. If browse were ever removed, the reversibility would have to become
server state rather than a component's.

**To reverse:** delete the `sw-back` control and the `taken` count.

## ROUND 10 · §AO2 · THE OTHER SIDE IS TOLD, NOT ASKED — the call

**INVENTED, and it is deliberately the smallest thing that unblocks a blocked
line.** He asked for a Clerk that does not need the other party's permission.
Four of the five things he asked for were never blocked and are built. For the
fifth, the built version **asks nobody and tells everybody**: the notice sits in
the room while the scribe runs and cannot be dismissed.

**Bound to his ruling, and reversible in one line.** If he says the notice goes
too, `scribe-told` is deleted and nothing else in the component changes. That is
why it was built this way round rather than waiting.

---

> ⛔ **A GAP NAMED RATHER THAN QUIETLY FILLED: ROUNDS FIFTEEN AND SIXTEEN ADDED NO ENTRIES HERE.**
> *Their decisions are recorded — `ROUND-15.md` and `ROUND-16.md` are full ledgers and every gate
> they built carries its reasoning in its own header comment — but standing rule ④ asks for them in
> THIS file and they are not in it. **Round seventeen's are below. The backfill is real work and is
> not being passed off as done.***

---

## ROUND 17 · §① · THE NOTICE IS A BAND IN THE ROOM, NOT A LINE IN A DRAWER — the call

**INVENTED, and it is the difference between a notice and a disclaimer.** `CallScribe`
already told rather than asked — its own comment said so — but it rendered the
sentence INSIDE the Scribe's panel, which is shut by default. A person could be
in a call being written down and see nothing until they opened a drawer.

**The switch is lifted into `CallRoom` as controlled props and the room prints a
persistent `.cr-told` band for as long as notes run — and nothing at all while
nothing is being written.** A band that is always there says nothing; a band
that appears exactly when a thing starts happening is the notice.

**Bound to:** his ruling that notice replaces permission. If the notice ever
goes too, this is the one element to delete.

**To reverse:** delete the `.cr-told` block in `CallRoom.tsx` and hand `notesOn`
back to `CallScribe` as local state.

## ROUND 17 · §① · THE TWO CLERKS ARE TOLD APART WHERE THE CONFUSION HAPPENS — the call

**INVENTED, and it moves a sentence rather than writing one.** `ClerkDoor` has
carried the reason since round ten: *"a member who thinks the note-taker is the
contract will believe a call has committed them to something."* The sentence
answering it — **"Notes are not a contract"** — was behind the same closed
control as the notice, which is to say one click from invisible.

**It is in the band now, in the room, with the door to `/clerk` beside it —
because the place to distinguish two things is the place a person is looking at
one of them.** A glossary entry on a settings page distinguishes nothing.

**Bound to:** the note-taker and the contract document sharing a name. If they
are ever renamed apart, this line is redundant and goes.

**To reverse:** drop the second clause and the `/clerk` link from `.cr-told`.

## ROUND 17 · §③ · A TIER LIFTS A CAP; IT NEVER CONJURES A PLACE — `/market`

**INVENTED, and the derivation is the whole point.** He asked the desk to decide
what a tier buys. The answer had to survive `/premium`'s eight printed promises
AND the fact that the Market's default sort is "most looked at" — a count of
real rows that a paid boost would turn into a lie.

**So the extra places are read out of the record rather than chosen: a venture
spans fields, so a job inside one is genuinely part of those conversations, and
`PLACES` caps how many of them it may be listed in — 1 · 2 · 4.** A job in no
venture has no extra place to offer and no tier invents one. Nobody's ordering
changes. `opens` still counts opens.

**And the cap is stated to the member it BINDS**, not only the perk to the member
it helps: *"10 more fields are inside this venture and your tier lists one at a
time."* A tier page that prints only what paying adds is a tier page nobody
believes.

**Bound to:** the sort staying a count of real rows. **If the Market ever sorts
by something bought, this design is void and the promise page is void with it.**

**To reverse:** set every value in `PLACES` to 1 — `listedIn` collapses to
`b.domain === domain` and nothing else in the product changes.

## ROUND 17 · §③ · THE READING THE RECORD CANNOT SUPPORT IS PRINTED AS A REFUSAL — `/consensus`

**INVENTED, and it is `BRIEF-15`'s `bridging` lesson one round on.** The obvious
cross-platform reading is which fields travel together. Driven, the top six
pairs were all *"Capital and …"* at fourteen ventures each — and setting the
ubiquitous fields aside leaves **zero** pairs, because eleven of twelve fields
appear in nine ventures out of ten. **A co-occurrence reading of this record is
a reading of its denominator.**

**What is drawn instead is the thing that does vary: a field's share of settled
MONEY against its share of settled WORK — Capital 9.4% of jobs and 62.8% of the
money, Growth 9.3% and 1.8%.** Both halves are counts of settled rows. Nothing
weighted, nothing scored, nothing anybody could buy a place in.

**Bound to:** the seeded record's shape. If ventures ever become narrow, the
co-occurrence reading becomes supportable and `ubiquitous()` is the test that
says so.

**To reverse:** delete `valueAgainstWork()` and the `#across` section; the
refusal line goes with them.

## ROUND 17 · §① · A RETIRED RANDOM DRAW IS CONSUMED, NEVER REMOVED — `lib/content.ts`

**INVENTED under pressure, and it is the cheapest fix to the worst kind of
breakage.** Retracting `consentToRecord` deleted the two `chance()` calls that
fed it. Every later `pick` in the calls loop shifted by two and the whole product
re-rolled: a named call changed subject, a door's figure went 11 → 17, and two
`SCREENS.md` rows that had been true for a round silently stopped being true —
with a green build, green types and a green `walk`.

**`void chance(rr, 0.6)` and `void chance(rr, 0.55)` stay, with the reason
written beside them.** Two dead lines are a trivial price for every identifier
this repo names by name staying the thing it names.

**Bound to:** anything outside `content.ts` naming a seeded row — `SCREENS.md`,
seven drive scripts and every `measure` baseline. **While that is true, the draw
sequence is load-bearing and a deletion inside it is a product-wide change.**

**To reverse:** delete both lines and re-drive `npm run job`, every driver and
every baseline in one commit — never in the commit that removes a field.

---

## ROUND 12 · G1 · A CHANGE COLUMN THAT REFUSES TO CALL NOISE MOVEMENT — `lib/geo/observe.ts`, `/seo`

**Nobody asked for this and the tab is only honest with it.** `/seo` has always
carried a "Change this month" column. It used to read a seeded random through
some arithmetic; it now reads two real runs of the same forty questions, thirty
days apart. **And the first thing two real runs show is that they disagree with
each other when nothing has changed.**

Four models answering the same question twice do not answer the same way twice.
So `trendOf` computes the standard error of a difference of two proportions and
prints `flat` unless the gap is bigger than twice it. Seven of the eight markets
read `flat`; one moved, and it is the one where the schema, ten comparison pages
and two distributor pages went up last month.

**Why the surface is better:** a column that painted every wobble green was
lying quietly, every month, in the place nobody doubts — and it is the exact
figure somebody would point at to justify renewing work that did nothing. The
sentence under the table is the other half: *forty questions, four engines, 160
answers a market — that many spot a move of about 11 points.* **That number is
computed across the eight markets, so a bigger scan changes the sentence.**

**Bound to:** the scan being 160 observations a market. A larger scan lowers the
threshold and more months read `moved`; the sentence and the column follow it
without an edit, which is the point.

**To reverse:** return `mark: "moved"` unconditionally from `trendOf` and drop
the sentence. The arrow comes back on all eight rows and the column starts
lying again.

## ROUND 12 · G1 · THE SHARE CARRIES ITS BOTTOM HALF, AND THE ARROW LEAVES — `/seo`, `globals.css`

**The visual half of the same line.** `SCREENS.md` has declared since round
sixteen that this surface prints "visibility as a share with its denominator",
and the model behind it was a literal with no denominator to carry. Every share
now prints `6 of 151` beneath it in micro ink — the numerator, the denominator
and, by subtraction from the sample, the answers that never came back.

The column that paid for it is the one next door: seven of eight rows lost a
coloured arrow and a decimal and gained the word `flat` in ink-3. **A table
where every row shouts has no emphasis; one where a single row shouts has one.**

**Why the surface is better:** the Visible column went 52px → 74px and the bar
gave up 22px it had a whole `1fr` of. Nothing else moved, and the table now
answers *where did that number come from* without a click.

**To reverse:** delete `.seo-pct i` and its `<i>`; the column can go back to
52px.

## ROUND 12 · G3 · `GeoFig` — THE MEASUREMENT TYPE PICKS THE STYLING, FROM ONE TABLE

**`BRIEF-12` G3's second sentence is *an estimate never renders in the styling
of a measurement*, and that is a rendering rule.** A rendering rule written only
in a brief is the `ROUND-15` fault waiting to happen — eleven times, a rule in
the record that nothing reads.

So the seven measurement types map to three registers in `geo/model.ts`, and
`GeoFig` is the only thing that reads that table. **Counted** gets the figure at
full weight with its numerator and denominator underneath. **Stood-in** gets it
lighter, under a dotted rule, with the word — *a dotted rule and not a colour,
because the state palette means eight specific things here and "we guessed" is
not one of them*. **Absent** gets no number at all: not a zero, not a dash with a
tooltip, a word.

**Why the surface is better:** `.seo-pct` used to set the size and the weight in
CSS, and a stylesheet cannot see which kind of figure it has. `npm run geo` G3b
reads the same table and fails any other file in the view layer that imports it.

**Bound to:** the three registers being enough. A fourth kind of knowing means a
fourth register, in `model.ts`, and both readers follow it.
**To reverse:** inline the branch and the rule becomes a comment again.

## ROUND 12 · G6 · A CONTROL THAT SPENDS MONEY OUTSIDE PANTARA SAYS SO IN BOTH CURRENCIES — `/seo`

**`Read every market now · 12 credits` said `Queued`, and nothing was.** A scan
is 160 calls a market to four engines that charge for them: eight markets is
1,280 calls and £38.40 of *his* money, spent outside Pantara, on top of the
credits. The control priced one of those two and hid the other.

`ROUND-15` already decided the shape — the consequence is the label, in figures,
before the press — so the ask now counts both, and the page carries one line
under it: *These answers are seeded. No engine has been called.* **His ruling on
this module was that no tier buys autonomy. This is the same sentence about a
wallet.**

**And the branch beside it had been wrong since round nine:** `cr.left <
PRICE.seoScan` printed *"A read is not run on part of the markets"* — true, and
about a different subject. Measured on the page, `creditsOf()` reads `allowance
360, spent 379, left 0`, so it is the branch that actually renders. It says how
short you are.

**Bound to:** the scan staying dark. The moment an engine account is connected,
the pounds figure becomes a real charge and this control needs his signature,
not just his press.
**To reverse:** drop the second currency from the ask and the scan is sold as
twelve credits again.

## ROUND 12 · G8 · THE FOURTH CHECK IS A LINTER, NOT A RULE — `lib/geo/clerk.ts`

**`BRIEF-12` G9 is the round's whole insight and it arrived as a sentence:**
*the criterion is the act, never the number.* A sentence in a brief dies the
first time somebody is in a hurry.

So it is a list of things nobody controls, each row naming **who actually
decides it** — *the engine decides what it cites · four models decide what they
say · strangers decide whether to write a review* — and the Clerk runs every
proposed criterion through it before it can be signed. `npm run geo` G9 holds
it: no signed or narrowed line may match.

**Why the product is better:** it refuses sentences the brief did not think of.
It caught one on its first run, one level below the brief's own example — the
Analyst wrote *"2,310 third-party reviews in en-IN are live and independently
retrievable"*, which reads exactly like an act and is not. The holder controls
asking; strangers decide whether to write. So the Clerk narrowed it to the send.

⛔ **And it caught itself.** The first pattern had no window — `\breviews?\b[^.]*`
— so it matched *"A review request is sent … and the send log is retrievable"*
and refused the rewrite it had just produced. **A blunt linter that refuses its
own answer is worse than no linter: it makes the narrowing look impossible.**
The window is forty characters now.

**Bound to:** the decider being nameable. A row that cannot say who decides the
thing does not belong in the list — that is the difference between this and a
word blacklist.
**To reverse:** empty `NOT_YOURS` and every criterion signs.

## ROUND 12 · G10 · SEVEN EQUALLY LOUD `Post it at £X` FILLS BECOME ONE — `/seo`

**Measured on the rendered page: the India gap card carried four of them**, each
a domain-deep fill at the same weight, in one card. That is `BRIEF-16` J1's
fault at card level — four primaries in one object, which is none — and it had
survived because J1 measures the SCREEN's fold, not a card's interior.

The lines are a stack now, each with its verdict, the act anybody can check, and
two columns **only where the Clerk changed something**. The one loud control
belongs to the block, at the foot: *Open the project · £39.5k*. `SCREENS.md`
rule ②, which round sixteen took from Microsoft Marketplace's forty product
cards, none of which is the page's loud control.

**Why the surface is better:** `clutterPer100` fell 14.6 → 6.8 and
`borderedPer100` 17.9 → 12.9 on a section that gained the entire countersign
conversation. Words rose 945 → 1,423, and that rise is the subject: the criterion,
the verdict and the reason did not exist on this tab before.

**To reverse:** put the grid back and the card has four primaries again.

## ROUND 12 · G12 · THE HOLD RULE IS BROADER THAN THE BRIEF ASKED — `lib/house.ts`, `FlowCanvas`

**`BRIEF-12` G12 names the scan:** *a flow may not wire "post a job" downstream
of a scan without a hold-for-you step between them.* **His ruling underneath it
does not:** *draft for signature, never auto-post, no tier buys autonomy.*

A flow that posts off a schedule, or off a message arriving, is the same cannon
pointed the same way. So `unheld()` walks forwards from **every** trigger and a
hold stops the walk — any posting step reachable without one is a violation,
scan or no scan.

**Why the product is better:** the same function runs in two places. `npm run
geo` G12 runs it over the seeded flows; `FlowCanvas` runs it over the flow a
member is building, marks the loose step, and will not offer a posting tile
where it would be loose — *"Put a hold before this. Nothing posts on your
behalf."* **A gate and a canvas that disagree about what is allowed is how a
rule ends up applying only to the seed.**

**To reverse:** narrow `unheld` to paths that begin at `read-seo` and the
schedule-triggered spam cannon is legal again.

## ROUND 12 · G13 · A `pick` POOL THAT GROWS IS A RE-ROLL WAITING FOR A COMMIT — `lib/content.ts`, `npm run seed`

**Round seventeen's landmine has a second form and this round found it by
walking into it.** `ROUND-17` §⑥ is about a shifted draw SEQUENCE. This is a
shifted POOL: `pick(r, xs)` is `xs[floor(r() * xs.length)]`, so the random
number is scaled by the pool's LENGTH, and **appending one row re-rolls every
pick that ever read it — with no draw added or removed anywhere.**

Measured, on the commit that created it: placing one scan-written brick changed
the subject of **43 seeded calls and four trust reports**. `content.ts` reads
`WRITTEN_BY_PEOPLE` now — byte-for-byte the array it used to read, so nothing
moved, and it stays that way however many machine-written bricks arrive. It is
also what the pool MEANS: those calls happened over the last month and the
machine wrote its first job nine days ago.

**Why the repo is better:** `npm run seed` fails any `pick` from a pool that
grows, and names the cause rather than the damage. **Its own selftest caught the
first pattern being too tight** — `\w+` for the first argument missed
`pick(Math.min, BRICKS)`, so the tooth did not bite.

**Bound to:** `BRICKS` being the only exported array this repo appends to after
its module finishes. A round that appends to another adds it to `POOLS` on the
same commit.
**To reverse:** point the generators back at `BRICKS` and the next appended row
re-rolls the product.

## ROUND 12 · G16 · THE CONTROL SAYS WHAT IT CANNOT SEE — `lib/geo/retest.ts`

**Nobody asked for this and the retest is worthless without it.** `BRIEF-12`
G18 requires a held-out control set, so the retest reads ten questions nobody
was paid to move alongside the forty somebody was. **Measured on the first real
run: the forty went up 12.3 points and the ten went up 12.8.**

Forty observations can only resolve a move of about fifteen points, so the
control cannot tell 12.8 from noise — and the first version of this file printed
*"the ten nobody touched did not move, so it was the work and not the
weather."* ⛔ **A control that cannot resolve the result it is policing is not a
control, and a sentence claiming otherwise is the exact thing these cuts exist
to prevent.**

So the design carries `resolution` — what the control can actually see, in
points — beside `points`, what it actually did. A control that moved further
than it can resolve makes the mark `moved-with-control`. **A control that moved
a lot and still cannot resolve it gets a sentence saying so, not a clean bill.**

**Why the product is better:** `npm run geo` G16 FAILS any mark whose sentence
claims more than its control can see, so this cannot rot back into a flattering
default. And the limitation is now a decision on his desk with a price on it —
a forty-question control is a second full scan and doubles what a round costs.

**Bound to:** the control being ten of fifty. Widen the held-out set and
`resolution` falls on its own; the sentence follows without an edit.
**To reverse:** drop `unresolved` and the retest starts telling everybody their
money worked.

## ROUND 12 · G21 · THE RETEST IS A THING YOU DRAG — `components/RetestSlider.tsx`

**The visual decision for the same line.** *The forty went up 12.3 points. The
ten nobody touched went up 12.8.* Read as prose, the second sentence slides
straight past. **Dragged, it is unmissable: both bars move together and the
question answers itself.**

`motion://examples/react/image-reveal-slider` — a drag `x` mapped through
`useTransform` into a `clipPath` inset, with the example's keyboard handler so
it is a control and not a mouse toy. Distinct from `clipPath polygon reveal`,
which is a keyframed cut that opens on its own: **this one never moves unless a
person moves it.**

**Why the surface is better:** the before figure and the after figure are
printed beside every bar whatever the handle is doing, so nothing here is only
legible once it has been dragged (standing rule 1). The handle runs over the
tracks and nothing else — constrained to the whole row it sat on top of `24%`,
measured on the rendered page.

**To reverse:** print the two numbers and let the comparison slide past again.

---

## ROUND 18 · S5 · A MAP'S FIGURES COME FROM ONE FUNCTION OR THEY WILL DISAGREE — `lib/atlas.ts`

**Functional.** The front page's map gives every one of twenty-one places a LIVE fact rather than a
description — *61 jobs you could take · £49.7k released this week · 0 credits left this month.*

⛔ **THE INVENTION IS NOT THE FACTS, IT IS THAT THEY HAVE EXACTLY ONE DEFINITION.** *`Rail.tsx`
already carried its own idea of "my work" and "the inbox", and its own comment recorded the cost:*
**the rail said 11, the page said 24 and the hero said 17, because three files each had their own
answer.** *A map with a fourth would be that fault with a nicer view.* **`myWork()` and `myInbox()`
live in `atlas.ts`, and `Rail.tsx`'s `counts()` is now one line: `return railCounts()`.**

⚑ **AND A ZERO STAYS ON THE PAGE, QUIETLY** — `data-quiet` takes it to `--color-ink-3` rather than
hiding it. *A map that shows only the busy places hides where you are needed.*

**Bound to:** *the index being a MAP.* If home ever stops being the place you orient from, the facts
should go with it — they cost ~5 words each and they are only worth that on a page whose job is
navigation.
**To reverse:** delete `atlas.ts`, put `plain` back as the only line under each chip, and give
`Rail.tsx` its arithmetic back. **The rail will start disagreeing with the page again, so if this is
reversed, reverse it to a SHARED count rather than to three private ones.**

---

## ROUND 18 · S16 · A READING BAND THAT ADDS AND NEVER DIMS — ⛔ **REVERSED BY ROUND 20 · W4**

> # ⛔ **`components/StudioWhen.tsx` IS DELETED AND SO IS THE SECTION IT LIVED IN.**
> **The entry below stands as written — it was right, and its reasoning is worth keeping — but the
> code is gone.** *Round twenty's `W4` replaced *"When it lands"* with the Gantt, because the list
> this band ran along was a list of `deadline` values, and the `deadline` field is the one field that
> contradicts the dependency graph: on `BL-0208` it dated the last job in a chain **seventeen days
> before the job it waits on.***
>
> ⚑ **THE MECHANISM WENT WITH IT: `MECHANISMS.md` fell 32 → 31 distinct Motion+, still above the
> floor of 25.** *It is not re-homed on the Gantt, and that is deliberate: **the Gantt has no
> entrance and no reading band.** A bar that grows on arrival animates a measurement, and a band that
> follows your eye across a chart implies the chart is tracking you.* **The only movement on it is
> the hover edges, which are a response to a person.**
>
> ⛔ **AND THE CONDITION THIS WAS BOUND TO IS EXACTLY WHY IT WENT:** *"a list long enough to scroll
> and uniform enough to lose your place in… it does not belong on a list of five things you can see
> at once."* **The Gantt's median project draws TWO rows.** *The band was never going to be right
> here; the list it was built for is what was wrong.*

### the original entry, unedited

**Visual/motion.** From `motion://examples/react/scroll-highlight` (MotionScore S). `onViewportEnter`
with `viewport.margin: "-28% 0px -68% 0px"` — a strip a third of the way down the screen rather than
the whole viewport — driving React **state**, which is what separates it from `whileInView`: *the row
carries a fact, not a style.*

⛔ **THE INVENTION IS THE REFUSAL. The example dims every other item to `opacity: 0.3`.** *On a column
of dates and overdue counts that puts every row a reader is NOT on under its contrast floor, and
standing rule 1 says a surface is complete and legible AT REST.* **Nothing dims. The band ADDS: a 3px
rule in the brand and the date at full ink.** *Driven at 1440 — the lit row's date reads `#1b1420`,
all four others hold `#6f6676`, unchanged.*

**Bound to:** *a list long enough to scroll and uniform enough to lose your place in.* The Studio's
deadline column is one. **It does not belong on a list of five things you can see at once**, and it
must never be used where the un-lit rows carry information a reader needs — because the whole design
is that they still do.
**To reverse:** drop `StudioWhen` and render the rows as plain `Link`s. Nothing else changes; the
fact, the date and the overdue count are all in the served HTML.

---

## ROUND 18 · S14 · AN INDEX SORTS BY WHAT IS STUCK ON YOU, NEVER BY SIZE — `/projects`

**Functional.** `/projects` separates *what is waiting on you* from *what is waiting on somebody
else*, and sorts on the first, then on what is past its date, then on money.

⛔ **THEY ARE DIFFERENT PROBLEMS AND A SINGLE COUNT OF "OPEN" ANSWERS NEITHER.** *One is a thing you
can go and do this afternoon; the other is a thing you can only watch.* **An index sorted by size
would bury the one job that is actually stuck on you under sixteen projects that are somebody else's
problem** — and the Doorway's primary action, *"Open the one waiting on you"*, points at the first
row rather than at the biggest.

⚑ **WHAT COUNTS AS WAITING ON YOU IS TWO ACTS AND ONLY YOU CAN PERFORM EITHER:** *a job you hold that
the clock is on, and a job you issued whose holder has delivered and is waiting for your tick.*

**Bound to:** *a member holding work in more than a handful of projects.* Below about four the sort
is invisible and a plain list would do.
**To reverse:** sort on `gbp` and collapse `yoursToDo` into `open`. **The page still works and it
stops being worth opening**, which is the argument for the sort in the first place.

---

## ROUND 18 · S3 · A CROSS-TREE CONTROL ASKS BY EVENT, NOT BY PROVIDER — `components/PaletteHandle.tsx`

**Functional.** The topbar's pill opens the ⌘K palette by dispatching `pantara:palette` on `window`;
`Nav` listens.

⛔ **THE REASON IS ARCHITECTURAL AND IT IS WORTH WRITING DOWN, because "just use context" is the
reflex.** *The palette's state lives in `Nav`, inside `Rail`, which round fifteen deliberately lifted
ABOVE the page so it survives a navigation. The topbar stays WITH the page, because the crumb is the
page.* **They are siblings that never share a render, and threading a provider between them would put
a client boundary around the whole shell to carry one boolean.**

⚑ **AND IT IS NOT A NEW IDIOM — `lib/rail.ts` already does exactly this with `pantara:rail`.** *A
second mechanism for the same problem would be the invention; using the first one is not.*

**Bound to:** *the rail staying above the page.* If the shell ever becomes one client tree, a context
is better and this should go.
**To reverse:** lift the palette's open state into a provider at the app root and pass a setter. **Do
it for `pantara:rail` at the same time or the product will have two answers to one question.**

---

## ROUND 19 · S1 · AN ACT'S RANK IS ITS CONSEQUENCE, NEVER ITS COUNT — `lib/acts.ts`

**Functional.** `actsOn(bricks, me)` returns the five acts `/brick` already settles, gated on the
member's own relationship to each job, **sorted by what the act DOES and not by how many it applies
to.** A single job waiting on your tick outranks nine you could take.

⛔ **THE INVENTION IS THE ORDER, and the alternative is what every list does: sort by size.** *Driven
across all 24 projects — 20 offer at least one act, 2 name who they are waiting on, 2 have closed.*
**A project page sorted by count would have put "Take one of the 9 that are open" above "Tick the job
that is waiting on you", which is a stranger's act above the holder's on the holder's own page.**

⚑ **AND THE SCOPE IS A CLASS, WHICH IS WHY IT IS A LIBRARY AND NOT A COMPONENT.** The Studio and the
venture page ask the same question — *what can this person do here* — and `ROUND-18` had already paid
for a second answer once: **the rail said 11, the page said 24 and the hero said 17.**

**Bound to:** *the acts being ones the record already settles.* The moment somebody adds an act here
that `/brick` does not have, this stops being a composition of what exists and becomes the
"on your behalf" failure `THE-ORDER.md` §② ruled against.
**To reverse:** delete `Acts` from both surfaces and put the outsider's control back in each hero.
**The acts do not disappear — they go back to being reachable only from the job's own page**, which
is where round eighteen left them and why he could see a project and not manage one.

---

## ROUND 19 · S2 · A DOOR CARRIES WHERE IT CAME FROM, AS A PATH AND NEVER A NAME — `lib/from.ts`

**Functional.** A door the workspace opens appends `?from=/block/BL-0104`; `FromLink` renders
`← BL-0104` in the topbar and nothing at all when there is no return to make.

⛔ **THE INVENTION IS THE REFUSAL TO CARRY A LABEL.** *The nicer version passes the project's name so
the return can read "← Delivery layer to mainnet".* **That means either putting a title in a URL —
where anybody can edit it and the page prints what they typed — or importing `BLOCKS` into a client
component, which ships the seeded record to the browser.** *The code is the product's own idiom, it
is already mono everywhere, and it cannot be forged into a sentence.*

⚑ **AND `safeFrom` LIVES IN ONE FUNCTION THAT BOTH THE WRITER AND THE READER CALL**, because a single
leading slash is not a local path: `//evil.com` is protocol-relative and a browser treats it as
another host. *Driven: refused.*

**Bound to:** *the topbar existing on every route.* It is the one element that is always there and
always above the content, which is what makes one mechanism enough for every door.
**To reverse:** delete the `?from=` appends and `FromLink`. ⛔ **`npm run loop` goes red the same
minute, which is the point of having built the gate first** — and the eight doors it names are the
eight that were broken before this existed.

---

## ROUND 19 · S6 · A GATE THAT COULD NOT MEASURE SAYS SO IN ITS EXIT CODE — `scripts/_base.mjs`

**Functional.** Four codes: `0` clean, `1` faults, `2` could not measure, `3` ran past its bound.

⛔ **THE INVENTION IS `2`, AND THE ALTERNATIVE WAS ACTIVELY MISLEADING.** *With the server down a
Playwright `goto` throws, node exits 1, and a chain reads that as "this gate found faults" — a
verdict about a run that never happened.* **A gate that reports on nothing is worse than one that
does not run.**

⚑ **AND IT IS ONE PREFLIGHT, IN THE MODULE THAT ALREADY KNOWS THE ADDRESS.** *Thirty gates writing
their own is thirty chances to spell it differently — which is exactly how the address came to be
typed into thirty scripts in the first place.*

**Bound to:** *gates that reach a running server.* A purely static gate has nothing to be unable to
reach and passes `{ reach: false }`.
**To reverse:** drop the preflight and let the throw stand. **Then write down that exit 1 means
either "found faults" or "never ran", because that is what it will mean.**

---

## ROUND 19 · S8 · A POPULATION IS DERIVED AND A PATTERN IT CANNOT LOAD IS A FAILURE — `scripts/_screens.mjs`

**Functional.** Every route pattern comes from the route tree on every run. One concrete example per
pattern, **keyed to the pattern**, so a new route is a missing KEY rather than a row nobody notices
is absent — and a pattern with no example exits 1.

⛔ **THE INVENTION IS THAT LOADING NOTHING IS A FAILURE.** *The natural shape is a list of routes with
a fallback, and the fallback is the fault: `job` and `SCREENS.md` both held 29 against a tree of 35
and **agreed with each other**, which is the most convincing way for two instruments to be wrong.*

⚑ **AND A REDIRECT IS NOT A SCREEN, DERIVED BY READING THE FILE RATHER THAN LISTED HERE** — so a page
that stops being a redirect rejoins the population on the next run instead of waiting for somebody to
remember it.

**Bound to:** *the App Router's file convention.* If routing ever stops being `page.tsx` under
`src/app`, the derivation goes with it.
**To reverse:** put a typed list back in each gate. ⛔ **Do not keep the derivation "as a comment" —
a dead list in a comment is the stale fact this file exists to stop**, and it is why the old lists
were deleted rather than preserved when this landed.

---

## ROUND 21 · D6 · THE PICKER IS A DOOR AND THE SENTENCE IS THE TRUTH — `src/components/Composer.tsx`

**Functional.** The composer has a **Name someone** control — refero screen
`76eab7dd-1e39-4dce-9832-4c3b21e4239f`, Cushion's `⊕ Tag someone` in the composer's own footer — and
pressing a person in it writes `@handle` into the box the member can still edit. ⛔ **The writer never
reads that control's state. It reads the sentence.** *So typing the handle yourself works exactly as
well, deleting it afterwards actually removes the reference, and there is no hidden list of tagged
people that can disagree with the words on screen.*

⚑ **THE INVENTION IS WHICH ONE IS AUTHORITATIVE.** *Every reference product holds the tag list as
state beside the text — which is why they all have the bug where you delete the name and the person
still gets told.* **Here the text is the record and the control is only a way in**, which is also the
answer to `npm run reach`'s rule: a feature reachable only by knowing that `@` does something is not
shipped.

**Bound to:** *the composer being a plain textarea.* A rich editor with real mention nodes would make
the node the truth and this decision would invert.
**To reverse:** hold the picked refs in state and post them as a list. **Then the delete-the-name bug
is yours to solve, and `lib/mentions.ts`'s one-rule-two-readers promise goes with it.**

---

## ROUND 21 · D6 · WHAT STAYED AS WORDS IS SAID OUT LOUD, BEFORE THE PRESS AND AFTER IT — `src/lib/mentions.ts`

**Visual, and it is `D2`'s PROSE class made into a surface.** A handle that resolves to nobody, a code
that names no job, and a person who has not opened `mayTagIntoWork` beside a job all produce a line
under the composer **naming the token and what would make it pass** — and the same line appears on the
written card afterwards.

⛔ **THE INVENTION IS REFUSING THE SILENT DROP.** *The natural shape is to store what resolves and
ignore the rest, which grows `D2`'s four unlinkable posts by one every time somebody mistypes a code
and nobody is told.* **Round fifteen's rule pointed at a write path: the consequence is the label, in
figures, before the press.**

**Bound to:** *there being a resolution step at all.* If naming ever becomes a picker-only act with no
free text, nothing can fail to resolve and these lines have nothing to say.
**To reverse:** drop the `words` half of `plan()`. ⛔ **Then take the `PROSE` row out of
`notes/references.tsv` as well, or the map will claim a class the product stopped being able to
produce.**


---

## ROUND 21 · D7 · THE COUNT IS THE SERVER'S ANSWER, NOT A DELTA — `src/components/PostCard.tsx`

**Functional.** Pressing like sends the post and gets back `{ liked, count }`, and the component
**draws what came back**. It never adds one to what it had.

⛔ **THE INVENTION IS REFUSING THE OPTIMISTIC UPDATE**, which is the standard pattern and is wrong for
this product specifically. *A figure here is a claim about the record — this repo has already killed
one for being arithmetic wearing a measurement's clothes — and an optimistic count is a number on
screen that no row supports, for however long the request takes and forever if it fails.* **Two
members pressing at the same moment converge on the row count instead of disagreeing.**

**Bound to:** *the write being fast and local.* Over a slow link the mark not moving for 200ms is the
cost, and it is the right cost while the database is in the same process.
**To reverse:** flip the mark on press and reconcile on the answer. ⛔ **Then decide what the number
says when the answer never comes, and write that down — that decision is the whole of why this one
went the other way.**

---

## ROUND 21 · D7 · AN ACT THAT WRITES NOTHING LOOKS DIFFERENT FROM ONE THAT WRITES — `src/components/PostCard.tsx`

**Visual.** A written reply keeps the verified ground and names its row; a quote and an offer get a
quiet `--color-sunk` ground, the label **NOT WRITTEN**, and one sentence saying what is missing and
which round owns it.

⛔ **THE INVENTION IS THAT THE UNBUILT ACT STAYS ON THE SURFACE, VISIBLY UNBUILT.** *The natural moves
are to hide the control or to let it keep lying; the first loses the affordance a member is looking
for and the second is the state this round exists to end.* **A product that discloses its own
incompleteness is the deliverable** — the same call `D4` made on `/enter`.

**Bound to:** *round 23 being real.* When the permission model lands these two become writes and the
quiet ground has nothing left to mark.
**To reverse:** one ground for all three again. ⛔ **Then the reply's confirmation stops meaning
anything, because it will read the same as an act that did nothing.**


---

## ROUND 22 · E1 · THE VERDICT GATES STEP ONE, NOT THE SUBMIT — `src/components/Onboard.tsx`

**Functional.** The handle is asked of the record 300ms after the typing stops, and **step one will
not advance until the answer is yes**. `lib/handles.ts` holds the rule and both the field and
`/api/join` read it.

⛔ **THE INVENTION IS WHERE THE GATE SITS.** *Every reference in the set validates on submit or one
step in — refero flow `799` refuses the username on the step after it is typed.* **Here the funnel is
eight answers long, so the refusal has to be the first thing that happens, not the last.** *The field
is the convenience and the unique index is the guard; what this decides is that the member never
reaches answer eight with a handle that cannot be theirs.*

**Bound to:** *the handle being the first question.* If the order ever changes, this moves with it.
**To reverse:** drop the `verdict?.ok` from `done[0]` and let `/api/join` be the only refusal. ⛔
**Then write the case where a member who answered everything is sent back to step one, because that
is what you have chosen.**

---

## ROUND 22 · E1 · THE ARRIVAL IS THE RECORD, AND IT SAYS WHAT IT HAS — `src/components/Arrived.tsx`

**Visual.** The funnel used to end on `href="/market"`. It ends on `/record/<handle>` — and for a
member whose only rows are an id and a label, that page draws a handle, an avatar derived from it,
and one sentence: *a handle and an id, and nothing else. Nobody has ticked anything of yours yet.*

⛔ **THE INVENTION IS REFUSING THE ZEROED PROFILE.** *The obvious move is to render the real record
page with every figure at zero — and `ROUND-3 §6` already killed that on `/record/greta`: "a
calculation with no inputs is not an explanation of the method, it is the method embarrassing
itself."* **An empty record here is not a gap, it is the product working: on this platform a record is
written by the people you finish work with.**

**Bound to:** *`E2`'s resolver not existing yet.* When a member's attributes are readable, this branch
narrows to the genuinely-empty case and the real page draws the rest.
**To reverse:** `notFound()`. ⛔ **Then the funnel ends on a 404 for the member it just made, which is
what it did before this row.**


---

## ROUND 22 · E2 · THE DATABASE TOPS UP THE RECORD'S MAP — `src/lib/db/members.ts`

**Functional.** `hydrate()` reads the members table and writes what it finds into `MEMBER_BY_HANDLE`
— the same object **205 synchronous call sites across 70 files** already read. A member who joined at
the door resolves everywhere, and not one of those files is edited.

⛔ **THE INVENTION IS MUTATING A MODULE EXPORT ON PURPOSE**, and it is the only shape that fits: the
205 reads live inside pure functions called from render (`standingOf`, `mutuals`, `lensFeed`), so
making the resolver async means rewriting the functions that hold them. *That is a round of its own.*

**Bound to:** *one process, and the record still being generated.* The cache and the joined set live
on `globalThis` because a route handler and a page are two bundles; behind several workers the answer
is a TTL or a channel, not a bigger cache.
**To reverse:** an async `memberOf(handle)` at every site. ⛔ **Price it first: 205 call sites, and
the forty pure functions above them stop being pure.**

---

## ROUND 22 · E2 · RESOLVABLE, AND NOT IN THE POPULATION — `src/lib/db/members.ts`

**Functional, and the gate taught it.** A member who joined is added to the lookup map and **not** to
`MEMBERS`, the array every derived population counts. They resolve by handle on every surface; they
appear in the network, the leaderboards and somebody's followers when something real puts them there.

⛔ **THE INVENTION IS THE SPLIT.** *The obvious move is one list. `npm run job` refused it —
`/record/bea/followers` declared 53 and rendered 57, because the social graph is derived over
`MEMBERS` and five strangers became five followers of somebody they have never heard of.* **And the
member's own consent already said so: `shownInNetwork` is false until they say otherwise.**

**Bound to:** *populations being derived rather than stored.* When following is a row somebody wrote,
this distinction disappears into the data.
**To reverse:** push into `MEMBERS` too. ⛔ **Then every derived figure in the product moves whenever
anybody signs up, and `SCREENS.md`'s declared figures stop being checkable.**


---

## ROUND 22 · E4 · THE ANSWER SHEET IS THE EDITOR — `src/components/ProfileEdit.tsx`

**Visual and functional.** The record draws every answer as a labelled row; on your own record the
row becomes the control. There is no `/settings/profile`.

⛔ **THE INVENTION IS REFUSING THE SECOND SCREEN.** *All four references in the base — Netflix,
Kickstarter, HBO Max, Medium — put editing on a separate settings page.* **A settings screen is a
second place the same facts live, and the two can disagree.** *Here the thing you read and the thing
you change are the same rows.*

**Bound to:** *the profile being a list of answers.* When a record carries drawn figures a member
cannot set, those stay read-only above this panel.
**To reverse:** a settings route. ⛔ **Then decide which of the two screens is the truth, and write it
down, because the next person will not guess the same way.**

---

## ROUND 22 · E4 · EACH ROW WRITES ONE COLUMN AND SAYS WHICH — `src/app/api/profile/route.ts`

**Functional.** One field per request, from a named set. The confirmation is `Written · members.bio`.

⛔ **THE INVENTION IS THE ABSENCE OF A SAVE BUTTON**, and the reason is the authorisation: a
whole-object write would let a caller send a key nobody put on the form, and the writable set is
`E3`'s ruling rather than whatever the body happens to hold. **The subject is never in the body at
all** — the `where` clause is the session's member, so a forged request updates nobody.

**Bound to:** *fields that are independently valid.* Two fields that must change together need one
request, and that request states the pair.
**To reverse:** a form with a Save. ⛔ **Then the ruling about which fields a member may set has to
move into the handler, and `npm run asked` stops being able to check it.**


---

## ROUND 22 · E5 · THE PAGE SAYS WHOSE LIFE IT IS SHOWING — `src/components/Generated.tsx`

**Visual, and it is a disclosure rather than a feature.** On the four surfaces generated around the
record's protagonist, a member who is not them reads: *This is Ines Okonkwo-Barreto's work, not
yours… Yours appear here the moment you take a job* — with **Find work** beside it.

⛔ **THE INVENTION IS PUTTING IT ABOVE THE FIGURES RATHER THAN HIDING THEM.** *The alternatives were
to blank the page for a member with no rows — which is the empty surface §FOUR-P forbids — or to say
nothing, which is a product quietly telling a stranger that 46 jobs are theirs.* **A product that
discloses its own incompleteness is the deliverable**, which is the same call `D4` made on `/enter`.

**Bound to:** *the record being generated around one member.* When a second member has a life of
their own, this component has nothing to say and should be deleted, not edited.
**To reverse:** remove the mount. ⛔ **Then `npm run empty` fails on that route by name, because its
population is derived from where the component is mounted.**

---

## ROUND 22 · E5 · THE GATE READS THE RAIL OFF THE RENDERED PAGE — `scripts/empty.mjs`

**Functional.** The places a new member can walk to are taken from `a.rail-item` on the page itself,
not from a list in the gate.

⛔ **THE INVENTION IS REFUSING THE SECOND LIST**, which is `ROUND-19`'s finding as a habit: a typed
population is a fact that goes stale, and this one would go stale the first time the rail changed for
a tier. **What a member can reach is what the rail says they can reach.**

**Bound to:** *the rail being a rendered list of links.* A rail built from a command palette or a
search would need its own derivation.
**To reverse:** type the routes. ⛔ **Then add the check that the typed list matches the rail, which
is the thing you were trying to avoid writing.**

---

## ROUND 23 · G6 · THE OVERLAY'S CACHE IS SPLIT IN TWO — `src/lib/db/overlay.ts`

**Functional.** An overlay's VERSION lives on `globalThis` and its APPLIED promise lives in the
module. One home for both halves, and `db/jobs.ts` and `db/members.ts` both take it.

⛔ **THE INVENTION IS NOTICING THAT AN OVERLAY IS NOT A CACHE OF A VALUE.** *Round 21 moved these
caches onto `globalThis` because a route handler and a page are two bundles — correct for a VALUE and
exactly half an answer for a MUTATION. `hydrate()` writes into `BRICK_BY_CODE`; a flag on
`globalThis` outlives the module it describes, so the second copy is told the work is done and never
does it.* **Driven: a job taken through the Studio, the row written, the page reloaded, and the chart
identical — three restarts before the cache was the suspect.**

**Bound to:** *the overlay mutating module-level record objects.* If the record is ever read through
a function rather than a module object, the whole file goes.
**To reverse:** put `done` back on the bus. ⛔ **Then a second bundle — or one HMR — silently serves
the generated record while claiming it has been overlaid.**

## ROUND 23 · G6 · A PRESS MOVES WHAT THE LABEL PROMISES — `lib/acts.ts` `moves`

**Visual and functional at once, because it is a label.** An `Act` carries `bricks` (what it applies
to, and lists as doors) and `moves` (what one press actually changes). For `tick`, `declare` and
`rescope` they are the same list; for `take` and `handback` — the two labels round nineteen wrote as
*"one of the 3"* — `moves` is one job.

⛔ **THE INVENTION IS TREATING THE LABEL AS THE CONTRACT RATHER THAN THE CODE.** *The first wiring
passed the whole set to every act, and `npm run studio` printed `untaken 4→1 · in hand 1→4` from a
control reading "Take one of the 3 that are open".* **Round fifteen: the consequence is the label.
Until this round the panel could not write, so the two could not disagree.**

**Bound to:** *two of the five labels being singular.* If round 19's wording changes, `moves` changes
with it — they are one decision in two places and the comment in `acts.ts` says so.
**To reverse:** pass `bricks`. ⛔ **Then a member who wanted one job hands back four.**

---

## ROUND 24 · H1 · THE SENTENCE LIVES IN THE ADDRESS — `/make?ask=…`

**Functional.** Pressing *Cut it into jobs* navigates. The member's words go into the query string,
the server reads them, and `shapes()` receives a real input for the first time.

⛔ **THE INVENTION IS REFUSING TO BUILD `H3`'s TABLE A ROW EARLY.** *The checker says "after a
reload", and a `useState` inside a client component cannot survive one — a member who types a
paragraph, cuts it and refreshes has not agreed to lose it.* **The address is the honest place for a
READ parameter: it costs no schema the round that owns the conversation would have to replace, and it
is shareable and back-buttonable, which no piece of React state is.**

⚑ **AND IT MADE ROUND THREE'S FIX OBSOLETE RATHER THAN EXTENDING IT.** *`B1` concluded that a button
which cannot honestly re-cut should SAY what it did. It was right about the constraint and the
constraint has gone: the client still invents nothing, because the thing that cuts is now on the
server with the record in front of it.*

**Bound to:** *a cut being a pure function of one sentence.* The moment a cut carries a correction
history — `H3` — the address cannot hold it and this becomes rows.
**To reverse:** put the objective back in `useState`. ⛔ **Then `npm run cut` fails on the reload,
which is the assertion the row exists for.**

## ROUND 24 · H1 · THE WORKED-EXAMPLE ROW IS MONO, NOT A CAUTION BAND — `.mk-example`

**Visual.** Under the prompt field and inside its outline: a mono mark reading `worked example`, then
one line saying the nine rows are the same nine whatever you write.

⛔ **THE INVENTION IS THE REGISTER.** *`notes/cut-sources.md` ③ — refero `b7df8424`, whose provisional
state is "a subtle monospaced beta tag".* **A yellow caution band would say the Workshop is broken.
What is true is duller and narrower: these rows are an example** — and in this product `--font-mono`
already means *the machine's own word*. No hue, no border, no icon: `BRIEF-14`'s rule is that a ground
on every member of a set is paint, and this row must read quieter than the field above it.

⚑ **AND IT IS NOT ADDED — IT IS MOVED.** *The caption below carried a longer version and framed the
invariance as a VIRTUE: "which is why re-cutting cannot invent one", true of the PRICES and false of
the choice of rows.* **Thirty-nine words out, twenty-six in;** `npm run measure` against
`r24-h1-before`: words −2, above the fold −2, whitespace +0.001, clutter unchanged.

**Bound to:** *the split ignoring the sentence.* ⛔ **`H2` is the row that makes it false, and the row
must be DELETED there rather than reworded — a product that keeps calling a real answer an example is
the stale refusal `ROUND-15` calls the sharpest fault of all.**

## ROUND 24 · H2 · TWO TERMS, NOT ONE — `lib/cut/cutter.ts` `FLOOR`

**Functional.** A template matches when the objective contains **two** of its terms. One is not a
match.

⛔ **THE INVENTION IS A THRESHOLD WHERE THE OBVIOUS ANSWER IS "ANY HIT".** *Driven on the library as
written: "settlement" alone hits `settlement-layer`, so **"I want a settlement with my landlord"
would come back as nine protocol jobs at £281,000.*** **One word is a coincidence; two is a subject.**
⚑ *`npm run cutter --selftest` is exactly that sentence, and it requires the product to refuse it — so
the threshold is a claim the gate can lose, not a number in a file.*

**Bound to:** *templates matching on plain terms.* A cutter that reads a sentence properly — `H2`'s
model path, when a provider exists — does not need a floor at all.
**To reverse:** set it to 1. ⛔ **Then `cutter --selftest` goes red, which is the point of it.**

## ROUND 24 · H2 · A REFUSAL IS ITS OWN SURFACE — `components/CutRefused.tsx`

**Visual and functional.** When the cutter refuses, `/make` mounts a refusal rather than a desk with
nine tenths hidden. It has the same band, the same field and the refusal in the row `H1` put the
caveat in — and it is a plain `GET` form, so it works with scripting off.

⛔ **THE INVENTION IS REFUSING THE BRANCH INSIDE `MakeDesk`.** *The desk IS a cut: three shapes, a
configuration table, prices, a post control. With no cut there is no desk* — and a component that
renders its own absence is how a surface ends up with half its state unreachable and untested.
⚑ **AND `G11` LEAVES THE GEO MODULE FOR THE FIRST TIME:** every refusal says what would make it pass.
*The refusal names the five trades that have been written up and says an operator can write yours up
— which is `H2`'s flywheel stated to the person who would benefit from it.*

**Bound to:** *the cutter being able to refuse.* If every sentence becomes a cut, this never renders.
**To reverse:** render the refusal inside the desk. ⛔ **Then every hook in `MakeDesk` runs against an
empty `shapes` array and the first `shapes[0].id` throws.**

## ROUND 24 · H3 · A CORRECTION IS A SMALL GRAMMAR THAT REFUSES OUT LOUD — `lib/cut/correct.ts`

**Functional.** Three corrections are understood — drop a job, split one in two, name what you will
pay for one — and anything else is refused by name and kept as a turn.

⛔ **THE INVENTION IS REFUSING TO GUESS.** *Reading an arbitrary sentence is the MODEL path and there
is no provider configured, so the alternative to a small grammar was a heuristic — and a heuristic
that guesses WHICH job to delete is the one guess this product must never make.* **"That one" is
refused, not resolved.**
⚑ **AND A REFUSED CORRECTION IS THE MOST VALUABLE TURN IN THE CONVERSATION.** *It is written to
`cut_turns` anyway, because it is the sentence that would have become a template* — which is the
flywheel his ruling buys, arriving as data rather than as an argument.

**Bound to:** *there being no model.* When one is configured, a sentence the grammar cannot read goes
to it — and the grammar stays, because a deterministic drop is better than a probabilistic one.
**To reverse:** accept anything and apply a best guess. ⛔ **Then a member says "make it better" and
loses a job they needed, and nothing on the page says which.**

## ROUND 24 · H3 · THE AGREEMENT IS ONE TRANSACTION, NOT N POSTS — `server/acts/agreeCut.ts`

**Functional.** A kept cut is agreed in one act: every job and the stamp that closes the conversation,
or nothing. The desk's older path — `postBrick` once per row — stays for a preview nobody kept.

⛔ **THE INVENTION IS REFUSING THE LOOP FOR THIS CASE.** *`G5` posts job by job and reports what
landed, which is right for a member posting one thing at a time.* **An agreement is not that: "you
come to a consensus you are happy paying x money for x bricks" is one decision, and a partial
agreement is not a thing a member can mean.**
⚑ **AND IT DOES NOT CALL `postBrick`** — rule 1, no act calls another act — so the insert is written
out again inside the transaction. *That is the cost of the rule and it is the right cost: the
alternative is an act whose guard lives in another act's `where`.*

**Bound to:** *a cut being agreed whole.* If a member is ever allowed to agree part of a cut, this
becomes a loop again and the stamp moves.
**To reverse:** call `postBrick` in a loop. ⛔ **Then `npm run acts` fails on "no act calls another
act", which is the rule that keeps a guard from living somewhere a new caller forgets.**

## ROUND 24 · H4 · A SCOPE MAY BE A MEMBER — `lib/ask.ts` `{ member }`

**Functional.** `rowsIn` takes a handle and returns what that account can actually see: work posted in
the open, work that is theirs either side, and work inside rooms they are in. Nothing else.

⛔ **THE INVENTION IS NOTICING THAT `everywhere` WAS THE LEAK, NOT THE SOCIETY SCOPE.** *`H4` points at
the tagged case and the tagged case was already correct — driven before a line was written: zero ids
outside the room across nine societies and four question classes.* **What was wrong was the Analyst's
own tab: `rowsIn("everywhere")` returned every job in the record, societies the asker had never been
admitted to included, under a line reading "everything your account can see".**
⚑ *And this file's own header had already made the argument — "an analyst that reads a room's jobs
and prints the median in the open feed has leaked the room, and it would have done it while every
gate stayed green". It was written about the Wire and it was true of the Analyst.*

**Bound to:** *visibility being a property of a job.* If a room's wall ever governs reads rather than
the job's own `visibility` and `society`, this moves to wherever that lives.
**To reverse:** pass `everywhere` from a surface. ⛔ **Then `npm run scoped` names the file, because
the gate greps for the caller and not only for the answer.**

## ROUND 24 · H4 · THE ANALYST IN THE STUDIO IS A ROW, NOT A CHAT — `components/AskHere.tsx`

**Visual.** One field and one answer, inside a project, scoped to the room the project sits in — with
the scope line in mono under the answer and a door to the full tab carrying the question.

⛔ **THE INVENTION IS REFUSING TO MOUNT `AnalystChat`.** *It is a surface — turns, drafts, provenance
panels, its own post control — and dropping it into the Studio would put a second page inside the
densest page in the product.* **`SUBTRACT BEFORE YOU ADD`, and `BRIEF-24` §② says the round adds no
new place.**
⚑ **AND THE SCOPE LINE IS NOT DECORATION.** *A figure whose denominator is invisible is the fault this
product corrects everywhere else; here the denominator is a visibility rule, so it is stated in
words — and it is what tells a member the answer is narrower than the market.*

**Bound to:** *a project being in at most one room.* A project spanning two rooms has two
denominators and this component states one.
**To reverse:** remove the mount. ⛔ **Then a member looking at work has to leave the work to ask
about it, which is the one thing `H4` says the Analyst must not require.**

---

## ROUND 25 · J1 · THE FALLBACK LEDGER IS A STATE, NOT A LOG — `lib/db/reached.ts`

**Functional.** Every read that may fall back to the generated record records its LAST outcome, and
`FellBack` renders the ones currently failing. A source that failed and then succeeded is no longer
falling back.

⛔ **THE INVENTION IS REFUSING TO ACCUMULATE.** *The obvious shape is a log of failures, and a log
would put a permanent warning on the product the first time anything hiccupped* — which is how a
warning stops being read inside a week. **The absence is the data:** `FellBack` renders nothing when
nothing fell back, which is `BRIEF-14`'s rule applied to a failure state.

**Bound to:** *the fallback being right.* `D3` ruled it for the Wire and `E1` for the door: if the
database cannot be reached the generated record stands. **If that ruling is ever reversed, this file
goes with it and the product goes down instead.**
**To reverse:** delete the notes and keep the catches. ⛔ **Then `npm run ships --selftest` goes red,
which is the one gate that points a built product at no database at all.**

## ROUND 25 · J1 · A MISSING DATABASE IS A VISITOR, NOT A FIVE HUNDRED — `db/session.ts`

**Functional.** `viewer()` catches, notes, and returns null. A stranger cannot be signed in when the
thing that holds sessions is gone.

⛔ **THE INVENTION IS CALLING THAT THE HONEST ANSWER RATHER THAN AN ERROR.** *Driven: with
`PANTARA_DB_DIR` pointing at nothing, that one `sql` call threw and every private route answered with
a stack trace — so the product's only reachable screen was a Next.js error page.* **Now every visitor
lands at the door, and the door says the database could not be reached** — which is the one thing a
stranger needs told before they try to join.

**Bound to:** *sessions living in the database.* A token signed rather than stored would survive the
outage and this would be wrong.
**To reverse:** let it throw. ⛔ **Then the product's answer to a missing database is a stack trace,
which is `J1`'s END inverted: serving fiction replaced by serving nothing.**

---

## ROUND 25 · J3 · THE CREDENTIAL IS A ROW, NOT A COLUMN — `db/migrations/0015`

**Functional.** `credentials` is its own table keyed on `member_id`. A member with no row there is an
invented member, and that is the definition rather than a consequence of it.

⛔ **THE INVENTION IS REFUSING A NULLABLE COLUMN ON `members`.** *The obvious shape is
`members.email` and `members.password_hash`, and it would have made the boundary between real and
invented a VALUE somebody can set by accident.* **A missing row cannot be set at all**, and every
question the product asks — may this account act, can it be signed in as, is it a person — is a join
away.

**Bound to:** *every seeded member having no credential.* If the platform ever mints credentials for
the record's own members, the boundary moves and this file is where it moves from.
**To reverse:** two nullable columns. ⛔ **Then `J4`'s ruling has no enforcement and "invented" is a
convention again.**

## ROUND 25 · J3 · A GATE JOINS, AND THAT IS THE WHOLE HARNESS MIGRATION — `scripts/_base.mjs`

**Functional.** `signIn` no longer clicks a member out of a list; it joins a fresh account through
`/api/join`, reads the six-digit code out of `.data/last-code.json`, and proves the address.
`postAJob` does the same and posts one brick, for the gates that need a job with a real issuer.

⛔ **THE INVENTION IS THE FILE, AND IT IS THE ONLY WAY A MACHINE CAN DRIVE A JOURNEY WHOSE MIDDLE
STEP IS AN INBOX.** *`lib/db/mail.ts` writes it ONLY when no mail provider is configured and ONLY
outside production — in the mode that ships, the same function refuses to send and says so, so the
file cannot exist there.* **It is a local-install artifact under a gitignored directory.**

⚑ **AND THE GATES GOT STRONGER RATHER THAN WEAKER.** *`npm run life` used to take a seeded job and
need its issuer — an invented member — to tick. It posts its own job now and drives the whole life
between two real members with nothing seeded in it.* **`npm run studio` hands the job back, which it
never did: it had been eating the open jobs one run at a time until the walk said so.**

**Bound to:** *joining being the only way in.* The moment there is a second, this file has to choose.
**To reverse:** a route that mints a session for a handle. ⛔ **That is a backdoor in the product,
which is the thing this round exists to remove.**

## ROUND 25 · J4 · ONE SENTENCE FOR BOTH HALVES OF A REFUSAL — `db/credentials.ts`

**Functional.** "No address here" and "wrong password" get the same words, and the comparison runs
against a dummy hash when there is no row so the two paths cost the same.

⛔ **THE INVENTION IS REFUSING TO BE HELPFUL.** *Telling a stranger which half was wrong turns the
sign-in form into a list of who has an account — on the page that has just deleted exactly such a
list.* **The sentence says so out loud — "Nothing else about the account is said here, on purpose" —
because a refusal that looks unhelpful and is not explained reads as a bug.**

**Bound to:** *the door being reachable by anybody.* A door behind an invite that has already been
proven could afford to say which.
**To reverse:** two messages. ⛔ **Then the account-enumeration hole is back and `npm run join`'s
"the refusal says nothing about the address" goes red.**

## ROUND 25 · J5 · A COOKIE WITH NO ROW IS NOT A SESSION — `db/session.ts` `stale()`

**Functional.** The layout asks, once per private request, whether the cookie names a session that
still exists — and sends the request to the door when it does not.

⛔ **THE INVENTION IS PUTTING THE SECOND HALF OF THE CHECK WHERE THE DATABASE IS.** *The middleware
checks the cookie and not the row DELIBERATELY — it runs on the edge and the spine reads `node:fs` —
and that was harmless while nothing ever deleted a row.* **`J5` deletes one, and `npm run out` found
what it left behind in a single press: a COPY of the token still served a private page.**

⚑ **AND IT ONLY REDIRECTS.** *Driven: clearing the cookie there answers 500 — Next allows a cookie to
be written only from a Server Action or a Route Handler.* **A dead cookie is harmless; signing in
replaces it.** ⛔ *The path comes from a header the middleware sets, because the first version
redirected `/welcome` to itself: `ERR_TOO_MANY_REDIRECTS`.*

**Bound to:** *sessions being rows.* A signed token would carry its own validity and this would be
dead weight.
**To reverse:** trust the cookie. ⛔ **Then `npm run out`'s last line goes red, which is the line
`close()`'s own comment has been arguing for since round 22.**

## ROUND 25 · J4 · THE DOOR IS A FORM POST TO A ROUTE HANDLER — `api/signin`

**Functional.** `<form method="post" action="/api/signin">`, not a server action.

⛔ **THE INVENTION IS WHERE THE COOKIE IS SET, AND IT WAS FOUND BY READING A LOG.** *The first
version was a server action: `POST /enter` answered 200, the action set the cookie and redirected to
`/`, and the very next line of the log is `GET /welcome` — the middleware turning a cookieless
request round.* **`/api/join` has set a session from a Route Handler since round 22 and has never
lost one.**
⚑ **AND IT WORKS WITH SCRIPTING OFF**, which the way IN to a product had better.

**Bound to:** *nothing but Next's own behaviour here.* If an action ever reliably carries a cookie
through a redirect, the form can go back.
**To reverse:** a server action. ⛔ **Then signing in appears to work and silently does not, which is
the failure mode the whole round exists to remove.**

## ROUND 25 · J6 · "MY" IS A PARAMETER — `lib/atlas.ts`

**Functional.** `myWork()`, `myInbox()` and `railCounts()` take a handle. The rail passes the
viewer's; with no session it passes nothing and renders no badges at all.

⛔ **THE INVENTION IS THAT NO COUNT IS NOT ZERO.** *A badge reading 0 says "you have nothing"; no
badge says "this is not about you", which is what a stranger at the door is owed.* **And a zero would
have been a figure computed from somebody else's rows, which is the fault the row exists to end.**
⚑ **AND THE REQUESTS HALF WAS NOT SCOPED AT ALL** — driven on a fresh account, the Inbox badge read
**7**, every one of them addressed to somebody else.

**Bound to:** *`atlas.ts` being the one definition of both counts.* `Rail.tsx` used to hold its own
copy; if that ever comes back, this is two files again.
**To reverse:** default the parameter and stop passing it. ⛔ **Then `npm run me`'s ceiling cannot
fall, because the rail is on every screen and counts for one member.**

## ROUND 25 · J6 · THE DOOR CARRIES THE ACT WHEN THERE IS NOTHING HELD — `/work`

**Visual.** With no work, `Doorway`'s `actions` slot carries **Find work that is open** in the brand
fill, beside the three figures reading zero.

⛔ **THE INVENTION IS PUTTING IT THERE RATHER THAN IN THE EMPTY PANEL.** *The obvious place is beside
the sentence that says you are holding nothing — and that is 600 pixels down, which `npm run job`
said in its own words: "1 on the page, none in the first screen".* **Refero's rule ①: the act sits
with the fact that motivates it, and the fact is the three zeros.**
⚑ *And the empty panel does NOT get a copy — `ROUND THREE`'s R3-3 was one control existing twice,
345 pixels apart, with the two copies disagreeing.*

**Bound to:** *an empty account being a normal state.* `BRIEF-25` rules it so in its own words; if a
member could never be empty this branch never renders.
**To reverse:** show the filters and nothing else. ⛔ **Then the first surface a new member opens has
no primary action on it, which is `BRIEF-16`'s whole subject.**

## ROUND 26 · K1 · A LENS TAKES THE VIEWER, AND IT IS A REQUIRED ARGUMENT — `lib/market.ts`

**Functional.** `visibleBricks(who)`, `lensRows(id, who, d?)` and `lensCount(id, who, d?)` all take
the member as a positional argument with **no default**. The nine lenses' own `rows(who)` do too.

⛔ **THE INVENTION IS THE ABSENCE OF THE DEFAULT, AND IT IS THE WHOLE POINT.** *A default is how this
fault was born: nine lenses, none of which had to say whose market it was, so none of them did.*
**Driven before it: two members who joined minutes apart read `/market/open` byte-identical, with a
rail offering them "In your rooms 98" — Ines's ninety-eight.** ⚑ **And the required argument is what
FOUND the other three call sites** — `app/page.tsx`, `lib/atlas.ts` and the seed census — *two of
which still pass the protagonist and now say in writing which row owns them.*

⛑ **IT ALSO CAUGHT ITSELF.** *`scripts/seed.mjs` called `lensRows(l.id)` and would have gone on
calling it: `undefined` is a member in no rooms, so eight chapters of the lock quietly moved. The
gate reported it on the first run after the change, which is the one job that gate has.*

**Bound to:** *the market being read by more than one member.* If the product ever went back to one
protagonist, a default would cost nothing and save four arguments.
**To reverse:** `who = ME`. ⛔ **Then every future lens is born reading one person's market and
nothing fails.**

## ROUND 26 · K1 · A BANNER THAT NAMES WHICH HALF IS ALREADY YOURS — `components/Generated.tsx`

**Visual.** `Generated` gains an optional `yours`. Given one, the heading reads *"Part of this studio
is Ines Okonkwo-Barreto's record, not yours"* and the sentence names what the reader already owns
before naming what they do not.

⛔ **THE INVENTION IS CORRECTING A REFUSAL RATHER THAN A CLAIM.** *`ROUND-15`'s eleventh and sharpest:
a stale CLAIM is found by driving; a stale REFUSAL is found by nothing, because everything about it
reads as rigour.* **`K1` moved the Studio's plan limit, refusals, acceptance defaults and frozen sum
onto the viewer, and the panel above them went on saying the figures below were somebody else's —
over "Running 0 of 1 blocks", which is the reader's own allowance reading zero because they have done
nothing.**
⚑ **THE PROP IS OPTIONAL SO THE CORRECTION REACHES ONE SURFACE.** *`/` and `/inbox` are `K4` and `K3`
and their figures really are the protagonist's; they pass nothing and keep today's sentence word for
word.*

**Bound to:** *a surface being half moved onto the viewer.* When `K3` and `K4` finish, every caller
passes `yours` and the default branch is dead — **delete it then, and not before.**
**To reverse:** drop the prop. ⛔ **Then the Studio tells a member that the controls they are about to
press belong to somebody else.**

## ROUND 26 · K3 · A ROOM IS A MEMBERSHIP, NOT A KIND — `/inbox`

**Functional.** The Inbox's thread filter is `t.members.includes(you) || (t.kind === "society" &&
!!t.society && myRoomIds.includes(t.society))`. `REQUESTS` is filtered by `r.to === you`.

⛔ **THE INVENTION IS READING THE MEMBERSHIP THE SOCIETIES TAB ALREADY COUNTS, rather than adding a
second guard.** *`myRoomIds` is computed sixty lines up from the same `MEMBERSHIPS` rows — so the two
surfaces cannot disagree about which rooms you are through.* **`G4` guarded the WRITE path with a
`where exists` against `room_members` and left the READ path a predicate over a list; the privacy
test only ever drove a two-person direct room, so nothing saw it.**

**Bound to:** *`MEMBERSHIPS` being the membership of record.* When `room_members` becomes the only
answer, this reads that instead — and the fallback above it (`if (mine.length) rooms = mine`) is
where that already happens.
**To reverse:** `|| t.kind === "society"`. ⛔ **Then any member reads every society room's history by
opening their Inbox, and no gate in this repo says so.**

## ROUND 26 · K3 · A MAILBOX IS A CONNECTED ACCOUNT — `lib/outside.ts`

**Functional.** `connected(handle)`, and all four exports take a handle and answer nothing for
anybody it says no to. The Inbox passes `outside={brief ? … : undefined}`, so the tab is absent
rather than empty.

⛔ **THE INVENTION IS THAT "NOT CONNECTED" IS A REAL STATE AND NOT AN EMPTY ONE.** *An Outside tab
holding nothing says "you have no mail"; no tab says "you have connected nothing", which is what is
true. `InboxView` already rendered the chip as `{outside && …}` — the honest answer needed no new
branch on the surface.*
⚑ **AND THE PREDICATE IS ONE FUNCTION, IN THE MODULE, NOT A BRANCH ON THE PAGE.** *There is no
`connections` table and this row does not add one; the day there is, `connected()` reads it and no
caller changes.*

**Bound to:** *the outside mailbox being generated rather than connected.* It stops being true the
first time a member links an account.
**To reverse:** drop the argument. ⛔ **Then every member's Inbox offers them four strangers' emails,
with the bodies written out, as their own.**

## ROUND 26 · K4 · THE RATCHET BECOMES A RULE — `npm run me`

**Functional.** The gate no longer compares a count to a ceiling. It classes every file as a READER
or a declared exemption, and **one reader is a failure**.

⛔ **THE INVENTION IS THE FOURTH CLASS: A GENERATOR.** *`BRIEF-26` K4 asks for three exemptions.
Four files do not read the protagonist the way a surface does — they build the record around her,
which is `seed.ts`'s class and `seed.ts`'s own stated reason for being exempt.* **Declaring them, each
naming what it generates, is what lets the reader count reach zero and stay there.** ⚑ *An exemption
with no reason beside it is how an exemption becomes a habit — the gate said so at the top before
this row, and every new row obeys it.*

⚑ **AND THE SELFTEST CHANGED SHAPE WITH IT.** *Lowering the ceiling by one tested arithmetic. The
injury now WRITES A FILE into `src/` that reads the constant, re-runs the gate's own walk — not a
second copy of the predicate — asserts the file is named, and deletes it in a `finally`.*

**Bound to:** *the record being generated around one member.* When it is not, the four generators
lose their reason and the list goes back to three.
**To reverse:** a ceiling. ⛔ **Then a new surface reading the constant passes as long as an older one
was fixed in the same commit, which is how 56 files became 52 and stayed there for a round.**

## ROUND 26 · K4 · THE HANDLE TRAVELS DOWN THE CLIENT CHAIN — `Rail → Nav → Switcher`

**Functional.** `Nav` takes `me`, passes it to `Switcher`, and `Switcher` draws the progression from
it — `me ? progressFor(me) : []`. The Rail's credit meter renders only when there is a handle.

⛔ **THE INVENTION IS PASSING IT RATHER THAN LOOKING IT UP.** *`Switcher` is a client component: it
cannot ask the session, and the obvious fix — an API route for "who am I" — is a network round trip
on every render of the command palette for a fact the server already had.* **The Rail is a server
component, it already resolved the viewer for its badges, and the handle is one more prop.**
⚑ **AND A VISITOR GETS NO METER, by the same rule `J6` set for the badges:** *a zero says "you have
nothing"; no meter says "this is not about you", which is what a stranger at the door is owed.*

**Bound to:** *the Rail resolving the viewer.* It has since `J6`; if that ever moves, this moves with
it.
**To reverse:** look it up in the client. ⛔ **Then every screen carries a fetch for a string the
server rendered the page with.**

## ROUND 26 · K5 · THE IDIOLECT IS THE PROBE — `npm run mine`

**Functional.** The whole-route pass asserts that any figure whose label matches `/\b(you|your)\b/`,
read by the member who has done nothing, is zero or absent. Seven exceptions are declared in the
file, each with its reason.

⛔ **THE INVENTION IS USING THE PRODUCT'S OWN VOICE AS THE ORACLE.** *There is no general way to ask a
rendered page "is this figure about the reader" — but this product already answers it, on every
surface, in the label: `VOICE.md` and twenty-seven rounds of "you hold", "waiting on you", "you are a
member".* **A rule that rides on a convention the product already keeps costs nothing to maintain and
fails loudly the moment a new surface breaks either.**
⚑ **AND THE EXCEPTIONS ARE DECLARED RATHER THAN PATTERN-MATCHED AWAY** — *"you can read, of 276 open"
is a fact about the market; "You" on the network graph is a node label.* **An undeclared exception is
how a gate quietly stops checking.**

**Bound to:** *the second person marking the reader's own rows.* If the product ever says "held by
this member" instead of "you hold", the probe goes blind and the exception list will not save it.
**To reverse:** assert only the fourteen named routes. ⛔ **Then a new surface can show a fresh member
somebody else's figures and nothing asks.**

## ROUND 26 · K5 · A READING IS TAKEN WHEN THE TEXT STOPS MOVING — `scripts/mine.mjs`

**Functional.** `settle()` waits for `main`'s `innerText` to be identical across two samples 320ms
apart, instead of sleeping a fixed time.

⛔ **THE INVENTION IS TREATING "STILL DRAWING" AS A STATE THE GATE MUST WAIT OUT, not a duration to
guess.** *Driven: with ONE session in both browsers, 36 of 37 routes went identical and `/clerk` did
not — "Depth is 128" against "Depth is 1", which is `ClerkDraft`'s `Typewriter` read at two different
characters.* **The component is correct; the gate was wrong.** ⚑ **And it is the fail-first that found
it** — the true run had been green for three passes, because two browsers doing the same thing at the
same moment usually land on the same character.

**Bound to:** *the page settling at all.* A surface that animates for ever would hit the 9s ceiling
and be read anyway, which is the honest failure — it says so rather than hanging.
**To reverse:** `waitForTimeout(500)`. ⛔ **Then every comparison in this file is flaky in a way that
looks exactly like a privacy leak, which is the worst possible thing for a privacy gate to be.**

## ROUND 27 · K1 · A CODE HAS A PURPOSE — `db/migrations/0016_reset.sql`

**Functional.** `email_codes.purpose` — `verify` or `reset` — named by both writers and required by
both readers.

⛔ **THE INVENTION IS THAT RE-AIMING THE CODE MACHINERY WITHOUT IT WOULD HAVE BEEN A HOLE, NOT A
FEATURE.** *`verifyEmail` read EVERY live code for the member. Mint a reset code into the same table
and it proves an address nobody proved; mint a verify code and it sets a password.* **Two kinds of
secret in one column with no discriminator is the shape of an authentication bypass** — and the
brief's own framing ("this is re-aiming what is there, not building it") is exactly the framing under
which it would have been missed.
⚑ **DRIVEN BOTH WAYS.** *`npm run reset` joins a second account and leaves it UNVERIFIED — the one
state where a live `verify` code exists — and tries it at `/api/reset`. With the `purpose` clause
removed, it resets the password.*

**Bound to:** *one table holding both kinds.* Two tables would make the discriminator structural and
cost a join nobody needs.
**To reverse:** drop the clause. ⛔ **Then a code emailed to prove an address sets a password, and
nothing in the product says so.**

## ROUND 27 · K1 · THE LIMIT IS A ROW AND A `where` CLAUSE — `lib/db/limit.ts`

**Functional.** `within(gate, address, source)` writes one row per attempt and counts the window.
Two subjects — per address and per source — and the stricter answer wins. The address is SHA-256'd
before it is stored.

⛔ **THE INVENTION IS REFUSING AN IN-MEMORY BUCKET, and the two reasons are already paid for in this
repo.** *It is per PROCESS — `lib/db/members.ts` names that cost in its own header — and it is lost
on every deploy, which is exactly when a limit matters most.* **A row and a `where` clause is the
same shape as `sessions` and `email_codes`, and it survives a restart.**
⚑ **AND IT FAILS OPEN, DELIBERATELY, WITH THE REASON WRITTEN DOWN.** *A limiter that refuses every
request when its own table is unreadable turns one outage into a total one — and the thing it
protects is itself a database read that fails on the next line anyway.* **`noteRead` records the
fallback, so it is visible rather than silent.**
⛑ **THE ADDRESS IS HASHED because a table of addresses typed at a reset door is a list of who tried**
— including people who have no account here.

**Bound to:** *`attempts` being written on every public door.* `K5` adds callers; it does not add a
mechanism.
**To reverse:** a memory map. ⛔ **Then the cap resets on every deploy and differs per worker.**

## ROUND 27 · K1 · THE ACT NAMES ITS OWN CONSEQUENCE — `/forgot`

**Visual.** The primary control reads **"Set it and sign out everywhere"**, and the page says the same
thing twice more: in the second line, and in the note under the form.

⛔ **THE INVENTION IS `ROUND-15`'s RULE APPLIED TO A DESTRUCTIVE ACT: THE CONSEQUENCE IS THE LABEL.**
*Not one of the six reference flows says it. All six label the button "Reset password" and end every
session anyway.* **A control that quietly signs out five devices is a control that states what it
will take AFTER the press** — and `/enter` then reports the figure, which is the second half of the
same rule: *a flow ends where it started, changed and visible.*

**Bound to:** *a reset ending every session.* If it ever only ended the current one, the label would
be a lie in the other direction.
**To reverse:** "Reset password". ⛔ **Then the most surprising thing this product does to a member's
other devices happens with no warning at all.**

## ROUND 27 · K2 · THE AUTHORITY IS A VALUE, AND IT IS EMPTY — `lib/money/resolve.ts`

**Functional.** `AUTHORITIES` is a declared list with one member. `UNDECIDED` is an exported object
carrying what cannot happen, what would make it happen, and who it waits on. `settlements.decided_by`
is `not null` with no platform value.

⛔ **THE INVENTION IS THAT THE HOLE IS A VALUE THE PRODUCT RENDERS, NOT A COMMENT.** *His ruling was
"build the mechanism with the authority as a parameter; leave the parameter empty and say so on
screen." A `TODO` is a note; a default of `"pantara"` is the product quietly appointing itself as the
thing his own money design says it may never be.* **A declared list with a sentence beside it is the
shape `lib/asked.ts` uses for the questions the door does not ask and `scripts/me.mjs` for its
exemptions, and it is the only one of the three that a surface can print.**
⚑ **AND BOTH PARTIES AGREEING IS NOT A CHEAT.** *It appoints nobody — the money moves because the two
people whose money it is say the same thing about it — and it is most disputes.*

**Bound to:** *there being no named decider.* The day he names one, `AUTHORITIES` grows a second entry
and `UNDECIDED` is deleted.
**To reverse:** default `decided_by` to the platform. ⛔ **Then Pantara is the release authority, which
is the one thing the money design says it is never.**

## ROUND 27 · K2 · A PARTIAL RESOLUTION IS TWO ROWS — `server/acts/sayHowItEnds.ts`

**Functional.** A split writes a `refund` leg and a `release` leg, each with its own cause and its own
`uuidv7` from `at + i`. A zero-value leg is not written at all.

⛔ **THE INVENTION IS REFUSING THE ADJUSTED FIGURE, and the row asked for it in those words.** *An
adjusted figure is a number somebody changed. Two rows are two movements, each with a direction, an
amount and a cause `/money` can trace to the test it turned on.*
⚑ **AND A MOVEMENT OF NOTHING DID NOT HAPPEN** — an outcome that sends everything one way writes one
row, not one row and a zero.

**Bound to:** *`cause` being `not null` on the table.* The rule is enforced by the schema, not by this
act, so a second writer cannot skip it.
**To reverse:** one row with a net figure. ⛔ **Then the ledger holds a number nobody can explain, and
`/money`'s whole argument — that every figure walks back to a test somebody passed — stops being
true.**

## ROUND 27 · K3 · TOLD, NOT BLOCKED — `/brick/[code]`

**Functional.** A member with nowhere to be paid gets a warning above the take control. The control
stays live.

⛔ **THE INVENTION IS THE DISTINCTION, AND THE FIRST DRAFT GOT IT WRONG IN THE MOST INSTRUCTIVE WAY.**
*The row says "told BEFORE they take paid work, not after they finish it", and I appended it to
`takeRefusals` — the list that disables the control.* **With no payments partner connected that stops
every member taking every paid job, which is the product not working rather than the product being
honest.** ⚑ *A refusal is for what the record forbids. A warning is for what the member should know.
`takeRefusals` is the first and this is the second, and they are not the same list.*

**Bound to:** *the platform not yet being able to pay anybody.* When a partner is connected the
warning only appears for a member who has not named a destination, which is a much narrower case.
**To reverse:** append it to `takeRefusals`. ⛔ **Then nobody can take paid work until he signs a
payments partner.**

## ROUND 27 · K3 · FOUR CHARACTERS, AND THE REST IS THE PARTNER'S — `0018_payouts.sql`

**Functional.** `payout_destinations.tail` holds the last four characters of the reference. There is
no column for the rest.

⛔ **THE INVENTION IS NOT STORING IT AT ALL, rather than storing it encrypted.** *Encryption is a
promise about a key; not holding the string is a fact about the table.* **Four characters is enough
for a member to tell two destinations apart and useless to anybody who reads the table** — and the
reference belongs to the partner that proved it, which is a regulatory position as much as a design
one.
⚑ *The drive asserts the full string is nowhere on the page, which is the half a schema cannot
enforce.*

**Bound to:** *a partner holding the reference.* Until one exists, a member names a destination that
can never receive — and the product says exactly that rather than pretending.
**To reverse:** a `reference` column. ⛔ **Then this platform holds bank details, and that is a
different company with different obligations.**

## ROUND 27 · K4 · A SECTION IS STATED OR AWAITING, AND SAYS WHICH — `lib/promises.ts`

**Functional.** Every clause carries `standing: "stated" | "awaiting"`. A stated one describes a
mechanism from the code that implements it and links to the surface where it runs. An awaiting one
renders as a `Refusal` naming what is missing and whose it is.

⛔ **THE INVENTION IS THAT A TERMS PAGE CAN BE HALF-WRITTEN AND STILL BE HONEST, IF THE HALVES LOOK
DIFFERENT.** *The row's rule was "a placeholder that says so is honest; invented terms are not". The
failure mode it does not name is the one in between: real sections and placeholder sections set in
the same type, which reads as a finished document with vague bits.* **So the difference is rendered —
a refusal panel, an amber rule in the contents, and a count before any section is opened.**
⚑ **AND A `stated` SECTION IS NOT LEGAL TEXT EITHER.** *It is a description of a mechanism, which is
the thing a lawyer would be asked to write terms ABOUT.*

**Bound to:** *there being no lawyer's words yet.* When there are, the awaiting sections become
stated and the distinction stops doing any work.
**To reverse:** one list, one type. ⛔ **Then the page reads as a finished document and the holes in
it are invisible.**

## ROUND 27 · K4 · `/help` HAS NO FORM, AND THAT IS THE DECISION

**Functional.** Four self-answerable questions, each with a door to the surface that answers it, and
one address from `PANTARA_SUPPORT_ADDRESS` — or an honest refusal when it is not set.

⛔ **THE INVENTION IS REFUSING TO BUILD THE CONTACT FORM.** *There is no ticket table, no inbox for a
message to land in, and nobody staffing one — `lib/db/mail.ts` cannot even send.* **A form that
swallows a message into a table nobody reads is worse than no form, and this repo has paid for that
twice: `ROUND-15`'s dismissal control that stored nothing, and round 11's "`Book a call` writes a row
nobody can open."**

**Bound to:** *nobody answering.* The day somebody does, the address is set and the page changes by
one environment variable.
**To reverse:** a form. ⛔ **Then a member who is stuck writes into a table and waits for a reply that
was never possible.**

## ROUND 27 · K5 · THE CAP IS PER TOKEN — `0019_invites.sql`

**Functional.** `invites.cap` is a number on each token, not a platform-wide limit. `used = used + 1
where used < cap` is the guard, inside the same transaction as the member row.

⛔ **THE INVENTION IS THE PER-TOKEN CAP, and it is what makes a forwarded link safe.** *One link for a
cohort of fifty and another for a single person are the same mechanism at two numbers — and a cohort
link that has been forwarded on stops at its own edge rather than eating somebody else's allocation.*
⚑ **AND THE GUARD IS THE `where`, NOT THE READ ABOVE IT.** *Two joins on one token can race; a check
followed by an update is a check that was true once.*

**Bound to:** *tokens being handed out in cohorts.* If every invitation were one-to-one, `cap` would
always be 1 and the column would be noise.
**To reverse:** a platform counter. ⛔ **Then one forwarded link can consume the whole beta.**

## ROUND 27 · K5 · THE LOCK IS OFF AND THE COUNTER IS ON — `lib/db/invites.ts`

**Functional.** `PANTARA_INVITE_ONLY` decides whether a token is *required*. Tokens are spent and
counted whether or not it is set.

⛔ **THE INVENTION IS SPLITTING THOSE TWO.** *The obvious build makes counting a consequence of
enforcement. But the row's requirement is that "the 1000" is a number the product KNOWS, and a
counter that only starts when a flag flips knows nothing about the accounts made before it.*
⚑ **AND THE SWITCH IS HIS FOR THE FOURTH TIME THIS ROUND** — mail, payouts, support, and now the
lock. *Locking the front door of a product that has not launched, on a builder's own initiative, is a
decision about his launch.*

**Bound to:** *the product not having launched.* After launch the flag is on and the split costs
nothing.
**To reverse:** count only when locked. ⛔ **Then the first thousand accounts are invisible to the
thing that exists to count them.**

## ROUND 28 · L1 · A STATEMENT IS A CALL, NOT A VERB — `npm run acts`

**Functional.** The acts gate counts `sql(...)` / `q(...)` calls that contain a write verb, rather
than counting write verbs across the file.

⛔ **THE INVENTION IS TEACHING THE GATE A SHAPE IT WAS WRONG ABOUT, rather than bending the code to
satisfy it.** *`acceptKind` is one `sql(...)` holding a data-modifying CTE — `with off as (delete …)
insert …` — which is ONE statement to the database and was two to the gate.* **The available fix was
to wrap a single-branch act in a transaction: that would have satisfied the gate while making the act
look like something it is not, which is a gate teaching a lie.**
⚑ **AND THE GUARD IS NOT WEAKER.** *Two sequential `sql(...)` calls still count two — driven, by
adding one — and that is the thing the rule exists to catch. A CTE is one round trip and one atomic
unit; two calls are neither.*

**Bound to:** *acts being written as `sql(` / `q(` calls.* A helper that built SQL elsewhere would be
invisible to this, as it was to the old count.
**To reverse:** count verbs. ⛔ **Then an honest single statement is refused and the only way past is
a transaction that means nothing.**

## ROUND 28 · L1 · A GATE DECLARES ITS OWN SOURCE — `scripts/_base.mjs`

**Functional.** `signIn` sends `x-forwarded-for` with a distinct address per account.

⛔ **THE INVENTION IS DECIDING THIS IS NOT A BYPASS.** *`27 K5` capped join at 10 per source per hour,
and the first thing it locked out was the harness — every gate in the repo joins from one machine.*
**A gate declaring a distinct source per account is exactly what a per-source cap models, and
`lib/db/limit.ts`'s own header already says the header is forgeable and that a gate is the one client
supposed to forge it.** ⚑ *The per-ADDRESS cap is the one a gate cannot forge and it still bites:
every account has an address of its own.*

**Bound to:** *the source cap existing.* Without it the header is ignored.
**To reverse:** drop the header. ⛔ **Then the eleventh gate account of any hour fails, and the
failure arrives as a 429 about invitations inside `signIn`, four steps from anything it explains.**

## ROUND 28 · L2 · THE SEEDER FILLS WHAT THE MIGRATION ADDS — `scripts/db-seed.mjs`

**Functional.** `0021_societies.sql` adds fourteen columns with defaults; the seeder writes the
fixture's values into them and prints what it wrote, row by row.

⛔ **THE INVENTION IS PUTTING THE VALUES IN THE RE-RUNNABLE THING.** *A migration runs once, in order,
and this repo has already paid for a column appended to one that had run. The nine societies' shapes
are going to change again — `L4` re-derives their bars — and a value written by a migration is a
value nobody can correct.*
⚑ **AND IT REFUSES TO TOUCH A ROOM A MEMBER MADE.** *`owner_id` is the discriminator; a seeder that
overwrote one would be the fixture eating the record.*
⛑ **IT PRINTS EVERY ROW BECAUSE A COUNT CANNOT TELL "nine updated" FROM "nine matched and every value
is still the default"** — which is exactly the fault the line was added to find.

**Bound to:** *the fixture still being the seed.* The day the record stops being generated, this pass
has nothing to copy from.
**To reverse:** put the values in the migration. ⛔ **Then correcting a bar means a new migration per
correction, and the fixture and the table drift apart with nothing to notice.**

## ROUND 28 · L2 · A DOOR THAT DOES NOT GO THROUGH THE SURFACE — `/api/join-room`

**Functional.** A route that calls `joinSociety` directly, so a gate can press the act with the page
out of the way.

⛔ **THE INVENTION IS ADMITTING THAT A SURFACE-ONLY GATE CANNOT TEST A SERVER-SIDE GUARD.** *Driven:
removing the bar check from the act changed NOTHING the drive could see, because the page hides the
join control when the bar is not met.* **The gate was testing the surface's refusal and reporting it
as the server's** — and the row's words are "checks the bar server-side".
⚑ *`27 K5` added `/api/invite` for the same reason, and the pattern is now named: when a row claims a
guard the surface also enforces, the guard needs a door of its own or the claim is untestable by
construction.*

**Bound to:** *the surface hiding the control.* If it ever offered the control and let the act refuse,
the drive could press it the ordinary way.
**To reverse:** delete the route. ⛔ **Then the server-side guard can be removed and every gate stays
green.**

## ROUND 28 · L3 · A FAILURE WEIGHS 1, A COMPLETION WEIGHS 1/k — `0022_standing.sql`

**Functional.** A completion's weight is `1/k` where k counts prior completions with that
counterparty. A failure's weight is 1, always, and `k` is still recorded.

⛔ **THE INVENTION IS NOT DISCOUNTING FAILURES, and the record's own model made it tempting to.** *The
1/k discount exists so eleven deliveries to one counterparty are not eleven independent pieces of
evidence that you deliver.* **A failure is not evidence that accumulates — it is a thing that
happened — and discounting the second one would mean failing the same buyer twice costs less than
failing two buyers once.**
⚑ *`k` is recorded on a failure anyway, because the ledger replays these rows and a zero would read
as a missing field rather than as a rule.*

**Bound to:** *the Beta model treating weight as evidence.* Under a different model the asymmetry
would need restating.
**To reverse:** `1/k` on both. ⛔ **Then the cheapest way to fail is to fail the same person
repeatedly.**

## ROUND 28 · L3 · THE ARRIVAL RECORD STOPS SAYING "NOTHING YET" — `components/Arrived.tsx`

**Visual.** The panel's sentence is a condition on `st.events.length`, and when there are events it
names each job, who accepted it, and what the k-th delivery to that counterparty was worth.

⛔ **THE INVENTION IS THAT THE EMPTY STATE BECAME A BRANCH RATHER THAN A CONSTANT.** *`BRIEF-26`
ruled that a fresh member seeing nothing is correct, not a gap to fill — and this panel took that as
licence to say it always.* **`L3` is the round that makes it false: a member delivered real work, it
was verified, and their own record went on saying nothing had happened.**
⚑ **AND EVERY ROW NAMES THE JOB.** *The row's words: "a row that names which brick moved it." A score
that cannot be taken apart on screen is what `L4` is about, one round early.*

**Bound to:** *standing being written by acts.* Before this round the branch could never have been
reached.
**To reverse:** the constant. ⛔ **Then the product tells a member who has just been paid that nobody
has ticked anything of theirs.**

## ROUND 28 · L4 · THE TRUST SCORE — `lib/trust.ts`, `components/Trust.tsx`

**Visual.** ⛔ **THE COMPOSITE FIGURE IS A TYPOGRAPHIC MONUMENT OVER A RULED SHEET, AND THE DONUT THE
REFERENCE OFFERED WAS REFUSED.** *refero `screens` — Teal "Final Resume Check" `43037b5d`, image
opened — draws `58% Overall Score` as a ring with its components beside it.* **What was taken is the
components-beside-the-figure arrangement and, critically, the count of what is behind each row.**
*What was refused is the ring, because refero's `styles` layer had already decided this surface:
`operate.so` `a0f473eb`, "printed matter… fine ruled lines… borders thin and inset", and `19-86.fr`
`7a8c99db`, "an oversized figure as a typographic monument over 1px rules". A ring is a chart of one
number against nothing.* ⚑ **And it is the reference FURTHEST from this page**, which is rule 5: the
record is rounded hue rooms at `--r-room 40px`, and an archival sheet with no ground at all is the
opposite of it.

**Bound to:** *the figure having named components with ceilings.* A single number with no parts would
have nothing to rule.
**To reverse:** a dial, which this page already has one of in its hero. ⛔ **Then there are two
composite figures about one member within 400px, which is the fault round 13 removed twenty times.**

**Functional.** ⛔ **THE DELIVERY COMPONENT IS THE FIFTH PERCENTILE OF THE POSTERIOR, SHIFTED BY THE
PRIOR — NOT ITS MEAN.** *`standingOf().score` is the mean: it reads `60` after one delivery and would
read `50` on a Beta(2,2) prior with no evidence at all.* **A component built on it hands a brand-new
account half the range for nothing, which is Uber's compression wearing our colours.** *Subtracting
`betaQuantile(0.05, 2, 2) = 0.135350` and rescaling puts the no-evidence state at exactly `0`, so
every point above it is bought with evidence:* nothing `0` · one clean `7` · ten `32` · a hundred
`47` · **a hundred to ONE counterparty `23`, because the `1/k` weight makes them worth `5.19`, not
`100`.**

**Bound to:** *`standingOf` keeping its `1/k` repeat-counterparty discipline.* Without it the fifth
percentile is just a stricter mean and the farming attack comes back.
**To reverse:** `s.score / 2`. ⛔ **Then one accepted delivery is worth 30 of 50, a forged account
with one friendly counterparty outranks a real record, and the anti-gaming argument in
`notes/bell-and-score.md` §④ is gone.**

⚑ **AND THE THIRD, WHICH IS A REFUSAL RATHER THAN AN ADDITION: `AnimateNumber` WAS FOUND IN THE
CODEX AND NOT USED.** *`motion://examples/react/number-counter`, MotionScore A, is the obvious thing
to put on a big number.* **A counter rolling up from `0` displays `0` — the value this product uses
to mean "nothing has happened on this account" — on the first frame a stranger reads, which is
`CLAUDE.md` rule 1 exactly.** *The bars take `stats-counters`'s `origin-left` `scaleX` growth
instead, as a CSS keyframe rather than a `motion.span`, because `initial={{ scaleX: 0 }}` is rendered
into the SERVED markup and would leave every bar a permanent zero with JavaScript off.*
**To reverse:** the roll. ⛔ **Then `at-rest` goes red on a figure showing its animation start value,
and it goes red on the one number this round exists to make honest.**

## ROUND 28 · L5 · THE BELL — `lib/db/notices.ts`, `components/BellPanel.tsx`

**Visual.** ⛔ **THE COUNT IS A FIGURE AND NOT A DOT.** *Every reference in the
set draws an unread badge as a dot or a dot with a number hidden until hover;
the row asks that "the count is readable without hovering".* **A dot says
something happened and a figure says how much, and the difference decides
whether a member opens the panel now or later.** ⚑ *The dot survives where it
belongs — at the right edge of each ROW, from Hashnode `d9643a97`, where it is a
per-notice fact and not a summary.*

**Bound to:** *the list being short by construction — twelve, one window.* At a
hundred, a figure is noise and a dot is the honest signal.
**To reverse:** a dot on the bell. ⛔ **Then a member cannot tell one message
from eleven without opening it, which is the thing the panel is for.**

**Functional.** ⛔ **THERE IS NO `notices` TABLE AND NOTHING WRITES A NOTICE.**
*Every notice is DERIVED, in one query each, from the row that caused it; the
only thing stored is which of them this member has read.* **A table of notices
is a table somebody can insert into for a reason that is not a row — "we miss
you", "5 people viewed your profile", "your standing could be higher" — and the
only defence that holds against that is that there is nowhere to put one.**
⚑ **And the id is built by `causedBy()`, which THROWS on an empty part**, so an
orphan notice is not filtered out at the end of the pipeline — it is
unconstructible. *A filter is a filter somebody can forget to apply, and round
15 found eleven rules in the record that nothing read.*

**Bound to:** *the four sources each having a row with an id.* A fifth source
with no row cannot be added without breaking `causedBy`, which is the point.
**To reverse:** a table. ⛔ **Then the first growth experiment writes "somebody
viewed your profile" and the record it is attached to becomes suspect — which is
the sentence the row opens with.**

⚑ **AND THE THIRD, FOUND BY LOOKING AT THE SCREEN RATHER THAN AT THE CHECKS: A
BAR NOTICE REQUIRES THAT THE EVENT ACTUALLY TOOK THEM OVER IT.** *Fifteen green
checks and a screenshot showing SIX notices from one delivered brick — five of
them rooms with a bar of zero, each claiming the brick "took you over" it.*
**`deliveryPoints` is a pure function of the posterior, so subtracting the
event's own weight gives the figure as it stood one row ago: a bar is news only
if it was not already cleared.**
**To reverse:** drop the comparison. ⛔ **Then one delivery lists the whole
directory, and the bell is the engagement machinery this round refuses.**

## ROUND 29 · N1 · THE WAY BACK IN — `welcome/page.tsx`, `Rail.tsx`, `middleware.ts`

**Visual.** ⛔ **A STRIP THAT EXISTS ONLY WHEN SOMEBODY WAS BOUNCED, AND NAMES THE PLACE IN THE
PRODUCT'S OWN WORDS.** *The twenty tiles on the front door point at private routes, so pressing one
answered 307 to `/welcome?to=/work` — **the page they were standing on, rendered identically**. The
destination was in the address bar and nowhere on the screen.* **It reads "You were going to **My
Work**. It is inside Pantara." — the name from `SURFACES`, not the path**, and a route with no entry
there (a dynamic segment like `/brick/PR-0108`) gets the shorter sentence rather than a guessed name.
⚑ *refero `86abca2b`, image opened: the anonymous page carries a thin utility strip above its nav.
This is that slot, spent on the one thing a bounced visitor needs.*

**Bound to:** *the middleware preserving `?to=`.* Without it there is nothing to name and the strip
never renders, which is also how it behaves on the ordinary front door.
**To reverse:** drop the `backTo` branch. ⛔ **Then pressing any of the twenty tiles returns a stranger
to the page they were on with no explanation, which is what it did.**

**Functional.** ⛔ **THE "ALREADY SIGNED IN" GUARD LIVES IN THE ROUTER, NOT IN THE PAGE, AND THE
PRODUCT TAUGHT ME THAT.** *Written first as `if (await viewer()) redirect(to)` in `app/enter/page.tsx`
— and the product answered **200 with the sign-in form on it** plus*
`<meta http-equiv="refresh" content="1;url=/market">`. **`redirect()` in a STREAMING context emits a
client-side tag rather than an HTTP status**, which this Next's own
`docs/01-app/03-api-reference/04-functions/redirect.md` says in its second paragraph and whose last
line names the fix: *"if you'd like to redirect before the render process, use Proxy."*
⛔ **AND THE REAL FAULT WAS THE ONE SECOND, NOT THE STATUS CODE:** a member already signed in was shown
a form asking them to prove what the cookie in the request already proves, for a second, before it
jumped — `CLAUDE.md` rule 1. ⚑ **It is also the symmetry `middleware.ts` already had half of: a request
with no cookie is turned away from a private route there; a request with one was walked into the door.**

**Bound to:** *`/enter` being public, so the middleware sees the request at all.*
**To reverse:** put it back in the page. ⛔ **Then the sign-in form is served to people who are signed
in, and `at-rest` is right to call that a surface that is not correct at rest.**

⚑ **AND A THIRD, SMALL AND NOT OPTIONAL: THE DESTINATION IS A PATH ON THIS SITE IN ALL THREE PLACES
THAT HANDLE IT.** *`api/signin/route.ts:52` resolved it with `new URL(to, req.url)`, which resolves
`https://evil.test/x` — and `//evil.test/x` — to somebody else's host.* **It was unreachable until this
row gave `/enter` its first inbound link from the public front page, and that is not a defence: the
row that makes a hole reachable is the row that closes it.**

## ROUND 29 · N2 · THE TIER IS A COLUMN, AND WHO IS HOUSE IS NOT A CONTROL — `0025_tier.sql`, `scripts/house.mjs`

**Functional.** ⛔ **`members` HAD NO `tier`, SO EVERY GUARD WRITTEN AS A TIER CHECK CRASHED INSTEAD OF
REFUSING.** *Driven: `makeInvite.ts:42` and `revokeInvite.ts:26` filter on `m.tier = 'house'`; Postgres
answers `42703` and the route answers **500**.* **`makeInvite`'s refusal — *"Only the house makes
invitations"* — was unreachable code, and a token could never be withdrawn.** ⚑ *And the page gated on
`isHouse()`, which reads the in-memory fixture: one word, two questions, so a member could be shown the
page and be unable to use it.* **One column, `not null default 'standard'`, with a check constraint
naming the three values — because `isOperator()` reads `t === "operator" || t === "house"`, so a typo'd
fourth value would not throw, it would quietly refuse for ever.**

**Bound to:** *the fixture's three tiers being the whole set.* A fourth needs the constraint changed,
which is the point of having one.
**To reverse:** drop the column. ⛔ **Then two acts 500 again and the sentence explaining why is
unreachable.**

**And the decision inside it.** ⛔ **GRANTING `house` IS A SPANNER, NOT A PRODUCT CONTROL, AND THAT IS
BECAUSE THE QUESTION IS HIS.** *`BRIEF-29`'s cut `N5` asks whether issuing invitations stays something a
member can BUY at £320 a month or becomes Pantara's own control that no money opens — `M-LOCK`,
BLOCKED.* **A control in the product for granting the tier would answer that by building it.**
*`npm run house -- <handle> [tier]` writes the value, refuses an unknown one, prints the whole census
rather than the row it wrote — a tool that grants the top tier and reports one row cannot tell you that
you have just made a fourth house account by accident — and it says in its own header that it is a
spanner.* ⚑ **Evidence for him rather than a decision here: `house` is true of ONE member out of 65,
and that member is `pantara` itself.**

**And a third, which the gate forced.** ⛔ **`scripts/lock.mjs:140` ASKED ONLY `body.ok !== true`, WHICH
IS TRUE OF A CRASH** — *so it printed `✓ only the house makes an invitation` about a guard that had
never once run.* **The strongest false green there is: a check reading the product's failure as the
product's refusal.** *It now asks for the refusal — `403`, `why === "not-yours"`, and a sentence — and
`api/invite/route.ts` returns the KIND rather than only the prose, which is `G2`'s ruling applied one
level out: the route was spending `why` on the status code and throwing it away.*

## ROUND 29 · N3 · A RETIRED NAME CANNOT COME BACK — `scripts/onename.mjs`, `0026_one_name.sql`

**Functional.** ⛔ **A RENAME IS NOT DONE WHEN THE LITERALS ARE CHANGED. IT IS DONE WHEN NOTHING CAN
TYPE THE OLD ONE AGAIN.** *Six surfaces had TYPED `/make`'s name instead of reading it, and `SURFACES`
— the list the place's own page draws from — has said `Pantara Studio` the whole time.* **So the repair
is that nothing spells it any more: every site reads `SURFACE_BY_SLUG.make.name`, and
`lib/house.ts`'s `SURFACE_NAME` — a SECOND map of the same fact, and the stale one — now reads it
too.** ⚑ *`npm run onename` is the reader that makes the retirement real; `BRIEF-14` subtracted words
from twenty-seven surfaces and they came back, and `ROUND-15` found eleven rules that nothing read.*

**Bound to:** *`SURFACES` being the one list that names a place.*
**To reverse:** delete the gate. ⛔ **Then the name returns on the next surface somebody writes, which
is exactly how it got to six.**

⚑ **AND THE GATE'S OWN FIRST VERSION WAS WRONG IN THE WAY THIS REPO IS ALWAYS WRONG:** *it tested
whether a line STARTS like a comment, and this repo's comments are paragraphs — so it reported eight
continuation lines inside block comments as product copy.* **A line test cannot see a block it is in
the middle of.** *It scans the file now, tracking block comments, line comments and strings, and blanks
only the comment spans — strings are kept on purpose, because a string is the rendered text.*
**Driven to fail once and restored.**

**And the ruling inside the migration, which is the part that touches the record.**
> # ⛔ **A SENTENCE THE PRODUCT WROTE ABOUT ITSELF MAY BE CORRECTED. A SENTENCE A MEMBER WROTE MAY NOT.**
*`postBrick.ts:93` wrote the name into `jobs.brief` on every job posted — **197 rows of the 310 that
have a brief**. Rewriting a member's own words would be the product editing the record, the one thing
`/record` tells every member it cannot do.* **`Posted from the Workshop by @x.` is not a member's
sentence; it is the product's, from a template, and it is now wrong about its own name.**
⛔ **So the `where` is the TEMPLATE, not the word** — *driven first: 197 rows match the template exactly
and ZERO contain the word any other way, so a member who typed it is untouched by construction.*
**To reverse:** nothing to reverse — but the rule generalises, and the next rename should read it here
before writing an `update`.

## ROUND 29 · N4 · THE FACE SAYS WHOSE IT IS, AND A STACK DECLARES ITSELF — `Picture.tsx`, `scripts/reachable.mjs`

**Functional.** ⛔ **`data-who` ON EVERY FACE.** *The product drew a person at 53 sites and nothing in
the DOM said who — so the row could not be measured, and the first attempt to measure it matched zero
elements on ten routes and printed a pass.* **One attribute, and 194 of 227 faces turned out to draw a
person nobody could reach.** ⚑ *Deliberately `data-` and not `aria-label`: the face sits beside a name
that already says it, and announcing the handle twice to a screen reader is worse than silence.*

**Bound to:** *`Avatar` being the one component every face comes through, which its own header claims
and which `grep` confirms.*
**To reverse:** drop the attribute. ⛔ **Then `npm run reachable` matches nothing and reports a clean
product, which is precisely how this fault survived.**

**And the ruling.** ⛔ **A STACK OF FACES IS ONE OBJECT MEANING "THESE PEOPLE", AND IT MAY BORROW ITS
CARD'S DOOR — BUT IT MUST SAY SO.** *`<Avatar stack />` stamps `data-stack`; the gate counts them
separately, prints the count, and **still fails a declared stack that is inside no door at all.***
**An exemption nobody can see is how a rule dies; this one is printed on every run.**
**To reverse:** make every face in a stack its own link. ⛔ **Then a ten-member constellation is ten
nested anchors inside a card anchor, which is not HTML, and the card stops opening.**

⚑ **AND A THIRD, WHICH IS A CORRECTION RATHER THAN AN INVENTION: I WROTE A `.row-door` RULE AND
`.card-link` HAD DONE THE JOB SINCE ROUND 16** — *stretched anchor, `.over` for anything inside that is
its own door, paint-order lesson already paid for in its comment.* **`ROUND-20B` §③: a grep that cannot
see a template.** *Deleted; every site uses the product's own.*

## ROUND 29 · N6 · THE CHAIN REPORTS EVERY LINK AND STILL FAILS THE ROUND — `scripts/chain.mjs`

**Functional.** ⛔ **`&&` CONFLATES "STOP" WITH "FAIL", AND THOSE ARE TWO DECISIONS.** *The row's trap:
"anything that lets the run continue past a failure turns gates that must PASS into gates that
REPORT — **whatever runs end to end must still be able to fail the round**."* **So the runner runs
every link, prints a verdict for each, and exits non-zero on any faulty one exactly as `&&` did. A
fault no longer takes the other thirty links down with it.**
⚑ **AND IT RESTORES A DISTINCTION THE REPO BUILT AND `&&` ERASED:** *`_base.mjs:78` exports
`CANNOT_MEASURE = 2` and `OVER_BUDGET = 3`; `&&` collapsed both into the same silence as a fault.*
**Driven on the first full run: 40 clean · 9 faulty · 2 could not measure.**
⛔ **The length is DERIVED from `package.json` — `npm run chain -- --count` — because `CLAUDE.md`,
`ROUND-28.md` and `FOUND-NOT-FIXED.md` all typed 48 and it read 51 a day later.**

**Bound to:** *every gate reporting its own kind through `_base.mjs`'s codes.*
**To reverse:** go back to `&&`. ⛔ **Then one finding hides thirty links again, which is the condition
this round found: nine links behind the stop were red and eight had no baseline at all.**

⚑ **AND THE FIRST VERSION OF THIS RUNNER COMMITTED THE FAULT IT WAS BUILT AGAINST.** *It also grepped
each gate's OUTPUT for the door's rate limit, so that a cap would read as "could not measure" rather
than as a fault — and on the first full run it classified `walk`, whose one finding is **"too many
routes share one design"**, as could-not-measure.* ⛔ **A fault reported as a blind spot, because a
pattern matched product copy.** **The heuristic is deleted: the exit code is the only evidence, and a
gate stopped by the cap that reports `1` is a bug in that gate rather than something this runner may
paper over.**

## ROUND 30 · M1 · TWO CLOCKS, SEPARATED RATHER THAN RECONCILED — `lib/clock.ts`, `scripts/expiry.mjs`

**Functional.** ⛔ **`taxonomy.ts`'s `NOW` IS A FIXTURE PIN AND THREE SECURITY PATHS USED IT AS
WALL-CLOCK TIME.** *Each wrote `NOW + n` and tested it against the same frozen `NOW`, so every
comparison was a constant:* **no session ever expired** *(a copied cookie was a permanent key to that
account)*, **no reset code ever expired** *(the screen says ten minutes)*, and **every rate limit was a
LIFETIME cap** *(three joins per address ever — and an office, a VPN or a mobile network is one
source)*.

⛔ **THE TRAP THE ROW NAMES IS THAT `NOW` DOES TWO JOBS AND ONLY ONE IS WRONG.** *It also dates the
generated record, which must stay reproducible.* **So they are separated, not reconciled: `NOW` stays
the RECORD's clock and `lib/clock.ts` is the WORLD's.** ⚑ *Round 21's `D8` made exactly this separation
for `ago()` and nothing carried it into the spine — `fmt.ts`'s `present()` now delegates, so there is
one home rather than two spellings of `Date.now()`.* **`lib/clock.ts` imports nothing, for the same
reason `lib/joined.ts` and `lib/public.ts` do.**

**Bound to:** *the fixture remaining pinned.* The day the record is generated live, the two clocks
converge and this file becomes one line of indirection.
**To reverse:** point the three paths back at `NOW`. ⛔ **Then sessions, codes and caps are all
permanent again, and `npm run seed` still passes — which is how it survived thirty rounds.**

**And the gate.** ⛔ **`npm run expiry` OWNS ITS OWN DATABASE, AND THAT IS WHAT LETS IT RUN IN THE
CHAIN.** *These facts can only be driven by writing rows whose timestamps are in the past, and PGlite
is single-writer per folder — a gate writing to `.data/pantara` would have to stop the dev server,
which is why `db-seed` is not a link.* **`PANTARA_DB_DIR` points the spine at a temporary folder.**
⚑ **And it does not wait ten minutes:** *a gate that sleeps for a TTL is a gate nobody runs.* It writes
the row already past, which is the same question backwards and is what the product will meet.

⚑ **ITS SELFTEST RUNS THE OLD ARITHMETIC BESIDE THE NEW, AND I GOT THE OLD ARITHMETIC WRONG FIRST.**
*I modelled four attempts at four ages — but `limit.ts` stamped `const at = NOW` on EVERY row, so all
four carried the same instant.* **Read correctly the test becomes a tautology, and that IS the finding:
`NOW > NOW - windowMs` is true for every row for ever.**

## ROUND 30 · M2 · THREE BOUNDARIES AT THREE DEPTHS — `not-found.tsx`, `error.tsx`, `global-error.tsx`

**Visual.** ⛔ **THE PAGE IS NOT A DEAD END — IT IS THE PRODUCT WITH ONE THING MISSING.** *refero
`screens` · Medium's 404 `27acaebf`, image opened: the entire product header stays, then a small
eyebrow, a sentence in the product's voice, a quiet underlined way on — **and then a grid of real
stories**.* **Pantara's equivalent is four places as a ruled list, so a member who hits a stale link
has somewhere to be rather than a button to press.** ⛔ *Refused: the joke (`VOICE.md`) and the
monumental `404` — a figure in this product means something a reader can act on, and a status code is
a number nobody can use.*

**Bound to:** *the four places existing and being reachable by everyone.* They are hard-coded in
`Broke.tsx` **because a boundary that reads the record is a boundary that can throw while reporting
that something threw.**
**To reverse:** a bare card. ⛔ **Then a stale link is a dead end, which is what `404: This page could
not be found.` already was.**

**Functional.** ⛔ **THREE DEPTHS, THREE AMOUNTS OF CHROME, ONE SET OF WORDS.** *`not-found.tsx` is a
server component and keeps all of it through `Shell`. `error.tsx` must be `"use client"` — React
attaches a boundary on the client — and `Shell` reaches `lib/db/reached` through `FellBack`, so it
renders inside the root layout and the rail survives. `global-error.tsx` replaces the layout, carries
its own `<html>`, and **imports nothing at all**.*

**Bound to:** *`Shell` being server-only.* The day it is client-safe the middle tier can use it.
**To reverse:** one boundary for all three. ⛔ **Then either the deepest one imports something that can
throw, or the shallowest one throws away the chrome it could have kept.**

⚑ **AND DRIVING IT AGAINST PRODUCTION TAUGHT THREE THINGS THAT ARE NOT ABOUT THIS ROW:** *a
`_`-prefixed folder is opted out of routing in Next and reads exactly like a route that is not public
yet · `curl` cannot see either boundary, because a thrown page answers **200** and a thrown layout
**500** and neither BODY carries a word of it · and* ⛔ **no gate that signs in through the door can
run against a production build**, *because `mail.ts`'s `shipping()` refuses to write a code there —
which is round 27's design working, and is why every case in `npm run broke` is on a public route.*

---

## ROUND 30 · M3 · A MEMBER WHO JOINS CAN ACTUALLY USE THE PRODUCT

**Visual.** ⛔ **A REFUSAL GETS A WAY OUT, AND IT DELIBERATELY DOES NOT WEAR THE BRAND FILL.**
*`refused()` grew an `href` — the screen that would make the act pass — and the member has to be able
to press it. `.cmp-refused-way` is an underlined word in the refusal's own hue, on its own line.*
**Round sixteen's rule is that the brand fill means one thing: this is the control to press. On a
refusal that signal is already spent — on the control that just refused — so a second filled button
beside it would be two primaries in one paragraph, which is exactly what `npm run job` calls a
finding.**

**Bound to:** *the brand fill meaning "the control to press".* The day a refusal becomes the primary
thing on its screen — a whole page that exists only to say no — that page's way on may wear the fill,
because nothing else there is competing for it.
**To reverse:** drop `.cmp-refused-way` and let the sentence name the screen in words. ⛔ **Then the
member reads the name of a place and has to go and find it, which is the state this row found: the
act named `/verify` and `/verify` had one navigational link in the whole tree.**

**Functional.** ⛔ **ONE PLACE A ROUTE ANSWERS A REFUSAL — `src/app/api/_answer.ts` — AND THE REASON
IS THAT SEVEN ROUTES SPELT IT OUT AND ALL SEVEN DROPPED THE SAME FIELD.** *`{ error: out.says }` was
written seven times, each by somebody who had just read `Did` and taken the two parts they needed.
The act named the fix and no answer carried it.* **`no(out)` sends `error` (what five client call
sites already read), `says`, `why` and `href`, and `refusalOf()` is the one reader — so a refusal is
an object in the browser too, and a component draws it.**

**Bound to:** *`Did` having more than a sentence on it.* While a refusal was only prose, spelling it
out per route cost nothing.
**To reverse:** inline it again. ⛔ **Then the next field added to `Did` is dropped seven times, and
nothing fails — which is how this one survived from the day `href` was added until a gate looked at
an answer body.**

⚑ **AND THE HALF THAT IS NOT AN INVENTION BUT IS WHY THE ROW IS DRIVEN AT ALL:** *`npm run inert`
drives the provider ABSENT against the founder's own dev server, and* ⛔ **`npm run mails` boots its
own server, on its own port, on its own `PANTARA_DB_DIR`, pointed at a listener it starts itself** —
*so the PRESENT branch is driven three ways (accepted · refused · unreachable) and* ⛔ **the builder
still reads no key of his.** *The stand-in it places authorises nothing anywhere; what it proves is
the branch, never a vendor.*

---

## ROUND 30 · M4 · THE PRODUCT WORKS ON A PHONE

**Visual.** ⛔ **`projects` TAKES `make`'s UMBER RATHER THAN A HUE OF ITS OWN, AND READS IT RATHER
THAN REPEATING IT.** *`/projects` is not a place beside Pantara Studio, it is the Studio's own list —
`make`'s blurb says so in its own words: "open something already running: the bench, **your
projects**, the order they happen in and where the money is."* **Two tiles in one hue because they
are one room is the same ruling the palette already made twice: `welcome = home`, and `hold =
STATE_HUE.delivered` with its own paragraph saying a hold is not a surface and should not borrow
one.** ⚑ *The literal is named `SURFACE_HUE_MAKE` so neither can drift from the other.*

**Bound to:** *the Studio containing projects.* The day `/projects` becomes a place a member reaches
without going through the Studio — its own section, its own front door — it has earned a hue, and
§AE1's argument for Umber says exactly which ones it must clear.
**To reverse:** give it a thirteenth colour. ⛔ **Then the rail says these are two different places,
which is not what the Studio's own blurb says.**

**Functional.** ⛔ **`surfaceHue(slug)` — THE LOOKUP THAT CANNOT MISS, AND IT IS THERE BECAUSE ELEVEN
OF TWELVE CALL SITES ALREADY CARRIED THE GUARD.** *`SURFACE_HUE[…] ?? SURFACE_HUE.home`,
`?? SURFACE_HUE.flows`, `?? { solid: stage.hue … }` — eleven people knew the lookup could miss, and
the twelfth was `MobileNav.tsx:70`.* **Round twenty-six found this exact shape in a default
parameter: something optional that everybody remembers to handle until one person does not, and the
compiler cannot see it because `Record<string, Hue>` types every string as present.** *The four sites
whose fallback was the GENERIC one now call it; the seven whose fallback is meaningful — `flows` for
a flow step, the stage hue for a switcher — keep theirs, because those are decisions and not guards.*

**Bound to:** *`SURFACE_HUE` being keyed by `string` rather than by a union of the real slugs.* The
day the two files can be typed against each other without an import cycle, `tsc` takes this job and
the function is a convenience.
**To reverse:** index the map directly. ⛔ **Then the next surface appended to `SURFACES` without a
hue throws on every route again — which is what happened, and nothing failed until a person opened
the sheet on a phone.**

⚑ **AND THE HALF THE FIX MADE WORSE BEFORE THE GATE MADE IT BETTER:** *a total lookup means a missing
hue is now SILENT — a place quietly wearing the brand, which is round fifteen's stale rule exactly.*
⛔ **So `npm run phone` names every `SURFACES` slug with no key of its own as a finding in its own
right, separately from whether anything crashed.**

⛔ **AND ONE THING THE GATE GOT WRONG FIRST, WHICH IS THE ROUND'S OWN LESSON AGAIN:** *it printed
"no opener (public chrome)" with a ✓ on four signed-out routes — a blind spot wearing a tick.* **What
is true signed out is that round 29 made the member nav conditional on a session, so a stranger gets
a reduced public bar and has no 21-tab sheet to open.** *The gate now asserts THAT — a way in and a
way to look around — rather than the absence of a thing that was never meant to be there.*

---

## ROUND 30 · M5 · PRIVATE THINGS ARE PRIVATE

**Functional.** ⛔ **THE AMOUNT IS NOT CHECKED — IT IS NOT ACCEPTED. `askToBePaid()` TAKES NO
PARAMETER AT ALL.** *The row asks for "a payout checked against what the record says is owed rather
than against what the browser sent". A check still has an input, and an input is a thing somebody
finds a way around; the act reads `positionOf(who.handle).owed` with its own eyes and there is
nothing to send.* ⚑ **Round twenty-six's shape for the third time this round: what made it wrong was
that getting it right was OPTIONAL.** *And it `hydrate()`s first, because `positionOf` reads `BRICKS`
— `/money`'s own page carries that finding, and an act that skipped it would refuse a member money
they are owed, which is the same fault pointing the other way.*

**Bound to:** *the product offering one payout — all of what is owed.* The day a member may ask for
PART of it, an amount comes back as a parameter and it is checked against `positionOf` in the same
statement, never trusted.
**To reverse:** take `gbp` again. ⛔ **Then a server action is an HTTP endpoint anybody can post any
number to, and the row says they asked for it.**

**Functional.** ⛔ **THE OUTSTANDING WINDOW IS `asked`, OR A REFUSAL THIS ASK WOULD REPEAT WORD FOR
WORD.** *The brief's own trap: this product RULES that every ask writes a row INCLUDING the ones it
refuses itself — a refusal with no row is a member who asked and has nothing to read — so a blanket
no-duplicate rule would overrule a deliberate decision.* **What is closed is a second ask against the
same outstanding one: same figure, same reason, nothing changed.** *Add a destination and `why`
changes, so a new row is written — which is the ruling working rather than being worked around.*
⚑ **And migration `0027` is the belt the act cannot be: a PARTIAL unique index, `where state =
'asked'`, so two simultaneous presses cannot both insert.** *Partial, because a member may hold any
number of refusals and exactly one live request.*

**Bound to:** *`refused` being the only state that exists today.* When a partner is connected and
rows reach `sent` and `failed`, the window is worth re-reading — a `failed` payout is a state a
member should be able to ask again from.
**To reverse:** drop the check and the index. ⛔ **Then two presses are two rows, and the member
reads two requests for money they asked for once.**

⚑ **AND THE TWO THINGS THE GATE GOT WRONG BEFORE THE PRODUCT DID, BOTH THE SAME FAULT:** *it printed
✓ on "a second press writes no second row" while a fresh account was owed £0 and the control never
rendered — passing on nothing happening. And once it did drive the replay, it counted rows by
splitting the page text on "Asked for" and got 0 → 0 → 0, because* ⛔ **every payout row today is a
REFUSAL and reads "Not attempted".** *`WhereYouArePaid` now marks each row `data-payout`, which is
round 29's `data-who` for the same reason: let the instrument ask the record, never read the prose.*

---

## ROUND 30 · M6 · A JOB IS POSTED AT THE PRICE THE MEMBER WAS SHOWN

**Functional.** ⛔ **A CUT IS PRICED WHERE IT IS STORED, NOT WHERE IT IS DRAWN.** *`price()` lived
inside `shapes()`, and `shapes()` renders a screen. `startCut` stored the cutter's RAW rows, so the
figure a member agreed to existed only on the render and `agreeCut` posted `r.openingPrice || 0` from
the stored row — **zero, 120 times out of 120**.* **The price the member saw and the price the record
held were computed by the same function and only one of them was ever written down.** *`price()` is
exported now and both `startCut` and `correctCut` call it before `JSON.stringify` — a correction
otherwise undoes the first store on the first edit.*

**Bound to:** *`price()` being deterministic on domain and type.* It is — the median of settled
comparables — so pricing at the write and pricing again in `shapes()` give the same answer, and this
persists a decision rather than duplicating one. The day a price depends on WHEN it is asked, the
stored figure becomes the only true one and `shapes()` must read it instead of recomputing.
**To reverse:** store `cut.rows` again. ⛔ **Then every job agreed out of the Studio goes onto the
Market at zero, while the Studio shows the member a real figure — which is what `npm run cut` now
fails on.**

**Functional.** ⛔ **`scripts/cutprice.mjs` REPAIRS ONLY WHAT THE RECORD CAN PRICE, AND COUNTS THE
REST RATHER THAN SETTING A NUMBER.** *The row's trap: a zero price is also a LEGITIMATE state — the
product deliberately allows posting without one where a type has settled fewer than three times, and
says so on screen.* **Driven at execution, not quoted: 120 of 120 cut-posted jobs were at zero; 103
could be priced from settled comparables of their own type and were; 17 are legitimately unpriced and
were left alone. The whole table went 142 zeros → 39.**

**Bound to:** *`priced().thin` being the product's own bar for "no figure to state".* It is the same
three the Studio shows "unpriced" from.
**To reverse:** price all 120. ⛔ **Then seventeen jobs carry a median of fewer than three
comparables, which is a number the record cannot stand behind — the exact thing `thin` exists to
refuse.**

⛔ **AND THE GATE WAS WRONG THREE TIMES BEFORE THE PRODUCT WAS ONCE, THE LAST ONE BADLY:** *it asked
for controls labelled `Cut it` and `Agree it` where the product says "Cut it into jobs" and "Post the
block · 9 jobs" · it then scraped every `XX-0000` out of `main` and read prices off TWENTY-FIVE jobs
it had not posted, reporting £5 and £33 on work worth tens of thousands, because it took the first
`£n` on each page · and* ⛔ **it stayed GREEN on a tree injured at `startCut`, because "Post the
block" is `postBrick` — a different act, one per row, with the price the BROWSER holds — so
`startCut` was never called.** *`data-price` on the brick page's headline figure and `data-payout` on
a payout row are the same answer as round 29's `data-who`: let the instrument ask the record, never
read the prose.*

---

## ROUND 32 · P1 · NOTHING ON THE FRONT DOOR SENDS A STRANGER BACK TO THE FRONT DOOR

**Functional.** ⛔ **THE ROW NAMED THREE ANSWERS AND SAID THE DESK WAS NOT MAKING THE CHOICE. THE ONE
TAKEN IS THE HONEST DOOR, AND `lib/way.ts` CARRIES BOTH REFUSALS BESIDE IT.** *Removing the links was
refused: the door's whole argument is that this is a real market with real work in it, and twenty
inert tiles argue the opposite. A read-only public view of every place was refused **not on merit** —
it is a different product and a round of its own, the same reason `BRIEF-30` parks the generated
population.* **`wayTo(href, signedIn)` sends a member straight there and a stranger to `/enter?to=`:
the press does something, it says what is behind it, and signing in CONTINUES the journey rather than
restarting it.**

**Bound to:** *`?to=` working, which round 29 paid for and this round drives.* The day a public
read-only view of a place exists, `wayTo` returns that instead and nothing else changes.
**To reverse:** have `wayTo` return its argument. ⛔ **Then 78 of the 91 anchors on the cookieless
door answer 307 back to the page the stranger is standing on.**

**Visual.** ⛔ **THE RAIL'S PANTARA MARK GOES `/welcome` FOR A VISITOR, AND IT IS NOT `wayTo`.** *A
home mark should go HOME; sending somebody to a sign-in to read the front door is a worse answer than
the bug.* **It was the worst of the seventy-eight: `app/layout.tsx` mounts the rail on all forty
routes, so `href="/"` was in the visitor chrome of six public pages — and `middleware.ts` is
`pathname === "/" ? ""`, so `/` redirects with NO `?to=`, the bounced strip never renders, and the
press was COMPLETELY SILENT.** *Round 29 `N1` found this exact `href="/"` on a different control and
fixed it only there.*

**Bound to:** *`/welcome` being what a visitor's home IS.* If the front door ever moves, this moves
with it.
**To reverse:** `href="/"` for everyone. ⛔ **Then the mark is a control that visibly does nothing, on
every public page.**

⛔ **AND THE GATE PRINTED A PERFECT SCORE ON A PRODUCT THAT WOULD NOT COMPILE.** *A JSX comment placed
inside a `.map(… => (` broke the build; every public page served an error with no links in it; and
`npm run front` reported **"0 of 0 anchors land"** with a ✓ on all twelve.* ⛑ **The check was keyed to
a RATIO, and 0/0 is not a ratio.** *A public page with no anchors is now a finding in its own right —
and `/api/*` is skipped, because `PUBLIC` is the right list to walk and the wrong list to hold to a
page's standard.*

⚑ *Also corrected: `welcome/page.tsx`'s `§INVENTED` block claimed "the door is navigable without an
account" — true when written, killed by `lib/public.ts` on 2026-09-23, unrevisited for a round. And
the heading read "Twenty places" over a list of twenty-one; it counts the list now.*

---

## ROUND 32 · P2 · THE CHROME ON A PUBLIC PAGE BELONGS TO A VISITOR

**Functional.** ⛔ **`components/Who.tsx` — ONE BOOLEAN, PROVIDED WHERE THE READ ALREADY HAPPENS.**
*The chrome had to know who is looking and `Shell` may not be the one to ask: round 28 `L5` proved an
async child of that synchronous shell is a streaming boundary in the header of **every** route, and
it moved `walk` rule 7 between runs.* **`app/layout.tsx` is already async, already awaits
`bellState()`, and already wraps the tree in one client provider — so a second one costs nothing and
`Shell` is untouched.** ⚑ *A second provider rather than a field on the bell's: the bell's value is
notices and this is who is looking, and two facts with one home is how a fact disagrees with itself.*
⚑ *And a boolean, not a member — nothing in the chrome needs a handle, and handing a client provider
the member would put the member in every page's chunk for no reader.*

**Bound to:** *`Shell` being synchronous.* The day it can be async safely, it reads for itself.
**To reverse:** drop the provider and pass `signedIn` into `Shell` from forty call sites. ⛔ **Then it
is a prop somebody forgets — which is round 26's whole lesson and the reason `useSignedIn()` defaults
to FALSE: the failure that leaks nothing.**

**Functional.** ⛔ **THE PHONE SHEET IS THE MEMBER NAV'S PHONE FORM, SO IT GATES THE SAME WAY THE WIDE
ONE DOES — AND `wayTo` WAS DELIBERATELY NOT USED.** *Round 29 `N1` put `{handle && <Nav …/>}` in
`Rail`. `MobileNav` mapped all 21 `SURFACES` with no reference to a session, twenty of them bouncing,
below 900px — which is how most strangers arrive.* **Twenty-one tiles that each lead to a sign-in is
a navigation that has become a form.** *A visitor already has the public bar — Pantara · Market · How
it holds · Sign in · Join — and that is the chrome that belongs to them.* **`PaletteHandle` goes for
the same reason and a stronger one: its only listener is mounted behind a session, so a stranger
pressed it and NOTHING happened.**

**Bound to:** *the public bar carrying a way in and a way to look around,* which `npm run front`
asserts on all six pages.
**To reverse:** wrap both in `wayTo`. ⛔ **Then the phone chrome is twenty-one sign-in prompts and the
command pill is a search over places the searcher may not open — `P1`'s refused read-only view
wearing a different hat.**

⛑ **AND THE ROW'S TRAP WAS EXACTLY RIGHT: `npm run door` WOULD HAVE PASSED THIS.** *It looks at
`aside.rail` only, for three hrefs, in one context at 1440 — where the hamburger is `display:none`
and the sheet never opens. `door.mjs` now says so in its own header rather than letting its green be
read as an answer.* ⚑ **Driven both ways: the injury fires at 390 and is silent at 1440.**

---

## ROUND 32 · P3 · THE LAST SCREEN OF THE JOIN FUNNEL TELLS THE TRUTH

**Functional.** ⛔ **A BAR WITH NO CLAUSES IS NOT A BAR, AND THIS WAS FOUND BY DRIVING THE ROW'S OWN
FIX.** *With the capital comparison corrected, the panel came back naming **twenty** rooms —
`drive-…`, `probe-…`, `wall-…`, societies left behind by earlier gate runs — whose bar has an empty
capital list, an empty domain list and no entity kind.* **Every one passes every clause, for
everybody, because there are no clauses.** ⛔ *"Rooms whose door you already clear" is a claim about
having ANSWERED something; a room with nothing to clear is not one you cleared.* ⚑ **Round nine's
finding, which this exact code already paid for, came back wearing the opposite sign** — *that
version told a member they had passed a bar they had not been measured against.*

**Bound to:** *the panel's own sentence.* A different panel — "rooms you could walk into today" —
would want the opposite rule, and would be a different claim.
**To reverse:** drop the clause test. ⛔ **Then the last screen of the funnel names every society
anybody ever created with an empty bar, as rooms the new member has cleared.**

**Visual.** ⛔ **A ZERO HERE IS A SENTENCE, NOT A FIGURE.** *The panel promises "your first screen is
already full"; a bare `0` under it is the promise being contradicted by the thing meant to evidence
it.* **His standing ruling is that a fresh empty account is NORMAL, so the honest answer is not a
manufactured number** — *the tile becomes "None yet. A room opens on what you have delivered here,
and nobody has delivered anything on their first day."* ⚑ *`BRIEF-32`'s own trap says it: a funnel
that has to manufacture a non-zero figure to feel finished is arguing against him.*

**Bound to:** *rooms being earned rather than granted.* If a room ever opens on an answer alone, the
figure is real on day one and the `<Stat>` comes back.
**To reverse:** always render the `<Stat>`. ⛔ **Then everybody who is not a £1m–£10m capital
declarant reads "0 rooms you already clear" directly under a sentence promising the opposite.**

⚑ **AND THE ONE-LINE CAUSE, WHICH IS THE ROW'S OWN:** *`Onboard.tsx` stored the capital picker's
DISPLAY LABEL and compared it against the record's band CODES. `toCapital` has existed in
`lib/answers.ts` since round 22 and `joinPantara` already used it — so what was STORED was always
right and only this screen was wrong.* ⛔ **A map with one reader is half a map.**

⛑ **THE THIRD TRAP, NAMED AND NOT TAKEN:** *`first-cheque`'s bar asks a person joining a marketplace
on day one to declare £1m–£10m of capital behind them. That may simply be wrong for a beta — **it is
his call, not the builder's**, and it is filed rather than changed.*

---

## ROUND 32 · P4 · WHAT THE DOOR CLAIMS AND WHAT THE NEXT SCREEN ADMITS

**Visual.** ⛔ **ONE LINE, WITH THE FIGURES, IN THE SAME WORD THE NEXT SCREEN USES — AND IT WEARS NO
GROUND.** *A stranger read £67.3m settled, 374 open, 60 with a record, 807 confirmed lines and twelve
field valuations on `/welcome`, and one click later `/enter` told them "the members the platform
wrote are scenery". Two screens, one person, a minute apart, contradicting each other.* **The door now
says what its figures are, beside them, in the door's own voice.** ⚑ *Round 14's rule decides the
styling: a ground on a caption makes the caption the thing the eye goes to, and the figures are what
the eye should go to.*

**Bound to:** *the record being written rather than accumulated.* The day the figures come from real
settlements, the line is false and comes out — which is the one edit that closes it.
**To reverse:** delete the line. ⛔ **Then the contradiction is back, and it is a contradiction a
stranger meets in the first minute.**

**Functional.** ⛔ **"SCENERY" IS GONE FROM `/enter`, AND THAT IS A CORRECTION RATHER THAN A SOFTENING.**
*It read as "none of this is real" about rows that ARE real — the work, the prices and the lines
between them are rows this product computes over.* **What is true is narrower and is now what both
screens say: the record is real and the members holding it are the platform's own, with no password.**

**Bound to:** *nobody being able to sign in as a written member,* which round 25 made true and
`lib/public.ts` defends.
**To reverse:** the old sentence. ⛔ **Then the product calls its own record scenery on the screen
where a person is deciding whether to trust it.**

⛑ **TWO THINGS DELIBERATELY NOT DONE, both named by the row:** *no third "is this real" mechanism —
`lib/db/overlay.ts` already says when a read fell back and `FellBack` renders it on every surface —
and the door was not emptied, because round three's recorded finding is the opposite fault: a
stranger could read the entire front door and never see one job.*

---

## ROUND 32 · P5 · EVERY PUBLIC PAGE HAS ITS OWN NAME

**Functional.** ⛔ **`DOORS` — A SECOND TABLE BESIDE `SURFACES`, BECAUSE A DOOR IS NOT A PLACE.** *Five
public pages asked for `pageMeta("welcome")` and `welcome` is not a slug in `SURFACES`, so `pageMeta`
took its `if (!s)` branch and returned `{ title: "Pantara" }` — five pages sharing one tab, and,
because Next merges metadata field by field, all five inheriting the root layout's ONE description.*
⛔ **The row forbade the obvious fix and was right: `SURFACES` feeds the rail, the switcher,
`findIndex()`, `MobileNav`, the map's live figures and `TOTAL_OBJECTIVES` — four rows there is four
new tiles in the member rail.** ⚑ *And the strings are written ONCE, which is round eleven's whole
ruling: `FB6` found each place's human description already existed three times and the three
disagreed, and writing per-page title strings would have made a fourth set.*

**Bound to:** *a door being a page a stranger meets rather than a place a member navigates to.* If
`/help` ever becomes a rail tile it moves table.
**To reverse:** one table. ⛔ **Then either the doors are rail tiles, or they share one tab again.**

**Visual.** ⛔ **THE PREVIEW IMAGE IS DRAWN FROM `lib/palette.ts`, NOT UPLOADED.** *There was no
preview anywhere in the tree — `openGraph` and `twitter:` appeared **zero** times in `src/`, and the
only image asset was `icon.svg`.* **The twelve domain hues are the product's signature and the front
door's treemap is composed from them, so the preview is that signature rather than a picture of it.**
⚑ *No font file is loaded: `ImageResponse` renders at request time and a missing font is a 500 on a
URL a chat client fetches unattended.*

**Bound to:** *the twelve hues being the settled palette,* which `CLAUDE.md` §② marks as not the
builder's to change.
**To reverse:** a static file. ⛔ **Then the preview drifts from the palette the day a hue moves, and
nothing notices.**

⛔ **AND THE PREVIEW ANSWERED 307, WHICH IS `P1`'s FAULT ONE LAYER DOWN.** *A chat client fetching a
preview has no cookie by definition, so the image would never have rendered for anybody, on any
platform — and the forwarded invite link his ruling rests on would still have previewed as one word.*
⚑ *One `PUBLIC` entry, not two: Next derives `twitter:image` from the same file when `twitter.card`
is declared, and `npm run front` caught the second entry as a path nothing serves.*

---

## ROUND 32 · P6 · THE INVITATION IS REACHABLE

**Visual.** ⛔ **THE WAY IN HANGS OFF THE FIELD, IN THE RAIL'S FOOT, BESIDE THE OTHER TWO CONTROLS THAT
ARE ABOUT THE ACCOUNT RATHER THAN THE PRODUCT.** *`/invites` had no inbound link in the whole tree —
three hits outside its own folder and not one is a link.* ⛔ **`G15` forbids the obvious answer:
House is one extra FIELD on an account, never a route. Adding `invites` to `SURFACES` gives it a rail
tile for everybody, a switcher row, a live figure on the front page's map and a line in
`TOTAL_OBJECTIVES`.** *So the control is `handle && isHouse(handle)` — the same shape round 29 used
for the member nav, one floor down.*

**Bound to:** *House being a tier on a row.* If the roster ever belongs to more than House, the
predicate changes and nothing else does.
**To reverse:** drop the control. ⛔ **Then the page his own ruling rests on — a thousand beta members
on a forwardable invite link — is reachable only by somebody who already knows the URL.**

**Functional.** ⛔ **THE ABSOLUTE URL IS COMPUTED IN THE BROWSER, AND THE RELATIVE ONE IS WHAT IT
SHOWS AT REST.** *The server cannot know the origin: behind a proxy `host` is whatever the last hop
set, and a preview URL, a staging URL and the local dev server are three different origins for the
same row.* **The one machine that always knows where a page was served from is the one displaying
it.** ⚑ *Rule 1 decides the rest: before the effect fires it renders `/onboarding?i=CODE`, which is
true and merely shorter — never a blank, never a placeholder.* ⛑ *And copy is progressive:
`navigator.clipboard` needs a secure context, so where there is none the control says so rather than
reporting a success it did not have.*

**Bound to:** *the page being served from the origin a member should forward.* A dedicated invite
domain would make the server the authority again and the component would take it as a prop.
**To reverse:** print the path as text. ⛔ **Then the row's own requirement — "a link somebody
forwards" — is a sentence about a link.**

⛑ **AND WHAT THE GATE DOES NOT DRIVE, SAID IN ITS OWN HEADER RATHER THAN IMPLIED BY A GREEN:** *PGlite
is single-writer per folder, so nothing can grant a tier in the founder's record while his server
holds it — `scripts/house.mjs` says "the server must be stopped" for that reason and a gate in the
walk may not stop it (rule 6).* **So `npm run invite` drives the ORDINARY half against the live
product, drives `isHouse` in-process against a real `tier = 'house'` row, and READS the rail's JSX and
the link component.** *A render for a tier this process cannot grant is the one thing here that
cannot be driven.*

⛑ **THREE TRAPS NAMED AND NOT TAKEN:** *the `HouseGate` is correct and stays · `inviteOnly()` was not
flipped — round 27 `K5` wrote down why, and locking the front door of a product that has not launched
is a decision about his launch · and the page's own refusal when the lock is off stays, because a
roster of tokens on a door that is not locked is a list of keys to an open room.*

---

## ROUND 31 · P1 · THE STORE OUTLIVES THE PROCESS

**Functional.** ⛔ **`PANTARA_DATABASE_URL` DECIDES WHICH STORE, AND UNSET IS THE FOLDER.** *Nothing
here is an architecture choice — this file's own header ruled it and priced it: "Production is
`@neondatabase/serverless` and is this file, replaced", and `arch/BACKEND.md`: "moving from PGlite to
Neon, or from Neon to RDS, is one file."* **`Store` is the shape every store answers in — `query`,
`transaction`, `close` — which is the shape PGlite already had, so nothing above that line knows
which one it got.** ⚑ *`npm run dev` stays one command that installs no daemon, which `BACKEND.md`
names as the precondition for five of the twelve gates.*

**Bound to:** *the wire speaking Postgres semantics.* A hosted Postgres is the other thing this
switch points at, and **the connection string and the account are his** — nothing in this tree
creates either.
**To reverse:** delete the branch. ⛔ **Then `mkdirSync(DIR)` is the first line of `boot()` again, and
that is where a deploy dies on a read-only filesystem, before PGlite is ever constructed.**

**Functional.** ⛔ **A TRANSACTION IS HELD OPEN ON THE STORE, WHERE THE MUTEX IS — AND THE FIRST
DESIGN COULD NOT WORK.** *It collected the whole unit and sent it once, running the callback twice:
a recording pass answering empty rows, then a replay. **A unit whose statements depend on earlier
RESULTS cannot be recorded blind** — the recording pass takes a different branch, and the replay
reads back the rows the real pass just wrote.* **The store owns `db.transaction()`, which takes
PGlite's own mutex, and feeds it one caller's statements until that caller commits** — *so the
property the ablation wanted holds, because that fault was about callers SHARING a connection, not
about a unit spanning requests.* ⚑ *And `TX_IDLE` rolls back a caller that stops feeding: a store
that can be wedged by a dropped socket is a store that stops the product.*

**Bound to:** *one store process owning the folder.* Against a real Postgres, a pooled connection
holds the unit instead and this layer goes away.
**To reverse:** one request per unit. ⛔ **Then joining answers 403 "already here" against a store
with no members in it — driven.**

⛔ **AND THE ROUND'S OWN LESSON IS A REGRESSION I CAUSED AND THEN SPENT FOUR CYCLES BLAMING THE WIRE
FOR.** *`transaction()` returns `T | undefined`, and `undefined` means **two** things: the unit rolled
back without throwing, and the callback returned nothing.* ⛔ **Most write-only units return nothing
— `joinPantara.ts:99` is `await tx(async (q) => { await q(…) ×3 })` — so the guard added to catch the
first case caught the second as well and broke joining on BOTH stores.** ⛑ **A box tells them apart:
a rollback never reaches the `return`, so the box is missing; a void callback gives `{ v: undefined }`.**
⚑ *The wire log said `/tx/end -> {"ok":true}` the whole time. **The evidence was right in front of me
and I kept re-reading it as the wire's fault, because I had just written the wire.** A guard that
cannot distinguish two meanings of one value is not a guard, it is a coin toss with a message
attached.*

⛑ **AND TWO OF THE FOUR FAILURES WERE THE INSTRUMENT, AS USUAL:** *`twostore` accepted 302/303 as a
successful sign-in — and a FAILED sign-in redirects too, so it passed on an account that had never
been created — and it posted JSON at a door that reads a FORM, because the way in works with
scripting off (round 25) and `walk`'s no-JavaScript pass is why.*

---

## ROUND 31 · P2 · THE MIGRATIONS TRAVEL WITH WHATEVER SHIPS

**Functional.** ⛔ **`output: "standalone"` — THERE WAS NO SELF-CONTAINED DIRECTORY AT ALL.** *Driven:
`next.config.ts` declared no `output` mode and `.next/standalone` was "No such file or directory", so
`next build` produced nothing that could be started away from this repo — **which is the only place
the row's fault is visible**.* ⚑ *`next start` from the repo root is unaffected and every existing
gate still works: this adds an output, it does not replace one.*

**Bound to:** *nothing. It is Next's own mode and the row's end asks for the directory by name.*
**To reverse:** drop it. ⛔ **Then `npm run ships` is the only deploy check again, and it starts the
built product from the repo root — where `process.cwd()` happens to contain `db/migrations`, which is
why it has passed over this the whole time.**

⛔ **AND THE ROW'S PREMISE IS FALSE ON THIS NEXT, WHICH I FOUND BY DRIVING IT RATHER THAN BUILDING
AGAINST IT.** *`BRIEF-31` `P2` says the tracer follows imports, that nothing imports a `.sql`, and
therefore "every file in that directory, and zero of them traced".* **Driven with no include at all
and the standalone directory moved aside so nothing was stale: all 27 travelled.** ⛑ *And this
version's own docs say why, in a sentence I had already read and read past — `@vercel/nft` analyses
`import`, `require`, **and `fs` usage**, and `pg.ts` does `readdirSync(join(process.cwd(),
"db/migrations"))`.* **Round 17, applied to a brief instead of a blocker: drive the premise before you
build against it.**

**`outputFileTracingIncludes` STAYS ANYWAY, AND THAT IS A DECISION.** *What the tracer picks up by
reading an `fs` call on a computed path is incidental — exactly the kind of thing that stops being
true when somebody refactors the path or nft tightens its analysis.* **Declared, the guarantee belongs
to the config; incidental, it belongs to a bundler's inference about a string.**

**Bound to:** *the path being computed at runtime.* If a migration is ever `import`ed, the tracer sees
it directly and this is redundant.
**To reverse:** delete it. ⛔ **Then the product ships correctly until the day it does not, and nothing
says which day that was.**

⚑ **AND THE FIRST INJURY PROVED NOTHING — WHICH IS THE ROUND'S REFRAIN.** *Removing the include left
27 files in `.next/standalone`, and I read that as "the include is not what makes it pass". It was
half true: `next build` does not clean `standalone`, so the first run was reading the PREVIOUS
build's files.* **An injury on a directory a build appends to is not an injury.** *Moved aside, the
answer was clear — and the honest injury turned out to be an EXCLUDE, which ships 0 of 27.*

---

## ROUND 31 · P3 · A FRESH RECORD LOOKS FRESH

**Functional.** ⛔ **THE FIXTURE IS CUT OFF WHERE IT ENTERS, NOT WHERE IT IS READ.** *The row forbids
the obvious fix and is right to: dozens of files read `MEMBER_BY_HANDLE` and `BRICK_BY_CODE`, and a
row that tries to edit them all is a round.* **`lib/seed.ts` builds its populations as mutable arrays
at module load, so emptying them in place is one place — and every one of the dozens of readers sees
an empty population and takes the path it already has for one.** ⚑ *Measured: 24 of 43 routes already
said "there is nothing yet" in the product's own words before a line was written.*

**Bound to:** *`isFresh()` answering FALSE on an unreachable store.* `D3` and `E1` ruled that the
fixture stands when the database cannot be REACHED, and that ruling is untouched — **this is a store
that is EMPTY, and the product had one word for both.**
**To reverse:** delete `unseed.ts`. ⛔ **Then a deploy carries no rows, the member loader merges
nothing and never throws, `noteRead(name, true)` clears the ledger, `FellBack` stays silent — and
every surface renders invented members with their settlements and their standing, to a real stranger,
identically to a healthy product.**

**Visual.** ⛔ **`components/Fresh.tsx` — THE ACT IN THE BRAND FILL, AND THE FIXTURE OFFERED BESIDE IT,
QUIET.** *Taken from refero `pages/830fe238` (Linktree), image opened: an empty earnings dashboard
with "Pick a product to share" beside "Show sample data".* **Sample data is a thing you ask for, never
a thing you are handed and left to assume is yours** — which is `BRIEF-31` `P3`'s own ruling that this
removes a lie and not a fixture. ⚑ *The label travels with the sample and is sticky: a member who
asked for it must still be able to tell it from their own record a minute later.*
⛔ *Refused from the same references: GoFundMe's and DoorDash's centred illustration — this product
has no illustration vocabulary and `Empty` already draws the mark's own grid, unfilled — and
Linktree's upgrade bar, because a product with nothing in it yet is the worst moment to sell.*

**Bound to:** *the brand fill meaning "this is the control to press" (round 16).* On an empty surface
that is the act that fills it, never the one that shows a sample.
**To reverse:** show the fixture unasked. ⛔ **Then the row is back and the product cannot be told from
one with real people in it.**

⛔ **AND THE ROW COST TWO FAULTS OF MY OWN, BOTH INSTRUCTIVE.**
*① **A DEADLOCK.** The first `unseedIfFresh()` called `isFresh()`, which calls `sql()`, which awaits
`pg()` — **the very promise it was running inside**. The server hung for ever and `npm run fresh`
reported "never came up", which reads exactly like a build fault and is not one. **Round 20's lesson
one layer down: `tsc` passes clean on an initialisation order.** The store is handed in now.*
*② **A COSMETIC RENAME THAT MOVED 2,566 ROWS.** `/seo` was the last route naming the fixture, and the
obvious fix was to rename the worked example. `npm run seed` caught it on the commit that made it:
2,483 GEO observations and 78 control readings, because the display name feeds a stream key.* ⛑ **The
rename was reverted and `/seo` fixed the correct way — a fresh account is not told it owns the
example — and the landmine is filed in `FOUND-NOT-FIXED.md` with what it would take.**

---

## ROUND 31 · P4 · THE DATA CAN BE PUT BACK

**Functional.** ⛔ **THE STORE SERVES ITS OWN COPY, WHICH IS WHY NOTHING HAS TO BE STOPPED.** *The
row's end says "while the product is running", and only the process holding the folder can take
one — `pg_dump` is not on this machine (driven: `command -v pg_dump` exits 1), so the copy is
`dumpDataDir()`, which is PGlite's own and already in the tree.* **`P1` made the store a process; this
is the first thing that was only possible because of it.** ⚑ *Driven: 4.7MB taken while the product
kept serving, and it did.*

**Bound to:** *the store being a process that owns the folder.* Against a hosted Postgres the copy is
that host's own mechanism and this route goes away — which is what `arch/BACKEND.md` means by
"`pg_dump` is a real exit".
**To reverse:** take copies with the server down. ⛔ **Then a copy costs an outage, so nobody takes
one — and the thing this row exists to prevent is a settlement ledger with no way back.**

**Functional.** ⛔ **`--load` OPENS A COPY, AND ONLY INTO A FRESH FOLDER.** *`loadDataDir` is read only
when the directory is empty, so it can never silently overwrite a live store.* **A copy nobody has
restored is a folder, not a backup — the word "driven" in the row's end is load-bearing, and the whole
journey is one command.**

**Bound to:** *`loadDataDir`'s own refusal to overwrite.* If that ever changes, this needs its own
guard.
**To reverse:** drop it. ⛔ **Then there is a copy and no way to open it, which is the state the row
found: five `grep` hits and every one a false positive.**

⛔ **AND THE GATE NAMES WHAT IT DID NOT PROVE, BECAUSE A ✓ OVER `jobs 0` IS A TICK ON A TABLE NOBODY
TESTED.** *The row says it in its own words — "a restore proved against an empty database proves
nothing" — so the gate REQUIRES rows in the tables a join fills, and prints `invites, jobs,
settlements were EMPTY on both sides and are not evidence` rather than counting them as passed.*
⚑ **Driven both ways: with `loadDataDir` removed, members, credentials and sessions all go 1 → 0 and
the member cannot sign in.**

⛑ **WHAT IS HIS, AND THE ROW SAYS SO:** *where a copy lives, who pays for it, and how often one is
taken. **This proves the mechanism and opens no account.***

---

## ROUND 31 · P5 · WHEN IT BREAKS FOR A MEMBER, SOMEBODY KNOWS

**Functional.** ⛔ **A FAULT IS A ROW IN THE STORE, NOT A LINE IN A LOG.** *The row is explicit that
`console.error` into a log nobody opens is the state we are already in — `lib/db/overlay.ts` does
exactly that — and `ROUND-23` spent three dev-server restarts on a fault whose message existed and was
thrown away.* ⛔ **And it is not the existing ledger, because `lib/db/reached.ts` keeps that on
`globalThis`: per-instance, in a product where 55 files under `src/app` are `force-dynamic` against 43
page routes.** *A health answer assembled from it describes the lambda that happened to answer.* **The
store is the one thing every instance shares.** ⚑ *The log line is kept as well: a log somebody opens
is how a fault is found in the first minute, and it costs nothing.*

**Bound to:** *the store being reachable when the throw happens.* A fault during a store outage
reaches the log and `PANTARA_ERRORS_URL`, which is the case that variable exists for.
**To reverse:** log only. ⛔ **Then nobody knows, which is the state `instrumentation.ts` not existing
already produced: Next's `onRequestError` hands you every server-side throw for free and nothing was
there to catch them.**

**Functional.** ⛔ **THE STATUS ROUTE ANSWERS THREE THINGS AND REFUSES TO ANSWER 200 ON ONE.** *A
health route that answers 200 because the process is alive is a lie with a green tick — and that is
precisely this product's worst failure mode, because with no rows it renders perfectly and says
nothing (`P3`).* **Up, store reachable, and migrations at the version this build expects — the third
is only trustworthy because `P2` makes the `.sql` files travel.** ⚑ *A build that cannot SEE its own
migrations fails too, rather than reading as "nothing missing".*

**Bound to:** *`P2`.* Before it, the expected set was whatever happened to be next to `process.cwd()`.
**To reverse:** drop `schema` from the answer. ⛔ **Then a product serving against a store two
migrations behind reports itself healthy, and the first member to touch the newest column is the
monitor.**

⚑ **AND IT IS PUBLIC, DELIBERATELY:** *a status endpoint behind a session cannot be polled by the
thing that restarts the product.* **It carries no member content and no figures — three booleans, two
counts and a list of what is missing. Nothing there says who is on the platform.**

⛑ **AND NO MEMBER CONTENT EVER REACHES A FAULT ROW:** *the route, the phase, one line, React's digest
and the handle — never a body.* **A crash reporter that copies what a member typed is a second
incident.** ⚑ *The digest is the point: `error.tsx` prints it to the member, so the row and the screen
name the same event.*

⛑ **HIS, AND NAMED RATHER THAN SIGNED UP FOR:** `PANTARA_ERRORS_URL`. *Unset, the row in the store is
the whole mechanism and it works.*

---

## ROUND 31 · P6 · THE GATE THAT GUARDS A DEPLOY IS TRUE ABOUT THE PRODUCT THAT EXISTS

**Functional.** ⛔ **`ships`'s DATABASE CLAIM IS DERIVED FROM WHAT `src/lib/db/pg.ts` IMPORTS, NEVER
TYPED.** *It read `const DB = "@electric-sql/pglite"` — correct in round 25, when the fault was that
the deployed install contained no database at all, and **the opposite of correct once the store is not
a folder in the deployment**.* ⚑ **The row refused the tempting version and was right: "`ships`
asserts the store the product actually uses" is an acceptance that cannot fail before `P1` lands,
because the store it actually used WAS PGlite in `dependencies`.** *A check that passes without being
changed has not been changed.* ⛑ *And `pg.ts` is the file the architecture record calls the whole
database layer, so the day it imports a different driver this follows without an edit — and if it ever
imports nothing by name, the gate SAYS the spine reaches its store over a wire rather than passing
silently.*

**Bound to:** *`pg.ts` being the one file the store lives in.* That is `arch/BACKEND.md`'s own ruling,
and `P1` cashed it rather than changing it.
**To reverse:** type the name again. ⛔ **Then the gate asserts a fault as if it were the fix, which is
the state this row found it in.**

**Functional.** ⛔ **AND `ships` JOINS AN ACCOUNT NOW — NOT HAVING ONE IS THE SAME FAULT `BRIEF-32`
`P1` FOUND SEVENTY-EIGHT TIMES ON THE FRONT DOOR.** *`/brick/[code]` is private. `lib/public.ts`
landed on 2026-09-23 and this gate has been fetching that route COOKIELESS ever since — the middleware
turned it round to `/welcome`, the page never rendered, and the gate reported "the built product did
not render it" **about a product that renders it perfectly**.* **Round 25's rule for the fourth time:
a gate that does not join a real account is asserting facts about scenery.** ⚑ *It joins against the
BUILT PRODUCT on its own port, so it still runs with the dev server up or down, exactly as its header
says.*

**Bound to:** *`/brick/[code]` being private.* If a public read-only view of a job ever exists — the
thing `BRIEF-32` `P1` refused to invent — this can go back to a cookieless fetch.
**To reverse:** drop the join. ⛔ **Then the one claim that proves the product reads its own database
is asserted against a redirect.**

⛔ **AND THE REPORT NAMES THE CLAIM IT CANNOT MAKE, IN ITS OUTPUT RATHER THAN IN ITS HEADER.** *The
refusal — whether the HOST installs what the lock file says — has always been in this file's comments,
where nobody reading a green tick sees it.* **It prints now: three claims, never four, and never
permission to deploy.**

---

## ROUND 33 · R-TALK · A MEMBER CAN REACH A MEMBER

**Functional.** ⛔ **`reachAMember(to, body)` — THE ROOM, BOTH MEMBERS AND THE FIRST MESSAGE, IN ONE
TRANSACTION.** *Driven: `grep -rn "insert into room_members" src/` returned **nothing**. `roomsFor()`
joins through that table, `sayToRoom` guards on it, `npm run room` asserts against it — and the only
rows in it were seeded once from `THREADS`, whose members are invented and cannot sign in.*
⛔ **And `openARoom` is not that act, which is why reading its name is not enough: it writes a
`societies` row and a `society_members` row.** *Two words, two tables, and the gap between them was
this row.* ⚑ **The first message is part of the act, not a second press — an empty room is a promise,
and a conversation with nothing in it says nothing.**

**Bound to:** *`rooms`/`room_members`/`messages` being the object two people talk in,* which
`roomsFor` and `sayToRoom` already assumed.
**To reverse:** drop the act. ⛔ **Then the product has a write path, a read path, a guard and a gate
for messaging, and no way to create the row all four ask about — which is where round 25 left it, and
`FOUND-NOT-FIXED.md` has carried since.**

**Functional.** ⛔ **THE LABEL IS THE TWO HANDLES, SORTED — SO ONE PAIR NEVER MAKES TWO ROOMS.** *A
second press finds the room you already have and says so: `BRIEF-30` `M5`'s outstanding-window rule,
one object over, and the guard is the `WHERE` — a direct room whose membership is exactly these two.*
**`unique (label)` is a second guard behind it, and sorting is what stops the same pair making two
labels depending on who spoke first.**

**Bound to:** *a direct room being exactly two people.* A third member joining makes the label a lie,
and that is a different act with a different name.
**To reverse:** key it to who pressed. ⛔ **Then @a→@b and @b→@a are two rooms and neither of them is
the conversation.**

**Visual.** ⛔ **THE CONTROL IS QUIET, AND IT SAYS WHAT IT WILL DO BEFORE THE PRESS.** *Round 16: the
brand fill means "this is the control to press", and on `/pair` that is the act that moves WORK —
`Ask them for something`. A message is the other thing you might do.* ⚑ *Round 15: the consequence is
the label — "This opens a room the two of you can see, and nobody else. It stays on your Inbox."*
**And at rest it is one control, not an open form: a textarea nobody asked for is a surface deciding
what a member came to do.**

**Bound to:** *work being what `/pair` is for.* If it ever becomes a conversation surface, the weights
swap.
**To reverse:** make it the primary. ⛔ **Then two controls wear the brand fill on one page, which
`npm run job` correctly calls a finding.**

⚑ **AND TWO GATES CAUGHT ME ON THE WAY:** *`npm run acts` refused a parameter called `handle` beside a
session read — "an impersonation hole with a friendly signature" — and it was right: the argument is
the OTHER person and is called `to` now.* ⛑ *And `npm run vars` caught `--color-confirm-deep`, which
is the NAME `lib/palette.ts` gives a hue in JS and is not a CSS token at all — **a token invented from
a hue's name resolves to nothing, and only that gate would have said so.***

---

## ROUND 33 · R-TELL · AN ISSUER LEARNS WHAT HAPPENED TO THEIR JOB

**Functional.** ⛔ **TWO NEW SOURCES, BOTH DERIVED, BECAUSE THERE IS DELIBERATELY NO NOTICES TABLE.**
*`notices.ts`'s own law, carried from his ruling: "the moment a notification exists to bring someone
back rather than because something happened, the record it is attached to becomes suspect."* **A
delivery derives from the `ticks` row; a hand-back derives from the `standing_events` row.** ⚑ *`unique
(job_id, by)` on `ticks` means the delivery notice cannot fire twice for one delivery, without a
`distinct` anywhere — the schema is the guard.*

**Bound to:** *there being no notices table.* If one is ever written, every source in this file is a
migration and this is the smallest of them.
**To reverse:** drop the two sources. ⛔ **Then `deliverJob` writes the holder's tick, the money
releases on the ISSUER's tick, and nothing tells the issuer — while the control's own copy says
"waiting on the issuer", who is not waiting because they do not know.**

**Functional.** ⛔ **`delivered` AND `handed-back` ARE TWO KINDS, NOT ONE.** *They are different events
with different next acts: one asks the issuer to tick, the other asks them to decide what happens to a
job nobody is holding.* ⚑ **And they are named so no two sources can mint the same string** — *`0024`
keys `notice_read` on the derived id as TEXT with no foreign key, because the causes live on different
tables, so a collision has nothing to catch it.*

**Bound to:** *a tick and a hand-back being different things to a person.* They are.
**To reverse:** one kind. ⛔ **Then a member marks one read and the other vanishes with it.**

⛔ **AND I GUESSED A COLUMN VALUE — DRIVING CAUGHT IT BEFORE IT SHIPPED.** *I wrote
`e.kind = 'returned'`. `returnJob` writes `'failure'`, the same kind `disputeJob` writes, so the query
matched nothing and would have shipped as a **silent no-op** — the worst shape, because a source that
never fires looks identical to a source with nothing to say.* ⛑ **What separates a hand-back from a
dispute is the JOB: a hand-back leaves it `open` with no holder; a dispute leaves it `disputed`.**

⚑ **AND THE GATE WAS WRONG TWICE BEFORE THE PRODUCT WAS ONCE, BOTH THE SAME SHAPE — GUESSED SELECTORS
AGAINST A PRODUCT THAT WAS WORKING:** *it asked for a bell labelled `*"otice"` when `BellPanel.tsx`
says **"What happened to you"**, and then for `a[href="/brick/…"]` in a panel that calls
`router.push(n.href)` on press and renders **no anchor at all**.* **Both reported a product fault that
did not exist.**

---

## ROUND 33 · R-NOTICE-WHO · A NOTICE NAMES WHO DID IT

**Functional.** ⛔ **THE JOB'S STATE COMES WITH THE EVENT, BECAUSE IT IS THE ONLY THING THAT TELLS THE
TWO FAILURES APART.** *`returnJob` and `disputeJob` write the identical `kind='failure'` row shape
with different meanings — so one sentence served both and was wrong in both directions: a hand-back
told the HOLDER "was handed back by @the-issuer" when the holder did it, and a dispute told them the
same words for a different event.* ⚑ **The same key `R-TELL` found one row earlier: a hand-back leaves
the job `open` and unheld, a dispute leaves it `disputed`.**

**Bound to:** *the two acts leaving the job in different states.* They do, and it is the thing a member
can see on the page.
**To reverse:** one sentence again. ⛔ **Then a member is told somebody else did the thing they just
did, and a dispute reads as a hand-back.**

**Functional.** ⛔ **AND IT IS AN EXPLICIT THREE-WAY, NOT AN `else`.** *The old branch was the `else` of
`kind === "completion"`, so it caught **every** non-completion kind — present and future — with one
verb. **A kind this file has never seen now reads as itself.*** *An `else` is exactly how one sentence
came to serve two events, and the next kind added would have inherited the same fault silently.*

**Bound to:** *nothing. A fallback that names the kind is correct for any kind.*
**To reverse:** an `else`. ⛔ **Then the third failure event this product grows is mislabelled the day
it is written, and nothing says so.**

⚑ **AND WHAT WAS DELIBERATELY NOT TOUCHED: `handle_id`.** *It is whose STANDING moved, and the trust
score counts what it always counted — `npm run standing` green.* **What changed is only what a member
is told about their own row.** *The reader of a notice and the owner of a standing row are not the
same question, and conflating them would have moved the score.*

---

## ROUND 33 · R-CONVERGE · BOTH SIDES LEARN, AND NEITHER LEARNS TOO MUCH

**Functional.** ⛔ **THE NOTICE SAYS THAT A PROPOSAL IS WAITING. IT NEVER SAYS WHAT IT IS — AND THE
QUERY DOES NOT FETCH IT.** *`lib/db/endings.ts` is a standing decision: "a surface that could read the
other party's position before saying its own would turn a resolution into a negotiation with one side
holding the cards."* ⛑ **So no outcome and no figure is SELECTED here, not even to be discarded — a
notice cannot leak a column it never fetched.** ⚑ *And it stops the moment this member says theirs:
`not exists` on their own resolution, so it is a thing waiting on you rather than a fact about the
past.*

**Bound to:** *the ruling in `endings.ts`.* If that is ever reversed, this becomes the wrong shape
immediately.
**To reverse:** select the outcome. ⛔ **Driven: adding `r.outcome` to the query and the sentence makes
the gate go red on "learns NOTHING of what it is" — which is the point of asserting an absence.**

**Functional.** ⛔ **THE "MONEY MOVED" NOTICE IS KEYED TO THE JOB, NOT TO A SETTLEMENT ROW.** *A split
writes TWO settlement rows and a one-sided outcome writes one — **"both learn it" is a statement about
MEMBERS, never about rows**, and keying it to a row would have made one ending two notices for a
split and one for everything else.* ⚑ *`group by s.job` with `max(s.at)`, so the moment is the last
row that landed.*

**Bound to:** *a settlement being per-job from a member's point of view.* The rows are the evidence and
they are on the job; the notice is the fact that they exist.
**To reverse:** one notice per row. ⛔ **Then the two parties to a split each read the same event
twice, and a member who was refunded and released reads it as two endings.**

⛑ **AND THE HOLE THIS CLOSES HAD REAL MONEY IN IT:** *the settlements landed, the job left `disputed`,
and the only sentence produced was the `did()` returned to whoever PRESSED.* **The party who spoke
first was told nothing, ever — a member whose funds had moved, finding out by reloading a page.**

---

## ROUND 33 · R-BOTH-SIDES · TWO DOORS ONTO ONE TABLE, AND ONLY ONE WAS RULED

**Functional.** ⛔ **`/api/settled` GIVES YOU YOUR OWN SIDE UNTIL YOU HAVE SPOKEN, AND BOTH ONCE YOU
HAVE.** *`lib/db/endings.ts` restricted its read to `said_by = case when j.issuer = m.id then
'issuer-side' else 'holder-side' end` — your own side and no other — because "a surface that could
read the other party's position before saying its own would turn a resolution into a negotiation with
one side holding the cards."* **This route selected every row for the job and handed them to either
party.** *The surface obeyed the ruling; the endpoint did not.*

⚑ **AND ONCE YOU HAVE SPOKEN YOU SEE BOTH, WHICH IS A DECISION.** *The risk the ruling names is gone:
you cannot tailor an answer you have already given, and a member who has said their piece is entitled
to know whether it was met.* ⛑ **It is also what keeps `npm run refund` provable** — *its own note: "a
gate that can see only the rows cannot tell 'they disagreed' from 'the agreement did not write'." It
reads as a party who HAS spoken, so it still gets both halves.* **Closing the leak by returning one
row always would have traded one silent failure for another, which the row warned about in as many
words.**

**Bound to:** *the ruling in `endings.ts`,* which this now matches rather than contradicts.
**To reverse:** select every row again. ⛔ **Driven: the gate goes red immediately — "a party who has
NOT spoken is handed 1 resolution row(s)".**

⛑ **AND HALF THIS ROW WAS ALREADY CLOSED BY `BRIEF-30` `M5`, WHICH THE BRIEF SAYS AND RE-DROVE.** *A
stranger and a non-party are refused 401/403 through `lib/db/parties.ts`, and `npm run private` is in
the walk.* **That half was not rebuilt — an acceptance that cannot fail is not an acceptance, and the
row said so.**

---

## ROUND 33 · R-INBOX-TRUTH · NO CONTROL PROMISES A TELLING THAT DOES NOT HAPPEN

**Functional.** ⛔ **THE CLOSE TAKEN IS THE SECOND ONE THE ROW OFFERS, AND IT PUT THAT ONE FIRST IN ITS
OWN SENTENCE: "either tells the person it names, OR STOPS SAYING IT WILL. Both are honest closes."**
*Wiring ten controls to acts that do not exist is a round, not a row.* **Every one of the fourteen now
says what actually happens** — *"the admin trail" rather than "the admin trail, and the applicant is
told"; "the call" rather than "the call, and they are told"; "this job's record" rather than "this
job's record, and the issuer's inbox".*

**Bound to:** *those controls having no `act=`.* The day one is wired, its copy can promise the
telling again — and should.
**To reverse:** put the sentences back. ⛔ **Then a member presses Refuse believing the applicant is
told why, and nobody is told anything.**

**Functional.** ⛔ **`npm run promise` — SO NOBODY WRITES THE ELEVENTH, AND IT IS CHECKABLE WITHOUT A
BROWSER.** *A control with no `act=` writes nothing, so a control with no `act=` whose copy says a
second person is told is **false by construction**.* ⚑ **It reads the ELEMENT, never the line** —
*`BRIEF-33` warned that its own line numbers moved twice while it was being written, and two of the
ten share one line.*

**Bound to:** *`ActBtn`'s `act=` being what makes a control write.* That is `lib/acts.ts`'s own seam.
**To reverse:** drop the gate. ⛔ **Then the next false promise is written by somebody who never saw
this row, and nothing says so until a member believes it.**

⛑ **AND THE GATE CAUGHT ONE I HAD LEFT:** *`block/[id]` still said "This asks to be told when one
opens" — a promise about the READER rather than a second person, which my own eye had skipped and the
regex did not.* **It says what is true now: "nothing here watches for you yet".**

⚑ **FIVE act-less controls DO name a second person and are deliberately OUT of the check** — *two rows
of `FOUND-NOT-FIXED.md` own them as a `calls` table and a human queue.* **They name a person without
claiming that person is TOLD, which is the distinction the gate is keyed to.**

---

## ROUND 36 · N1 · THE STUDIO ANSWERS A SENTENCE A REAL MEMBER WOULD TYPE

**Functional.** ⛔ **A TERM IS EITHER PLAIN OR IT IS OF THE TRADE, AND A CUT NEEDS AT LEAST ONE OF THE
TRADE.** *The row is explicit that a floor cannot be this: at 3 the marriage sentence still cuts, at 4
it dies and so does every real sentence scoring 3, and **no threshold reaches a score of nought**.*
**`mainnet`, `perps`, `tokenomics`, `rollup` are said by people doing this work and nobody else;
`review`, `ship`, `launch`, `round`, `design`, `app` are said by everybody.** ⛑ *Driven: "I want to
review my marriage and ship my divorce to production" scores **3 hits and 0 of the trade** — which is
exactly what it is — and it cut into five jobs at £299,900 before this.*

**Bound to:** *the registry being entirely protocol work.* `starters.ts` drove that before a template
was written, and the day a template is written for another trade its distinctive words go in the same
place.
**To reverse:** count hits alone. ⛔ **Then three ordinary English words are a £299,900 cut.**

**Functional.** ⛔ **A WORD AND ITS ENDINGS ARE ONE TERM, AND THE VOCABULARY WAS MISSING ITS OWN
TRADE.** *Five plausible crypto sentences scored **ZERO** against all forty terms — not one hit, not a
near miss, so `refuse()` could not even name a nearest trade. `audited` is not `audit`; `secure` is
not `security`; and `bridge`, `rollup`, `sequencer`, `stablecoin`, `vault` and `restaking` were absent
at any stem.* ⚑ **A stem, not a stemmer: four suffixes on both sides, plus hyphenated forms counting
as their parts — "cross-chain" is `chain`, "MEV-resistant" is `mev`.**

**Bound to:** *English morphology being this simple for this vocabulary.* It is; a real stemmer would
be a dependency and a set of surprises.
**To reverse:** exact matching. ⛔ **Then a member who types "audited" instead of "audit" is refused
by a library that has their trade in it.**

⛔ **AND THE FIX REACHED NOTHING UNTIL A SPANNER RAN, WHICH IS THE ROUND'S REAL LESSON.** *The library
is a TABLE and `starters.ts` is only its seed — `db-seed.mjs` writes it `on conflict (label) do
nothing`, correctly, because an operator's edits must never be overwritten by a re-seed.* **So adding
terms to the literals reached nothing already stored: the matcher scored the new sentences correctly
in process while the running product refused every one of them.** ⛑ *`npm run terms` is the spanner —
it adds the missing terms to `source = 'platform'` rows only, as a UNION so a term an operator added
by hand survives, and it says what it touched.*

⚑ **AND A POSITIONAL PICK IN THE GATE BROKE SILENTLY:** *`seen.filter(x => x.want === "cut")[0..1]`
started comparing my four new sentences instead of the two the library always cut.* **It finds them by
name now — a positional pick is the same stale fact as a typed line number.**

---

## ROUND 36 · N2 · THE MODEL PATH HIS RULING AUTHORISED

**Functional.** ⛔ **`BUILT["http"]` — THE FIRST IMPLEMENTATION, AND IT HOLDS NO CREDENTIAL.** *The
`providers` table names a provider, its model and what a cut costs; **where the key lives is his** —
`PANTARA_MODEL_URL` and `PANTARA_MODEL_KEY`, read from the environment exactly as `lib/db/mail.ts`
and `lib/money/payout.ts` read theirs.* ⚑ **And it posts the REGISTRY with the objective, which is the
whole point:** *a cutter that does not know the 44 codes can only invent type codes, and a row with an
invented `typeCode` cannot be priced or matched.* ⛔ **A row naming a code the registry does not hold
is DROPPED, never renamed to the nearest one** — *inventing a nearest code is the one thing this
product refuses, and if that empties the cut, `cutFor` already calls it "a refusal wearing a
success".*

**Bound to:** *the ordering staying what `BRIEF-24`'s dissent ruled.* **"Template first means the
common case is deterministic and auditable, and the model is the fallback rather than the default. If
that ordering is ever inverted for convenience, this round's honesty goes with it."** *This registers
an implementation; it does not move where it is consulted, and the gate asserts that a sentence the
library answers never reaches the model at all.*
**To reverse:** empty `BUILT`. ⛔ **Then the contract, the timeout, the empty-cut refusal and the
registry column are all correct and none of them has ever run.**

**Functional.** ⛔ **`npm run model` REFUSES A LABEL NO IMPLEMENTATION ANSWERS TO.** *A row naming a
key nobody wrote reads as NO PROVIDER — correct at runtime, and **indistinguishable from a disabled
model** to whoever typed it.* **So the spanner checks against `BUILT_LABELS` and says so, rather than
letting a typo look like a decision.**

**Bound to:** *`BUILT` being the registry of what can run.* It is.
**To reverse:** insert rows by hand. ⛔ **Then a misspelled label is a Studio that silently never asks
anybody anything.**

⛑ **AND THE GATE'S LAST ASSERTION WAS IMPOSSIBLE BY CONSTRUCTION, WHICH IS AN INTERACTION BETWEEN TWO
ROUNDS WORTH WRITING DOWN.** *It brings its own empty `PANTARA_DB_DIR`, so round 31 `P3`'s
`unseedIfFresh` empties the generated record — and `priced()` counts SETTLED COMPARABLES, of which a
fresh store has none.* **So a price of zero there is CORRECT**, and asserting a non-zero one reported
"the record is not reaching them" about a record that is correctly empty. *It asserts the provider's
half — no prices returned, `price()` the only thing that touches them — and `npm run cut` drives the
priced case against a store with a record in it.*

⛑ **AND THE SHIPPING STATE IS UNTOUCHED, DRIVEN:** *`providers` is empty, `npm run cutter` and
`npm run cut` are green, and with the table empty the Studio refuses word for word as before.*

---

## ROUND 36 · N3 · THE PROJECT SURVIVES THE POST

**Functional.** ⛔ **A PROJECT MADE FROM A SENTENCE GETS A TITLE THE PRODUCT DERIVES, AND THE SENTENCE
STAYS BESIDE IT.** *`making.ts`'s `titleOf()` strips the ask's opener — "I want a settlement layer for
perps clearing on mainnet" becomes "Settlement layer for perps clearing on mainnet" — because `Block`
has always carried a `name` AND an `objective` and the fixture's 24 have always held two different
strings.* ⚑ **The alternative was to print the objective for both, and it was driven and rejected AT
1440 AND 390: the `h1` and the line directly under it were byte-identical, on the first screen a
member sees after posting.**

**Bound to:** *a block whose objective is a sentence a member typed.* **The generated record's blocks
are not touched — they were authored with names and never go through this.**
**To reverse:** `name: r.objective` in `lib/db/projects.ts`. ⛔ *Then every member-made project reads
its own sentence twice, and nothing in the tree fails — `npm run project` is the only instrument that
can see it.*

**Visual.** ⛔ **THE BAND SAYS WHICH OF THE THREE ITS OWNER CHOSE — *"posted in order"* — AND SAYS
NOTHING WHERE NOBODY CHOSE.** *One phrase on the line that already carries the code, the state and the
date; no new block, no new row, three words.* ⚑ **`SHAPE_SAID` lives in `making.ts` beside the three
shapes, and the Studio's own two card names read it**, so the choice and the record of the choice
cannot drift into different words.
⛔ **AND THE ABSENT CASE IS SILENT RATHER THAN DEFAULTED.** *The fixture's 24 blocks were never asked
how to post; printing "run wide" for them would be this product inventing a decision on a member's
behalf, which is `G3b`'s rule about an `absent` figure in the one place it was never applied.*

**Bound to:** *`projects.shape` being written by the act that posts.* `agreeCut` writes it in the same
transaction as the project and its jobs.
**To reverse:** delete the `block.shape &&` span. ⛔ *Then the column is stored and unread, which is
`ROUND-15`'s rule and the reason it is rendered at all.*

⛑ **AND THE SHARPEST THING THIS ROW FOUND IS NOT IN EITHER DECISION.** *`MakeDesk` passed `pick` — a
CARD id, `one` · `seq` · `par` — where the act wanted a SHAPE, `one` · `sequence` · `parallel`. It
type-checked, it ran clean, and the act's own default validated the unknown value down to `parallel`,
so every post in this product stored a shape its member had not chosen.* ⛔ **A default parameter made
it silent, which is round 26's lesson in another file — and only reading the value back off the
rendered page caught it.**

---

## ROUND 36 · N4 · A DEPENDENCY BINDS THE ACT

**Functional.** ⛔ **A REFUSAL KIND OF ITS OWN — `not-yet` — BECAUSE "NOT YOURS" IS A DIFFERENT
SENTENCE ABOUT A DIFFERENT PERSON.** *`_shape.ts` had four kinds and `statusOf` maps `not-yours` to
403. **A job you may not take today is not a permission failure**: nothing about the member is wrong,
nothing has to be granted, and a named job has to close.* **`not-yet` falls through to 400, which is
the true answer.**

**Bound to:** *`Why` being a KIND rather than a sentence — `G2`'s own rule, written after a route
decided its status code by grepping the refusal's prose.*
**To reverse:** return `not-yours` instead. ⛔ *Then a member who can have the job tomorrow gets the
same 403 as somebody trying to take their own work, and a gate asserting on the code cannot tell them
apart.*

**Visual.** ⛔ **THE REFUSAL CARRIES A LINK TO THE JOB THAT IS IN THE WAY.** *`Did.href` has meant
"where it can be read" since round 23 and round 30 opened it to refusals — so the thing that is
blocking you is one press away rather than a code to copy.* ⚑ *Driven while writing it: the first
version passed the "what would make it pass" sentence as that third argument — a paragraph in a link
— which is why the whole of `G11` is in `says` and the href is the brick.*

**Bound to:** *the blocked job being nameable at all.* The guard's own follow-up query names it.
**To reverse:** drop the third argument. ⛔ *Then the refusal names a code and gives no way to it.*

⛑ **AND THE TWO THINGS THE ROUND'S OWN TRAPS FORCED, NEITHER OF WHICH IS A DECISION:** *`solo` is not
`ready`, so the guard is written against WAITING and a job in no block is untouched — **1,298 of 1,470
in the record, 34 of the 76 that are open**, and `npm run bind` takes one every run to prove it.* And
*`acts.ts` stopped offering a take the act would refuse: a control that runs, re-renders and writes a
sentence about a world that did not change is `npm run act`'s rule 18, and it would have been new.*

---

## ROUND 36 · N5 · THE COUNT IS THE POPULATION

**Functional.** ⛔ **THE THIN BAR IS TESTED AGAINST THE POPULATION, NOT THE DRAW.** *It was
`vals.length < 3` over a `.slice(0, 8)`; it is now `population < 3`.* ⚑ **The two agree in every case
that exists — the draw is `min(population, 8)`, so fewer than three of one is fewer than three of the
other — and they would stop agreeing the day the draw is capped below three.** *Which is exactly when
a refusal must still mean "the record has not seen enough", not "the screen did not fit enough".*

**Bound to:** *the draw staying at eight.* `npm run counts` asserts `drawn === min(population, 8)`.
**To reverse:** test `vals.length` again. ⛔ *Identical today, and wrong the first time anybody tunes
the draw.*

**Visual.** ⛔ **NOTHING ON THE SURFACE CHANGED SHAPE — ONE NUMBER GOT BIGGER AND TRUER.** *"median of
8 settled" became "median of 16 settled" for `SEC.AUDIT.DIFF` and "median of 95" for `PROTO.BRIDGE`,
in the same slot, in the same type.* **The decision is that this is not an opportunity to say more:
the member is being told how much evidence stands behind a figure, and the figure's own working trail
is already the three brick codes beside it.**

**Bound to:** *the median staying the eight most recent.* If the draw ever widens, the count and the
median become the same number and the sentence has nothing left to say.
**To reverse:** it is one expression in `priced()`.

---

## ROUND 36 · N6 · THE LIBRARY GROWS

**Functional.** ⛔ **A TRADE IS WRITTEN UP FROM A CUT THAT EXISTS, AND THE MEMBER SAYS WHICH SENTENCE
IT ANSWERS.** *The alternative was a form — label, domain, term list, row set — and every one of those
fields is already sitting in a conversation the member has just had.* ⚑ **The second half is what makes
the flywheel turn rather than spin:** *a member whose own sentence was REFUSED has no cut of their own
to write up, so they build the nearest trade the library does hold and teach it under THEIR words.*
**That is his ruling word for word — "the day a human corrects a model's cut, that correction becomes a
template" — and without it the act could only ever re-write up trades that already exist.**

**Bound to:** *`templates.source` accepting a handle, which `0013_cuts.sql` says it does, and there
being no operator role to invent.*
**To reverse:** drop the second argument. ⛔ *Then a refused sentence stays refused for ever, because
the only trades that can be written up are the ones already written up.*

**Visual.** ⛔ **THE ACT PRINTS THE WORDS ITS TRADE WILL MATCH ON, NOT A COUNT OF THEM.** *"Matched on
4 terms" is precisely the figure that cannot tell a member their trade is about to fire on the word
`want` — which is what it did, driven, and the gate only saw it a run later.* **A term list is the
thing that decides whether a template is deterministic help or a deterministic coincidence, so it is
what the member is shown.**

**Bound to:** *the terms being derived rather than typed.* They are `termsOf(titleOf(...))`.
**To reverse:** print `terms.length`. ⛔ *Then the one fault this act can commit is invisible to the
person committing it.*

⛑ **AND A THIRD DECISION THAT IS A PRIVACY RULING, STATED IN `lib/db/asked.ts` RATHER THAN HERE:** *the
refused corrections are listed across everybody's drafts **with no handle attached**, and the query
selects no member, so the anonymity is a property of the statement rather than a rule applied after
it.* **What is useful to whoever writes trades up is the sentence; the name is not part of it.**

---

## ROUND 37 · N1 · NOTHING BINDS A MEMBER TO AN ACCOUNT NOBODY CAN ANSWER FOR

**Functional.** ⛔ **THE COUNTERPARTY TEST IS A `WHERE`-CLAUSE FRAGMENT, `isReal(col)`, THAT TAKES THE
COLUMN HOLDING THE OTHER SIDE.** *The row's END is that the refusal holds on a path that rendered no
screen, read no cache and ran in a process that had just started — so it cannot be a check above the
statement, and `JOINED` cannot answer it: a process-local cache of handles, correct only in a bundle
that has awaited `hydrate()`.* **Taking the column rather than assuming `issuer` is what lets the next
act ask it of a member it is about to open a room with.**

**Bound to:** *the absence of a credentials row being the boundary*, which is `0015_credentials.sql`'s
own ruling — **not** a column on `members`, which the trap names and which `db-seed` gives to all 65
invented accounts anyway.
**To reverse:** delete the clause from the act. ⛔ *`npm run ghost` goes red naming the job and saying
it can never close.*

**Visual.** ⛔ **THE REFUSAL NAMES WHAT THE OTHER SIDE CANNOT DO, AND NEVER CALLS THE ACCOUNT FAKE.**
*"Nobody can answer for that account, so taking it would be a commitment with one side missing — it
could never be ticked, paid or closed."* ⚑ **The member reading it did nothing wrong and the account is
not an accusation**; what is true is that nobody can act for it, and that is the whole sentence. *It
ends by pointing at what IS open to them, because `escalation.ts` has returned `{ rule, why, clears }`
since round 15 and a refusal without a `clears` is a wall.*

**Bound to:** *there being something else to point at.* ⛔ *The day the Market holds nothing a member can
take, that sentence becomes a lie — and what the Market shows is `N2`'s subject, not this row's.*
**To reverse:** return zero rows and let the generic refusal answer. ⛔ *Then the one refusal a member
could never guess reads as "somebody already holds it".*

---

## ROUND 37 · N2 · THE RECORD SAYS WHAT IT IS MADE OF

**Visual.** ⛔ **THE DISCLOSURE REPLACES THE CLAIM RATHER THAN SITTING BESIDE IT.** *`"read from the
record, live"` was the only thing in this product that said anything about liveness, on the seven
surfaces passing `shape="doctrine"` — and it asserted the opposite of the truth.* **So the honest
sentence goes in that slot, in that type, at that size: no new block, no new row, three more words.**
⛒ *The row's trap is that a badge on every card is a badge nobody reads, and `npm run seeded` fails a
surface carrying the disclosure twice — decoration that claims to be a disclosure is worse than none.*

**Bound to:** *the Doorway's doctrine band being where a liveness claim is made.* ⛔ **If another
surface starts making one, this disclosure does not cover it** — which is why the gate hunts the old
string by name across every route rather than counting the new one.
**To reverse:** put the old string back. ⛔ *Driven: six surfaces go red by name.*

**Functional.** ⛔ **ONE WORDING, TWO LENGTHS, ON ADJACENT LINES.** *`SEEDED_LONG` has rendered on a
member's record since round 28; `SEEDED_SHORT` is the same fact where only a line fits.* ⚑ **They sit
together in `trust.ts` so a rewording cannot move one and leave the other** — `FB6`'s rule is pick one,
delete two, and the row says explicitly not to write a fourth wording of something the product already
says once.

**Bound to:** *both being about the same subject — what the record is made of.*
**To reverse:** inline the string at the one call site. ⛔ *Then the product has two sentences about
one fact and no way to notice when they disagree.*

⛑ **AND ONE SURFACE WAS CONSIDERED AND RULED OUT, WHICH THE ROW MAKES PART OF THE WORK:**
*`WireClock` renders `Live` / `Quiet` — and that asserts RECENCY, computed from the newest post's own
timestamp, not authenticity.* **A different claim with a different answer**, and its own header has
said so since it was written: *"a live clock in a fixed-time fixture."*

---

## ROUND 37 · N3 · COUNTED WHERE THEY ACTUALLY DID SOMETHING

**Functional.** ⛔ **THE PUSH IS INTO `ACTIVE` AND NEVER INTO `MEMBERS`, AND THAT DISTINCTION IS THE
WHOLE FIX.** *The last attempt pushed into `MEMBERS` and broke `/record/bea/followers` — declared 53,
rendered 57 — because `social.ts` DERIVES the follower graph over `MEMBERS`, so five people who
answered a door became followers of somebody they had never heard of.* ⚑ **`ACTIVE` is
`MEMBERS.filter(...)`, a separate array that ten call sites count and `social.ts` does not read: a
census can see a real member without a single edge being invented.**

**Bound to:** *`social.ts` building from `MEMBERS`.* ⛔ **The day it builds from `ACTIVE`, this
reintroduces the exact bug it was written to avoid** — and `npm run job` on `/record/<handle>/followers`
is what would say so.
**To reverse:** delete the push. ⛔ *Driven: `npm run counted` goes red saying the census did not move.*

**Visual.** ⛔ **THE CONSENT IS A FOURTH ANSWER IN THE EDITOR THAT ALREADY HOLDS THREE, NOT A NEW
PANEL.** *`shownInNetwork` was hardcoded `false` in `toConsent` and written nowhere in the product,
while three files read it to decide whether a member is drawn and `asked.ts` already listed it as a
question nobody had been asked.* ⚑ **And the control names its consequence — "Only where you have done
something — posted work, taken it, or joined a room"** — because `ROUND-15`'s half of the Netflix rule
is that the consequence is the label, and a consent control without one is a switch rather than a
decision.

**Bound to:** *silence still meaning refusal.* ⛔ **The default is untouched: absent is no.** *What
changed is that a member can break the silence; the row's own trap is that a member who consented to
nothing appearing nowhere is correct.*
**To reverse:** hardcode the field again. ⛔ *Driven: `npm run counted` goes red on the second member,
who said nothing and would be counted anyway.*

⛑ **AND ONE THING THE DRIVE FOUND THAT NO READING WOULD HAVE:** *the first green run reported the
census moving for the WRONG MEMBER. `agreeCut`, `postBrick`, `takeJob` and `joinSociety` refreshed the
overlays they write and not the members overlay — so a member entered `ACTIVE` on the NEXT person's
page load.* **An overlay nobody refreshes is a write nobody can see, which is round 23's step ⑤ in a
population rather than on a page.**

---

## ROUND 37 · N4 · AN ACCOUNT WITH NOTHING IN IT LOOKS DELIBERATE

**Visual.** ⛔ **A MONEY MAP OF £0 DRAWS NOTHING AT ALL, NOT FOUR EQUAL STRIPES.** *Driven: three £0
pools and a £0 settled band rendered as four coloured bands of identical width, because the
denominator is floored at 1 and each share at `0.06` — so with nothing in play every share IS the
floor.* **A member on their first day was shown a chart of their own money that was fabricated
entirely by two guards against division by zero.**
⚑ **The floors stay for every other case.** *They exist so a real £40 pool beside a real £400,000 one
is still visible — a different problem, correctly answered.*

**Bound to:** *his ruling.* **"If they sign on and they have some gaps becasue they ahve a fresh
account that is normal."** *A fresh account LOOKING fresh is not a defect; looking BROKEN is, and four
colours over £0 is not fresh.*
**To reverse:** delete the early return. ⛔ *Then the first thing a new member learns about their money
is a picture of a quantity that does not exist.*

**Functional.** ⛔ **`data-empty` ON THE `Empty` PRIMITIVE, BECAUSE PROSE IS NOT A MODEL.** *The gate
looked for an empty-state SENTENCE by pattern — and with the `Empty` deleted from `/projects` the page
still passed, because the Doorway's own fact line says "nobody adds you to a project" and `nobody` was
in the pattern.* **A gate legible only as English is not a gate**, which is `_shape.ts`'s reason for
making a refusal a KIND rather than a sentence, one layer up.
⚑ *The same reflex as `data-price` (round 30), `data-who` (29) and `data-payout`: the record can be
asked instead of the prose read.*

**Bound to:** *`Empty` being the one component this product renders when there is nothing.* ⛔ **A
second empty-state component would be invisible to the gate** — and that is the right pressure: there
should not be one.
**To reverse:** drop the attribute and test the prose. ⛔ *Driven: the gate then passes on a page whose
empty state has been deleted.*

---

## ROUND 37 · N5 · NO MONEY SURFACE SHOWS A MEMBER SOMEBODY ELSE'S MONEY

**Functional.** ⛔ **THE FALLBACK IS DELETED BY MAKING IT INEXPRESSIBLE.** *`cascadeFor(you)` returns
the member's own largest settled job or `null`, and there is nowhere in it to put "…or the biggest one
in the record".* ⚑ **The row said find the shape, not the line** — *two `??`s were the symptom, and
patching them would have left the pattern available in 960 lines of money surface for a third call
site next week.*
⛑ **AND RETURNING `null` MADE THE TYPE CHECKER NAME EVERY PLACE THAT HAD ASSUMED OTHERWISE** — five
of them, across two files, each one a place a stranger's figure could have been drawn.

**Bound to:** *`null` being the true answer rather than an error.* **A member who has settled nothing
has no cascade; that is not a failure state.**
**To reverse:** put a `??` back. ⛔ *Driven: `npm run whose` goes red naming the code and the route.*

**Visual.** ⛔ **WHERE THERE IS NO CASCADE, THE SECTION IS THE SENTENCE — NOT A HEADING WITH AN EM
DASH UNDER IT.** *The old heading answered "what happens to YOUR money" with a stranger's job code and
£1,034,760; the answer now is one `Empty` saying what will appear there and when.* ⚑ *On
`/money/cascade` the hero figure is an em dash rather than a number, because a figure slot that must
show something shows the absence rather than a value.*

**Bound to:** *`N4`'s `data-empty`, which is what `npm run whose` counts to prove the absence was
stated rather than merely left blank.*

⛑ **AND A MISTAKE WORTH RECORDING BECAUSE IT NEARLY DESTROYED A ROUND:** *this gate was first written
as `scripts/mine.mjs` — and round 26 already had one, 401 lines of it, link 39 of the walk. The
heredoc overwrote it.* **`git status` caught it inside a minute and `git checkout --` restored it; the
new gate is `whose.mjs`.** ⛔ *A new gate takes a name nothing else has, and `ls scripts/` is the check
that costs nothing.*

---

## ROUND 38 · N1 · THE WIRE'S COST STOPS GROWING WITH THE ARCHIVE

**Functional.** ⛔ **THE LENS PREDICATE EXISTS TWICE — ONCE IN SQL, ONCE IN TYPESCRIPT — AND THAT IS A
DECISION, NOT AN OVERSIGHT.** *`lensPass` in `wire.ts` serves the GENERATED RECORD, a file of a few
hundred posts that cannot grow. `READABLE` in `db/posts.ts` serves the TABLE, which is the platform.*
**The alternative was to keep one definition in TypeScript and go on loading every row to apply it,
which is the fault this row exists to end.**
⚑ **SO THE DUPLICATION IS A CHECKED EQUIVALENCE RATHER THAN TWO BELIEFS:** *`npm run lens` runs both
over the same rows and fails if they disagree by one post.* ⛑ *Injured: drop `p.parent is null` from
the SQL and it reports eight findings, naming the replies SQL would have let into the feed.*

**Bound to:** *the fixture remaining a file.* ⛔ **The day the generated record is served from the
table, one of the two definitions must go** — and his ruling already says that day comes: *"we can
always remove them there is no rush in that regard."*
**To reverse:** call `postsFromDb()` and filter in TypeScript. ⛔ *Then one `/wire` request reads every
post the platform has ever held, with two correlated sub-selects per row.*

**Visual.** ⛔ **NOTHING. THAT IS THE DECISION, AND THE ROW'S END SAYS SO: *"a member cannot tell
anything changed except that it is faster."*** *Proven rather than asserted — the same 42 posts in
byte-identical order, the same tab counts, before and after, with time-shaped text stripped because
character counts drift by the minute and once looked like a difference.*

⛑ **AND THE RENDER COMPARISON IS THE ONLY THING THAT CAUGHT THE ROUND'S WORST MISTAKE:** *the first
wiring passed `ME` to `lensScope`, and the tab counts went 13/294/294 → 65/301/301.* **Every member
would have been shown Ines's lenses** — round 26's whole subject, reintroduced, on a page whose own
comment two screens up still claims the lenses stay on `ME`.

---

## ROUND 38 · N2 · NO LIST ENDS WITHOUT A WAY PAST IT

**Functional.** ⛔ **THE STEPS ARE MULTIPLES OF A LIST'S OWN CAP, AND THE LAST RUNG IS THE TOTAL.**
*`?more=` is validated against that closed set and an unrecognised value is refused by name — the row's
trap is that a second query parameter must not weaken the first, and `/wire` has refused an unknown
`?lens=` since round 24.* ⛑ **The last rung reaching the total was a fault the drive found:** *the
rungs were 12 and 36 over a board of 60, so pressing once gave "36 of 60" and no control at all.* **A
way past that stops short is the wall again, one rung along.**

**Bound to:** *`caps.ts` classing every numeric cap.* ⛔ **`npm run caps --gate` holds the wall count at
ZERO** — a new list that ends at a number somebody typed fails the build.
**To reverse:** type a number into a `.slice`. ⛔ *The gate names the file and the cap.*

**Visual.** ⛔ **THE REFUSAL LIVES INSIDE THE CONTROL, BECAUSE FIVE TIMES IT DID NOT.** *`past()`
computes a refusal; I rendered it at the first call site, forgot it at the second, added it at the
third, forgot it at the fourth and fifth.* **A failure that repeats five times is a property of the
design, not of the author** — so the way past and the refusal that guards it are one component and
cannot be separated.
⚑ *And it draws nothing over an empty list: `/workroom` read "All 0 notes." under an `Empty` that had
already said so properly, which is round 37 `N4`'s rule inherited by a new component.*

**Bound to:** *there being one `PastEnd`.* A second would be a second grammar for one idea, which is
`FB6`'s rule.
**To reverse:** take the refusal out and pass it per site. ⛔ *Driven five times: it gets forgotten.*

⛑ **AND THE JUDGEMENT THE ROW ACTUALLY ASKED FOR IS THE RECLASSIFICATIONS, NOT THE LADDERS.** *Eight
caps I first called walls are editorial, and saying why is the work: `Holding` prints "{outside} of
{behind.length}" under its five · `Waiting` says "with N jobs behind it" above its four · `MoreWall`'s
24 is the first half of a control, not the end of a list · and `record:8:1` is a CHART — a bar chart
with twelve bars is a different chart.* **The file is what makes that difference statable, which is
what `(a)` asked for.**

---

## ROUND 38 · N3 · WHERE A PERSON WILL LOOK

**Functional.** ⛔ **THE PUBLIC HEALTH ANSWER CARRIES A COUNT OF FAULTS AND NOTHING ELSE ABOUT THEM.**
*A fault row holds a route and a member's handle; that endpoint's own header says "nothing here tells
anybody who is on the platform", and a count keeps it true while still making a failure noticeable by
something that has never signed in — which is the END's second half.*
⛒ **AND IT DOES NOT CHANGE `ok`.** *A product that served an error an hour ago is not unhealthy now,
and a health check that latches on history is one an operator learns to ignore.*

**Bound to:** *the `faults` table staying free of member content*, which `0028_faults.sql` rules: *"a
crash reporter that copies what a member typed is a second incident."*
**To reverse:** drop the field. ⛔ *Then a failure is noticed when a member reports it.*

**Visual.** ⛔ **THE LOG IS A SURFACE, NOT A FEED, AND IT REFUSES BY NAME.** *`isHouse` has gated
`/clerk` since round 15, and a second gating idea would be a second answer to one question.* ⚑ **The
refusal says what the place is and sends a member where their own report belongs** — `G11` applied
outside the geo module, which `cutter.ts` also does.
⛔ **NO MOTION, AND THE ROW SAYS SO.** *A log that animates is a log that is harder to read the second
time.* ⚑ *No new icon either: `trust` is the mark this product already uses for where things go wrong,
and a thirty-sixth glyph drawn for one page is how an icon set stops being a set.*

**Bound to:** *there being exactly one operator tier.* **`isHouse`, not a new role.**
**To reverse:** remove the gate. ⛔ *Driven: `npm run seen` reports both the opened log and the leaked
rows.*

⛑ **AND THE FINDING THAT MATTERS MOST IS NOT A DECISION AT ALL.** *The durable ledger already worked.
`instrumentation.ts` has written a row on every `onRequestError` since round 31, and the table held
four saying "column m.handle does not exist" — a fault this builder introduced and fixed hours
earlier, with route, phase and handle, outliving several restarts.* **It was written down exactly
where nobody looked, which is this row's title read as a diagnosis.**

---

## ROUND 38 · N4 · KNOWN TO BUILD, AND STILL KNOWN

**Functional.** ⛔ **STALENESS IS SAID, NEVER FAILED ON — AND THAT IS THE DECISION.** *The row's own
trap: a build writes `.next/`, another session works in this tree, and whatever is added must not make
an ordinary edit expensive.* **A stale build is the normal state of a tree somebody is working in, and
failing on it would turn every edit red until somebody spent two minutes — which is how a gate teaches
people to ignore it.**
⛒ **WHAT FAILS IS NARROWER AND IS NOT UNTIDINESS:** *a route in the source that the last build did not
see, WHILE that build is otherwise current.* **That is a route nobody has ever proved can ship.**

**Bound to:** *`npm run ships` remaining the thing that builds, outside the walk.* ⛔ **`npm run built`
runs nothing** — it reads `.next/BUILD_ID` for when, `app-path-routes-manifest.json` for which routes
and `middleware-manifest.json` for the edge, and answers instantly.
**To reverse:** make it build. ⛔ *Then every edit costs two minutes and the answer stops being one
anybody bothers to ask.*

**Visual.** ⛔ **THE THREE ANSWERS ARE THREE LINES, AND THE AGE IS THE FIRST THING.** *"the build is 11
hours old · 60 routes · edge middleware recorded" reads before any tick, because every tick below it is
a claim about THAT build and not about the code in front of you.*

⛑ **AND THE FINDING IS ABOUT `ships`, NOT ABOUT THE PRODUCT:** *driven 2026-09-25, `npm run ships`
passed green on a build **eleven hours old containing none of that day's work** — it runs `next start`
and never `next build`, which is the right division, and it said nothing at all about the age of what
it was starting.* **Three true claims read as claims about the code in front of you.** *It names its
build now, in one line, before its first tick.*

---

## ROUND 38 · N5 · A MEMBER NEVER READS THE MACHINE'S OWN WORDS

**Functional.** ⛔ **THE DETAIL IS MOVED, NEVER DELETED, AND `/faults` GREW A SECOND SECTION FOR IT.**
*The row's END is two sentences and the second one is the whole difference: "the person who can
actually fix it still gets every one of those, somewhere a member is not."* **So `src/lib/settings.ts`
is the operator's list — eight environment variables, each with what it turns on and what members see
today because it is unset — rendered on `/faults` behind the same `isHouse` the fault rows are behind.**
⛑ **IT IMPORTS EVERY NAME AND RETYPES NONE**, *which is what makes a rename a compiler error rather
than a page that has quietly gone wrong* — the four rounds of "derive it, or make it structural" in one
import list. ⚑ **And it reports `!!process.env[v]` and nothing else: this file cannot leak a value
because it never looks at one.**

**Bound to:** *the store's own two — `PANTARA_DATABASE_URL` and `PANTARA_DB_DIR` — staying OUT of it,
because `/api/health` already answers whether the store is reachable, which is a better answer than
whether a string is present.* ⛔ **Two answers to one question is how they come to disagree.**
**To reverse:** *delete `settings.ts` and the section that renders it.* ⛒ **Then the four variable
names are gone from the product entirely and nobody can find out which of eight is the one that is not
set — which is `ROUND-23`'s swallowed error wearing the other sign.**

**Visual.** ⛔ **THE ROW IS A CONSEQUENCE, NOT A CHORE.** *`set` / `not set` as a `Label`, the name in
the mono face beside it, and underneath it the sentence for whichever state it is in* — **what it turns
on when it is set, what members see today when it is not.** ⚑ *`ROUND-15`'s rule, which is the only one
that makes a settings list worth reading: the consequence is the label.* ⛒ **And the count joins the
Doorway's state row — "3 settings waiting on you" — beside the faults, because both are the same
question: what is this install's operator on the hook for.**

⛑ **AND THE REDACTION IS AT THE STORE, WHICH IS WHERE THE OPENED REFERENCE PUTS IT.** *`reached.ts`
maps the raw message to one of six member sentences before the ledger keeps it, and sends the raw
string to `console.error` on the server.* **A fix at the RENDER would have missed `/welcome`, which
mounts `FellBack` a second time without `Shell`.**

⛔ **THE ROW'S FOURTH CLAIM IS REFUTED AND THE FIX WAS KEPT ANYWAY:** *`/invites` is `isHouse`-gated at
line 41, so `PANTARA_INVITE_ONLY` never reached a member.* **The sentence still reads better without it
and the name is on `/faults` now, so nothing was lost** — *but a brief that says a variable is printed
"at people" is a claim about the product, and `ROUND-17`'s rule is to drive it before building against
it.*

⛒ **AND THE GATE FOUND ONE NOBODY HAD NAMED:** *`/analyst` printed `bricks.depends_on` in its
provenance panel, to every member, while its two siblings on the same panel were already written in
words.* **Round 24 requires the Analyst to say what its claim is made of. It never required a column
name.**

---

## ROUND 39 · N1 · THE CONTROL THAT SELLS A PLAN STOPS CONFIRMING A CHARGE NOBODY MADE

**Functional.** ⛔ **THE CONDITION IS NOT AN ENVIRONMENT VARIABLE, AND REFUSING TO MAKE IT ONE IS THE
DECISION.** *The obvious move was `PANTARA_BILLING_URL` / `PANTARA_BILLING_KEY` and a
`billingConfigured()` — `lib/db/mail.ts`'s shape, which `payout.ts` already follows and which round 38
put on `/faults`.* ⛒ **It would have been a fact invented to look like the money-out path.** *What is
actually missing is an ACT — a property of this tree, not of its environment — and the day somebody set
those two variables this control would have started lying again with nothing else built.*
**So `canMovePlan()` in `lib/pricing.ts` is honest about being unconditional**, and carries the one line
whose deletion is the whole change: *delete it when an act exists that writes the plan column behind a
payments partner, and not before.*

**Bound to:** *there being no act that moves a plan.* ⛑ **It returns `null` when a plan CAN move, exactly
as `canBePaid` does — following the product's own honest shape rather than inventing a second one, which
is `BRIEF-39`'s own trap.** **To reverse:** *build the act, delete the one marked line.* ⛔ *Reversing it
any other way — by deleting the refusal and leaving the control — restores the untruth exactly.*

**Visual.** ⛔ **THE ACTION KEEPS ITS PLACE AND CANNOT BE PRESSED, AND THE REASON SITS BESIDE IT.**
*Taken from **TikTok "Confirm order"** — `refero.design/pages/d880f1f1-9a24-4bae-89c1-9dbc82837f02`,
image opened 2026-09-25 — where the full order summary and the fine print are all present, the total
repeats on the action's own row, and `Pay now` sits greyed out in its usual place because what it needs
is not there yet.* ⛑ **And the slot above it is **ClassPass "Update your plan"** —
`refero.design/pages/0860c4d3-992b-43d2-800e-1bc039d1549f`, image opened the same day — *where the
commitment and its date sit ruled off, immediately above the control that makes it, under `Next cycle:`.*
**Ours now reads `WHEN IT WOULD START`, in that slot, and says nothing can move the account in either
direction and who it waits on.**

⚑ **IT IS THE SAME IDEA `BRIEF-39` CHOSE FOR `N2` FROM DOORDASH — keep the structure and the position,
mark it, keep the criteria readable — so one round says one thing twice rather than two things once.**
⛒ **`disabled` IS THE MECHANISM AND NOT A STYLE:** *a control that looks dead and still fires is worse
than one that looks alive, and a keyboard finds the difference first.* ⛔ **AND IT COST THE ROUND-NINE
KEYBOARD WORK A FIX:** *`confirm.current?.focus()` on a disabled element is a silent no-op — focus would
have stayed on the trigger, OUTSIDE the dialog, and the first Tab would have walked the page behind it.*
**So when the action cannot act, focus goes to the panel, which is made focusable for exactly that.**

---

## ROUND 39 · N2 · A DECLARED REGISTRATION IS KEPT, AND OPENS NOTHING UNTIL SOMEBODY ELSE CONFIRMS IT

**Functional.** ⛔ **THE RENAME IS THE FIX, AND IT IS THE ONLY PART OF THIS ROW THAT COULD NOT HAVE BEEN
FORGOTTEN LATER.** *`Member.credentials: string[]` became `Member.registrations: Registration[]`, where a
registration carries `confirmedAt`.* **A bare string cannot hold his distinction, so six call sites each
decided for themselves what it meant — the take gate read it as a licence, the public score read it as a
filled ground, the record page printed it as a fact, and two of those three were wrong.**
⛑ *`ROUND-26`'s lesson for the third time this month: what made each of them wrong was that getting it
right was OPTIONAL.* **Making it required turned one edit into twelve compiler errors across eight
files, every one a real call site that had to choose `declared` or `confirmed`.**

**Bound to:** *`lib/registrations.ts` staying the only place that answers which list is which* — `declared`
for showing, `confirmed` for opening — **and nothing else taking `.number` off a row without going through
one of them.** ⛒ **AND TO `confirmed_at` STAYING UNWRITABLE.** *The table's own check constraints carry the
other half of his ruling structurally: a confirmation needs a confirmer, and the confirmer may never be the
member.* **To reverse:** *nothing to reverse without overturning his ruling.* ⛔ *If it is ever reversed,
the thing to grep for is `NOT_CONFIRMED` — `ROUND-17`: a retraction that removes the code and leaves the
arguments is how a product ends up explaining a rule it no longer has.*

⚑ **WHO may confirm is NOT settled and this row deliberately does not settle it.** *`confirmed_by` holds
whoever did; nothing in the product writes it. The row ends at recorded, shown, opening nothing.*

**Visual.** ⛔ **THE CLAIM KEEPS ITS SLOT AND LOSES THE HUE.** *Taken from **DoorDash "Profile badges"** —
`refero.design/pages/d7c5c752-9d6b-4b2f-b811-44205818b867`, image opened 2026-09-25 — where two cards of
identical shape sit in the same list and the unearned one is rendered entirely at a reduced weight, mark,
title and every criterion, **still occupying its slot**.* ⛑ **So the number is printed in the muted ink
rather than the Legal hue, and what would confirm it is legible underneath.** *The hue is the decision: it
is this product's word for licensed work, and it is the one thing a string nobody checked must not wear.*

⛒ **AND IT IS MARKED STRUCTURALLY, NOT ONLY IN ENGLISH** — `data-registration="claimed"` / `"confirmed"`.
*`ROUND-37`: a check legible only as English is not a check, and `npm run claimed` reads the attribute.*

⛔ **DRIVING FOUND THE CONTROL WAS ON THE WRONG SURFACE, WHICH IS THIS ROW'S OWN FAULT ONE LEVEL UP.**
*It went onto `/record/[handle]`'s hero first — and that file's own header says the full record page is the
GENERATED branch: a member who walked in through the door reaches `Arrived` and never sees it.* **So the
control existed and no real account could press it — an instruction pointing at something nobody can do,
which is exactly what this row was fixing.** ⚑ *It is on both now, and the gate signs in as a real account
precisely so it cannot be built on the wrong one again.*

---

## ROUND 40 · N1 · N2 · A MEMBER'S OWN SURFACES ARE HIS

**Functional.** ⛔ **`WORKED_EXAMPLE` IS DELETED RATHER THAN DEMOTED TO A PLACEHOLDER, AND THAT IS THE
DECISION.** *The obvious softer move was to keep the sentence greyed out in the box — it would still
teach the shape of an objective, and a placeholder is visibly not content.* ⛒ **It is still somebody
else's trade sitting in his box**, and his ruling was taken on the cause three separate times. *Round
24's comment kept the constant as "the sentence the Workshop opens on when nobody has typed one",
written when a blank surface was the fault; his ruling is that a borrowed one is worse.*

**Bound to:** *`typed` — the address carrying `?ask=` or `?cut=` — remaining the whole test of whether
a member has asked for anything.* ⛑ **The cutter is not run on an empty sentence either**, so a fresh
account spends no credit on a question it did not ask. **To reverse:** *put a string back in
`typedObjective` and the Studio opens on it again for everybody at once* — ⛔ *which is exactly how this
happened, so the constant is gone rather than emptied.*

⚑ **AND `frozenSum` NOW FILTERS TO THE MEMBER'S OWN ROWS.** *`frozen(me)` returns every
delivered-unapproved brick in the record and only MARKS which are the member's — so "£527k locked
behind a signature" was the whole fixture's money on a new account's Studio.* **`frozen()` is untouched:
a surface that genuinely wants the market's figure can still ask for it.**

**Visual.** ⛔ **THE EMPTY STATE IS A STATEMENT AND A SINGLE CONTROL, AND THE SPACE BELOW IT IS LEFT
ALONE.** *Both references were opened 2026-09-25.* **adidas** —
`refero.design/pages/fb442954-53e3-4238-9ea3-05c7548bc77a` — *sets "YOUR BAG IS EMPTY" at the largest
type on the page, one quiet line, one control, and then a wide expanse of untouched page: it does not
apologise and it does not suggest.* **FlutterFlow** —
`refero.design/pages/22c5d90d-1a1d-4a0c-8f27-590b1d4a971d` — *keeps the section's title, its two
explanatory lines and its single action in the header, and puts the statement of absence in the body.*
⛑ **Ours is FlutterFlow's shape because his ruling is "just the ask box": the box keeps its place and
its explanation, and the body says plainly there is nothing yet.**

⛒ **AND THE STATE IS MARKED STRUCTURALLY — `data-asked="nothing"`.** *`ROUND-37`: a check legible only
as English is not a check, and the acceptance's last line is that a page must not merely re-word a
heading while the borrowed content stays.* **`npm run yours` reads the attribute, not the prose.**

⛔ **THE NOTICE DID NOT SURVIVE ITS CAUSE, WHICH IS THE POINT.** *`Generated.tsx` is deleted, not
disabled* — **a component that prints "Part of this home is <name>'s record, not yours" is unmountable
now rather than one prop away** — *and `SEEDED_SHORT` no longer renders from `Doorway`, on any of the
seven route patterns it reached.* ⚑ **The constant itself stays in `trust.ts`, unrendered there, because
`N5` still has to say something true about an invented member's record and will need its own words.**

⛑ **AND THE GATE FOUND A MISS AFTER THE ROW WAS TICKED:** *the empty Inbox said plainly that a thread
appears when somebody writes or when you take a job — and offered a control for neither.* **The way in
is the one its own sentence already names.**

---

## ROUND 40 · N3 · NO SCREEN THAT ASKS FOR MONEY QUOTES A FIGURE THAT IS NOT THE MEMBER'S OWN

**Functional.** ⛔ **THE DISTRIBUTION IS REMOVED FROM `/premium` RATHER THAN SUPPRESSED, RE-LABELLED OR
RECOMPUTED FROM THE READER.** *Three softer answers existed: label it illustrative — he was offered that
and rejected it; suppress it under a settlement floor — it already was, at nine, and still drew six
medians; or compute it from the reader's own settled jobs — which is zero for everybody the drive can
create, so the panel would be a permanent blank pretending to be a measurement.*
⛑ **`/consensus` is where a rate distribution belongs and where it still lives.** *Round nine moved it
here deliberately, to make the record argue for the price instead of the page asserting it — and that is
precisely the argument his ruling refuses on the screen that asks for the money.*

**Bound to:** *`CAPS` remaining the source of the slot count.* **The number that survives — "Operator
adds 48 open-job slots" — is a plan LIMIT the platform issues to the reader**, which the round's one
distinction says is legitimately theirs. ⛒ **What went is the multiplication: the median, and the
total it produced.** *The sentence even carried its own hedge — "Slots are not income" — which is a
product knowing a figure was doing work it should not.*
**To reverse:** *put the median back and the total returns with it* — ⛔ *there is no version of that
sentence that is only half sourced from other people's rows.*

**Visual.** ⛔ **A DOOR THAT CANNOT QUOTE A FIGURE SHOWS THE SHAPE INSTEAD, AND THE COMPONENT ALREADY
HAD THE PROP.** *`HouseGate` takes `withheld={{ shape, note }}` — round 14's answer for a gate with no
worked example: bones, never strings.* **The Clerk, SEO and Flows now use it and pass no `behind` at
all**, so the figures strip does not render rather than rendering zeros. ⚑ *Round 13's own note on the
Clerk says the labels used to carry the argument before the counts did — this is that argument
returning, not a new one invented.*

⛒ **AND THE CLERK'S WORKED EXAMPLE WENT WITH ITS FIGURES.** *It drew a real `CALL_NOTES` row and a real
clause off the contract that call produced — another member's call, on the screen that asks for the
money, with a re-priced figure in it.*

⛑ **THE GATE READS THE PRICE TABLE RATHER THAN QUOTING IT.** *`npm run priced` derives `£48` and `£320`
from `pricing.ts`, so the day he changes a price the gate does not start failing on the product.*
⛔ **AND IT ASSERTS THE SOURCE STRUCTURALLY, BECAUSE A RENDER CANNOT SEE IT:** *the Clerk's three counts
were `.length` on content arrays, so a test written against "members with no sign-in row" passes them
green and leaves the exact string he killed on screen.* **Any of those routes passing `behind=` to
`HouseGate` fails the gate.** ⚑ *`/invites` keeps its two and the exemption is named rather than silent:
"1 token per cohort" is a rule stated as a figure and does not change if every invented member is
removed from the record — which is the brief's own test.*

---

## ROUND 40 · N4 · THE SENTENCES ON A MEMBER'S OWN PAGES WERE WRITTEN FOR THAT MEMBER

**Functional.** ⛔ **THE PART CARRIES BOTH FORMS AND THE SURFACE PICKS — `yourName` AND `yourWhat`
BESIDE `name` AND `what`.** *The obvious fix is a rename, and `BRIEF-40` forbids it in the row's own
words: those labels are CORRECT when he is reading a stranger.* **"Who vouched for them" is right on
somebody else's record and was being served to him about himself.**

⛑ **AND THE TWO FIELDS ARE OPTIONAL, SO A PART THAT READS IDENTICALLY EITHER WAY SAYS SO BY LEAVING
THEM OUT** rather than by repeating itself. *`(isYou && p.yourName) || p.name` is the whole mechanism —
one expression, in the component that already knew who was reading.*

**Bound to:** *`TrustScore` receiving `isYou`, which it has taken since round 28.* **To reverse:**
*delete the two optional fields and the card falls back to the stranger's copy everywhere* — ⛔ *which
is the state this row found, so it fails loudly rather than quietly.*

**Visual.** ⛔ **THE CLAIM IS UNCHANGED AND ONLY ITS ADDRESS MOVES.** *"Nobody rates you" and "Nobody
rates {name}" are the same sentence about the same absent mechanism; nothing about the figure, its
grounds or its arithmetic differs between the two readings.* ⚑ *That is deliberate: a record that argued
differently to its owner than to a stranger would be a second, softer set of facts, which is the fault
this whole round is about wearing better manners.*

⛒ **THE GATE DRIVES BOTH DIRECTIONS AND FAILS EITHER WAY ROUND, WHICH IS THE POINT.** *A rename empties
the first list AND the second — so a gate asserting only the absence of the third person would print a
perfect score on a product that had just started telling strangers "Who vouched for you".* **`ROUND-32`:
assert what is there, never that something is not.**

⛔ **AND `npm run addressed` FOUND ITS OWN SUBJECT WRONG ON ITS FIRST RUN:** *it derived "a stranger's
record" from `/network`'s links, and `/network` links to the READER'S OWN record among the rest — so it
reported six findings about a page that was correct.* **`ROUND-19` §③, the instrument describing
itself.** *It excludes his own handle now.*

---

## ROUND 40 · N5 · A RECORD ABOUT AN INVENTED MEMBER SAYS SO

**Functional.** ⛔ **THE BOUNDARY IS READ FROM THE TABLE, NOT INFERRED FROM WHERE A ROW CAME FROM.**
*`JOINED` already existed and answers a nearby question — "did this member walk in" — which the loader
fills by noticing a row the fixture does not have.* ⛑ **`REAL` answers the question round 25 actually
settled: is there a sign-in credential row**, and `0015_credentials.sql`'s own ruling is that the absence
of that row IS the boundary between real and invented. *Nobody can sign in as an invented member because
there is nothing to sign in with.*

⚑ **IT COSTS NO ROUND TRIP** — *one extra column, `(c.member_id is not null)`, on the join the loader
already runs* — **and it is correct on a cold process the moment `hydrate()` has been awaited**, which is
what `BRIEF-40`'s trap asks for: the in-memory sets three read surfaces use could not answer it.
⛒ *It is REBUILT on every hydrate rather than added to, so a credential deleted between hydrates stops
counting.*

**Bound to:** *`credentials` remaining the sign-in table and nothing else.* ⛔ **The word names three
unrelated things in this tree** — round 39's own trap — *and this reads the first of them.*
**To reverse:** *delete `REAL` and the statement disappears from every invented record at once.*

**Visual.** ⛔ **IT SITS ABOVE THE BIO, NOT IN A FOOTER, BECAUSE THE BIO IS THE FIRST THING A READER
BELIEVES.** *A disclosure below several thousand characters of a person's apparent history is a
disclosure that arrives after the reader has formed the belief it exists to prevent.* ⛑ **A quiet sunk
panel rather than a warning colour:** *this is not an error and the account is not suspect — the platform
wrote it, deliberately, and it stays while the thing is built.*

⛒ **AND IT USES HIS WORDS RATHER THAN THE CONSTANT `N2` REMOVED.** *"Seeded", "example data", "while the
platform is being built" are his own, from the ruling and from what he said about the invented members
staying.* **`SEEDED_SHORT` is not reused: he called that wording jargon and the brief says it cannot be
this row's answer either.** ⚑ *`data-seeded` makes it structural — `ROUND-37`: a check legible only as
English is not a check.*

⛔ **AND THE GATE FOUND ITS OWN POPULATION EMPTY ON ITS FIRST RUN:** *it derived the records to read from
`/network`, which `ROUND-14` draws from CONFIRMED WORK ONLY — so a freshly joined member reaches zero
records through it and the gate exited 2 on a correct product.* **The Race lists members whatever the
reader has done.**
