import Link from "next/link";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { hydrateJobs } from "@/lib/db/jobs";
import { pageMeta } from "@/lib/surfaces";
import { PLAIN } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Shelf } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Tape, type TapeRow } from "@/components/Tape";
import type { IconName } from "@/components/icons";
import { LENSES, lensCount } from "@/lib/market";
import { FieldBar } from "@/components/FieldBar";
import { readMarketState, marketQuery } from "@/lib/marketfilter";
import { FilterBar, type Group } from "@/components/FilterBar";
import { WaitingHere } from "@/components/Waiting";
import { BrickWall } from "@/components/BrickWall";
import { canTakeWork } from "@/lib/escalation";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal } from "@/components/prim";
import { BrickCard, Consideration } from "@/components/brick";
import { SpringNum, Area, Stagger, StaggerItem } from "@/components/draw";
import { BRICKS, SOCIETIES, MEMBERSHIPS } from "@/lib/seed";
import { DOMAINS, DOMAIN_BY_ID, NOW, DAY } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, SURFACE_HUE } from "@/lib/palette";
import { demandSignal, priceReference, settledSeries } from "@/lib/consensus";
import { listedIn, fieldsFor } from "@/lib/places";
import { matchesFor } from "@/lib/match";
import { totalGbp, gbp, money } from "@/lib/fmt";
import { BRICK_STATES, ASSET_LABEL } from "@/lib/types";
import type { Brick } from "@/lib/types";
import { BLOCKS } from "@/lib/seed";
import { blockRoll, paySplit, readiness, type BlockRoll } from "@/lib/blocks";
import type { AssetKind, BrickState, DomainId } from "@/lib/types";
import { MoreWall } from "@/components/MoreWall";
import { canView } from "@/lib/viewbar";
import { MarketSwipe } from "@/components/MarketSwipe";
import { past, STEPS } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

export const metadata = pageMeta("market");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Market({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 23 · G5 · the jobs a member posted are in the counts too. */
  await hydrateJobs();
  /* ⛔ ROUND 26 · K1 · WHOSE MARKET THIS IS. *The bar a member clears, the jobs
     they match, the rooms they are in and the work withheld from them were all
     the protagonist's — so two members signing in as themselves were offered
     one person's work and told one person's refusals.* ⚑ `ME` is the fallback
     and not the answer: with no session the middleware has turned the request
     round already. */
  await hydrate();
  const you = await youAre();
  const sp = await searchParams;
  /* ⛔ ROUND THREE · THE THIRD INSTANCE, AND RULE 19 FOUND THIS ONE ITSELF.
     `?d=` was cast to a DomainId and then indexed into `DOMAIN_BY_ID`, so
     `/market?d=zzz` returned 500 on `.name` of undefined. Nobody reported it —
     the rule written for the Race and My Work caught it on its first run, which
     is the argument for a rule over a sweep. An unknown field is no filter. */
  const askedDomain = one(sp, "d");
  const fDomain = (askedDomain && DOMAIN_BY_ID[askedDomain as DomainId] ? askedDomain : undefined) as DomainId | undefined;
  const fState = (one(sp, "s") ?? "open") as BrickState | "all";
  const fAsset = one(sp, "a") as AssetKind | undefined;
  const fRoom = one(sp, "room");
  const sort = one(sp, "sort") ?? "opens";
  /* §AD6 · the shape of the work, which is a different question from its field
     or its state: does this job stand alone, does it sit inside a project, can
     it be started today, and does any of the money land before the work. */
  const fShape = one(sp, "k") as "block" | "solo" | "ready" | "upfront" | undefined;
  const lens = one(sp, "for");
  const autonomy = (one(sp, "auto") ?? "assisted") as "manual" | "assisted" | "automatic";

  const WEEK = 7 * 864e5;
  const block = canTakeWork(you);
  const matches = matchesFor(you, autonomy, 8);
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === you).map((m) => m.society);
  const visible = BRICKS.filter((b) =>
    b.visibility === "public" || (b.society && myRooms.includes(b.society)) || b.issuer === you || b.holder === you);
  const withheld = BRICKS.length - visible.length;
  const barred = visible.filter((b) => b.viewBar && !canView(b, you).ok).length;

  /* §6 · whether anything has actually been narrowed — the only condition
     under which the door's two figures can differ, and the condition under
     which §19's de-duplication is the wrong trade */
  const filtering = !!(fDomain || fAsset || fRoom || fShape || fState !== "open");
  /* the same six parameters the lens pages now read, so a link out of here can
     carry them — see `lib/marketfilter.ts` */
  const mkState = readMarketState(sp);

  /* ⛔ ROUND 17 · §Q8 · A FIELD LISTS THE JOBS INSIDE IT AND THE ONES ITS
     VENTURES REACH INTO. `lib/places.ts` holds the whole argument: a tier buys
     PLACES, never POSITION, because this wall's default sort is "most looked
     at" — a count of real rows — and a paid boost there would make a true
     figure lie. So a job appears in MORE LISTS and nobody's list is reordered.
     ⚑ `listedIn` returns true for the job's own field always, so a standard
     member loses nothing: what a tier lifts is the cap on the extra fields the
     job's venture already earned. */
  let rows = visible.filter((b) =>
    (!fDomain || listedIn(b, fDomain)) &&
    (fState === "all" || b.state === fState) &&
    (!fAsset || b.consideration.some((p) => p.kind === fAsset)) &&
    (!fRoom || b.society === fRoom));
  if (lens === "you") { const codes = new Set(matches.map((m) => m.brick.code)); rows = rows.filter((b) => codes.has(b.code)); }
  if (lens === "soon") rows = rows.filter((b) => b.state === "open" && b.deadline - NOW < WEEK && b.deadline > NOW);
  if (lens === "barter") rows = rows.filter((b) => b.consideration.some((c) => c.kind !== "cash"));
  if (fShape === "block") rows = rows.filter((b) => !!b.block);
  /* §Q8 · how many of the rows on screen are here through a venture rather
     than because this is their own field */
  const throughVenture = fDomain ? rows.filter((b) => b.domain !== fDomain).length : 0;
  if (fShape === "solo") rows = rows.filter((b) => !b.block);
  if (fShape === "ready") rows = rows.filter((b) => readiness(b).state !== "waiting");
  if (fShape === "upfront") rows = rows.filter((b) => paySplit(b.consideration).upfront > 0);
  /* ⛔ ROUND THREE §19 · EIGHT JOBS APPEARED TWICE ON ONE SCREEN.
     Measured at rest: 117 anchors, 105 unique hrefs, and eight /brick/FE-****
     appearing exactly twice — once in the "Matched to you" shelf and once in
     the wall below it, because both draw from the same open rows and nothing
     excluded the shelf's codes. A member scrolls past the same job twice and
     cannot tell it is the same job, which makes the wall's count wrong and the
     shelf's recommendation worthless: it is recommending something already in
     front of you.

     The shelf keeps them, because being matched to you is the stronger claim
     and it is the one that says WHY. The wall drops them and says how many it
     dropped, because a count that quietly excludes rows is the fault this one
     was. ⛔ Not when a lens or a filter has narrowed the view — there the wall
     IS the answer to the question you asked, and the shelf is the aside. */
  const shelfCodes = new Set(matches.map((m) => m.brick.code));
  const alsoAbove = !filtering && lens === undefined
    ? rows.filter((b) => shelfCodes.has(b.code)).length
    : 0;
  if (alsoAbove > 0) rows = rows.filter((b) => !shelfCodes.has(b.code));

  rows = rows.sort((a, z) =>
    sort === "price" ? totalGbp(z.consideration) - totalGbp(a.consideration)
    : sort === "due" ? a.deadline - z.deadline
    : sort === "recent" ? z.postedAt - a.postedAt
    : z.opens - a.opens);

  /* ─── ROUND ELEVEN · FB1 · SAME-BLOCK BRICKS ARE TETHERED ──────────────────

     ⛔ MEASURED ON THE RENDERED WALL: **61 cards, 21 of them in a block,
     across 15 blocks, and NOT ONE same-block pair adjacent.** His words are
     that a brick inside a block must be visibly different from a solo brick;
     a device on each card says that one at a time, and a reader still cannot
     see that two of these cards are the same piece of work.

     ⚑ THE SORT IS NOT REPLACED, IT IS MADE STABLE AROUND ITS OWN RESULT. Each
     block's members are gathered at the position its FIRST member already
     earned under whatever sort is chosen — so "most looked at" still puts the
     most-looked-at job first, and the rest of its block follows it instead of
     scattering. A grouping that overrode the sort would be answering a
     question the reader did not ask. */
  rows = (() => {
    const seen = new Map<string, Brick[]>();
    const order: (Brick | string)[] = [];
    for (const b of rows) {
      if (!b.block) { order.push(b); continue; }
      const run = seen.get(b.block);
      if (run) { run.push(b); continue; }
      seen.set(b.block, [b]);
      order.push(b.block);
    }
    return order.flatMap((x) => (typeof x === "string" ? seen.get(x)! : [x]));
  })();

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const cur = { d: fDomain, s: fState, a: fAsset, room: fRoom, k: fShape, sort, auto: autonomy, ...patch };
    for (const [k, v] of Object.entries(cur))
      if (v && !(k === "s" && v === "open") && !(k === "sort" && v === "opens") && !(k === "auto" && v === "assisted")) p.set(k, v);
    const s = p.toString();
    return s ? `/market?${s}` : "/market";
  };

  const hue = fDomain ? DOMAIN_HUE[fDomain] : SURFACE_HUE.market;
  const sig = fDomain ? demandSignal(fDomain) : null;
  const price = priceReference().find((p) => p.domain === fDomain);
  const series = settledSeries(fDomain ?? null, 20);
  /* S3 · everything on the door is counted INSIDE the field you are standing
     in. `openAll` was the whole market whatever you had picked, and every
     figure downstream inherited that lie. */
  const inField = <T extends { domain: DomainId }>(xs: T[]) => (fDomain ? xs.filter((x) => x.domain === fDomain) : xs);
  const openAll = inField(visible.filter((b) => b.state === "open"));
  /* ⛔ ROUND ELEVEN · B2 · THE CHART KEEPS THE WHOLE MARKET.
     `openAll` is correct for every FIGURE on this door — S3 fixed that, and a
     count inside a field must be counted inside the field. It is wrong for the
     one CHART, and the difference is what a chart is for.

     Measured: `/market` drew ten segments, `?d=PR` drew **one solid rectangle
     carrying zero information** — 30 child nodes down to 3. **His words were
     "the charts don't work after you put in a filter", and this is what he was
     looking at.**

     ⚑ A filter narrows the LIST. It does not narrow the DENOMINATOR — the
     question the bar answers is "where does this field sit in the market", and
     that question only has an answer while the other eleven fields are still
     drawn. The bar already took an `active` prop and had nothing to be active
     against. */
  const openEverywhere = visible.filter((b) => b.state === "open");

  /* Every row on the tape is a real settlement, newest first, and opens onto the
     job it settled. `tapeLive` is the same record in a different order, so the
     arrivals at the head are never the row that just scrolled past. */
  /* S3, again: the tape was the whole market whatever field you had picked, so
     /market?d=SC showed a Security & Audit heading over ten rows containing no
     Security & Audit at all. The comment above openAll named this exact fault
     and the tape five lines below it was still doing it. */
  const settledRows = inField(visible.filter((b) => b.state === "settled"))
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0));
  const row = (b: typeof settledRows[number]): TapeRow => {
    const total = totalGbp(b.consideration);
    const ref = priceReference().find((p) => p.domain === b.domain);
    const m = money(total);
    return {
      code: b.code, domain: b.domain, label: b.title, price: `£${m.figure}${m.unit}`,
      delta: ref && !ref.thin && ref.median ? (total - ref.median) / ref.median : null,
      who: b.holder ?? b.issuer, hue: DOMAIN_HUE[b.domain].solid,
    };
  };
  const tape = settledRows.slice(0, 22).map(row);
  const tapeLive = settledRows.slice(22, 60).map(row);
  /* ⛔ ROUND THREE §20 · `closingSoon` and `nonCash` were computed on every
     request and rendered nowhere, and the note called them the two most
     decision-shaped facts on the page. They are — and they are ALREADY on it,
     as the Closing-soon and Paid-without-cash lens tiles, which is where they
     belong: a figure that is a door into a view belongs on the door. Printing
     them a second time in the header is §6, the fault this same pass just
     closed. Gone, not moved. */

  /* The bar renders on the client and builds no URLs of its own — the server
     hands it one href per option, which keeps every filter a real link. */
  const SORTS = [
    { id: "opens", label: "Most looked at" }, { id: "price", label: "Highest paid" },
    { id: "due", label: "Soonest" }, { id: "recent", label: "Newest" },
  ];
  const fbGroups: Group[] = [
    {
      key: "d", label: "Field", all: "All fields",
      opts: [{ id: "__clear", label: "All fields" }, ...DOMAINS.map((d) => ({
        id: d.id, label: d.name, hue: DOMAIN_HUE[d.id].solid,
        count: visible.filter((b) => b.domain === d.id && (fState === "all" || b.state === fState)).length,
      }))],
    },
    {
      key: "s", label: "State", all: "Any state", none: "open",
      opts: [{ id: "all", label: "Any state" }, ...BRICK_STATES.filter((st) =>
        visible.some((b) => b.state === st && (!fDomain || b.domain === fDomain))).map((st) => ({
        id: st, label: STATE_HUE[st].label, hue: STATE_HUE[st].solid,
        count: visible.filter((b) => b.state === st && (!fDomain || b.domain === fDomain)).length,
      }))],
    },
    {
      key: "a", label: "Paid in", all: "Anything",
      opts: [{ id: "__clear", label: "Anything" }, ...(Object.keys(ASSET_LABEL) as AssetKind[])
        .filter((k) => visible.some((b) => b.consideration.some((p) => p.kind === k)))
        .map((k) => ({ id: k, label: ASSET_LABEL[k], count: visible.filter((b) => b.consideration.some((p) => p.kind === k) && (!fDomain || b.domain === fDomain)).length }))],
    },
    {
      key: "k", label: "Shape", all: "Every shape",
      opts: [
        { id: "__clear", label: "Every shape" },
        { id: "block", label: "Inside a project", count: visible.filter((b) => !!b.block && (fState === "all" || b.state === fState) && (!fDomain || b.domain === fDomain)).length },
        { id: "solo", label: "Stands alone", count: visible.filter((b) => !b.block && (fState === "all" || b.state === fState) && (!fDomain || b.domain === fDomain)).length },
        { id: "ready", label: "Nothing in the way", count: visible.filter((b) => readiness(b).state !== "waiting" && (fState === "all" || b.state === fState) && (!fDomain || b.domain === fDomain)).length },
        { id: "upfront", label: "Pays something up front", count: visible.filter((b) => paySplit(b.consideration).upfront > 0 && (fState === "all" || b.state === fState) && (!fDomain || b.domain === fDomain)).length },
      ],
    },
    ...(myRooms.length ? [{
      key: "room", label: "Your rooms", all: "Whole market",
      opts: [{ id: "__clear", label: "Whole market" }, ...myRooms.map((id) => ({
        id, label: SOCIETIES.find((x) => x.id === id)!.name,
        count: visible.filter((b) => b.society === id).length,
      }))],
    } as Group] : []),
  ];
  const fbHref: Record<string, Record<string, string>> = {
    d: Object.fromEntries(fbGroups[0].opts.map((o) => [o.id, qs({ d: o.id === "__clear" ? undefined : o.id })])),
    s: Object.fromEntries(fbGroups[1].opts.map((o) => [o.id, qs({ s: o.id })])),
    a: Object.fromEntries(fbGroups[2].opts.map((o) => [o.id, qs({ a: o.id === "__clear" ? undefined : o.id })])),
    k: Object.fromEntries(fbGroups[3].opts.map((o) => [o.id, qs({ k: o.id === "__clear" ? undefined : o.id })])),
    room: Object.fromEntries((fbGroups[4]?.opts ?? []).map((o) => [o.id, qs({ room: o.id === "__clear" ? undefined : o.id })])),
    sort: Object.fromEntries(SORTS.map((o) => [o.id, qs({ sort: o.id })])),
  };
  fbHref.d.__clear = qs({ d: undefined });
  fbHref.a.__clear = qs({ a: undefined });
  fbHref.k.__clear = qs({ k: undefined });
  fbHref.room.__clear = qs({ room: undefined });
  fbHref.s.open = qs({ s: "open" });

  /* Blocks whose work is in this view. A project is shown when the wall is
     showing any of its bricks, so the relationship is never asserted off-screen. */
  /* ⛔ ROUND 38 · N2 · THE MARKET'S OWN WALL, AND THE SENTENCE UNDER IT.
     *Driven: the list ended at 60 and the line beneath typed "Showing 60 of
     {rows.length}" — the same figure in two homes, so changing one silently
     made the other a lie. **And it went on to say "nothing is being withheld by
     this page" under exactly that.*** ⛑ `MoreWall` already opens 24 → 60 on a
     press; what neither it nor the sentence had was anything past 60. */
  const open = past(sp.more, 60, rows.length);
  const shownBlockIds = [...new Set(rows.slice(0, open.cap).map((b) => b.block).filter(Boolean) as string[])];
  /* ⛔ ROUND THREE §4 · THE SORT MOVED NOTHING YOU COULD SEE. `wallBlocks` was
     sorted by `z.gbp - a.gbp` WHATEVER `sort` was, and `BrickWall` draws the
     blocks first, each spanning 3 × 2 cells. So the three largest objects on the
     wall — six cells of a 61-cell grid, the entire top-left of the screen — were
     frozen through all four sorts. Measured, the first six hrefs:

       opens   BL-0286 BL-0143 BL-0104 FE-0129 FE-0122 IN-0115
       price   BL-0286 BL-0143 BL-0104 CP-0185 CP-0213 CP-0157
       due     BL-0286 BL-0143 BL-0104 FE-0213 RS-0136 CP-0150
       recent  BL-0286 BL-0143 BL-0104 FE-0213 IN-0157 PR-0255

     The URL was right and the pill relabelled correctly; only the part you look
     at refused to move. A project is a bundle of jobs, so it sorts on the same
     question the jobs do — its own total for price, its soonest deadline for
     due, its newest posting for recent, and the opens its bricks actually
     carry. */
  const blockKey = (r: BlockRoll) =>
    sort === "price" ? -r.gbp
    : sort === "due" ? Math.min(...r.bricks.map((b) => b.deadline))
    : sort === "recent" ? -Math.max(...r.bricks.map((b) => b.postedAt))
    : -r.bricks.reduce((t, b) => t + b.opens, 0);
  const wallBlocks = (fShape === "solo" ? [] : shownBlockIds)
    .map((id) => blockRoll(id)!).filter(Boolean)
    .sort((a, z) => blockKey(a) - blockKey(z))
    .slice(0, fShape === "block" ? 8 : 3);


  return (
    <Shell title="The Market" sub={fDomain ? DOMAIN_BY_ID[fDomain].name : undefined} hue={hue} wide>
      <div style={{ display: "grid", gap: 32, paddingTop: 6 }}>

        {/* ── The doorway: the Market asks what you came for ──────────────── */}
        <Doorway
          eyebrow="The Market"
          icon="market"
          hue={hue}
          job={fDomain ? DOMAIN_BY_ID[fDomain].name : "What are you looking for?"}
          /* ⛔ ROUND ELEVEN · FB3 · THE TAB SAYS WHAT IT IS FOR. Driven across
              eighteen tabs: six put no sentence about their own purpose on the
              first screen, and the first thing this one said was **a refusal
              about overdue work**. A field's gloss is right when you are
              standing in a field; with no field chosen there was nothing.
              ⚑ The line is `surfaces.ts`'s `plain` — the same sentence the
              browser tab and the switcher carry — because `FB6` found this
              copy already exists three times and disagrees, and a fourth
              would have been the fault rather than the fix. */
          fact={fDomain ? DOMAIN_BY_ID[fDomain].gloss : PLAIN("market")}
          state={[
            /* ⛔ ROUND THREE §6 · TWO THIRDS OF THE FIRST THING A STRANGER
               READS WAS ONE FACT PRINTED TWICE. With no filters the door said
               "70 matching now · 70 open across the market" — `rows` defaults
               to `state === "open"`, so it IS `openAll`, and the two figures
               can only differ in a state a new visitor is never in. One figure
               where there is one fact: the count, and what it is a count OF,
               which changes the moment a filter is on. */
            /* ⛔ ROUND 10 · §AL2 · AND THE BAR CHANGES WHAT THIS FIGURE IS.
               ROUND THREE's rule above is "one figure where there is one fact"
               — and §AL introduced a second fact, because the number of jobs
               that are open and the number you may READ are no longer the same
               number. The figure is the one you can act on; the label carries
               the total, so neither is hidden and there is still only one
               figure. */
            { figure: String(rows.length - barred),
              label: filtering ? `of ${openAll.length} open, matching what you set`
                : barred > 0 ? `you can read, of ${rows.length} open` : "open right now" },
            { figure: (() => { const m = money(openAll.reduce((t, b) => t + totalGbp(b.consideration), 0)); return `£${m.figure}${m.unit}`; })(), label: "committed and unclaimed" },
          ]}
          actions={<>
            <Btn href="/analyst" tone="brand">Describe what you need</Btn>
            {fDomain && <Btn href="/market" tone="ghost">All fields</Btn>}
          </>}
          ways={/* §20 · this was `l.id !== "open" || true` — a predicate that is
               always true, wrapped around a filter, in front of a slice. */
            LENSES.slice(0, 5).map((l) => ({
            /* ⛔ ROUND ELEVEN · N1 · THE LENS LINKS CARRY THE FILTERS. The
                recorded complaint is exact: *"a member who sets a field and a
                state and then opens Closing soon loses both."* They were bare
                `/market/<lens>` hrefs, so every filter was dropped at the
                door. The lens applies the same six parameters now, so the
                state can survive the move — and these are the links that
                carry it. */
            href: `/market/${l.id}${marketQuery(mkState)}`, name: l.name, icon: l.icon as IconName,
            /* ⛔ ROUND 10 · "listings" WAS THE LABEL ON FOUR OF THE FIVE, which is this
                round's own rule in words: a caption repeated on every member of
                a set captions nothing. Each lens's NAME already says what it
                counts — Matched to you, Open now, Nobody has looked, Closing
                soon — so the two that say something the name cannot keep their
                label and the rest carry the figure alone. */
            figure: String(lensCount(l.id, you, fDomain)), label: l.id === "cut" ? "cut after nobody took them" : l.id === "fields" ? "fields open" : undefined,
            accent: l.accent,
          }))}
          aside={<div style={{ display: "grid", gap: 20, width: "100%" }}>
            {/* ⛔ ROUND 9V · V-F3 · THE MARKET'S SIGNATURE. The door's two
                figures — 62 open, £6.71m committed — had no shape, and a
                market's first question is not how much is on the table but
                WHERE. Twelve segments, one per field, sized by what is open in
                each, in that field's own colour, every one a door into it. */}
            <FieldBar
              fields={DOMAINS.map((d) => {
                const rows = openEverywhere.filter((b) => b.domain === d.id);
                const h = DOMAIN_HUE[d.id];
                return { id: d.id, name: d.name, n: rows.length,
                  gbp: rows.reduce((t, b) => t + totalGbp(b.consideration), 0),
                  hue: h.solid, deep: h.deep };
              }).filter((f) => f.n > 0)}
              active={fDomain}
              total={openEverywhere.reduce((t, b) => t + totalGbp(b.consideration), 0)}
              hrefs={Object.fromEntries(DOMAINS.map((d) => [d.id, qs({ d: fDomain === d.id ? undefined : d.id })]))}
            />
            {/* ⛔ ROUND 14 · S3 · THE DOOR'S SECOND ROW OF LENSES IS GONE,
                AND THREE OF THE FOUR WERE THE FILTER BAR AGAIN. "Paid without
                cash", "In your rooms" and "By field" are `Paid in`, `Your
                rooms` and `Field` — three controls the `FilterBar` offers four
                hundred pixels lower, on the row built for exactly this. A door
                that offers a filter the page also offers is not a shortcut, it
                is a second place to look. The five lens tiles above stay: those
                are READINGS of the market, not filters on it, and `/market/cut`
                is a question the filter bar cannot ask. The four are reachable
                from the lens page and from the bar. */}
          </div>}
        />

        {/* O1 · the overdue block is stated on the Market, not discovered one
            job later. A rule you only meet at the moment it stops you is a rule
            the product kept to itself. */}
        {block.blocked && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "13px 17px", borderRadius: "var(--r-card)",
            background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)",
          }}>
            <span style={{ display: "grid", gap: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                You cannot take on more work yet
              </span>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                {block.overdue.length} {block.overdue.length === 1 ? "job you hold is" : "jobs you hold are"} past{" "}
                {block.overdue.length === 1 ? "its" : "their"} date, the oldest by {block.worstDays} days. Browsing is fine; taking is not.
              </span>            </span>
            {/* ⛔ §3 · THE RULE IS CLEARED ON THE SURFACE THAT ENFORCES IT.
                "Clear them" sent you to /work to find three jobs among
                twenty-seven. The three are named here, with their codes and how
                far over they are, each a door into the job that is blocking
                every listing on the page behind this banner. A refusal that
                names its clause and then makes you go and look for it has only
                done half of its job. */}
            <span style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {block.overdue.slice(0, 3).map((o) => (
                <Link key={o.code} href={`/brick/${o.code}`} className="mk-late">
                  <b className="fig">{o.code}</b>
                  <i className="fig">{Math.floor((NOW - o.deadline) / DAY)}d over</i>
                </Link>
              ))}
              <Btn href="/work" size="sm">All {block.overdue.length} in My Work</Btn>
            </span>
          </div>
        )}

        {/* ── The tape: what just settled, moving. ───────────────────────── */}
        <Tape
          rows={tape}
          live={tapeLive}
        />

        {/* ── S1 · ONE ROW. Care.com's filter bar, and the rest behind it. ─ */}
        <div style={{ position: "sticky", top: "var(--topbar)", zIndex: 25, background: "var(--color-paper)", padding: "8px 0 10px" }}>
          <FilterBar
            groups={fbGroups}
            active={{ d: fDomain, s: fState === "open" ? undefined : fState, a: fAsset, room: fRoom }}
            hrefFor={fbHref}
            sort={sort}
            sortOpts={SORTS}
            total={rows.length}
          />
        </div>

        {/* ── What you are told before you post ──────────────────────────── */}
        {fDomain && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            {sig!.thin ? (
              <Panel><Refusal label="Too thin to read">
                {sig!.n} {sig!.n === 1 ? "brick" : "bricks"} in this field. Under three, a ratio is noise, so no figure is printed.
              </Refusal></Panel>
            ) : (
              <>
                <Panel hue={{ room: "var(--color-surface)" }}>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Open now · watching</Label>
                    <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
                      <SpringNum value={sig!.open} size={32} weight={800} display tone={hue.solid} />
                      <SpringNum value={sig!.watching} size={20} weight={700} tone="var(--color-ink-3)" />
                    </div>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{sig!.opensLast30} posted in the last 30 days</span>
                  </div>
                </Panel>
                <Panel>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Typical wait before somebody takes it</Label>
                    <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                      <SpringNum value={sig!.medianDaysToClaim} decimals={1} size={32} weight={800} display />
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>days</span>
                    </div>
                    <span style={{ fontSize: 13, color: sig!.trend > 0 ? "var(--color-delivered)" : "var(--color-verified)" }}>
                      {sig!.trend > 0 ? `↑ getting slower by ${sig!.trend} days` : sig!.trend < 0 ? `↓ getting faster by ${Math.abs(sig!.trend)} days` : "holding steady"}
                    </span>
                  </div>
                </Panel>
                <Panel>
                  {price!.thin ? (
                    <Refusal label="Sample under three">Only {price!.n} settled here. A median over that is one opinion with a decimal point.</Refusal>
                  ) : (
                    <div style={{ display: "grid", gap: 12 }}>
                      <Label>What it settles for</Label>
                      <SpringNum value={price!.median} prefix="£" compact size={32} weight={800} display tone="var(--color-verified-deep)" />
                      <Spread p25={price!.p25} median={price!.median} p75={price!.p75} low={price!.low} high={price!.high} hue={hue.solid} />
                    </div>
                  )}
                </Panel>
                <Panel>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>Settled per week</Label>
                    <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={58} hue={hue.solid} money name="settled that week" />
                  </div>
                </Panel>
              </>
            )}
          </div>
        )}

        {/* ⛔ §M8 · WHERE A PUBLISHED GAP LANDS. Beside the field's own demand
            figures, which is what somebody deciding whether to take work here
            is already reading — and it renders nothing at all where nobody has
            said anything. */}
        {fDomain && <WaitingHere domain={fDomain} hue={hue.solid} />}

        {/* ── Matched to you ─────────────────────────────────────────────── */}
        {matches.length > 0 && (
          <Shelf title="Matched to you"             right={
              <div style={{ display: "flex", gap: 6 }}>
                {(["manual", "assisted", "automatic"] as const).map((a) => (
                  <Chip key={a} href={qs({ auto: a })} active={autonomy === a}>{a}</Chip>
                ))}
              </div>
            }>
            {matches.map((m) => (
              <div key={m.brick.code} style={{ width: 280, flex: "0 0 auto", scrollSnapAlign: "start", display: "grid", gap: 8 }}>
                <BrickCard b={m.brick} />
                {/* Care.com puts a compact row of TICK ECHOES under each result
                    naming what it satisfied, rather than repeating the same
                    three-line explanation on every card. The full reasoning is
                    on the job itself; this is the summary. */}
                {/* ⛔ ROUND 14 · S3 · FIFTEEN GREEN PILLS BECAME FIVE LINES.
                    Each matched card carried three of them — "Category",
                    "Completed work", "Counterparty history" — and on five cards
                    that is fifteen bordered objects saying, almost always, the
                    same three words. A label repeated on every row is a LEGEND,
                    not information, and a legend in a pill on every card is the
                    clutter he keeps naming. As one line the differences are
                    what you actually see: the card that says "Connection"
                    instead of "Counterparty history" now stands out, which is
                    the only reason the row was there.
                    ⚑ The tick survives as a single mark at the head of the
                    line, so the row still reads as "what this satisfied", and
                    every reason keeps its own `title` with the detail. */}
                <span style={{ display: "flex", gap: 6, alignItems: "baseline", fontSize: 11.5, fontWeight: 600, color: "var(--color-verified-deep)", lineHeight: 1.4 }}>
                  <span aria-hidden>✓</span>
                  <span style={{ minWidth: 0 }}>
                    {m.reasons.slice(0, 3).map((r, i) => (
                      <span key={i} title={r.detail}>{i > 0 && " · "}{r.label}</span>
                    ))}
                  </span>
                </span>
              </div>
            ))}
          </Shelf>
        )}

        {/* ── The results ────────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 16 }}>
          {/* ⛔ §19 · A COUNT THAT QUIETLY EXCLUDES ROWS IS THE FAULT THIS
              ONE WAS — so the wall says what it took out and where it went. */}
          <H level={2} sub={[
            wallBlocks.length ? `${wallBlocks.length} ${wallBlocks.length === 1 ? "project" : "projects"} these belong to, shown first` : null,
            alsoAbove > 0 ? `${alsoAbove} more are in Matched to you above, where they say why` : null,
            withheld > 0 ? `${withheld} more sit inside rooms you are not in` : null,
            /* ⛔ ROUND 10 · §AL2 · AND THE BARRED ONES ARE COUNTED HERE TOO,
               beside the room-withheld ones, because they are the same kind of
               fact: a job that exists and is not yours to read. The difference
               is where the door is — a room is a door with a NAME on it and a
               bar is a door with a NUMBER on it, and only one of those can be
               cleared without asking anybody. The barred rows are IN the list
               above, drawn locked, so this line says how many rather than
               standing in for them. */
            barred > 0 ? `${barred} sit above a bar you do not clear yet` : null,
            /* ⛔ §Q8 · A COUNT THAT CHANGED HAS TO SAY WHY. Listing a job in the
               fields its venture reaches makes this number bigger than the
               count of jobs whose OWN field this is, and a wall that quietly
               grew would be the market disagreeing with its own list — the
               exact fault `§AL`'s view bar was built to refuse. It says how
               many arrived that way and through what. */
            throughVenture > 0
              ? `${throughVenture} of them ${throughVenture === 1 ? "is" : "are"} here through a venture that reaches this field`
              : null,
          ].filter(Boolean).join(" · ") || undefined}>
            {rows.length} {rows.length === 1 ? "job" : "jobs"}
          </H>
          {/* ⛔ ROUND 10 · §AM3 · THE THIRD WAY IN, AND IT IS A FORMAT RATHER
              THAN A LENS. A lens is a SET of rows; a format is how you read
              whatever set you are in — so filing swipe as a tenth lens would
              mean you could not swipe through Marked down, which is exactly the
              set somebody would most want to flick. And his "set filters for
              what the feed is giving you" is already built: the six filters and
              nine lenses above are what the deck is dealt from. */}
          <MarketSwipe rows={rows} blocked={block.blocked ? block.overdue[0]?.code : undefined} />

          {/* ⛔ THE WALL IS NOT PASSED THROUGH THE SWITCH, AND A BISECT IS WHY.
              It was, for one commit — `browse={<BrickWall …>}` — and React
              began warning that a child passed from `Market` sat in a list with
              no key. Bisected: it survives empty walls, no `LayoutGroup`, no
              `AnimateActivity` and explicit keys on both halves, so it is
              `MoreWall`'s children being reconciled as a set once they cross a
              client boundary, not anything in the wall itself.

              The fix is better than the thing it replaces: the wall stays
              SERVER-rendered and in the DOM, and the switch hides it. With no
              JavaScript you get the wall, which is what standing rule ① asks
              for, instead of a wall that only exists because a client component
              chose to render it. */}
          <div data-mkt-wall>
          {rows.length === 0 ? (
            <Panel><Empty title="Nothing matches those filters" hue={hue}>
              Nothing is being withheld — the filters are a condition on the read and this combination returns
              nothing today. Drop the state filter first; it is the one that cuts deepest.
            </Empty></Panel>
          ) : (
            /* S2 · not a uniform grid any more. Three densities from the
               newspaper front page, sized by money and by time. */
            /* ⛔ ROUND 14 · S3 · TWENTY-FOUR, THEN THE REST ON A PRESS. Sixty
               job cards in one column was 9,331px and most of this tab's 2,372
               words. `components/MoreWall.tsx` carries the reason and the
               source; the rest is in the DOM and the control says how many. */
            rows.length > 24 ? (
              <MoreWall
                count={Math.min(rows.length, open.cap) - 24}
                first={<BrickWall key="first" me={you} bricks={rows.slice(0, 24)} take={!block.blocked}
                  blockedBy={block.blocked ? block.overdue[0]?.code : undefined} blocks={wallBlocks} />}
                rest={<BrickWall key="rest" me={you} bricks={rows.slice(24, open.cap)} take={!block.blocked}
                  blockedBy={block.blocked ? block.overdue[0]?.code : undefined} />}
              />
            ) : (
            <BrickWall me={you} bricks={rows.slice(0, open.cap)} take={!block.blocked}
              blockedBy={block.blocked ? block.overdue[0]?.code : undefined} blocks={wallBlocks} />
            )
          )}
          </div>
          {open.refused && (
            <Refusal label="There is no such step">
              The address asked to show <b style={{ fontWeight: 650 }}>“{open.refused}”</b> of the market.
              It opens sixty at a time — {STEPS.map((x) => 60 * x).filter((n) => n < rows.length).concat(rows.length).join(", ")} —
              and nothing else. You are reading the first sixty.
            </Refusal>
          )}
          {rows.length > 0 && (
            <PastEnd shown={Math.min(open.cap, rows.length)} total={rows.length}
              what="listings on this market" past={open} href="/market" />
          )}
        </section>
      </div>
    </Shell>
  );
}


function Spread({ p25, median, p75, low, high, hue }: { p25: number; median: number; p75: number; low: number; high: number; hue: string }) {
  const span = high - low || 1;
  const x = (v: number) => ((v - low) / span) * 100;
  return (
    <div style={{ display: "grid", gap: 7 }}>
      <div style={{ position: "relative", height: 14 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 5, height: 4, borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }} />
        <div style={{ position: "absolute", left: `${x(p25)}%`, width: `${x(p75) - x(p25)}%`, top: 4, height: 6, borderRadius: "var(--r-pill)", background: hue, opacity: 0.32 }} />
        <div style={{ position: "absolute", left: `calc(${x(median)}% - 2px)`, top: 0, bottom: 0, width: 4, borderRadius: "var(--r-pill)", background: hue }} />
      </div>
      <div style={{ display: "grid", gap: 3 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--color-ink-3)" }}>
          <span>{gbp(low)}</span><span>{gbp(high)}</span>
        </div>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
          Half land between <strong style={{ fontWeight: 650 }}>{gbp(p25)}</strong> and <strong style={{ fontWeight: 650 }}>{gbp(p75)}</strong>
        </span>
      </div>
    </div>
  );
}
