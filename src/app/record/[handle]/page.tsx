import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark } from "@/components/prim";
import { StandingFigure, Band, StandingInline } from "@/components/Standing";
import { Wall, bandOf } from "@/components/Wall";
import { Credential } from "@/components/Credential";
import { IdentitySquare } from "@/components/IdentitySquare";
import { Spark, Bar, LineChart } from "@/components/charts";
import { BRICKS, MEMBER_BY_HANDLE, ME, VERIFICATIONS, MEMBERSHIPS, SOCIETIES, ACTIVE } from "@/lib/seed";
import { standingOf, settledTo, domainsWorked, earnedFace } from "@/lib/standing";
import { mutuals, route, neighbours, other, sharesRoom } from "@/lib/network";
import { DOMAIN_BY_ID, NOW, DAY } from "@/lib/taxonomy";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { date, dateLong, ago, totalGbp, gbp, compact } from "@/lib/fmt";

export const dynamic = "force-dynamic";

export default async function Record({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) notFound();
  const isMe = handle === ME;
  const s = standingOf(handle);
  const settled = settledTo(handle);
  const face = earnedFace(s.delivered);
  const shared = isMe ? [] : mutuals(ME, handle);
  const path = isMe ? null : route(ME, handle);
  const rooms = MEMBERSHIPS.filter((x) => x.handle === handle).map((x) => SOCIETIES.find((y) => y.id === x.society)!).filter(Boolean);
  const myRooms = MEMBERSHIPS.filter((x) => x.handle === ME).map((x) => x.society);
  const domains = domainsWorked(handle);
  const verified = BRICKS.filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"));
  const asVerifier = VERIFICATIONS.filter((v) => v.verifier === handle);

  /* Standing over time — a dated series computed from the append-only log. */
  const series = (() => {
    const pts: number[] = [];
    let a = 2, b = 2;
    const ev = [...s.events].sort((x, y) => x.at - y.at);
    for (const e of ev) { if (e.kind === "completion") a += e.weight; else b += e.weight; pts.push(Math.round((a / (a + b)) * 100)); }
    return pts.length > 1 ? pts : [];
  })();

  const visible = m.consent.recordVisibility === "open"
    || isMe
    || (m.consent.recordVisibility === "mutuals" && shared.length > 0)
    || (m.consent.recordVisibility === "society" && rooms.some((r) => myRooms.includes(r.id)));

  return (
    <Shell title={isMe ? "My Record" : m.name} sub={isMe ? "You cannot write on this" : `@${handle}`}>
      <div style={{ display: "grid", gap: 20, maxWidth: 1080 }}>

        <header style={{ display: "grid", gap: 14, paddingBottom: 16, borderBottom: "1px solid var(--color-rule)" }}>
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
            <IdentitySquare handle={handle} size={52} title />
            <div style={{ display: "grid", gap: 5, minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <h1 style={{ fontSize: "var(--t-h1)", fontWeight: 520, letterSpacing: "-0.022em", margin: 0, color: face ? face.ink : undefined }}>{m.name}</h1>
                <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>@{handle}</span>
                {face && <Chip title={`Earned at ${face.tier === 1 ? 75 : face.tier === 2 ? 125 : 200} deliveries verified by other people`}>{face.name} face</Chip>}
                {m.removed && <Chip tone="solid">Removed {date(m.removed.at)}</Chip>}
                {m.restricted && <Chip>Restricted</Chip>}
              </div>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", maxWidth: "68ch" }}>{m.bio}</span>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 3 }}>
                <Micro>{m.kind === "person" ? "Person" : "Organisation"}</Micro>
                <Micro>{m.location}</Micro>
                <Micro>Joined {date(m.joinedAt)}</Micro>
                {m.identityVerified && <Micro style={{ color: "var(--color-ink-2)" }}>Identity checked</Micro>}
                {m.entityVerified && <Micro style={{ color: "var(--color-ink-2)" }}>Entity checked</Micro>}
                {m.credentials.map((c) => <Chip key={c}>{c}</Chip>)}
              </div>
            </div>
          </div>

          {m.removed && (
            <Refusal label="This member was removed">
              {m.removed.reason} Their completed and verified rows remain in place and marked, because deleting them would
              rewrite the record of everybody who dealt with them.
            </Refusal>
          )}

          <div style={{ display: "grid", gap: 8 }}>
            <StandingFigure s={s} size={26} />
            <Band s={s} />
          </div>
        </header>

        {!visible ? (
          <Refusal label="Not readable by you">
            This member set their record to {m.consent.recordVisibility}. You do not clear it.
            The rows exist and they are not hidden from the people who do — consent is a condition on the read, not a deletion.
          </Refusal>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 296px", gap: 20, alignItems: "start" }} className="rec-grid">
            <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
              <section style={{ display: "grid", gap: 8 }}>
                <H level={3} sub="Each row is a job finished and confirmed by somebody other than the person who did it, dated and signed by the party who checked it.">
                  The wall
                </H>
                <Panel pad={false}><Wall handle={handle} sealed={!isMe} /></Panel>
              </section>

              {asVerifier.length > 0 && (
                <section style={{ display: "grid", gap: 8 }}>
                  <H level={3} sub="Attestations this member issued, with their own standing committed to each one.">
                    Work checked for other people
                  </H>
                  <Panel pad={false}>
                    {asVerifier.slice(0, 10).map((v, i) => (
                      <Link key={v.id} href={`/brick/${v.brick}`}>
                        <div className="row-hover" style={{ display: "grid", gridTemplateColumns: "82px minmax(0,1fr) 140px 74px", gap: 14, padding: "0 12px", height: 32, alignItems: "center", borderBottom: "1px solid var(--color-rule-2)" }}>
                          <Fig value={v.brick} size={11.5} />
                          <span style={{ fontSize: 12, color: "var(--color-ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v.note}</span>
                          <MemberName handle={v.subject} size={11.5} squareSize={13} noLink />
                          <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)", textAlign: "right" }}>{date(v.at)}</span>
                        </div>
                      </Link>
                    ))}
                  </Panel>
                  <Micro style={{ color: "var(--color-ink-4)" }}>
                    A verification from the holder of the brick is refused at the write. Reciprocal pairs who repeatedly
                    verify only each other are flagged, and the flag lands on both walls.
                  </Micro>
                </section>
              )}

              {!isMe && (
                <section style={{ display: "grid", gap: 8 }}>
                  <H level={3} sub="Computed from the graph of confirmed work, not from a contacts list.">How you and {m.name.split(" ")[0]} are connected</H>
                  <Panel pad={false}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid var(--color-rule-2)" }}>
                      <div style={{ padding: "11px 12px", borderRight: "1px solid var(--color-rule-2)" }}>
                        <Fig value={shared.length} size={19} weight={560} />
                        <Micro>shared counterparties</Micro>
                      </div>
                      <div style={{ padding: "11px 12px" }}>
                        <Fig value={path ? path.length : "—"} size={19} weight={560} />
                        <Micro>{path ? (path.length === 1 ? "step — you have worked together" : "steps between you") : "no route through confirmed work"}</Micro>
                      </div>
                    </div>
                    {path && path.length > 0 ? (
                      <div style={{ padding: 12, display: "grid", gap: 10 }}>
                        {path.map((st, i) => (
                          <div key={i} style={{ display: "grid", gap: 5, borderLeft: "2px solid var(--color-rule)", paddingLeft: 10 }}>
                            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                              <MemberName handle={st.from} size={12.5} squareSize={15} />
                              <Micro as="span" style={{ color: "var(--color-ink-4)" }}>→</Micro>
                              <MemberName handle={st.to} size={12.5} squareSize={15} />
                            </div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                              {st.edge.bricks.slice(0, 3).map((bb) => (
                                <Link key={bb.code} href={`/brick/${bb.code}`}>
                                  <span style={{ display: "inline-flex", gap: 6, alignItems: "baseline" }}>
                                    <Fig value={bb.code} size={10.5} />
                                    <Money gbp={bb.gbp} size={10.5} weight={400} />
                                    <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{date(bb.at)}</span>
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: 12 }}>
                        <Refusal label="No route">
                          Nothing in the map connects you. A line exists only where a job between two parties was finished
                          and confirmed by a third — there is no such chain between you two, and nothing weaker will be drawn.
                        </Refusal>
                      </div>
                    )}
                    {shared.length > 0 && (
                      <div style={{ padding: 12, borderTop: "1px solid var(--color-rule-2)", display: "grid", gap: 7 }}>
                        <Micro>Every one of these is a door into another record</Micro>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          {shared.map((h) => <MemberName key={h} handle={h} size={12} squareSize={14} />)}
                        </div>
                      </div>
                    )}
                  </Panel>
                </section>
              )}
            </div>

            <aside style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <Panel pad={false}>
                <PanelHead title="The denominator" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                  <Cell v={s.delivered} l="delivered" />
                  <Cell v={s.failed} l="failed" />
                  <Cell v={s.distinctVerifiers} l="distinct verifiers" />
                  <Cell v={s.distinctCounterparties} l="counterparties" />
                  <Cell v={compact(settled.gbp)} l="settled to them" prefix="£" />
                  <Cell v={domains.length} l="domains worked" />
                </div>
                <div style={{ padding: "10px 12px", borderTop: "1px solid var(--color-rule-2)" }}>
                  <Micro style={{ color: "var(--color-ink-4)", lineHeight: 1.5 }}>
                    The k-th delivery to the same counterparty is worth 1/k. Weighted total{" "}
                    <span className="fig">{s.weightedDelivered.toFixed(2)}</span> against {s.delivered} raw.
                  </Micro>
                </div>
              </Panel>

              {series.length > 1 && (
                <Panel pad={false}>
                  <PanelHead title="Standing over time" />
                  <div style={{ padding: 12 }}>
                    <LineChart values={series} labels={[date(s.events[0].at), date(s.events[s.events.length - 1].at)]}
                      declares="posterior mean after each event in the append-only log" height={48} />
                  </div>
                </Panel>
              )}

              {domains.length > 0 && (
                <Panel pad={false}>
                  <PanelHead title="Breadth" sub={`${domains.length} domains`} />
                  {domains.map((d) => {
                    const n = verified.filter((b) => b.domain === d).length;
                    return (
                      <div key={d} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 40px 26px", gap: 8, alignItems: "center", padding: "6px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                        <span style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{DOMAIN_BY_ID[d as keyof typeof DOMAIN_BY_ID].name}</span>
                        <Bar value={n} max={Math.max(...domains.map((x) => verified.filter((b) => b.domain === x).length))} width={40} />
                        <Fig value={n} size={11} dim />
                      </div>
                    );
                  })}
                </Panel>
              )}

              <Credential handle={handle} isMe={isMe} />

              {rooms.length > 0 && (
                <Panel pad={false}>
                  <PanelHead title="Societies" />
                  {rooms.map((r) => {
                    const hidden = r.hideMembers && !myRooms.includes(r.id);
                    return hidden ? (
                      <div key={r.id} style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                        <Micro style={{ color: "var(--color-ink-4)" }}>A room that hides its membership</Micro>
                      </div>
                    ) : (
                      <Link key={r.id} href={`/society/${r.id}`}>
                        <div className="row-hover" style={{ padding: "8px 12px", borderBottom: "1px solid var(--color-rule-2)", fontSize: 12 }}>{r.name}</div>
                      </Link>
                    );
                  })}
                </Panel>
              )}

              <Panel pad={false}>
                <PanelHead title="The personal card" />
                <div style={{ padding: 12, display: "grid", gap: 8 }}>
                  {m.personal ? (
                    <>
                      <Micro style={{ color: "var(--color-ink-3)" }}>
                        A second page, visible separately from this one, for what no record can observe.
                      </Micro>
                      <Btn href={`/life/${handle}`} full>Open the personal card</Btn>
                    </>
                  ) : (
                    <Micro style={{ color: "var(--color-ink-3)" }}>
                      {m.name} has not composed one. That is a choice, not a gap.
                    </Micro>
                  )}
                </div>
              </Panel>
            </aside>
          </div>
        )}
      </div>
      <style>{`
        @media (max-width: 1000px) { .rec-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 760px) { .wall-row { grid-template-columns: 74px minmax(0,1fr) 70px !important; } .wall-row > :nth-child(4), .wall-row > :nth-child(5) { display: none; } }
      `}</style>
    </Shell>
  );
}

function Cell({ v, l, prefix }: { v: number | string; l: string; prefix?: string }) {
  return (
    <div style={{ padding: "10px 12px", borderRight: "1px solid var(--color-rule-2)", borderBottom: "1px solid var(--color-rule-2)" }}>
      <Fig value={v} size={17} weight={560} prefix={prefix} />
      <Micro>{l}</Micro>
    </div>
  );
}
