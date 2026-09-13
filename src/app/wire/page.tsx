import Link from "next/link";
import { Shell } from "@/components/Shell";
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
import { totalGbp, ago, date, compact } from "@/lib/fmt";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";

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
    <Shell title="The Wire" sub="Every name shows work other people confirmed" hue={SURFACE_HUE.wire} wide>
      <div style={{ display: "grid", gap: 18, paddingTop: 6 }}>
      <Ticker rows={tick} />
      <div className="wire" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 330px", gap: 18, alignItems: "start" }}>
        <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", overflow: "hidden", minWidth: 0 }}>
          <div style={{ display: "flex", position: "sticky", top: "var(--topbar)", background: "var(--color-surface)", zIndex: 6 }}>
            {(["following", "trending", "global"] as Lens[]).map((l) => (
              <Link key={l} href={l === "global" ? "/wire" : `/wire?lens=${l}`} style={{ flex: 1 }}>
                <div style={{
                  textAlign: "center", padding: "16px 0 14px", fontSize: 14,
                  fontWeight: lens === l ? 700 : 550,
                  color: lens === l ? "var(--color-ink)" : "var(--color-ink-3)",
                  borderBottom: lens === l ? `3px solid ${SURFACE_HUE.wire.solid}` : "3px solid transparent",
                  textTransform: "capitalize",
                }}>{l}</div>
              </Link>
            ))}
          </div>

          {lens === "trending" && (
            <div style={{ padding: "12px 18px", background: SURFACE_HUE.wire.room }}>
              <span style={{ fontSize: 12.5, color: SURFACE_HUE.wire.deep }}>
                Ranked by likes alone. Never by likes combined with recency — no rank on this surface contains time.
              </span>
            </div>
          )}

          <Composer me={ME} openBricks={openBricks} />

          {feed.length === 0 ? (
            <Empty title="Nothing in this lens">
              Following reads from the people you have confirmed work with. If that is empty, the Global lens is not.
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
            <PanelHead title="Hot" sub={`top tenth of ${hot.n} live · cut at ${hot.cut} opens`} />
            <div style={{ padding: 10, display: "grid", gap: 7 }}>
              {hot.bricks.map((b) => (
                <BrickCompact key={b.code} b={b} />
              ))}
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Demand" sub="rotating" />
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
                <div className="row-hover" style={{ display: "grid", gridTemplateColumns: "18px minmax(0,1fr) auto", gap: 9, alignItems: "center", padding: "8px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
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
                Ordered by how many separate people checked their work, not by followers. There is no follower count on this surface.
              </Micro>
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Notifications" sub="each names its row" />
            {note.slice(0, 7).map((n) => (
              <div key={n.id} style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-rule-2)", display: "grid", gap: 3 }}>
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
                A notification names the row that caused it and stops. The reply kind is never constructed, and a like
                notice hard-codes a name — nothing here is manufactured to bring you back.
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
