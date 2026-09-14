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
