import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Money as M, Fig, StateMark, DomainMark, Seal } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { SpringNum, StackBar, Columns, Area, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Export } from "@/components/Export";
import { BRICKS, ME, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds } from "@/lib/money";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, gbp, totalGbp, compact } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";
import type { AssetKind } from "@/lib/types";

export const dynamic = "force-dynamic";

const KIND_HUE: Record<string, string> = {
  cash: "var(--color-verified)", equity: "var(--color-d-fe)", token: "var(--color-d-it)",
  convertible: "var(--color-d-rs)", "revenue-share": "var(--color-d-tk)",
  introduction: "var(--color-d-ds)", "shelf-space": "var(--color-d-gr)", guarantee: "var(--color-d-cm)",
};

export default function MoneyPage() {
  const hue = SURFACE_HUE.money;
  const p = positionOf(ME);
  const deferred = deferredPositions(ME);
  const unwound = unwindings(ME);
  const disputes = disputeHolds(ME);
  const assets = (Object.keys(p.byAsset) as AssetKind[]).filter((a) => Object.values(p.byAsset[a]).some((v) => v !== 0));

  const cascadeBrick = BRICKS.filter((b) => b.state === "settled" && (b.holder === ME || b.issuer === ME))
    .sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0]
    ?? BRICKS.filter((b) => b.state === "settled").sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0];
  const cascade = cascadeOf(cascadeBrick);

  const figures = [
    { k: "owed", label: "Owed to you", v: p.owed, why: "Delivered, not yet released", hue: "var(--color-delivered)" },
    { k: "owing", label: "You owe", v: p.owing, why: "Delivered to you, not yet released by you", hue: "var(--color-disputed)" },
    { k: "held", label: "Held in escrow", v: p.held, why: "Committed, in contracts Pantara cannot reach", hue: "var(--color-open)" },
    { k: "settled", label: "Settled", v: p.settled, why: "Actually moved, netted both ways", hue: "var(--color-verified)" },
  ];

  return (
    <Shell title="Money" sub="Owed, owing, held and paid" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 28 }}>
            <div style={{ display: "grid", gap: 12, maxWidth: 620 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>Where it all stands</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                Four figures and a net, computed from the settlement rows every time you look. Payment need not
                be cash — equity, tokens, a share of what the work earns and introductions all settle here.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(188px, 1fr))", gap: 20 }}>
              {figures.map((f) => (
                <div key={f.k} style={{ display: "grid", gap: 4 }}>
                  <SpringNum value={f.v} prefix="£" compact size={38} weight={800} display tone={f.hue} />
                  <span style={{ fontSize: 13.5, fontWeight: 650 }}>{f.label}</span>
                  <span style={{ fontSize: 12, color: "var(--room-ink-2)", lineHeight: 1.35 }}>{f.why}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, flexWrap: "wrap", paddingTop: 20, borderTop: "1px solid rgba(0,0,0,.09)" }}>
              <span style={{ fontSize: 14, fontWeight: 650 }}>Net · settled plus owed, minus owing</span>
              <SpringNum value={p.net} prefix="£" compact size={34} weight={800} display />
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="Each component of a price is its own instrument with its own release condition. A token line and a cash line are not added together without saying so.">Paid in what</H>
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              <StackBar height={18} showLegend
                parts={assets.map((a) => ({ label: ASSET_LABEL[a], value: Math.abs(p.byAsset[a].settled) + p.byAsset[a].owed + p.byAsset[a].held, hue: KIND_HUE[a] }))} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(216px, 1fr))", gap: 12 }}>
                {assets.map((a) => {
                  const r = p.byAsset[a];
                  return (
                    <div key={a} style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 9 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 650 }}>
                        <span style={{ width: 9, height: 9, borderRadius: 99, background: KIND_HUE[a] }} />{ASSET_LABEL[a]}
                      </span>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <Small l="owed" v={r.owed} /><Small l="owing" v={r.owing} />
                        <Small l="held" v={r.held} /><Small l="settled" v={r.settled} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Panel>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="money-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} sub={`Where one settlement went. ${cascadeBrick.code}, ${gbp(totalGbp(cascadeBrick.consideration))}. Each share links to the record behind it.`}>The cascade</H>
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <StackBar height={26} radius={12}
                  parts={cascade.map((s, i) => ({ label: s.label, value: s.gbp, hue: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4] }))} />
                <div style={{ display: "grid", gap: 10 }}>
                  {cascade.map((seg, i) => (
                    <div key={seg.label} style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 12, alignItems: "start" }}>
                      <span style={{ width: 10, height: 10, borderRadius: 99, background: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4], marginTop: 5 }} />
                      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13.5, fontWeight: 650 }}>{seg.label}</span>
                          {seg.to && <MemberName handle={seg.to} size={12.5} squareSize={18} />}
                        </span>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{seg.why}</span>
                      </span>
                      <span style={{ display: "grid", gap: 2, justifyItems: "end" }}>
                        <M gbp={seg.gbp} size={15} />
                        <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{(seg.share * 100).toFixed(1)}%</span>
                      </span>
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                  These shares are constants, not a computation. Dressing them up as one would be a lie with a decimal point on it.
                </span>
              </div>
            </Panel>
          </section>

          <div style={{ display: "grid", gap: 18 }}>
            <section style={{ display: "grid", gap: 12 }}>
              <H level={3} sub="Vesting, cliffs and milestones on the part of a price that has not arrived.">Still to come</H>
              {deferred.length === 0 ? <Panel><Empty title="Nothing deferred" hue={hue} /></Panel> : (
                <div style={{ display: "grid", gap: 10 }}>
                  {deferred.slice(0, 6).map((d) => {
                    const pct = d.part.vesting && d.monthsLeft !== null ? (d.part.vesting.months - d.monthsLeft) / d.part.vesting.months : 0;
                    return (
                      <Link key={`${d.brick.code}-${d.idx}`} href={`/brick/${d.brick.code}`}>
                        <div className="hoverable" style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 9 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 650 }}>
                              <span style={{ width: 9, height: 9, borderRadius: 99, background: KIND_HUE[d.part.kind] }} />
                              {ASSET_LABEL[d.part.kind]}
                            </span>
                            <M gbp={d.part.gbp} size={15} />
                          </div>
                          <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>{d.part.note}</span>
                          <Deplete elapsed={pct * 100} total={100} hue={KIND_HUE[d.part.kind]} />
                          <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{d.releasesOn}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {disputes.length > 0 && (
              <section style={{ display: "grid", gap: 12 }}>
                <H level={3} sub="Nothing releases while the two sides disagree.">Frozen</H>
                {disputes.map(({ dispute, brick }) => (
                  <Panel key={dispute.id} hue={STATE_HUE.disputed}>
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <span className="fig" style={{ fontSize: 12, fontWeight: 600 }}>{brick.code}</span>
                        <M gbp={totalGbp(brick.consideration)} size={15} />
                      </div>
                      <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                        {dispute.state === "decided" ? `Decided ${date(dispute.decidedAt!)} — ${dispute.outcome}` : `${dispute.state} since ${date(dispute.at)}`}
                      </span>
                      <Btn size="sm" href={`/brick/${brick.code}`}>Read the evidence</Btn>
                    </div>
                  </Panel>
                ))}
              </section>
            )}

            {unwound.length > 0 && (
              <section style={{ display: "grid", gap: 12 }}>
                <H level={3} sub="Held money returns when a job is cancelled, expires or is abandoned. Nobody has to intervene.">Unwound</H>
                <div style={{ display: "grid", gap: 10 }}>
                  {unwound.slice(0, 4).map((u) => (
                    <Panel key={u.brick.code}>
                      <div style={{ display: "grid", gap: 7 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                          <StateMark state={u.brick.state} size="sm" />
                          <M gbp={u.returned} size={15} />
                        </div>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{u.reason}</span>
                      </div>
                    </Panel>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        <Export handle={ME} />

        <Panel tone="dark">
          <div style={{ display: "grid", gap: 10, maxWidth: "76ch" }}>
            <Label tone="var(--color-oink-2)">Where the money actually sits</Label>
            <span style={{ fontSize: 15, lineHeight: 1.6 }}>
              Cash moves through licensed third-party processors. Pantara is outside the flow of funds and holds
              no client money at any point. Tokens settle through contracts the platform cannot reach; equity
              settles by instrument, executed off the platform.
            </span>
          </div>
        </Panel>
      </div>
      <style>{`@media (max-width: 1000px) { .money-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

function Small({ l, v }: { l: string; v: number }) {
  return (
    <span style={{ display: "grid", gap: 1 }}>
      <span style={{ fontSize: 10.5, color: "var(--color-ink-4)", fontWeight: 600 }}>{l}</span>
      <M gbp={v} size={13} weight={650} />
    </span>
  );
}
