import { Fragment } from "react";
import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Icon, type IconName } from "@/components/icons";
import { Micro, Panel, PanelHead, Refusal, Empty } from "@/components/prim";
import { PostCard, type FeedPost } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { Ticker } from "@/components/Ticker";
import { StandingInline } from "@/components/Standing";
import { lensFeed, applyHouseRules, foldSplit, FOLD, hotBricks, HOT_WINDOWS, breaking, breakingAge, worthFollowing, ticker, joinOutsideEvent, notices, repliesTo, dayMarks, dayLabel, board, boardCell, boardRow, boardCol, type Lens } from "@/lib/wire";
import { Hot, Breaking } from "@/components/WireFlank";
import { Board } from "@/components/Board";
import { LensTabs } from "@/components/LensTabs";
import { WireClock } from "@/components/WireClock";
import { SpringNum } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { BRICKS, BRICK_BY_CODE, ME, MEMBER_BY_HANDLE, SOCIETIES } from "@/lib/seed";
import { blockRoll } from "@/lib/blocks";
import { standingOf } from "@/lib/standing";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { hash } from "@/lib/rng";
import { totalGbp, ago, money, date } from "@/lib/fmt";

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
  const m = row.match(/^([a-z]+)\.([a-z]+)\[([^,\]]+)(?:,([^\]]+))?\]/i);
  if (!m) return row;
  const [, table, field, a] = m;
  return `on the ${field} row of ${table.replace(/s$/, "")} ${a}`;
}

export default async function Wire({ searchParams }: { searchParams: Promise<SP> }) {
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

  /* ⛔ ROUND THREE P1 · THE BOARD AND ITS DRILL-DOWN. The selection lives in
     the address, not in component state, so a cell can be linked to, reloaded
     and shared, and the whole thing renders correct at rest with no client
     JavaScript. Both parameters are checked against the board's own axes — the
     same mistake as the lens, and it is not repeated here. */
  const bd = board(12);
  const askedF = one(sp, "f");
  const askedM = one(sp, "m");
  const selF = askedF && bd.rows.some((r) => r.domain === askedF) ? askedF : undefined;
  const selM = askedM && bd.months.some((m) => m.key === askedM) ? askedM : undefined;
  const badSel = (askedF !== undefined && !selF) || (askedM !== undefined && !selM);

  const drill = selF && selM ? { rows: boardCell(selF, selM), what: `${DOMAIN_BY_ID[selF as keyof typeof DOMAIN_BY_ID]?.name ?? selF} · ${bd.months.find((m) => m.key === selM)!.label} ${bd.months.find((m) => m.key === selM)!.year}` }
    : selF ? { rows: boardRow(selF, bd.months), what: `${DOMAIN_BY_ID[selF as keyof typeof DOMAIN_BY_ID]?.name ?? selF} · the last ${bd.months.length} months` }
    : selM ? { rows: boardCol(selM), what: `every field · ${bd.months.find((m) => m.key === selM)!.label} ${bd.months.find((m) => m.key === selM)!.year}` }
    : null;

  /* §AA4 · the lens tabs printed the whole set (75 / 112 / 112) while the feed
     rendered 42 of it and said nothing about the difference. The tab keeps the
     whole set, because that is the interesting number, and the line under the
     feed now says how much of it you are looking at. */
  const FEED = 42;
  const full = applyHouseRules(lensFeed(lens));
  const ordered = full.slice(0, FEED);
  const feed: FeedPost[] = ordered.map((post, i) => {
    const aboveFold = i < FOLD;
    const { atRest, onDemand } = foldSplit(post, aboveFold);
    const b = post.brick ? BRICK_BY_CODE[post.brick] : undefined;
    const blkRoll = post.block ? blockRoll(post.block) : null;
    return {
      post, atRest, onDemand, aboveFold,
      /* ⛔ ROUND THREE W9 · the rows, not just the count. */
      replies: repliesTo(post.id).length,
      replyRows: repliesTo(post.id).map((r) => ({
        id: r.id, author: r.author, body: r.body, at: r.at, likes: r.likes.length,
      })),
      liked: post.likes.includes(ME),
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
    const h = hotBricks(w.id);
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
  const follow = worthFollowing(ME, 4).map((x) => ({
    handle: x.handle, name: MEMBER_BY_HANDLE[x.handle]?.name ?? x.handle, why: x.why, short: x.short, s: standingOf(x.handle),
  }));
  const tick = ticker();
  const note = notices();
  const houseAbove = feed.slice(0, FOLD).filter((f) => f.post.house).length;
  const openBricks = BRICKS.filter((b) => b.state === "open").slice(0, 40).map((b) => ({ code: b.code, title: b.title }));

  /* ⛔ ROUND THREE W13 · `chartDomains` was computed on every request of a
     force-dynamic route and never rendered, which also made
     `demandTemperature()` — a full pass over the brick table — dead work on
     every load. Both gone, along with twenty-one imported symbols this file
     never used. */

  /* ⛔ ROUND THREE W4 · the day axis, and the head line that makes the headline
     checkable. Both read the feed that is actually on the screen. */
  const marks = dayMarks(ordered);
  const today = ordered.filter((p) => dayLabel(p.at) === "Today").length;
  const reach = ordered.length ? dayLabel(ordered[ordered.length - 1].at) : null;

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
          <WireClock newestAt={ordered[0]?.at ?? null}
            today={today} reach={reach} tone={SURFACE_HUE.wire.solid} />
        </div>
        <LensTabs hue={SURFACE_HUE.wire} active={lens}
          lenses={LENSES.map((l) => ({ id: l.id, name: l.name, icon: l.icon, count: applyHouseRules(lensFeed(l.id)).length }))} />
      </div>

      {/* ⛔ ROUND THREE W15 · THE TAPE WAS 1 300px OVER 972px OF COLUMNS —
          neither aligned to them nor deliberately full-bleed, stopping 28px
          short of `main` on each side and overhanging the reading columns by
          164px on each. One of the two, not both. It is the columns: 620 + 22 +
          330 is what the page is, and the tape is now exactly that wide. */}
      <div className="wire-tape" style={{ display: "grid", gap: 14 }}>
        <Ticker rows={tick} />

        {/* ⛔ ROUND THREE P1 · A WIRE SERVICE HAS THREE REGISTERS AND THIS TAB
            HAD ONE. The tape says what printed, the copy says what people said,
            and the BOARD says where the market is. There was no board. */}
        <Board months={bd.months} rows={bd.rows} cols={bd.cols} grand={bd.grand} max={bd.max}
          sel={{ f: selF, m: selM }} />

        {badSel && (
          <Refusal label="That is not a cell on this board">
            The address named a field or a month the board does not have. It runs over the twelve fields this
            platform trades in and the last {bd.months.length} calendar months, and nothing outside those two axes
            can be selected. The board below is the whole of it, unfiltered.
          </Refusal>
        )}

        {drill && (
          <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", padding: "16px 20px 8px", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <span style={{ display: "grid", gap: 2 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  What is in that cell
                </span>
                <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{drill.what}</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 12 }}>
                <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)", display: "inline-flex", alignItems: "baseline", gap: 5 }}>
                  <SpringNum value={drill.rows.length} size={13} weight={750} tone="var(--color-ink)" /> settled
                </span>
                <Link href="/wire"><span style={{ fontSize: 13, fontWeight: 650, color: "var(--color-ink-2)" }}>Clear</span></Link>
              </span>
            </div>

            {drill.rows.length === 0 ? (
              <p style={{ margin: "2px 0 12px", fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "62ch" }}>
                Nothing settled here. That is the reading, not a gap in it — this is the one place in the
                product that says where the market is thin, and both sides of it need to know.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 0 }}>
                {drill.rows.slice(0, 12).map((b) => (
                  <Link key={b.code} href={`/brick/${b.code}`}>
                    <div className="row-hover" style={{
                      display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto", gap: 12, alignItems: "baseline",
                      padding: "9px 6px", borderBottom: "1px solid var(--color-line-2)",
                    }}>
                      <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: DOMAIN_HUE[b.domain].deep }}>{b.code}</span>
                      <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(b.settledAt!)}</span>
                      <SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={13} weight={700} tone="var(--color-ink)" />
                    </div>
                  </Link>
                ))}
                {drill.rows.length > 12 && (
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", padding: "10px 6px" }}>
                    The first 12 of {drill.rows.length}, newest first. The rest are on the field&rsquo;s own page.
                  </span>
                )}
              </div>
            )}
          </section>
        )}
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
                A surface that quietly serves a different thing than the one it was asked for is worse than one
                that says no.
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

          <Composer me={ME} openBricks={openBricks} />

          {feed.length === 0 ? (
            <Empty title="Nothing in this lens">
              Reads from the people you have confirmed work with.
            </Empty>
          ) : feed.slice(0, SPLIT).map((f, i) => (
            <Fragment key={f.post.id}>
              {marks[i] && <DayMark label={marks[i]!.label} n={marks[i]!.n} first={i === 0} />}
              <PostCard p={f} />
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
            {note.slice(0, 7).map((n) => (
              <div key={n.id} style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-line-2)", display: "grid", gap: 3 }}>
                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                  <Avatar handle={n.who} size={14} />
                  <span style={{ fontSize: 11.5 }}>
                    {n.kind === "like" ? `${MEMBER_BY_HANDLE[n.who]?.name} liked a post`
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
              <PostCard p={f} />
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
