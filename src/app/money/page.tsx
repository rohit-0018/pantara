import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money as M, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { Bar, Flow } from "@/components/charts";
import { Export } from "@/components/Export";
import { BRICKS, ME, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds, CASCADE } from "@/lib/money";
import { date, gbp, totalGbp, compact, ago } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import type { AssetKind } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function MoneyPage() {
  const p = positionOf(ME);
  const deferred = deferredPositions(ME);
  const unwound = unwindings(ME);
  const disputes = disputeHolds(ME);
  const ex = exportRows(ME);

  const cascadeBrick = BRICKS.filter((b) => b.state === "settled" && (b.holder === ME || b.issuer === ME))
    .sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0]
    ?? BRICKS.filter((b) => b.state === "settled").sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0];
  const cascade = cascadeOf(cascadeBrick);

  const figures = [
    { k: "owed", label: "Owed to you", v: p.owed, why: "Delivered, and not yet released." },
    { k: "owing", label: "Owing by you", v: p.owing, why: "Delivered to you, and not yet released by you." },
    { k: "held", label: "Held", v: p.held, why: "Committed against a brick, in escrow Pantara cannot reach." },
    { k: "settled", label: "Settled", v: p.settled, why: "Released, netted across both directions." },
  ];

  const assets = Object.keys(p.byAsset) as AssetKind[];

  return (
    <Shell title="Money" sub="Four figures and a net, computed at read time">
      <div style={{ display: "grid", gap: 20, maxWidth: 1080 }}>
        <H level={1} sub="What you are owed, what you owe, what has been paid, and what is held until somebody other than the two parties confirms the work. Payment need not be cash — equity, tokens, a share of what the work earns and introductions all settle here.">
          The position
        </H>

        {/* The four figures and the total */}
        <Panel pad={false}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }} className="fig4">
            {figures.map((f) => (
              <div key={f.k} style={{ padding: "14px 14px", borderRight: "1px solid var(--color-rule-2)", display: "grid", gap: 4 }}>
                <M gbp={f.v} size={24} />
                <Micro>{f.label}</Micro>
                <span style={{ fontSize: 11, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{f.why}</span>
              </div>
            ))}
          </div>
          <div style={{ padding: "12px 14px", borderTop: "1px solid var(--color-rule)", background: "var(--color-recess)", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <Micro>Net · settled + owed − owing</Micro>
            <M gbp={p.net} size={21} />
          </div>
        </Panel>

        {/* Multi-asset positions */}
        <section style={{ display: "grid", gap: 8 }}>
          <H level={3} sub="Each component of a price is held as structured data with its own release conditions. A token line and a cash line are not the same instrument and are not added together without saying so.">
            By asset
          </H>
          <Panel pad={false}>
            <div className="asset-head" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 96px 96px 96px 96px", gap: 12, padding: "0 12px", height: 28, alignItems: "center", background: "var(--color-recess)", borderBottom: "1px solid var(--color-rule)" }}>
              <Micro>Asset</Micro>
              <Micro style={{ textAlign: "right" }}>Owed</Micro>
              <Micro style={{ textAlign: "right" }}>Owing</Micro>
              <Micro style={{ textAlign: "right" }}>Held</Micro>
              <Micro style={{ textAlign: "right" }}>Settled</Micro>
            </div>
            {assets.map((a) => {
              const r = p.byAsset[a];
              return (
                <div key={a} className="asset-head" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 96px 96px 96px 96px", gap: 12, padding: "0 12px", height: 32, alignItems: "center", borderBottom: "1px solid var(--color-rule-2)" }}>
                  <span style={{ fontSize: 12.5 }}>{ASSET_LABEL[a]}</span>
                  <span style={{ textAlign: "right" }}><M gbp={r.owed} size={12} /></span>
                  <span style={{ textAlign: "right" }}><M gbp={r.owing} size={12} /></span>
                  <span style={{ textAlign: "right" }}><M gbp={r.held} size={12} /></span>
                  <span style={{ textAlign: "right" }}><M gbp={r.settled} size={12} /></span>
                </div>
              );
            })}
          </Panel>
          <Micro style={{ color: "var(--color-ink-4)" }}>
            Non-cash components are shown at their GBP-equivalent for aggregation only. The instrument's own terms sit on the brick.
          </Micro>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)", gap: 20, alignItems: "start" }} className="money-grid">
          <div style={{ display: "grid", gap: 20, minWidth: 0 }}>

            {/* The cascade */}
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub={`Where one settlement went. Each segment links to the record behind that share. ${cascadeBrick.code}, ${gbp(totalGbp(cascadeBrick.consideration))}.`}>
                The cascade
              </H>
              <Panel pad={false}>
                <div style={{ display: "flex", height: 30, borderBottom: "1px solid var(--color-rule)" }}>
                  {cascade.map((seg, i) => (
                    <div key={seg.label} title={`${seg.label} · ${gbp(seg.gbp)}`} style={{
                      width: `${seg.share * 100}%`,
                      background: i === 0 ? "var(--color-ink)" : i === cascade.length - 1 ? "var(--color-recess)" : "var(--color-ink-4)",
                      borderRight: i < cascade.length - 1 ? "1px solid var(--color-panel)" : undefined,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <span className="fig" style={{ fontSize: 10, color: i === 0 ? "var(--color-panel)" : i === cascade.length - 1 ? "var(--color-ink-2)" : "var(--color-panel)" }}>
                        {(seg.share * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
                {cascade.map((seg, i) => (
                  <div key={seg.label} style={{ display: "grid", gridTemplateColumns: "118px minmax(0,1fr) 84px", gap: 12, padding: "9px 12px", alignItems: "start", borderBottom: i < cascade.length - 1 ? "1px solid var(--color-rule-2)" : undefined }}>
                    <span style={{ display: "grid", gap: 3 }}>
                      <Micro>{seg.label}</Micro>
                      {seg.to && <MemberName handle={seg.to} size={11.5} squareSize={13} />}
                    </span>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{seg.why}</span>
                    <span style={{ textAlign: "right" }}><M gbp={seg.gbp} size={12.5} /></span>
                  </div>
                ))}
                <div style={{ padding: "9px 12px", background: "var(--color-recess)" }}>
                  <Micro style={{ color: "var(--color-ink-3)" }}>
                    These shares are constants, not a computation. Stating them as one would be a lie with a decimal point on it.
                  </Micro>
                </div>
              </Panel>
            </section>

            {/* Held and released as events */}
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="Consideration committed against a brick is written as a row on acceptance and released as a second row on third-party verification. Each row carries a frozen price, and one hold and one release per brick are enforced by the database.">
                Held and released
              </H>
              <Panel pad={false}>
                <div style={{ maxHeight: 300, overflowY: "auto" }}>
                  {ex.rows.slice(0, 40).map((r, i) => (
                    <Link key={r.id} href={`/brick/${r.brick}`}>
                      <div className="row-hover" style={{ display: "grid", gridTemplateColumns: "74px 68px 74px minmax(0,1fr) 86px", gap: 10, padding: "0 12px", height: 30, alignItems: "center", borderBottom: "1px solid var(--color-rule-2)" }}>
                        <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{date(r.at)}</span>
                        <Micro style={{ color: r.kind === "release" ? "var(--color-seal)" : r.kind === "refund" ? "var(--color-ink-3)" : "var(--color-ink-2)" }}>{r.kind}</Micro>
                        <Fig value={r.brick} size={10.5} />
                        <span style={{ fontSize: 11, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {ASSET_LABEL[r.asset]} · frozen {gbp(r.frozenPrice)}
                        </span>
                        <span style={{ textAlign: "right" }}><M gbp={r.gbp} size={11.5} /></span>
                      </div>
                    </Link>
                  ))}
                </div>
              </Panel>
            </section>
          </div>

          <div style={{ display: "grid", gap: 20, minWidth: 0 }}>
            {/* Deferred */}
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="Vesting, cliffs and milestone release applied to the part of a price that has not arrived.">
                The deferred half
              </H>
              {deferred.length === 0 ? (
                <Panel><Empty title="Nothing deferred">Every component of every price you hold has released or is still in escrow against an open brick.</Empty></Panel>
              ) : (
                <Panel pad={false}>
                  {deferred.slice(0, 10).map((d) => (
                    <div key={`${d.brick.code}-${d.idx}`} style={{ padding: "10px 12px", borderBottom: "1px solid var(--color-rule-2)", display: "grid", gap: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                        <Link href={`/brick/${d.brick.code}`}><Fig value={d.brick.code} size={11} /></Link>
                        <M gbp={d.part.gbp} size={12.5} />
                      </div>
                      <span style={{ fontSize: 11.5 }}>{ASSET_LABEL[d.part.kind]} · {d.part.note}</span>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        {d.part.vesting && d.monthsLeft !== null && (
                          <Bar value={d.part.vesting.months - d.monthsLeft} max={d.part.vesting.months} width={60} />
                        )}
                        <Micro style={{ color: "var(--color-ink-3)" }}>{d.releasesOn}</Micro>
                      </div>
                    </div>
                  ))}
                </Panel>
              )}
            </section>

            {/* Failure and unwinding */}
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="Held consideration returns when a brick is cancelled, expires or is abandoned. Nobody intervenes, and the outcome is written to both parties' records.">
                Unwound
              </H>
              {unwound.length === 0 ? (
                <Panel><Empty title="Nothing has unwound">No brick of yours has expired, been abandoned or been handed back.</Empty></Panel>
              ) : (
                <Panel pad={false}>
                  {unwound.slice(0, 6).map((u) => (
                    <div key={u.brick.code} style={{ padding: "10px 12px", borderBottom: "1px solid var(--color-rule-2)", display: "grid", gap: 4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                          <Link href={`/brick/${u.brick.code}`}><Fig value={u.brick.code} size={11} /></Link>
                          <StateMark state={u.brick.state} />
                        </span>
                        <M gbp={u.returned} size={12} />
                      </div>
                      <span style={{ fontSize: 11, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{u.reason}</span>
                    </div>
                  ))}
                </Panel>
              )}
            </section>

            {/* Disputes */}
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="A structured evidence route against the acceptance criteria stated on the brick, bound to the release of held consideration.">
                Disputed and holding
              </H>
              {disputes.length === 0 ? (
                <Panel><Empty title="Nothing disputed">No settlement of yours is held behind a disagreement.</Empty></Panel>
              ) : (
                <Panel pad={false}>
                  {disputes.map(({ dispute, brick }) => (
                    <div key={dispute.id} style={{ padding: "10px 12px", borderBottom: "1px solid var(--color-rule-2)", borderLeft: "2px solid var(--color-ink)", display: "grid", gap: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <Link href={`/brick/${brick.code}`}><Fig value={brick.code} size={11} /></Link>
                        <M gbp={totalGbp(brick.consideration)} size={12} />
                      </div>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                        {dispute.state === "decided" ? `Decided ${date(dispute.decidedAt!)} · ${dispute.outcome}` : `${dispute.state} since ${date(dispute.at)} — nothing releases`}
                      </span>
                      <Btn size="sm" href={`/brick/${brick.code}`}>Read the evidence</Btn>
                    </div>
                  ))}
                  <div style={{ padding: "10px 12px" }}>
                    <Refusal label="What is never decided automatically">
                      Release of held money is decided by a person. Where a rejection is upheld at dispute, the event that
                      returns the consideration is written by that decision and by nothing else.
                    </Refusal>
                  </div>
                </Panel>
              )}
            </section>
          </div>
        </div>

        <Export handle={ME} />

        <Panel>
          <div style={{ display: "grid", gap: 7 }}>
            <Micro>Cash rails</Micro>
            <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "78ch" }}>
              Fiat routes through licensed third-party processors. Pantara sits outside the flow of funds and holds no
              client money at any point. Tokens settle through non-custodial contracts the platform cannot reach; equity
              settles by instrument generation with execution off platform.
            </span>
          </div>
        </Panel>
      </div>
      <style>{`
        @media (max-width: 980px) { .money-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 760px) { .fig4 { grid-template-columns: 1fr 1fr !important; } .asset-head { grid-template-columns: minmax(0,1fr) 78px 78px !important; } .asset-head > :nth-child(4), .asset-head > :nth-child(5) { display: none; } }
      `}</style>
    </Shell>
  );
}
