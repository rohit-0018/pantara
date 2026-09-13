import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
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
      <Doorway
        eyebrow="The Wire"
        icon="wire"
        hue={SURFACE_HUE.wire}
        job="What just happened"
        fact="Every post points at a job, and a post about work you did not do cannot be posted."
        state={[
          { figure: String(ordered.length), label: "posts in this lens" },
          { figure: String(hot.n), label: "jobs moving right now" },
          { figure: String(tick.length), label: "events on the tape" },
        ]}
        ways={LENSES.map((l) => ({
          href: l.id === "global" ? "/wire" : `/wire?lens=${l.id}`,
          name: l.name, icon: l.icon, figure: String(applyHouseRules(lensFeed(l.id)).length), label: l.what,
          active: lens === l.id,
        }))}
      />
      <Ticker rows={tick} />
      <div className="wire" style={{ display: "grid", gridTemplateColumns: "minmax(0,620px) minmax(0,330px)", gap: 22, alignItems: "start", justifyContent: "center" }}>
        <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", minWidth: 0 }}>
          {/* The doorway is where you choose a lens. This is the same choice kept
              within reach once the doorway has scrolled away — one slim line, so it
              reads as the persistent control and not as a second navigation. */}
          <div style={{
            display: "flex", position: "sticky", top: "var(--topbar)", zIndex: 6,
            background: "var(--color-surface)", padding: "0 8px",
            borderRadius: "var(--r-room) var(--r-room) 0 0",
          }}>
            {LENSES.map((l) => (
              <Link key={l.id} href={l.id === "global" ? "/wire" : `/wire?lens=${l.id}`} style={{ flex: 1 }}>
                <div style={{
                  textAlign: "center", padding: "11px 0 9px", fontSize: 13,
                  fontWeight: lens === l.id ? 700 : 550,
                  color: lens === l.id ? "var(--color-ink)" : "var(--color-ink-3)",
                  borderBottom: lens === l.id ? `2px solid ${SURFACE_HUE.wire.solid}` : "2px solid transparent",
                }}>{l.name}</div>
              </Link>
            ))}
          </div>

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
