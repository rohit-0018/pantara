import * as React from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Refusal, Empty, MemberName, Seal } from "@/components/prim";
import { IdentitySquare } from "@/components/IdentitySquare";
import { StandingInline, StandingFigure } from "@/components/Standing";
import { LineChart, Bar, Spark } from "@/components/charts";
import { board, bands, entries, unranked, FACE_LADDER, DOMAIN_IDS, type BoardId } from "@/lib/race";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { compact, gbp, date, ordinal } from "@/lib/fmt";
import { standingOf } from "@/lib/standing";
import { ME } from "@/lib/seed";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

const BOARDS: { id: BoardId; name: string; quantity: string; gloss: string }[] = [
  { id: "height", name: "Height", quantity: "Bricks completed", gloss: "Verified deliveries. Nothing else counts, and nothing you can do alone moves this." },
  { id: "breadth", name: "Breadth", quantity: "Distinct domains", gloss: "How many different fields a member has delivered verified work in." },
  { id: "flow", name: "Flow", quantity: "Settled cash", gloss: "Consideration that actually released, not consideration agreed." },
];

export default async function Race({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const which = (one(sp, "b") ?? "height") as BoardId;
  const weighted = one(sp, "w") === "1";

  const all = entries();
  const list = board(which, weighted);
  const top = list.slice(0, 3);
  const bs = bands(list, which);
  const none = unranked();
  const meRank = list.findIndex((e) => e.handle === ME);

  return (
    <Shell title="The Race" sub="A position moves only when somebody else confirms" wide flush>
      {/* The podium, on the inverted block. */}
      <div style={{ background: "var(--color-block)", color: "var(--color-oink)", padding: "20px 16px 26px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "grid", gap: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 5 }}>
              <h1 style={{ fontSize: "var(--t-h1)", fontWeight: 520, letterSpacing: "-0.022em", margin: 0, color: "var(--color-oink)" }}>
                Three boards, three quantities
              </h1>
              <span style={{ fontSize: 12.5, color: "var(--color-oink-2)", maxWidth: "78ch" }}>
                They are three shapes rather than one table with three filters, because height, breadth and flow are not
                the same kind of fact and ranking them in the same rows would suggest they are.
              </span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {BOARDS.map((b) => (
                <Link key={b.id} href={`/race?b=${b.id}${weighted ? "&w=1" : ""}`}>
                  <span style={{
                    display: "inline-flex", flexDirection: "column", gap: 2, padding: "7px 12px",
                    border: `1px solid ${which === b.id ? "var(--color-oink)" : "var(--color-orule)"}`,
                    background: which === b.id ? "var(--color-oink)" : "transparent",
                    color: which === b.id ? "var(--color-block)" : "var(--color-oink-2)",
                  }}>
                    <span style={{ fontSize: 12.5, fontWeight: 560 }}>{b.name}</span>
                    <span className="micro" style={{ color: which === b.id ? "var(--color-ink-2)" : "var(--color-oink-3)" }}>{b.quantity}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <Micro style={{ color: "var(--color-oink-3)" }}>{BOARDS.find((b) => b.id === which)!.gloss}</Micro>

          {/* Shape 1: height is a column. */}
          {which === "height" && (
            <figure style={{ margin: 0, display: "grid", gap: 12 }} data-figure="verified deliveries, top three, with the distinct-verifier count">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, alignItems: "end", minHeight: 180 }}>
                {[top[1], top[0], top[2]].filter(Boolean).map((e, i) => {
                  const place = e === top[0] ? 1 : e === top[1] ? 2 : 3;
                  const h = (e.height / (top[0]?.height || 1)) * 150;
                  return (
                    <Link key={e.handle} href={`/record/${e.handle}`}>
                      <div style={{ display: "grid", gap: 8, justifyItems: "center", alignContent: "end" }}>
                        <IdentitySquare handle={e.handle} size={30} />
                        <span style={{ fontSize: 12.5, fontWeight: 560, color: e.face ? e.face.ink : "var(--color-oink)", textAlign: "center" }}>{e.name}</span>
                        <span className="fig" style={{ fontSize: 22, fontWeight: 560, color: "var(--color-oink)" }}>{e.height}</span>
                        <span style={{ width: "100%", height: Math.max(14, h), background: place === 1 ? "var(--color-oink)" : "var(--color-oink-3)", display: "block" }} />
                        <span style={{ display: "flex", gap: 10 }}>
                          <Micro as="span" style={{ color: "var(--color-oink-3)" }}>{ordinal(place)}</Micro>
                          <Micro as="span" style={{ color: "var(--color-oink-3)" }}>{e.verifiers} verifiers</Micro>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <figcaption><Micro data-declares="verified deliveries" style={{ color: "var(--color-oink-3)", fontSize: 9.5 }}>draws · verified deliveries, with the count of separate people who checked them</Micro></figcaption>
            </figure>
          )}

          {/* Shape 2: breadth is a coverage matrix. */}
          {which === "breadth" && (
            <figure style={{ margin: 0, display: "grid", gap: 10, overflowX: "auto" }} data-figure="domains in which each member holds verified work">
              <div style={{ display: "grid", gridTemplateColumns: `170px repeat(${DOMAIN_IDS.length}, 24px)`, gap: 3, minWidth: 480 }}>
                <span />
                {DOMAIN_IDS.map((d) => (
                  <span key={d} className="fig" style={{ fontSize: 9, color: "var(--color-oink-3)", textAlign: "center" }}>{d}</span>
                ))}
                {list.slice(0, 14).map((e) => (
                  <React.Fragment key={e.handle}>
                    <Link href={`/record/${e.handle}`}>
                      <span style={{ display: "inline-flex", gap: 7, alignItems: "center", minWidth: 0 }}>
                        <IdentitySquare handle={e.handle} size={14} />
                        <span style={{ fontSize: 11.5, color: e.face ? e.face.ink : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                      </span>
                    </Link>
                    {DOMAIN_IDS.map((d) => (
                      <span key={d} title={`${e.name} · ${DOMAIN_BY_ID[d].name}`} style={{
                        height: 16, background: e.domains.includes(d) ? "var(--color-oink)" : "transparent",
                        border: e.domains.includes(d) ? "none" : "1px solid var(--color-orule)",
                      }} />
                    ))}
                  </React.Fragment>
                ))}
              </div>
              <figcaption><Micro data-declares="domains with verified work, per member" style={{ color: "var(--color-oink-3)", fontSize: 9.5 }}>draws · domains in which each member holds verified work</Micro></figcaption>
            </figure>
          )}

          {/* Shape 3: flow is a river. */}
          {which === "flow" && (
            <figure style={{ margin: 0, display: "grid", gap: 8 }} data-figure="settled consideration released to each member">
              {list.slice(0, 10).map((e) => (
                <Link key={e.handle} href={`/record/${e.handle}`}>
                  <div style={{ display: "grid", gridTemplateColumns: "180px minmax(0,1fr) 92px", gap: 12, alignItems: "center" }}>
                    <span style={{ display: "inline-flex", gap: 7, alignItems: "center", minWidth: 0 }}>
                      <IdentitySquare handle={e.handle} size={14} />
                      <span style={{ fontSize: 11.5, color: e.face ? e.face.ink : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                    </span>
                    <span style={{ height: 14, background: "var(--color-block-2)", display: "block" }}>
                      <span style={{ display: "block", height: "100%", width: `${(e.flow / (list[0]?.flow || 1)) * 100}%`, background: "var(--color-oink)" }} />
                    </span>
                    <span className="fig" style={{ fontSize: 12, color: "var(--color-oink)", textAlign: "right" }}>£{compact(e.flow)}</span>
                  </div>
                </Link>
              ))}
              <figcaption><Micro data-declares="settled consideration released" style={{ color: "var(--color-oink-3)", fontSize: 9.5 }}>draws · consideration that actually released, per member</Micro></figcaption>
            </figure>
          )}
        </div>
      </div>

      <div style={{ padding: "20px 16px 64px", maxWidth: 1320, margin: "0 auto", display: "grid", gap: 22 }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 300px", gap: 20, alignItems: "start" }} className="race-grid">
          <section style={{ display: "grid", gap: 10, minWidth: 0 }}>
            <H level={3} sub="Below the top the field is cut at the largest real gaps in the distribution rather than at fixed positions, so a band means something about the field and not about a round number."
              right={which === "height" ? (
                <Link href={`/race?b=height${weighted ? "" : "&w=1"}`}>
                  <Chip active={weighted} title="The k-th delivery to the same counterparty is worth 1/k. This weighting governs the standing score; carrying it into board height changes the order.">
                    1/k weighting {weighted ? "on" : "off"}
                  </Chip>
                </Link>
              ) : undefined}>
              The field
            </H>
            <Panel pad={false}>
              <div className="race-row" style={{ display: "grid", gridTemplateColumns: "44px minmax(0,1fr) 96px 96px 108px 132px", gap: 12, padding: "0 12px", height: 28, alignItems: "center", background: "var(--color-recess)", borderBottom: "1px solid var(--color-rule)" }}>
                <Micro>Rank</Micro><Micro>Member</Micro>
                <Micro style={{ textAlign: "right" }}>{which === "height" ? "Verified" : which === "breadth" ? "Domains" : "Settled"}</Micro>
                <Micro style={{ textAlign: "right" }}>Verifiers</Micro>
                <Micro style={{ textAlign: "right" }} className="hide-md">Standing</Micro>
                <Micro className="hide-md">Evidence width</Micro>
              </div>
              {list.slice(0, 40).map((e, i) => {
                const bandStart = bs.find((b) => b.from === i);
                return (
                  <div key={e.handle}>
                    {bandStart && (
                      <div style={{ padding: "8px 12px 5px", background: "var(--color-canvas)", borderBottom: "1px solid var(--color-rule-2)", display: "flex", gap: 10, alignItems: "baseline" }}>
                        <Micro style={{ color: "var(--color-ink)" }}>Band {bandStart.hi} — {bandStart.lo}</Micro>
                        <span style={{ fontSize: 11, color: "var(--color-ink-3)" }}>cut at a real gap in the distribution</span>
                      </div>
                    )}
                    <Link href={`/record/${e.handle}`}>
                      <div className="race-row row-hover" style={{
                        display: "grid", gridTemplateColumns: "44px minmax(0,1fr) 96px 96px 108px 132px",
                        gap: 12, padding: "0 12px", height: 34, alignItems: "center",
                        borderBottom: "1px solid var(--color-rule-2)",
                        background: e.handle === ME ? "var(--color-recess)" : undefined,
                      }}>
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{i + 1}</span>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0 }}>
                          <IdentitySquare handle={e.handle} size={16} />
                          <span style={{ fontSize: 12.5, fontWeight: 500, color: e.face ? e.face.ink : undefined, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                          {e.face && <Micro as="span" style={{ color: e.face.ink }}>{e.face.name}</Micro>}
                        </span>
                        <span style={{ textAlign: "right" }}>
                          <Fig size={12.5} weight={560}
                            value={which === "height" ? (weighted ? e.weightedHeight.toFixed(1) : e.height) : which === "breadth" ? e.breadth : compact(e.flow)}
                            prefix={which === "flow" ? "£" : undefined} />
                        </span>
                        <span style={{ textAlign: "right" }}><Fig value={e.verifiers} size={12} dim /></span>
                        <span className="hide-md" style={{ textAlign: "right" }}><Fig value={e.standing.score} size={12} /></span>
                        <span className="hide-md" title={`90% credible interval ${e.standing.lo}–${e.standing.hi}`}>
                          <span style={{ position: "relative", display: "block", height: 4, background: "var(--color-rule-2)", width: 120 }}>
                            <span style={{ position: "absolute", left: `${e.standing.lo}%`, width: `${Math.max(1, e.standing.hi - e.standing.lo)}%`, top: 0, bottom: 0, background: "var(--color-ink-4)" }} />
                            <span style={{ position: "absolute", left: `${e.standing.score}%`, top: -2, bottom: -2, width: 2, background: "var(--color-ink)" }} />
                          </span>
                        </span>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </Panel>
            <Micro style={{ color: "var(--color-ink-4)", lineHeight: 1.6 }}>
              Each position carries the width of its own evidence, so a thin record and a thick one do not read alike.
              The bar is the 90% credible interval of a Beta posterior; the tick is its mean.
            </Micro>
          </section>

          <aside style={{ display: "grid", gap: 12, alignContent: "start" }}>
            <Panel pad={false}>
              <PanelHead title="Earned faces" sub="verified by other people" />
              {FACE_LADDER.map((f) => {
                const holders = all.filter((e) => e.height >= f.at).length;
                return (
                  <div key={f.tier} style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "10px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                    <span style={{ width: 10, height: 10, background: f.ink, display: "block" }} />
                    <span style={{ display: "grid", gap: 1 }}>
                      <span style={{ fontSize: 12.5, color: f.ink, fontWeight: 520 }}>{f.name}</span>
                      <Micro>at {f.at} deliveries</Micro>
                    </span>
                    <span style={{ textAlign: "right" }}>
                      <Fig value={holders} size={13} weight={560} dim={holders === 0} />
                      <Micro>{holders === 1 ? "member" : "members"}</Micro>
                    </span>
                  </div>
                );
              })}
              <div style={{ padding: "10px 12px" }}>
                <Micro style={{ color: "var(--color-ink-4)", lineHeight: 1.55 }}>
                  A face changes the ink on a member's name wherever it appears. These three colours sit outside the reach
                  of the trust signature — none of them is the seal, and none of them can be bought.
                </Micro>
              </div>
            </Panel>

            <Panel pad={false}>
              <PanelHead title="No position without a record" />
              <div style={{ padding: 12, display: "grid", gap: 8 }}>
                <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <Fig value={none.length} size={19} weight={560} />
                  <Micro as="span">members hold no rank</Micro>
                </span>
                <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  They have zero verified deliveries. They are not ranked last and they are never shown a near miss,
                  because an absent history and a poor one are different facts.
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {none.slice(0, 5).map((m) => <MemberName key={m.handle} handle={m.handle} size={11.5} squareSize={14} />)}
                </div>
              </div>
            </Panel>

            <Panel pad={false}>
              <PanelHead title="What no board reads" />
              <div style={{ padding: 12, display: "grid", gap: 7 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {["login", "post", "follow", "reply", "message", "like", "day present", "tier", "payment"].map((x) => (
                    <span key={x} className="micro" style={{ padding: "2px 6px", border: "1px solid var(--color-rule)", color: "var(--color-ink-4)", textDecoration: "line-through" }}>{x}</span>
                  ))}
                </div>
                <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  A board ranks only on inputs the ranked member cannot produce alone. Tier may enter a queue order; it
                  never enters a score and never changes a position here.
                </span>
              </div>
            </Panel>

            {meRank >= 0 && (
              <Panel pad={false}>
                <PanelHead title="You" />
                <div style={{ padding: 12, display: "grid", gap: 8 }}>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <Fig value={ordinal(meRank + 1)} size={19} weight={560} />
                    <Micro as="span">of {list.length} ranked on {BOARDS.find((b) => b.id === which)!.name.toLowerCase()}</Micro>
                  </span>
                  <StandingFigure s={standingOf(ME)} size={17} />
                </div>
              </Panel>
            )}
          </aside>
        </div>
      </div>
      <style>{`
        @media (max-width: 1000px) { .race-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 880px) { .race-row { grid-template-columns: 40px minmax(0,1fr) 80px 72px !important; } }
      `}</style>
    </Shell>
  );
}
