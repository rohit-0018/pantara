import Link from "next/link";
import { Shell } from "@/components/Shell";
import { MoneyMap } from "@/components/MoneyMap";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Money as M, Fig, StateMark, DomainMark, Seal } from "@/components/prim";
import { Consideration, BrickRow } from "@/components/brick";
import { SpringNum, StackBar, Columns, Area, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Export } from "@/components/Export";
import { BRICKS, ME, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds, linesFor, timingOf, upfrontMarket, type Bucket } from "@/lib/money";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, gbp, totalGbp, compact, money } from "@/lib/fmt";

const WAY_ICON: Record<string, IconName> = { owed: "request", owing: "offer", held: "escrow", settled: "history" };

const mfig = (v: number) => { const m = money(v); return `${m.negative ? "−" : ""}£${m.figure}${m.unit}`; };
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
  /* §AF3 · the three states a payment timing introduces, which the four
     positions above cannot express: locked, moved, and merely promised. */
  const t = timingOf(ME);
  const mkt = upfrontMarket();
  const deferred = deferredPositions(ME);
  const unwound = unwindings(ME);
  const disputes = disputeHolds(ME);
  const assets = (Object.keys(p.byAsset) as AssetKind[]).filter((a) => Object.values(p.byAsset[a]).some((v) => v !== 0));

  const cascadeBrick = BRICKS.filter((b) => b.state === "settled" && (b.holder === ME || b.issuer === ME))
    .sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0]
    ?? BRICKS.filter((b) => b.state === "settled").sort((a, z) => totalGbp(z.consideration) - totalGbp(a.consideration))[0];
  const cascade = cascadeOf(cascadeBrick);

  const lines = linesFor(ME);

  const figures = [
    { k: "owed", label: "Owed to you", v: p.owed, why: "Delivered, not yet released", hue: "var(--color-delivered)" },
    { k: "owing", label: "You owe", v: p.owing, why: "Delivered to you, not yet released by you", hue: "var(--color-disputed)" },
    { k: "held", label: "Held in escrow", v: p.held, why: "Committed, in contracts Pantara cannot reach", hue: "var(--color-open)" },
    { k: "settled", label: "Settled", v: p.settled, why: "Actually moved, netted both ways", hue: "var(--color-verified)" },
  ];

  return (
    <Shell title="Money" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="state"
          eyebrow="Money"
          icon="money"
          hue={hue}
          job="Where it all stands"
          state={[
            { figure: mfig(p.net), label: "net · settled plus owed, minus owing" },
            { figure: mfig(p.owed), label: "owed to you" },
            { figure: mfig(p.held), label: "held in escrow" },
          ]}
          actions={<Btn href="/money/assets" tone="brand">What it is paid in</Btn>}
          ways={figures.map((f) => ({
            href: `/money/${f.k}`, name: f.label, icon: WAY_ICON[f.k],
            figure: mfig(f.v), label: f.why, accent: f.hue,
          }))}
          aside={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            {[["assets", "Paid in what"], ["cascade", "The cascade"], ["pending", "Still to come"]].map(([id, name]) => (
              <Link key={id} href={`/money/${id}`} className="way" style={{
                display: "inline-flex", alignItems: "center", height: 34, padding: "0 15px",
                borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: `color-mix(in srgb, ${hue.solid} 11%, ${hue.room})`,
                ["--way-lit" as string]: `color-mix(in srgb, ${hue.solid} 19%, ${hue.room})`,
              }}>{name}</Link>
            ))}
          </div>}
        />


        {/* §AC3 · Money opened on three identical card grids and nothing moved,
            which is the wrong shape for it: this is one quantity in four states,
            and the only interesting thing about it is what moves between them.
            The movement goes first. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="One quantity in four states. Each band is as wide as its share of everything in play.">
            Where it all is
          </H>
          <MoneyMap
            pools={figures.filter((f) => f.k !== "settled").map((f) => ({ ...f, href: `#${f.k}` }))}
            settled={p.settled}
            settledWhy={figures.find((f) => f.k === "settled")!.why}
          />
        </section>

        {/* ── §AF3 · WHEN IT MOVES, WHICH IS NOT WHO OWES WHOM ─────────────
            Owed, owing, held and settled answer one question. A price with a
            TIMING on it asks another: what is locked, what has actually moved,
            and what is only a promise with a date. The third figure is the one
            a person carrying jobs unpaid is exposed to, and until the payment
            model existed this product could not state it at all. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub={t.upfront
            ? `${gbp(t.upfront)} of what you are due is paid on signing, before the work.`
            : "None of what you are due is paid before the work."}>
            When it moves
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px,1fr))", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden" }}>
            {[
              /* ⛔ TWO FIGURES CALLED "HELD" ON ONE PAGE IS HOW THIS PRODUCT
                 GOT ITS WORST FAULTS. The band above counts both sides of every
                 job; this counts only the work you hold. The note reconciles
                 them rather than leaving a reader to guess. */
              { k: "Held for you", v: t.held, note: `locked against work you hold — the ${mfig(p.held)} above counts both sides`, hue: "var(--color-held)" },
              { k: "Released", v: t.released, note: "has actually moved to you", hue: "var(--color-verified)" },
              { k: "Outstanding", v: t.outstanding, note: "promised, with nothing locked behind it", hue: "var(--color-delivered)" },
              { k: "Up front", v: t.upfront, note: "paid on signing across your jobs", hue: "var(--color-brand)" },
            ].map((x) => (
              <div key={x.k} style={{ background: "var(--color-surface)", padding: "20px 22px", display: "grid", gap: 5 }}>
                <Label>{x.k}</Label>
                <SpringNum value={x.v} prefix="£" compact size={28} weight={750} display tone={x.hue} />
                <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{x.note}</span>
              </div>
            ))}
          </div>

          {t.exposure.length > 0 && (
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label tone="var(--color-delivered)">What you are carrying unpaid</Label>
                <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  {t.exposure.length} {t.exposure.length === 1 ? "job" : "jobs"} where nothing is locked behind the promise.
                  The largest is <span className="fig" style={{ fontWeight: 700 }}>{gbp(t.exposure[0].gbp)}</span>.
                </span>
                <div style={{ display: "grid", gap: 8 }}>
                  {t.exposure.slice(0, 4).map((x) => (
                    <BrickRow key={x.brick.code} b={x.brick} />
                  ))}
                </div>
              </div>
            </Panel>
          )}

          <Panel tone="sunk">
            <div style={{ display: "grid", gap: 6 }}>
              <Label>And what the market is offering</Label>
              <span style={{ fontSize: 14, lineHeight: 1.5 }}>
                <span className="fig" style={{ fontWeight: 700 }}>{mkt.jobs}</span> open jobs pay something on signing —
                <span className="fig" style={{ fontWeight: 700 }}> {gbp(mkt.upfront)}</span> across the whole open market,
                which is <span className="fig" style={{ fontWeight: 700 }}>{Math.round(mkt.share * 100)}%</span> of everything committed and unclaimed.{" "}
                <Link href="/market?k=upfront" className="hoverable" style={{ fontWeight: 650, textDecoration: "underline" }}>See them</Link>.
              </span>
            </div>
          </Panel>
        </section>

        {/* ── The four positions, each with the rows behind it ────────────── */}
        <div style={{ display: "grid", gap: 16 }}>
          {figures.map((f) => {
            const rows = lines[f.k as Bucket];
            return (
              <section key={f.k} id={f.k} style={{ display: "grid", gap: 12, scrollMarginTop: 76 }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                  <H level={2} sub={f.why}>{f.label}</H>
                  <span style={{ display: "inline-flex", alignItems: "baseline", gap: 9 }}>
                    <span className="fig" data-figure={mfig(f.v)} style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.03em", color: f.hue }}>{mfig(f.v)}</span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{rows.length} {rows.length === 1 ? "job" : "jobs"}</span>
                  </span>
                </div>
                {rows.length === 0 ? <Panel><Empty title={`Nothing ${f.label.toLowerCase()}`} hue={hue}>{f.why}</Empty></Panel> : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 10 }}>
                    {rows.slice(0, 6).map((r) => (
                      <Link key={r.brick.code} href={`/brick/${r.brick.code}`}>
                        <div className="hoverable" style={{ padding: 15, borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 8 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                              <DomainMark id={r.brick.domain} size={26} />
                              <span style={{ fontSize: 13.5, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.brick.title}</span>
                            </span>
                            <M gbp={Math.abs(r.gbp)} size={15} />
                          </div>
                          <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{r.why}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                {rows.length > 6 && (
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>and {rows.length - 6} more behind this figure</span>
                )}
              </section>
            );
          })}
        </div>

        <section id="assets" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          <H level={2} >Paid in what</H>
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

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="money-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} sub={`${cascadeBrick.code} · ${gbp(totalGbp(cascadeBrick.consideration))}`}>The cascade</H>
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
                        <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{(seg.share * 100).toFixed(1)}%</span>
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
        </div>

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
