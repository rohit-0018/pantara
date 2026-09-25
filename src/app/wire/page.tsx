import { Fragment } from "react";
import { noteRead } from "@/lib/db/reached";
import { hydrateStanding } from "@/lib/db/standing";
import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Icon, type IconName } from "@/components/icons";
import { Micro, Panel, PanelHead, Refusal, Empty } from "@/components/prim";
import { PostCard, type FeedPost } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { Ticker } from "@/components/Ticker";
import { StandingInline } from "@/components/Standing";
import { lensFeed, applyHouseRules, foldSplit, FOLD, hotBricks, HOT_WINDOWS, breaking, breakingAge, worthFollowing, ticker, joinOutsideEvent, notices, repliesTo, dayMarks, dayLabel, type Lens, repliesByParent, lensCount, lensScope } from "@/lib/wire";
import { Hot, Breaking } from "@/components/WireFlank";
import { LensTabs } from "@/components/LensTabs";
import { WireClock } from "@/components/WireClock";
import { SpringNum } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { BLOCKS, BRICKS, BRICK_BY_CODE, MEMBERS, MEMBER_BY_HANDLE, SOCIETIES } from "@/lib/seed";
import { POSTS } from "@/lib/content";
import { lensPageFromDb, lensCountsFromDb, repliesFromDb, sinceFromDb, noticeSourceFromDb } from "@/lib/db/posts";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import type { Post } from "@/lib/types";
import { blockRoll } from "@/lib/blocks";
import { standingOf } from "@/lib/standing";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID, NOW } from "@/lib/taxonomy";
import { hash } from "@/lib/rng";
import { totalGbp, ago, money, date } from "@/lib/fmt";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

const LENSES: { id: Lens; name: string; icon: IconName; what: string }[] = [
  { id: "following", name: "Following", icon: "societies", what: "people you have worked with" },
  { id: "trending", name: "Trending", icon: "flame", what: "ranked by likes, never by time" },
  { id: "global", name: "Everything", icon: "wire", what: "every post on the platform" },
];

export const metadata = pageMeta("wire");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

function rowWords(row: string): string {
  /* ⛔ ROUND 21 · D6 · §AA4 AGAIN, ON THE NEW ROW. This function exists
     because the panel once printed `posts.likes[p105,ferrous]` at a person.
     A new table that skipped it would put the storage path back on screen. */
  const ref = row.match(/^post_refs\[([^,\]]+),([^\]]+)\]/);
  if (ref) return `on the reference row joining post ${ref[1]} to you`;
  const m = row.match(/^([a-z]+)\.([a-z]+)\[([^,\]]+)(?:,([^\]]+))?\]/i);
  if (!m) return row;
  const [, table, field, a] = m;
  return `on the ${field} row of ${table.replace(/s$/, "")} ${a}`;
}

export default async function Wire({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();

  const sp = await searchParams;
  /* ⛔ ROUND THREE W8 · `as Lens` IS NOT VALIDATION. /wire?lens=nonsense
     returned 200, the Everything feed, the Everything tab lit, and no word
     anywhere that the thing asked for did not exist. An assertion tells the
     compiler to stop checking; it does not make the value true. The set is
     checked against the same array the tabs are built from, so the two can
     never drift, and an address outside it gets a refusal that names what the
     three lenses actually are. */
  const asked = one(sp, "lens");
  const isLens = (v: string): v is Lens => LENSES.some((l) => l.id === v);
  const lens: Lens = asked !== undefined && isLens(asked) ? asked : "global";
  const unknownLens = asked !== undefined && !isLens(asked) ? asked.slice(0, 40) : null;

  /* At 1100 and under the flank sits between these two — see `globals.css`. */
  const SPLIT = 4;

  /* §AA4 · the lens tabs printed the whole set (75 / 112 / 112) while the feed
     rendered 42 of it and said nothing about the difference. The tab keeps the
     whole set, because that is the interesting number, and the line under the
     feed now says how much of it you are looking at. */
  const FEED = 42;
  /* ─── ROUND 21 · D3 · THE WIRE READS THE TABLE ────────────────────────────
     ⛔ **THE POSTS COME OUT OF A DATABASE AND THE PAGE BELOW THIS LINE IS
     UNCHANGED.** `postsFromDb()` returns the array's exact shape, ids resolved
     back to the labels every other file still looks things up by — so the five
     `wire.ts` functions take their rows and nothing else moves.

     ⚑ **AND IT FALLS BACK TO THE GENERATED ARRAY RATHER THAN FAILING.** *This
     is one surface reading a database that 35 other routes do not, and a Wire
     that 500s because a migration has not run would make the database a
     liability before it is an asset.* **The fallback is named, not silent: the
     page says which it read.** */
  let rows: Post[] = POSTS;
  /* ⛔ ROUND 25 · J1 · THIS VARIABLE WAS COMPUTED AND NEVER PRINTED. *`BRIEF-25`
     J1 names it by line: the Wire knows which of the two it read and told
     nobody.* **It goes into the ledger now**, so the strip at the top of every
     surface says it — `lib/db/reached.ts`. */
  let source: "the database" | "the generated record" = "the database";
  /* ─── ⛔ ROUND 38 · N1 · WHAT ONE REQUEST READS, AND IT IS BOUNDED ─────────

     > # ⛔ **THIS READ EVERY POST EVER WRITTEN — no `limit`, no `where`, two correlated sub-selects per row — TO DRAW FORTY-TWO.**
     > *At a hundred thousand posts that is a hundred thousand likes sub-selects
     > every time anybody opens the Wire.*

     ⛑ **THE PAGE STILL READS ONE ARRAY, WHICH IS WHY ALMOST NOTHING BELOW
     MOVES.** *What changed is where the array comes from: the union of five
     BOUNDED reads, each one everything a particular consumer on this page
     needs — the lens windows the feed is drawn from, the replies under them,
     the last day for the hot windows, and what could notify this viewer.*
     **Every function below still gets exactly the rows it would have found in
     the whole set, so each still tells the truth.**

     ⛒ **THE ONE THING THE UNION CANNOT ANSWER IS A COUNT OF THE WHOLE SET**,
     which is what a lens tab is — so the counts come from their own query and
     the tabs go on counting everything. *That is the disagreement the comment
     above `const FEED` records, and it is the reason this is two reads and not
     one.*
     ⚑ **AND THE FIXTURE PATH IS UNTOUCHED.** *Both fallbacks survive: a failed
     read AND an empty table. The generated record is a file of a few hundred
     posts that cannot grow, so bounding it would buy nothing and cost the one
     definition that serves it.* */
  /* ⛔ THE LENS'S OWN SCOPE, FROM THE FILE THAT DEFINES THE LENS, AND SCOPED TO
     THE VIEWER. *Driven, and the render comparison is the only thing that
     caught it: the first version passed `ME`, and the tab counts went 13/294/294
     → 65/301/301 — every member would have been shown Ines's lenses. The feed
     one screen below reads `lensFeed(lens, you, rows)`; round 26 moved this page
     onto the viewer and the comment two screens up still says `ME`.* */
  const { rooms, follows } = lensScope(you);
  let counts: { following: number; trending: number; global: number } | null = null;
  try {
    const windows = await Promise.all(
      LENSES.map((l) => lensPageFromDb(l.id, rooms, follows, FEED * 4)));
    const seen = new Map<string, Post>();
    for (const w of windows) for (const p of w) seen.set(p.id, p);
    const [replies, recent, noticeable, n] = await Promise.all([
      repliesFromDb([...seen.keys()]),
      sinceFromDb(NOW - 25 * 3_600_000),
      noticeSourceFromDb(you, NOW - 30 * 86_400_000),
      lensCountsFromDb(rooms, follows),
    ]);
    for (const p of [...replies, ...recent, ...noticeable]) seen.set(p.id, p);
    rows = [...seen.values()];
    counts = n;
    noteRead("posts", true);
  } catch (e) { source = "the generated record"; rows = POSTS; counts = null; noteRead("posts", false, e); }
  if (!rows.length) {
    rows = POSTS; source = "the generated record"; counts = null;
    /* ⛔ AN EMPTY TABLE IS NOT A FAILED READ AND IT IS STILL A FALLBACK. *The
       database answered and had nothing; the page shows the generated record
       either way, so it says so either way.* */
    noteRead("posts", false, "the posts table is empty");
  }

  /* ─── ROUND 21 · D6 · WHO IS LOOKING, AND WHERE THAT IS ALLOWED TO MATTER ──
     ⛔ **`D4`'s BOUNDARY IS KEPT EXACTLY AND THEN SPENT WHERE IT IS REAL.** The
     feed, the lenses and `liked` stay on `ME`, because those are generated
     around one protagonist and pretending otherwise is the cosmetic pass `D4`
     refused. **The composer and the notifications move to the VIEWER, because
     both are about rows that actually exist**: the post you are about to write
     is written by you, and a notice that somebody named you is a fact about a
     row in `post_refs` with your id in it. */
  const who = await viewer();
  /* ⛔ ROUND 21 · D8 · ONE PRESENT PER REQUEST, SENT DOWN WITH THE ROWS. Every
     age on this surface is measured against the same instant — the masthead, the
     post and the reply row — so the band and the rows can never disagree, and a
     client re-render cannot land on the other side of a minute boundary. */
  const served = Date.now();

  const full = applyHouseRules(lensFeed(lens, you, rows));
  const ordered = full.slice(0, FEED);
  /* ⛔ ROUND 38 · N1 · EVERY REPLY BUCKET, IN ONE PASS. *`repliesTo(post.id,
     rows)` ran twice per rendered row on adjacent lines below, the first result
     discarded — eighty-four whole-set scans to draw one screen.* **The answer is
     the same filter and the same sort; what changed is how many times the
     archive is walked to get it.** */
  const byParent = repliesByParent(rows);
  const repliesOf = (id: string) => byParent.get(id) ?? [];
  const feed: FeedPost[] = ordered.map((post, i) => {
    const aboveFold = i < FOLD;
    const { atRest, onDemand } = foldSplit(post, aboveFold);
    const b = post.brick ? BRICK_BY_CODE[post.brick] : undefined;
    const blkRoll = post.block ? blockRoll(post.block) : null;
    return {
      post, atRest, onDemand, aboveFold,
      /* ⛔ ROUND THREE W9 · the rows, not just the count. */
      replies: repliesOf(post.id).length,
      replyRows: repliesOf(post.id).map((r) => ({
        id: r.id, author: r.author, body: r.body, at: r.at, likes: r.likes.length, refs: r.refs,
      })),
      /* ⛔ ROUND 21 · D7 · WHETHER YOU LIKED IT IS A ROW WITH YOUR ID IN IT.
         It read `ME`, so every member saw Ines's likes lit. The feed and the
         lenses stay on `ME` — those are generated around one protagonist — and
         this does not, because `post_likes` is real. */
      liked: post.likes.includes(you),
      society: post.audience !== "everyone" ? SOCIETIES.find((s) => s.id === post.audience)?.name : undefined,
      joined: post.outsideEvent ? joinOutsideEvent(post.outsideEvent.instrument) : undefined,
      brick: b ? {
        code: b.code, title: b.title, state: b.state, domain: b.domain,
        gbp: totalGbp(b.consideration), deadline: b.deadline, opens: b.opens,
        verified: b.state === "verified" || b.state === "settled",
      } : undefined,
      block: blkRoll ? {
        id: blkRoll.block.id, name: blkRoll.block.name, domain: blkRoll.block.domain,
        total: blkRoll.total, done: blkRoll.done, ready: blkRoll.ready.length,
        waiting: blkRoll.waiting.length, gbp: blkRoll.gbp,
      } : undefined,
      /* A post that names a job carries a picture of it. Deterministic from the
         post's id, so the same post always shows the same thing. */
      image: !!b && hash(post.id) % 5 < 2,
      imageHue: b ? DOMAIN_HUE[b.domain] : undefined,
    };
  });

  const hotSets = HOT_WINDOWS.map((w) => {
    const h = hotBricks(w.id, rows);
    return {
      id: w.id, label: w.label, says: w.says, quiet: h.quiet, thin: h.thin,
      rows: h.rows.map(({ b, refs }) => {
        const m = money(totalGbp(b.consideration));
        return { code: b.code, title: b.title, domain: b.domain, refs, opens: b.opens, gbp: `£${m.figure}${m.unit}`, hue: DOMAIN_HUE[b.domain].deep };
      }),
    };
  });
  const breakItems = breaking();
  const breakRows = breakItems.map((x) => ({ id: x.id, headline: x.headline, detail: x.detail, href: x.href, hue: x.hue, ago: ago(x.at) }));
  const breakAge = breakingAge(breakItems);
  const breakMeta = {
    live: breakAge !== null && breakAge < 6 * 3_600_000,
    newest: breakItems.length ? ago(breakItems[0].at) : null,
    window: "last 30 days",
  };
  const follow = worthFollowing(you, 4).map((x) => ({
    handle: x.handle, name: MEMBER_BY_HANDLE[x.handle]?.name ?? x.handle, why: x.why, short: x.short, s: standingOf(x.handle),
  }));
  const tick = ticker();
  const note = notices(you, rows);
  const openNotes = past(sp.notices, 7, note.length);
  const houseAbove = feed.slice(0, FOLD).filter((f) => f.post.house).length;
  const openBricks = BRICKS.filter((b) => b.state === "open").slice(0, 40).map((b) => ({ code: b.code, title: b.title }));
  /* ─── ROUND 21 · D6 · WHAT THE COMPOSER NEEDS TO RESOLVE A NAME ───────────
     ⛔ **THE WHOLE CODE LIST, NOT THE PICKER'S FORTY.** The picker offers the
     open jobs; the SENTENCE may name any of them. A preview that resolved only
     what the picker offers would tell a member their code stayed as words and
     then the writer would store it — one rule with two readers is the point of
     `lib/mentions.ts`, and two populations is how that promise breaks.
     ⚑ And the consent is the generated one, because `D1` moved identity and no
     attributes. Round 22 moves it and this line moves with it. */
  const people = MEMBERS.filter((m) => !m.removed).map((m) => ({
    handle: m.handle, name: m.name, work: m.consent.mayTagIntoWork,
  }));
  const codes = BRICKS.map((b) => b.code);
  const blocks = BLOCKS.map((b) => b.id);

  /* ⛔ ROUND THREE W13 · `chartDomains` was computed on every request of a
     force-dynamic route and never rendered, which also made
     `demandTemperature()` — a full pass over the brick table — dead work on
     every load. Both gone, along with twenty-one imported symbols this file
     never used. */

  /* ⛔ ROUND THREE W4 · the day axis, and the head line that makes the headline
     checkable. Both read the feed that is actually on the screen. */
  const marks = dayMarks(ordered, served);
  const today = ordered.filter((p) => dayLabel(p.at, served) === "Today").length;
  const reach = ordered.length ? dayLabel(ordered[ordered.length - 1].at, served) : null;

  return (
    <Shell title="The Wire" hue={SURFACE_HUE.wire} wide>
      <div style={{ display: "grid", gap: 18, paddingTop: 6 }}>
      {/* E1 · a feed is not a statement about itself. The Wire opens on the
          wire — one compact line carries the name, the question and the counts,
          and the tape and the first post are on the screen immediately. */}
      <div style={{
        display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, flexWrap: "wrap",
        position: "sticky", top: "var(--topbar)", zIndex: 20,
        background: "var(--color-paper)", padding: "6px 2px 10px",
      }}>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <span style={{ width: 24, height: 24, borderRadius: "var(--r-xs)", background: SURFACE_HUE.wire.solid, color: "#fff", display: "grid", placeItems: "center" }}>
              <Icon name="wire" size={14} />
            </span>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>The Wire</span>
          </span>
          <h1 className="display" style={{ fontSize: "clamp(24px, 3.2vw, 44px)" }}>What just happened</h1>
          {/* ⛔ ROUND THREE W4 · THE HEADLINE WAS FALSIFIED BY ITS OWN TIMESTAMPS —
              not because it is wrong, but because nothing on the page let anybody
              check it. This line is read off the feed below it, so the claim and
              the evidence move together or not at all. */}
          {/* ⛔ 9V V-F3 · THE MINUTE. This line was a server-rendered string on a
              `force-dynamic` route under a headline reading "What just happened"
              — true at the instant of render and wrong from the next second on.
              It is now the Wire's clock, and it runs. See `WireClock.tsx`. */}
          {/* ⛔ ROUND 21 · D6 · THE SERVED INSTANT IS A PROP, NOT A CALL INSIDE
              THE COMPONENT. See `WireClock.tsx` — `Date.now()` in a client
              component's render is two different numbers and React said so. */}
          <WireClock newestAt={ordered[0]?.at ?? null} served={served}
            today={today} reach={reach} tone={SURFACE_HUE.wire.solid} />
        </div>
        <LensTabs hue={SURFACE_HUE.wire} active={lens}
          /* ⛔ ROUND 38 · N1 · THE LENS BEING READ IS NOT COMPUTED TWICE. *One of
             these three IS the feed above — same lens, same viewer, same rows,
             same two functions — and it was folded and sorted a second time to
             produce a number this request already held.*
             ⛒ **AND THE OTHER TWO STILL WALK THE WHOLE SET, ON PURPOSE.** *The
             comment above `const FEED` records why: the tabs once printed one
             set of numbers while the feed rendered another and said nothing
             about the difference. A tab count may not become the rendered
             count, so it stays the true count of its lens.*
             ⛑ **AND MAKING IT CHEAP TURNED OUT NOT TO NEED A QUERY AT ALL.**
             *Driven: `applyHouseRules` preserves length — it defers, it never
             drops, which its own header has said since round three — so the
             fold and the sort these counts paid for produced a number identical
             to the length of the list they were given. `lensCount` filters and
             counts; it is the same figure.* */
          lenses={LENSES.map((l) => ({
            id: l.id, name: l.name, icon: l.icon,
            /* the count is of the WHOLE set — from its own query where the
               table answered, and from the array where the fixture is serving */
            count: counts ? counts[l.id] : lensCount(l.id, you, rows),
          }))} />
      </div>

      {/* ⛔ ROUND THREE W15 · THE TAPE WAS 1 300px OVER 972px OF COLUMNS —
          neither aligned to them nor deliberately full-bleed, stopping 28px
          short of `main` on each side and overhanging the reading columns by
          164px on each. One of the two, not both. It is the columns: 620 + 22 +
          330 is what the page is, and the tape is now exactly that wide. */}
      <div className="wire-tape" style={{ display: "grid", gap: 14 }}>
        <Ticker rows={tick} />

        {/* ⛔ ROUND 14 · S3 · THE BOARD MOVED TO `/consensus`, AND IT WAS
            NEVER THE WIRE'S. Round three put it here with a good argument — "a
            wire service has three registers: the tape says what printed, the
            copy says what people said, and the BOARD says where the market is"
            — and the third register is true of a wire service and not of THIS
            tab. `surfaces.ts` calls the Wire "the public feed"; the Consensus
            is "what every kind of work costs and how fast it fills", which is
            the board's sentence exactly.
            MEASURED, and this is why it matters rather than being a tidy-up: a
            12 × 13 matrix is ONE HUNDRED AND FIFTY-SIX bordered cells standing
            between a reader and the first post of a feed, on a tab measuring
            22.0 clutter per 100 text nodes. And `/consensus` — the surface
            whose subject it is — read 433 words and ZERO on all three life
            metrics. One move, two tabs. */}
      </div>
      {/* ⛔ ROUND THREE W1 · THE FEED IS CUT IN TWO AROUND THE FLANK. At 1440
          both halves sit in column one and nothing about the read changes. Under
          1100 the three children become one column in source order, so the
          flank arrives after four posts rather than after ten thousand pixels
          of them. The rounding is in `globals.css`: the top half closes square
          and the bottom half opens square, so at 1440 the seam is invisible and
          the two read as the one room they were. */}
      <div className="wire" style={{ display: "grid", gridTemplateColumns: "minmax(0,620px) minmax(0,330px)", columnGap: 22, rowGap: 0, alignItems: "start", justifyContent: "center" }}>
        <section className="wire-a" style={{ background: "var(--color-surface)", minWidth: 0 }}>
          {unknownLens && (
            <div style={{ padding: "16px 18px 4px" }}>
              <Refusal label="There is no such lens">
                The address asked for <b style={{ fontWeight: 650 }}>“{unknownLens}”</b>. The Wire has three lenses and
                that is not one of them — Following reads the people you have worked with, Trending ranks by likes
                and never by time, and Everything is every post on the platform. You are reading Everything.
                We would rather say no than quietly hand you something else.
              </Refusal>
            </div>
          )}

          {lens === "trending" && (
            <div style={{ padding: "12px 18px", background: SURFACE_HUE.wire.room }}>
              <span style={{ fontSize: 13, color: SURFACE_HUE.wire.deep }}>
                Ranked by likes alone. No rank on this surface contains time.
              </span>
            </div>
          )}

          <Composer me={you} openBricks={openBricks} people={people} codes={codes} blocks={blocks} />

          {feed.length === 0 ? (
            <Empty title="Nothing in this lens">
              Reads from the people you have confirmed work with.
            </Empty>
          ) : feed.slice(0, SPLIT).map((f, i) => (
            <Fragment key={f.post.id}>
              {marks[i] && <DayMark label={marks[i]!.label} n={marks[i]!.n} first={i === 0} />}
              <PostCard p={f} served={served} asker={you} />
            </Fragment>
          ))}
        </section>

        {/* ⛔ ROUND NINE · THIS COLUMN WAS 540px OF BLANK PAPER FOR 8,038 OF THE
            PAGE'S 9,395 SCROLLABLE PIXELS. It was a static grid item 1,124px tall
            beside a 9,982px feed, so for 85.6% of the read there was a 620px
            column of posts and nothing to its right. And under 1100px it did not
            move — it was DELETED, `display: none`, taking Breaking, Hot and
            Worth following off every narrow screen.

            It sticks now, and on a narrow screen it goes under the feed instead
            of out of the product. Rule: nothing is removed by a media query.
            The measurements are in `notes/wire.md`; the sticky rule is in
            `globals.css` because a `<style>` element inside a page stops the
            walk's band counter. */}
        <aside className="wire-flank" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          {/* J2 · breaking, rotating, every item from the record */}
          <Breaking rows={breakRows} meta={breakMeta} />

          {/* J1 · hot bricks over fifteen minutes, four hours, twenty-four */}
          <Panel pad={false}>
            <Hot sets={hotSets} />
          </Panel>

          {/* J3 · demand is gone from here. It lives in the Consensus, where he
              said it belongs, as "Open per filled" on every field — confirmed
              present at /consensus/prices before it was taken out of this one. */}

          {/* J4 · relevant to YOU: a shared field, or one introduction away, and
              the card says which. A suggestion that cannot say why it was made
              is an advertisement. */}
          <Panel pad={false}>
            <PanelHead title="Worth following" sub="from your fields and your connections" />
            {follow.length === 0 ? (
              <div style={{ padding: 14 }}>
                <Micro style={{ color: "var(--color-ink-3)" }}>
                  Nobody yet. This fills from the people your counterparties have worked with.
                </Micro>
              </div>
            ) : follow.map((f) => (
              <Link key={f.handle} href={`/record/${f.handle}`}>
                <div className="row-hover" title={f.why} style={{ display: "grid", gridTemplateColumns: "26px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "10px 12px", borderBottom: "1px solid var(--color-line-2)" }}>
                  <Avatar handle={f.handle} size={26} />
                  <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                    <span style={{ fontSize: 10, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.short}</span>
                  </span>
                  <StandingInline s={f.s} />
                </div>
              </Link>
            ))}
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Notifications" />
            {note.slice(0, openNotes.cap).map((n) => (
              <div key={n.id} style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-line-2)", display: "grid", gap: 3 }}>
                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                  <Avatar handle={n.who} size={14} />
                  <span style={{ fontSize: 11.5 }}>
                    {n.kind === "mention" ? `${MEMBER_BY_HANDLE[n.who]?.name ?? n.who} named you in a post`
                    : n.kind === "like" ? `${MEMBER_BY_HANDLE[n.who]?.name} liked a post`
                    : n.kind === "verify" ? `${MEMBER_BY_HANDLE[n.who]?.name} confirmed your delivery`
                    : `${MEMBER_BY_HANDLE[n.who]?.name} offered to fill your brick`}
                  </span>
                </div>
                {/* §AA4 · this printed the storage path — posts.likes[p105,ferrous]
                    — to the person reading it. Every notification should name the
                    row that caused it, in words. */}
                <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{rowWords(n.row)}</span>
              </div>
            ))}
            <PastEnd shown={Math.min(openNotes.cap, note.length)} total={note.length}
              what="things that happened to you" past={openNotes} param="notices" href={`/wire?lens=${lens}`} />
            <div style={{ padding: "9px 12px" }}>
              <Micro style={{ color: "var(--color-ink-3)" }}>
                Every notification names the row that caused it.
              </Micro>
            </div>
          </Panel>
        </aside>

        <section className="wire-b" style={{ background: "var(--color-surface)", minWidth: 0 }}>
          {feed.slice(SPLIT).map((f, i) => (
            <Fragment key={f.post.id}>
              {marks[i + SPLIT] && <DayMark label={marks[i + SPLIT]!.label} n={marks[i + SPLIT]!.n} first={i === 0} />}
              <PostCard p={f} served={served} asker={you} />
            </Fragment>
          ))}

          <div style={{ padding: "18px 20px" }}>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.6 }}>
              {/* ⛔ ROUND ELEVEN · B5 · THIS CERTIFIED SOMETHING UNTRUE ABOUT
                  ITSELF, AND IT IS A FALSE GREEN, WHICH IS WORTH MORE THAN ITS
                  SIZE. It read "Above the fold: 6 posts". **Measured: ZERO
                  posts are above the fold at either width** — the first
                  article's top sits at **978px at 1440 and 1,145px at 390**,
                  a full screen and more below it.

                  The check was never wrong about what it counts; the SENTENCE
                  was wrong about what the check counts. `applyHouseRules`
                  tests `out.length < FOLD` — a position in a LIST. A fold is a
                  position on a SCREEN, and a server that does not know the
                  viewport cannot know one.

                  ⛔ SO THE RULE SAYS WHAT IT GOVERNS: the first six posts of
                  the feed. And because a rule about the first six posts is
                  worth nothing if the first post is a screen and a half down,
                  the sentence now says THAT too, from the same place, rather
                  than leaving it for somebody to discover. ⚑ The distance
                  itself is `④ FB3`'s work — *"the Market and the Wire do not
                  show their own content until roughly two screens down"* — and
                  this is the Wire's half of it, measured. */}
              Showing {ordered.length} of {full.length} in this lens. Of the first {FOLD} posts, {houseAbove}{" "}
              {houseAbove === 1 ? "is" : "are"} from Pantara itself — the ceiling is {Math.floor(FOLD / 3)}. A member
              speaks first, always. The institution never opens the feed and never sits next to itself.
              {" "}⛔ The rule counts POSITION IN THIS LIST, not position on your screen: the feed itself begins
              below the board above, and how far down is a separate fault this page does not yet fix.
            </span>
          </div>
        </section>
      </div>
      </div>
    </Shell>
  );
}

/* ⛔ ROUND THREE W4 · THE DAY RULE. Clay's marker, refero screen
   5713e05d-2f08-4283-beda-10271fd5b82a: flush left, all caps, wide tracking, no
   divider line and no box — the space above it is the whole separation, which is
   why it reads as an axis rather than as another row of content. Pantara's own
   addition is the count on the right: on this platform a day is a quantity of
   work, so the label says how much of it there was. `Today` carries the wire
   hue; every other day is ink-3, because only one of them is news. */
function DayMark({ label, n, first }: { label: string; n: number; first?: boolean }) {
  const today = label === "Today";
  return (
    <div style={{
      display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14,
      padding: first ? "16px 20px 6px" : "30px 20px 8px",
    }}>
      <span style={{
        fontSize: 10, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase",
        color: today ? SURFACE_HUE.wire.deep : "var(--color-ink-3)",
      }}>{label}</span>
      <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>
        {n} {n === 1 ? "post" : "posts"}
      </span>
    </div>
  );
}
