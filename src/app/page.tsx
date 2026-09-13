import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf, Tile } from "@/components/Room";
import { SpringNum, Dial, StackBar, Deplete, Area, Columns, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Label, Btn, Chip, H, MemberName, Seal, StateMark, DomainMark, Panel } from "@/components/prim";
import { Icon, type IconName } from "@/components/icons";
import { IdentitySquare } from "@/components/IdentitySquare";
import { SURFACES, JOBS, TOTAL_OBJECTIVES } from "@/lib/surfaces";
import { SURFACE_STATUS, OBJECTIVES, TOTALS } from "@/lib/manifest";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE, STATE_MEANS } from "@/lib/palette";
import { BRICKS, ME, MEMBER_BY_HANDLE, VENTURES, SOCIETIES, ACTIVE } from "@/lib/seed";
import { NOW, DAY, DOMAIN_BY_ID, DOMAINS } from "@/lib/taxonomy";
import { standingOf } from "@/lib/standing";
import { edges } from "@/lib/network";
import { settledSeries, priceReference } from "@/lib/consensus";
import { totalGbp, until, date } from "@/lib/fmt";
import type { BrickState } from "@/lib/types";

export const dynamic = "force-dynamic";

const LOOP: { state: BrickState; who: string }[] = [
  { state: "open", who: "Anyone can take it" },
  { state: "held", who: "One person now owns the clock" },
  { state: "delivered", who: "They say it is done" },
  { state: "verified", who: "Somebody who is not them agrees" },
  { state: "settled", who: "The money moves" },
];

export default function Home() {
  const s = standingOf(ME);
  const mine = BRICKS.filter((b) => b.holder === ME && ["held", "delivered", "disputed"].includes(b.state))
    .sort((a, z) => a.deadline - z.deadline);
  const open = BRICKS.filter((b) => b.state === "open");
  const openNow = open.sort((a, z) => z.opens - a.opens).slice(0, 10);
  const settled = BRICKS.filter((b) => b.state === "settled");
  const settledValue = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const withRecord = ACTIVE.filter((m) => standingOf(m.handle).delivered > 0).length;
  const series = settledSeries(null, 24);

  const byState = (["open", "held", "delivered", "verified", "settled"] as BrickState[]).map((st) => ({
    label: STATE_HUE[st].label,
    value: BRICKS.filter((b) => b.state === st).length,
    hue: STATE_HUE[st].solid,
  }));

  const byDomain = DOMAINS.map((d) => ({
    label: d.id,
    value: open.filter((b) => b.domain === d.id).length,
    hue: DOMAIN_HUE[d.id].solid,
  })).sort((a, z) => z.value - a.value);

  const built = SURFACES.filter((x) => SURFACE_STATUS[x.slug].status === "built").length;
  const partial = SURFACES.filter((x) => SURFACE_STATUS[x.slug].status === "partial").length;

  return (
    <Shell title="Home" wide>
      <div style={{ display: "grid", gap: "var(--room-y)", paddingTop: 6 }}>

        {/* ── The hero room ─────────────────────────────────────────────── */}
        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 34 }}>
            <div style={{ display: "grid", gap: 22, maxWidth: 1000 }}>
              <Reveal>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 9, height: 32, padding: "0 14px", borderRadius: 99, background: "rgba(255,255,255,.09)", fontSize: 13, fontWeight: 600 }}>
                  <Seal size={15} />
                  Nobody scores their own work
                </span>
              </Reveal>
              <Reveal delay={0.06}>
                <h1 className="display display-tight" style={{ fontSize: "clamp(40px, 7.4vw, 104px)" }}>
                  Say what you want.<br />
                  Take what you can do.<br />
                  <span style={{ color: "var(--color-brand)" }}>Get it confirmed.</span>
                </h1>
              </Reveal>
              <Reveal delay={0.12}>
                <p style={{ fontSize: "clamp(15px, 1.5vw, 19px)", color: "var(--color-oink-2)", maxWidth: "54ch", lineHeight: 1.45 }}>
                  A market where every piece of work carries a price, a deadline and a name — and nothing
                  counts until somebody other than the person who did it says so.
                </p>
              </Reveal>
              <Reveal delay={0.18}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Btn href="/market" tone="brand" size="lg">Browse the market</Btn>
                  <Btn href="/analyst" size="lg" tone="ghost">Describe what you need</Btn>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.24}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 18, borderTop: "1px solid var(--color-oline)", paddingTop: 26 }}>
                <HeroFig value={open.length} label="jobs open right now" hue="var(--color-brand)" />
                <HeroFig value={settledValue} label="settled and paid" prefix="£" compact hue="var(--color-verified)" />
                <HeroFig value={withRecord} label="people with a record" hue="var(--color-d-it)" />
                <HeroFig value={edges().length} label="confirmed working relationships" hue="var(--color-d-fe)" />
              </div>
            </Reveal>
          </div>
        </Room>

        {/* ── How it works, drawn ───────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 20 }}>
          <H level={2} sub="Five states. A job moves right only when somebody else moves it.">How a job travels</H>
          <Stagger className="loop" style={{ display: "grid", gridTemplateColumns: `repeat(${LOOP.length}, minmax(0,1fr))`, gap: 12 }} gap={0.07}>
            {LOOP.map((l, i) => {
              const h = STATE_HUE[l.state];
              const n = BRICKS.filter((b) => b.state === l.state).length;
              return (
                <StaggerItem key={l.state}>
                  <Link href={`/market?s=${l.state}`}>
                    <div className="hoverable" style={{
                      background: h.room, color: h.deep, borderRadius: "var(--r-card)", padding: 18,
                      display: "grid", gap: 10, alignContent: "start", minHeight: 156, position: "relative",
                    }}>
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ width: 26, height: 26, borderRadius: 99, background: h.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }} className="fig">{i + 1}</span>
                        {i < LOOP.length - 1 && (
                          <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden className="loop-arrow" style={{ opacity: 0.4 }}>
                            <path d="M1 6h15M11.5 1.5L16.5 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.022em" }}>{h.label}</span>
                      <span style={{ fontSize: 12.5, lineHeight: 1.4, color: "var(--room-ink-2)" }}>{STATE_MEANS[l.state]}</span>
                      <span style={{ marginTop: "auto", display: "flex", alignItems: "baseline", gap: 6 }}>
                        <SpringNum value={n} size={22} weight={700} />
                        <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>now</span>
                      </span>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>

        {/* ── Waiting on you ────────────────────────────────────────────── */}
        {mine.length > 0 && (
          <Shelf title="Waiting on you" sub={`${mine.length} jobs you took on, soonest first`}
            right={<Btn href="/work" size="sm">Open My Work</Btn>}>
            {mine.slice(0, 10).map((b) => {
              const h = DOMAIN_HUE[b.domain];
              const u = until(b.deadline);
              const totalDays = Math.max(1, Math.round((b.deadline - (b.claimedAt ?? b.postedAt)) / DAY));
              return (
                <Tile key={b.code} href={`/brick/${b.code}`} hue={h} title={b.title}
                  mark={<StateMark state={b.state} size="sm" />}
                  figure={
                    b.state === "held" ? (
                      <div style={{ display: "grid", gap: 7 }}>
                        <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} />
                        <span style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                          <SpringNum value={Math.abs(u.days)} size={22} weight={800} display
                            tone={u.overdue ? "var(--color-disputed)" : undefined} />
                          <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{u.overdue ? "days over" : "days left"}</span>
                        </span>
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--room-ink-2)", lineHeight: 1.4 }}>
                        {b.state === "delivered"
                          ? `Waiting on ${b.verifier ? MEMBER_BY_HANDLE[b.verifier]?.name.split(" ")[0] : "a verifier"}`
                          : "Frozen until a person decides"}
                      </span>
                    )
                  }
                />
              );
            })}
          </Shelf>
        )}

        {/* ── Open right now ────────────────────────────────────────────── */}
        <Shelf title="Open right now" sub="Most looked at this week"
          right={<Btn href="/market" size="sm">See all {open.length}</Btn>}>
          {openNow.map((b) => {
            const h = DOMAIN_HUE[b.domain];
            return (
              <Tile key={b.code} href={`/brick/${b.code}`} hue={h} title={b.title}
                mark={<DomainMark id={b.domain} size={26} />}
                sub={`${DOMAIN_BY_ID[b.domain].name} · ${b.opens} opens`}
                figure={<SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={30} weight={800} display />}
              />
            );
          })}
        </Shelf>

        {/* ── What is in the market, drawn ──────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)", gap: 20 }} className="home-2">
          <Room tone="paper" style={{ borderRadius: "var(--r-room)" }}>
            <div style={{ display: "grid", gap: 22 }}>
              <H level={3} sub="Median settled price per week, across every kind of work.">The market, over six months</H>
              <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={120} hue="var(--color-brand)" />
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Open work by field</Label>
                <Columns items={byDomain.slice(0, 12)} height={92} />
              </div>
            </div>
          </Room>

          <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
            <Room tone="hue" hue={SURFACE_HUE.record} style={{ borderRadius: "var(--r-room)" }}>
              <div style={{ display: "grid", gap: 18, justifyItems: "center", textAlign: "center" }}>
                <Label tone={SURFACE_HUE.record.deep}>Your standing</Label>
                <Dial score={s.score} lo={s.lo} hi={s.hi} size={148}
                  tone={SURFACE_HUE.record.solid} label="out of 100"
                  sub={`${s.lo}–${s.hi} at 90%`} empty={s.delivered === 0} />
                <div style={{ display: "flex", gap: 18 }}>
                  <Mini v={s.delivered} l="delivered" />
                  <Mini v={s.distinctVerifiers} l="verifiers" />
                  <Mini v={s.failed} l="failed" />
                </div>
                <Btn href="/record" size="sm">Open your record</Btn>
              </div>
            </Room>

            <Room tone="paper" style={{ borderRadius: "var(--r-room)" }}>
              <div style={{ display: "grid", gap: 14 }}>
                <H level={3}>Every job on Pantara</H>
                <StackBar showLegend parts={byState} height={16} />
              </div>
            </Room>
          </div>
        </div>

        {/* ── Every place ───────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 22 }}>
          <H level={2} sub={`Seventeen places and ${TOTAL_OBJECTIVES} numbered objectives behind them. Every objective has a line in MANIFEST.tsv, and this page reads the same tallies — so the two cannot disagree.`}
            right={
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <Chip hue={STATE_HUE.verified} count={TOTALS.built}>Built</Chip>
                <Chip hue={STATE_HUE.delivered} count={TOTALS.partial}>Partial</Chip>
                <Chip count={TOTALS.absent}>Stated absent</Chip>
              </div>
            }>
            Every place in Pantara
          </H>
          {JOBS.map((job) => {
            const items = SURFACES.filter((x) => x.job === job);
            if (!items.length) return null;
            return (
              <div key={job} style={{ display: "grid", gap: 12 }}>
                <Label>{job}</Label>
                <Stagger style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(236px, 1fr))", gap: 12 }}>
                  {items.map((x) => {
                    const h = SURFACE_HUE[x.slug];
                    const st = SURFACE_STATUS[x.slug].status;
                    const live = st !== "absent";
                    const inner = (
                      <div className={live ? "hoverable" : undefined} style={{
                        background: live ? h.room : "var(--color-sunk)",
                        color: live ? h.deep : "var(--color-ink-3)",
                        borderRadius: "var(--r-card)", padding: 18, display: "grid", gap: 9,
                        minHeight: 148, alignContent: "start", position: "relative", overflow: "hidden",
                        opacity: live ? 1 : 0.78,
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <span style={{
                            width: 36, height: 36, borderRadius: 11,
                            background: live ? h.solid : "var(--color-ink-4)", color: "#fff",
                            display: "grid", placeItems: "center",
                          }}><Icon name={x.icon as IconName} size={19} /></span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600, color: "var(--room-ink-2)" }}>
                            <span style={{
                              width: 7, height: 7, borderRadius: 99,
                              background: st === "built" ? "var(--color-verified)" : st === "partial" ? "var(--color-delivered)" : "transparent",
                              boxShadow: st === "absent" ? "inset 0 0 0 1.5px var(--color-ink-4)" : undefined,
                            }} />
                            {st === "built" ? "Built" : st === "partial" ? "Partial" : "Not yet"}
                          </span>
                        </div>
                        <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.022em" }}>{x.name}</span>
                        <span style={{ fontSize: 12.5, lineHeight: 1.42, color: "var(--room-ink-2)" }}>{x.plain}</span>
                        <span style={{ marginTop: "auto", display: "flex", gap: 4, alignItems: "center" }}>
                          {(() => {
                            const o = OBJECTIVES[x.slug];
                            return (
                              <>
                                <span style={{ display: "flex", height: 5, width: 74, borderRadius: 99, overflow: "hidden", gap: 1.5 }}>
                                  <span style={{ flex: o.built, background: "var(--color-verified)" }} />
                                  {o.partial > 0 && <span style={{ flex: o.partial, background: "var(--color-delivered)" }} />}
                                  {o.absent > 0 && <span style={{ flex: o.absent, background: "var(--color-ink-4)" }} />}
                                </span>
                                <span className="fig" style={{ fontSize: 10.5, color: "var(--room-ink-3)" }}>{o.built}/{x.objectives}</span>
                              </>
                            );
                          })()}
                        </span>
                      </div>
                    );
                    return (
                      <StaggerItem key={x.slug}>
                        {live ? <Link href={`/${x.slug}`}>{inner}</Link> : inner}
                      </StaggerItem>
                    );
                  })}
                </Stagger>
              </div>
            );
          })}
        </section>
      </div>

      <style>{`
        @media (max-width: 1000px) { .home-2 { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 860px) { .loop { grid-template-columns: repeat(2, minmax(0,1fr)) !important; } .loop-arrow { display: none; } }
        @media (max-width: 520px) { .loop { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function HeroFig({ value, label, prefix, compact, hue }: { value: number; label: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 5 }}>
      <SpringNum value={value} prefix={prefix} compact={compact} size={44} weight={800} tone={hue} display />
      <span style={{ fontSize: 12.5, color: "var(--color-oink-2)", maxWidth: "22ch", lineHeight: 1.35 }}>{label}</span>
    </div>
  );
}

function Mini({ v, l }: { v: number; l: string }) {
  return (
    <span style={{ display: "grid", gap: 1, justifyItems: "center" }}>
      <SpringNum value={v} size={17} weight={700} />
      <span style={{ fontSize: 11, color: "var(--room-ink-2)" }}>{l}</span>
    </span>
  );
}
