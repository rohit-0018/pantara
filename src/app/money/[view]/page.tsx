import Link from "next/link";
import { Shell } from "@/components/Shell";
import { LayerBar, LayerHead } from "@/components/Layer";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Money as M, Fig, StateMark, DomainMark, Seal } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { SpringNum, StackBar, Columns, Area, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Export } from "@/components/Export";
import { BRICKS, ME, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds, linesFor, type Bucket } from "@/lib/money";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, gbp, totalGbp, compact, money } from "@/lib/fmt";

const WAY_ICON: Record<string, IconName> = { owed: "request", owing: "offer", held: "escrow", settled: "history" };

const mfig = (v: number) => { const m = money(v); return `${m.negative ? "−" : ""}£${m.figure}${m.unit}`; };
import { ASSET_LABEL } from "@/lib/types";
import type { AssetKind } from "@/lib/types";


import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const KIND_HUE: Record<string, string> = {
  cash: "var(--color-verified)", equity: "var(--color-d-fe)", token: "var(--color-d-it)",
  convertible: "var(--color-d-rs)", "revenue-share": "var(--color-d-tk)",
  introduction: "var(--color-d-ds)", "shelf-space": "var(--color-d-gr)", guarantee: "var(--color-d-cm)",
};


const VIEWS = [
  { id: "owed", name: "Owed to you", icon: "request" as IconName, title: "Delivered, not yet released", fact: "You finished it. The money is still on the other side of a confirmation." },
  { id: "owing", name: "You owe", icon: "offer" as IconName, title: "Delivered to you, not yet released by you", fact: "Somebody finished it. Releasing is a decision only a person takes." },
  { id: "held", name: "Held in escrow", icon: "escrow" as IconName, title: "Committed, and out of everybody's reach", fact: "Locked against the criteria on the job. Pantara cannot move it either." },
  { id: "settled", name: "Settled", icon: "history" as IconName, title: "Money that actually moved", fact: "Netted both ways: what came in, and what went out." },
  { id: "assets", name: "Paid in what", icon: "grid" as IconName, title: "Cash is one of eight things", fact: "Equity, tokens, convertibles, revenue share, introductions, shelf space and guarantees each settle on their own terms." },
  { id: "cascade", name: "The cascade", icon: "split" as IconName, title: "Where one settlement went", fact: "The shares are constants. They are stated rather than dressed up as a computation." },
  { id: "pending", name: "Still to come", icon: "clock" as IconName, title: "Vesting, frozen and unwound", fact: "Money with a date on it, money behind a disagreement, and money that went back." },
];

export function generateStaticParams() { return VIEWS.map((v) => ({ view: v.id })); }

export default async function MoneyLayer({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  const meta = VIEWS.find((v) => v.id === view);
  if (!meta) notFound();

  const hue = SURFACE_HUE.money;
  const p = positionOf(ME);
  const lines = linesFor(ME);
  const deferred = deferredPositions(ME);
  const unwound = unwindings(ME);
  const disputes = disputeHolds(ME);
  const assets = (Object.keys(p.byAsset) as AssetKind[]).filter((a) => Object.values(p.byAsset[a]).some((v) => v !== 0));

  const cascadeBrick = BRICKS.filter((b) => b.state === "settled" && (b.holder === ME || b.issuer === ME))
    .sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0]
    ?? BRICKS.filter((b) => b.state === "settled").sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0];
  const cascade = cascadeOf(cascadeBrick);
  const rows = ["owed", "owing", "held", "settled"].includes(meta.id) ? lines[meta.id as Bucket] : [];

  const count = (id: string) =>
    id === "assets" ? assets.length
    : id === "cascade" ? cascade.length
    : id === "pending" ? deferred.length + disputes.length + unwound.length
    : lines[id as Bucket].length;

  const figure =
    meta.id === "assets" ? String(assets.length)
    : meta.id === "cascade" ? mfig(totalGbp(cascadeBrick.consideration))
    : meta.id === "pending" ? String(deferred.length + disputes.length + unwound.length)
    : mfig(p[meta.id as Bucket]);

  const label =
    meta.id === "assets" ? "kinds in your position"
    : meta.id === "cascade" ? "settled on this one job"
    : meta.id === "pending" ? "rows with a date or a hold"
    : `across ${rows.length} ${rows.length === 1 ? "job" : "jobs"}`;

  return (
    <Shell title="Money" sub={meta.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 22 }}>
        <LayerBar home="/money" homeName="Money" here={meta.name} hue={hue}
          siblings={VIEWS.map((v) => ({ href: `/money/${v.id}`, name: v.name, icon: v.icon, count: count(v.id), active: v.id === meta.id }))} />

        <LayerHead title={meta.title} fact={meta.fact} hue={hue} icon={meta.icon} figure={figure} label={label} />

        {["owed", "owing", "held", "settled"].includes(meta.id) && (
          rows.length === 0
            ? <Panel><Empty title={`Nothing ${meta.name.toLowerCase()}`} hue={hue}>{meta.fact}</Empty></Panel>
            : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 12 }}>
                {rows.map((r, i) => (
                  <Link key={r.brick.code} href={`/brick/${r.brick.code}`} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 24, 220)}ms` }}>
                    <div className="hoverable" style={{ padding: 17, borderRadius: "var(--r-card)", background: "var(--color-surface)", display: "grid", gap: 10, height: "100%", alignContent: "start" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                          <DomainMark id={r.brick.domain} size={28} />
                          <span style={{ fontSize: 14, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.brick.title}</span>
                        </span>
                        <M gbp={Math.abs(r.gbp)} size={16} />
                      </div>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{r.why}</span>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <StateMark state={r.brick.state} size="sm" />
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{r.brick.code}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )
        )}

        {meta.id === "assets" && (
        <section style={{ display: "grid", gap: 14 }}>
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              <StackBar height={18} showLegend
                parts={assets.map((a) => {
                  const v = Math.abs(p.byAsset[a].settled) + p.byAsset[a].owed + p.byAsset[a].held;
                  return { label: ASSET_LABEL[a], value: v, display: `£${compact(v)}`, hue: KIND_HUE[a] };
                })} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(216px, 1fr))", gap: 12 }}>
                {assets.map((a) => {
                  const r = p.byAsset[a];
                  return (
                    <div key={a} style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 9 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 650 }}>
                        <span style={{ width: 3, height: 13, borderRadius: 2, background: KIND_HUE[a] }} />{ASSET_LABEL[a]}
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
        )}

        {meta.id === "cascade" && (
          <section style={{ display: "grid", gap: 14 }}>
            <Label tone={hue.solid}>{cascadeBrick.code} · {gbp(totalGbp(cascadeBrick.consideration))}</Label>
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <StackBar height={26} radius="var(--r-xs)"
                  parts={cascade.map((s, i) => ({ label: s.label, value: s.gbp, hue: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4] }))} />
                <div style={{ display: "grid", gap: 10 }}>
                  {cascade.map((seg, i) => (
                    <div key={seg.label} style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 12, alignItems: "start" }}>
                      <span style={{ width: 3, height: 14, borderRadius: 2, background: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4], marginTop: 5 }} />
                      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13.5, fontWeight: 650 }}>{seg.label}</span>
                          {seg.to && <MemberName handle={seg.to} size={12.5} squareSize={18} />}
                        </span>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{seg.why}</span>
                      </span>
                      <span style={{ display: "grid", gap: 2, justifyItems: "end" }}>
                        <M gbp={seg.gbp} size={15} />
                        <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{(seg.share * 100).toFixed(1)}%</span>
                      </span>
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                  Fixed shares, not a computation.
                </span>
              </div>
            </Panel>
          </section>
        )}

        {meta.id === "pending" && (
          <div style={{ display: "grid", gap: 18 }}>
            <section style={{ display: "grid", gap: 12 }}>
              <H level={3} >Still to come</H>
              {deferred.length === 0 ? <Panel><Empty title="Nothing deferred" hue={hue}>Every part of every price you hold is payable now or already paid. Vesting, cliffs and revenue shares would sit here.</Empty></Panel> : (
                <div style={{ display: "grid", gap: 10 }}>
                  {deferred.slice(0, 6).map((d) => {
                    const pct = d.part.vesting && d.monthsLeft !== null ? (d.part.vesting.months - d.monthsLeft) / d.part.vesting.months : 0;
                    return (
                      <Link key={`${d.brick.code}-${d.idx}`} href={`/brick/${d.brick.code}`}>
                        <div className="hoverable" style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 9 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 650 }}>
                              <span style={{ width: 3, height: 13, borderRadius: 2, background: KIND_HUE[d.part.kind] }} />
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
                <H level={3} >Frozen</H>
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
                <H level={3} >Unwound</H>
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
        )}

        {meta.id === "settled" && (
          <div style={{ display: "grid", gap: 16 }}>
        <Export handle={ME} />

        <Panel tone="dark">
          <div style={{ display: "grid", gap: 10, maxWidth: "76ch" }}>
            <Label tone="var(--color-oink-2)">Where the money actually sits</Label>
            <span style={{ fontSize: 15, lineHeight: 1.6 }}>
              Cash moves through licensed processors and tokens through contracts Pantara cannot reach. It holds no client money.
            </span>
          </div>
        </Panel>
          </div>
        )}
      </div>
    </Shell>
  );
}

function Small({ l, v }: { l: string; v: number }) {
  return (
    <span style={{ display: "grid", gap: 1 }}>
      <span style={{ fontSize: 10.5, color: "var(--color-ink-3)", fontWeight: 600 }}>{l}</span>
      <M gbp={v} size={13} weight={650} />
    </span>
  );
}
