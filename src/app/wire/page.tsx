import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Icon, type IconName } from "@/components/icons";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal } from "@/components/prim";
import { PostCard, type FeedPost } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { Ticker } from "@/components/Ticker";
import { IdentitySquare } from "@/components/IdentitySquare";
import { BrickCompact } from "@/components/brick";
import { StandingInline } from "@/components/Standing";
import { LineChart, StackedBars, Bar } from "@/components/charts";
import { lensFeed, applyHouseRules, foldSplit, FOLD, hotBricks, ticker, joinOutsideEvent, notices, repliesTo, type Lens } from "@/lib/wire";
import { BRICKS, BRICK_BY_CODE, ME, MEMBER_BY_HANDLE, SOCIETIES, ACTIVE } from "@/lib/seed";
import { standingOf } from "@/lib/standing";
import { neighbours, other, verticals } from "@/lib/network";
import { demandTemperature, settledSeries } from "@/lib/consensus";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { hash } from "@/lib/rng";
import { totalGbp, ago, date, compact } from "@/lib/fmt";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";

const LENSES: { id: Lens; name: string; icon: IconName; what: string }[] = [
  { id: "following", name: "Following", icon: "societies", what: "people you have worked with" },
  { id: "trending", name: "Trending", icon: "flame", what: "ranked by likes, never by time" },
  { id: "global", name: "Everything", icon: "wire", what: "every post on the platform" },
];

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Wire({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lens = (one(sp, "lens") ?? "global") as Lens;

  const ordered = applyHouseRules(lensFeed(lens)).slice(0, 42);
  const feed: FeedPost[] = ordered.map((post, i) => {
    const aboveFold = i < FOLD;
    const { atRest, onDemand } = foldSplit(post, aboveFold);
    const b = post.brick ? BRICK_BY_CODE[post.brick] : undefined;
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
      /* A post that names a job carries a picture of it. Deterministic from the
         post's id, so the same post always shows the same thing. */
      image: !!b && hash(post.id) % 5 < 2,
      imageHue: b ? DOMAIN_HUE[b.domain] : undefined,
    };
  });

  const hot = hotBricks();
  const tick = ticker();
  const note = notices();
  const demand = demandTemperature();
  const worthFollowing = ACTIVE
    .filter((m) => m.handle !== ME && m.consent.shownInNetwork)
    .map((m) => ({ m, s: standingOf(m.handle) }))
    .filter((x) => x.s.delivered >= 6)
    .sort((a, z) => z.s.distinctVerifiers - a.s.distinctVerifiers)
    .slice(0, 5);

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
            <span style={{ width: 24, height: 24, borderRadius: 8, background: SURFACE_HUE.wire.solid, color: "#fff", display: "grid", placeItems: "center" }}>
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
                borderRadius: 11, fontSize: 13, fontWeight: 650,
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
              Above the fold: {FOLD} posts, {houseAbove} of them from Pantara itself — the ceiling is {Math.floor(FOLD / 3)}.
              A member speaks first, always. The institution never opens the feed and never sits next to itself.
            </span>
          </div>
        </section>

        <aside className="wire-flank" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <Panel pad={false}>
            <PanelHead title="Hot" sub={`cut at ${hot.cut} opens`} />
            <div style={{ padding: 10, display: "grid", gap: 7 }}>
              {hot.bricks.map((b) => (
                <BrickCompact key={b.code} b={b} />
              ))}
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Demand" />
            <div style={{ padding: 12 }}>
              <StackedBars
                labels={chartDomains.map((d) => d.domain)}
                series={[
                  { label: "open", values: chartDomains.map((d) => d.open) },
                  { label: "filled", values: chartDomains.map((d) => d.fills) },
                ]}
                declares="open bricks and filled bricks per domain, counted from the record"
              />
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Worth following" sub="by distinct verifiers" />
            {worthFollowing.map(({ m, s }) => (
              <Link key={m.handle} href={`/record/${m.handle}`}>
                <div className="row-hover" style={{ display: "grid", gridTemplateColumns: "18px minmax(0,1fr) auto", gap: 9, alignItems: "center", padding: "8px 12px", borderBottom: "1px solid var(--color-line-2)" }}>
                  <IdentitySquare handle={m.handle} size={18} />
                  <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 12, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</span>
                    <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-4)" }}>@{m.handle}</span>
                  </span>
                  <StandingInline s={s} />
                </div>
              </Link>
            ))}
            <div style={{ padding: "9px 12px" }}>
              <Micro style={{ color: "var(--color-ink-4)" }}>
                Ordered by how many separate people checked their work.
              </Micro>
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Notifications" />
            {note.slice(0, 7).map((n) => (
              <div key={n.id} style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-line-2)", display: "grid", gap: 3 }}>
                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                  <IdentitySquare handle={n.who} size={14} />
                  <span style={{ fontSize: 11.5 }}>
                    {n.kind === "like" ? `${MEMBER_BY_HANDLE[n.who]?.name} liked a post`
                    : n.kind === "verify" ? `${MEMBER_BY_HANDLE[n.who]?.name} confirmed your delivery`
                    : `${MEMBER_BY_HANDLE[n.who]?.name} offered to fill your brick`}
                  </span>
                </div>
                <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-4)" }}>{n.row}</span>
              </div>
            ))}
            <div style={{ padding: "9px 12px" }}>
              <Micro style={{ color: "var(--color-ink-4)" }}>
                Every notification names the row that caused it.
              </Micro>
            </div>
          </Panel>
        </aside>
      </div>
      </div>
      <style>{`
        @media (max-width: 1100px) { .wire { grid-template-columns: minmax(0,1fr) !important; } .wire-flank { display: none !important; } }
      `}</style>
    </Shell>
  );
}
