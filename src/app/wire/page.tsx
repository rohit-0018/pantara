import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Icon, type IconName } from "@/components/icons";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal } from "@/components/prim";
import { PostCard, type FeedPost } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { Ticker } from "@/components/Ticker";
import { BrickCompact } from "@/components/brick";
import { StandingInline } from "@/components/Standing";
import { LineChart, StackedBars, Bar } from "@/components/charts";
import { lensFeed, applyHouseRules, foldSplit, FOLD, hotBricks, HOT_WINDOWS, breaking, worthFollowing, ticker, joinOutsideEvent, notices, repliesTo, type Lens } from "@/lib/wire";
import { Hot, Breaking } from "@/components/WireFlank";
import { Avatar } from "@/components/Picture";
import { BRICKS, BRICK_BY_CODE, ME, MEMBER_BY_HANDLE, SOCIETIES, ACTIVE } from "@/lib/seed";
import { blockRoll } from "@/lib/blocks";
import { standingOf } from "@/lib/standing";
import { neighbours, other, verticals } from "@/lib/network";
import { demandTemperature, settledSeries } from "@/lib/consensus";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { hash } from "@/lib/rng";
import { totalGbp, ago, date, compact, money } from "@/lib/fmt";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";

const LENSES: { id: Lens; name: string; icon: IconName; what: string }[] = [
  { id: "following", name: "Following", icon: "societies", what: "people you have worked with" },
  { id: "trending", name: "Trending", icon: "flame", what: "ranked by likes, never by time" },
  { id: "global", name: "Everything", icon: "wire", what: "every post on the platform" },
];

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
  const lens = (one(sp, "lens") ?? "global") as Lens;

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
      replies: repliesTo(post.id).length,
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
      id: w.id, label: w.label, says: w.says, quiet: h.quiet,
      rows: h.rows.map(({ b, refs }) => {
        const m = money(totalGbp(b.consideration));
        return { code: b.code, title: b.title, domain: b.domain, refs, gbp: `£${m.figure}${m.unit}`, hue: DOMAIN_HUE[b.domain].solid };
      }),
    };
  });
  const breakRows = breaking().map((x) => ({ id: x.id, headline: x.headline, detail: x.detail, href: x.href, hue: x.hue, ago: ago(x.at) }));
  const follow = worthFollowing(ME, 4).map((x) => ({
    handle: x.handle, name: MEMBER_BY_HANDLE[x.handle]?.name ?? x.handle, why: x.why, short: x.short, s: standingOf(x.handle),
  }));
  const tick = ticker();
  const note = notices();
  const demand = demandTemperature();
  const houseAbove = feed.slice(0, FOLD).filter((f) => f.post.house).length;
  const openBricks = BRICKS.filter((b) => b.state === "open").slice(0, 40).map((b) => ({ code: b.code, title: b.title }));

  const chartDomains = [...demand.rows].filter((r) => !r.thin).sort((a, z) => z.shrunk - a.shrunk).slice(0, 6);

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
          <h1 className="display" style={{ fontSize: "clamp(26px, 3.2vw, 40px)" }}>What just happened</h1>
        </div>
        <div className="noscroll fade-x" data-scroller style={{ display: "flex", gap: 8, overflowX: "auto", paddingRight: 30, paddingBottom: 2 }}>
          {LENSES.map((l) => (
            <Link key={l.id} href={l.id === "global" ? "/wire" : `/wire?lens=${l.id}`} style={{ flex: "0 0 auto" }}>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 14px",
                borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 650,
                background: lens === l.id ? SURFACE_HUE.wire.solid : "var(--color-surface)",
                color: lens === l.id ? "#fff" : "var(--color-ink-2)",
                transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
              }}>
                <Icon name={l.icon} size={15} />
                {l.name}
                <span className="fig" style={{ fontSize: 11, color: lens === l.id ? "rgba(255,255,255,.82)" : "var(--color-ink-3)" }}>
                  {applyHouseRules(lensFeed(l.id)).length}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      <Ticker rows={tick} />
      <div className="wire" style={{ display: "grid", gridTemplateColumns: "minmax(0,620px) minmax(0,330px)", gap: 22, alignItems: "start", justifyContent: "center" }}>
        <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", minWidth: 0 }}>
          {lens === "trending" && (
            <div style={{ padding: "12px 18px", background: SURFACE_HUE.wire.room }}>
              <span style={{ fontSize: 12.5, color: SURFACE_HUE.wire.deep }}>
                Ranked by likes alone. No rank on this surface contains time.
              </span>
            </div>
          )}

          <Composer me={ME} openBricks={openBricks} />

          {feed.length === 0 ? (
            <Empty title="Nothing in this lens">
              Reads from the people you have confirmed work with.
            </Empty>
          ) : feed.map((f) => <PostCard key={f.post.id} p={f} />)}

          <div style={{ padding: "18px 20px" }}>
            <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.6 }}>
              Showing {ordered.length} of {full.length} in this lens. Above the fold: {FOLD} posts, {houseAbove} of
              them from Pantara itself — the ceiling is {Math.floor(FOLD / 3)}. A member speaks first, always. The
              institution never opens the feed and never sits next to itself.
            </span>
          </div>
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
        <aside className="wire-flank noscroll" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          {/* J2 · breaking, rotating, every item from the record */}
          <Breaking rows={breakRows} />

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
                    <span style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                    <span style={{ fontSize: 10.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.short}</span>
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
      </div>
      </div>
    </Shell>
  );
}
