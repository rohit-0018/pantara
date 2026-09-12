import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty } from "@/components/prim";
import { LineChart, StackedBars, Bar, Spark } from "@/components/charts";
import { Cartogram } from "@/components/Cartogram";
import { SavedViews } from "@/components/SavedViews";
import { demandTemperature, priceReference, fillVelocity, regulatoryReach, refusals, settledSeries, THIN } from "@/lib/consensus";
import { DOMAINS, DOMAIN_BY_ID, NOW } from "@/lib/taxonomy";
import { BRICKS } from "@/lib/seed";
import { gbp, date, compact, dateLong } from "@/lib/fmt";
import type { DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Consensus({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const focus = one(sp, "d") as DomainId | undefined;

  const demand = demandTemperature();
  const price = priceReference();
  const velocity = fillVelocity();
  const reach = regulatoryReach();
  const refs = refusals();
  const series = settledSeries(focus ?? null, 26);

  const rows = DOMAINS.map((d) => ({
    d,
    dem: demand.rows.find((x) => x.domain === d.id)!,
    pri: price.find((x) => x.domain === d.id)!,
    vel: velocity.find((x) => x.domain === d.id)!,
    spark: settledSeries(d.id, 12).map((s) => s.value),
  }));
  const maxTemp = Math.max(...demand.rows.filter((r) => !r.thin).map((r) => r.shrunk), 0.01);
  const maxMedian = Math.max(...price.map((p) => p.median), 1);

  return (
    <Shell title="The Consensus" sub="Every figure derives from one module" wide flush>
      {/* The matrix, on the inverted block. Surface level 3, used in its own role. */}
      <div style={{ background: "var(--color-block)", color: "var(--color-oink)", padding: "18px 16px 22px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "grid", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
            <div style={{ display: "grid", gap: 5 }}>
              <h1 style={{ fontSize: "var(--t-h1)", fontWeight: 520, letterSpacing: "-0.022em", margin: 0, color: "var(--color-oink)" }}>
                The whole market on one screen
              </h1>
              <span style={{ fontSize: 12.5, color: "var(--color-oink-2)", maxWidth: "76ch" }}>
                Computed from work finished and confirmed here. A settlement conducted outside the platform is written at a
                lower evidence grade and does not enter these distributions.
              </span>
            </div>
            <div style={{ display: "flex", gap: 16 }}>
              <Blk v={BRICKS.filter((b) => b.state === "settled").length} l="settlements in the distribution" />
              <Blk v={BRICKS.filter((b) => b.state === "open").length} l="unclaimed now" />
              <Blk v={price.filter((p) => p.thin).length} l="domains too thin to price" />
            </div>
          </div>

          {/* The price matrix */}
          <div style={{ border: "1px solid var(--color-orule)", overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 880 }}>
              <thead>
                <tr style={{ background: "var(--color-block-2)" }}>
                  <th style={th}><Micro style={{ color: "var(--color-oink-3)" }}>Domain</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>Median settled</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>p25 — p75</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>n</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>Temp</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>Days to claim</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>Trend</Micro></th>
                  <th style={thr}><Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>13 weeks</Micro></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ d, dem, pri, vel, spark }) => {
                  const thin = pri.thin;
                  return (
                    <tr key={d.id} style={{ borderTop: "1px solid var(--color-orule)", background: focus === d.id ? "var(--color-block-2)" : undefined }}>
                      <td style={td}>
                        <Link href={focus === d.id ? "/consensus" : `/consensus?d=${d.id}`}>
                          <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                            <span className="fig" style={{ fontSize: 10, fontWeight: 600, padding: "1px 4px", background: "var(--color-oink)", color: "var(--color-block)" }}>{d.id}</span>
                            <span style={{ fontSize: 12.5, color: "var(--color-oink)" }}>{d.name}</span>
                            {!d.open && <Micro as="span" style={{ color: "var(--color-oink-3)" }}>closed</Micro>}
                          </span>
                        </Link>
                      </td>
                      {thin ? (
                        <td style={{ ...td, textAlign: "right" }} colSpan={3}>
                          <Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>
                            too thin — {pri.n} settled, under {THIN}
                          </Micro>
                        </td>
                      ) : (
                        <>
                          <td style={{ ...td, textAlign: "right" }}>
                            <span className="fig" style={{ fontSize: 13, fontWeight: 560, color: "var(--color-oink)" }}>
                              £{(pri.median / 1000).toFixed(1)}<span style={{ fontSize: 10, color: "var(--color-oink-3)" }}>k</span>
                            </span>
                          </td>
                          <td style={{ ...td, textAlign: "right" }}>
                            <span className="fig" style={{ fontSize: 11, color: "var(--color-oink-2)" }}>
                              {(pri.p25 / 1000).toFixed(1)}—{(pri.p75 / 1000).toFixed(1)}
                            </span>
                          </td>
                          <td style={{ ...td, textAlign: "right" }}>
                            <span className="fig" style={{ fontSize: 11, color: "var(--color-oink-3)" }}>{pri.n}</span>
                          </td>
                        </>
                      )}
                      <td style={{ ...td, textAlign: "right" }}>
                        {dem.thin ? <Micro style={{ color: "var(--color-oink-3)", textAlign: "right" }}>thin</Micro> : (
                          <span style={{ display: "inline-flex", gap: 7, alignItems: "center", justifyContent: "flex-end" }}>
                            <Bar value={dem.shrunk} max={maxTemp} dark width={38} />
                            <span className="fig" style={{ fontSize: 11, color: "var(--color-oink)" }}>{dem.shrunk.toFixed(2)}</span>
                          </span>
                        )}
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink)" }}>{vel.thin ? "—" : vel.medianDaysToClaim}</span>
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        <span className="fig" style={{ fontSize: 11, color: vel.trend > 0 ? "var(--color-oink)" : "var(--color-oink-3)" }}>
                          {vel.thin ? "—" : vel.trend === 0 ? "flat" : `${vel.trend > 0 ? "▲" : "▼"}${Math.abs(vel.trend).toFixed(1)}`}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        <span style={{ display: "inline-block" }}><Spark values={spark} width={64} height={14} stroke="var(--color-oink-2)" /></span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            <Micro style={{ color: "var(--color-oink-3)" }}>
              Temp is open over filled, pulled toward the market mean of {demand.marketMean.toFixed(2)} by n/(n+{demand.k}).
            </Micro>
            <Micro style={{ color: "var(--color-oink-3)" }}>
              Trend is the mean of later claims minus the mean of earlier ones. Positive means the wait is lengthening.
            </Micro>
            <Micro style={{ color: "var(--color-oink-3)" }}>
              Direction is a glyph and a sign. No colour is spent on it.
            </Micro>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 20 }} className="cons-2">
            <div style={{ display: "grid", gap: 10 }}>
              <Micro style={{ color: "var(--color-oink-2)" }}>Regulatory reach · unclaimed work by jurisdiction</Micro>
              <Cartogram rows={reach} />
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <Micro style={{ color: "var(--color-oink-2)" }}>
                Median settled consideration per week{focus ? ` · ${DOMAIN_BY_ID[focus].name}` : " · whole market"}
              </Micro>
              <LineChart
                values={series.map((s) => s.value)} labels={series.map((s) => s.label)}
                declares={`median settled consideration per week${focus ? `, ${DOMAIN_BY_ID[focus].name}` : ", whole market"}`}
                height={128} dark stroke="var(--color-oink)"
              />
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                <Micro style={{ color: "var(--color-oink-3)" }}>
                  Weeks with no settlement draw zero. They are not interpolated.
                </Micro>
                <Micro style={{ color: "var(--color-oink-3)" }}>
                  {series.filter((s) => s.n === 0).length} of {series.length} weeks are empty.
                </Micro>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: "22px 16px 64px", maxWidth: 1320, margin: "0 auto", display: "grid", gap: 24 }}>
        <SavedViews rows={price.filter((p) => !p.thin).map((p) => ({
          domain: p.domain, name: DOMAIN_BY_ID[p.domain].name, median: p.median,
          fill: velocity.find((v) => v.domain === p.domain)!.medianDaysToClaim,
        }))} />

        {/* The refusal fold */}
        <section style={{ display: "grid", gap: 10 }}>
          <H level={2} sub="Every question this surface cannot answer, and why. A screen that prints only what it knows is a screen you cannot calibrate.">
            The refusal fold
          </H>
          <div style={{ display: "grid", gap: 8 }}>
            {refs.map((r, i) => (
              <div key={i} style={{ border: "1px solid var(--color-rule)", borderLeft: "2px solid var(--color-ink)", background: "var(--color-panel)", padding: "12px 14px", display: "grid", gap: 5 }}>
                <span style={{ fontSize: 13.5, fontWeight: 520 }}>{r.question}</span>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "84ch" }}>{r.why}</span>
                {r.missing && <Micro style={{ color: "var(--color-ink-3)" }}>{r.missing}</Micro>}
              </div>
            ))}
            <div style={{ border: "1px solid var(--color-rule)", borderLeft: "2px solid var(--color-ink)", background: "var(--color-panel)", padding: "12px 14px", display: "grid", gap: 5 }}>
              <span style={{ fontSize: 13.5, fontWeight: 520 }}>Can a dated external event be placed against this demand series?</span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "84ch" }}>
                No. The overlay would need an events table with dated policy and regulatory items, and no such table exists.
                It is drawn nowhere on this page rather than sketched from headlines, because an overlay assembled from
                keywords would be a claim the record cannot support.
              </span>
              <Micro style={{ color: "var(--color-ink-3)" }}>events table — does not exist</Micro>
            </div>
          </div>
        </section>

        <section style={{ display: "grid", gap: 10 }}>
          <H level={3} sub="Consensus objective 7. A drawing and the sentence beside it cannot disagree, because both read the same module and every chart declares its own figure in the markup.">
            One computation
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 6 }}>
              {[
                ["demandTemperature()", "open ÷ filled per domain, shrunk toward the market mean by n/(n+k)"],
                ["priceReference()", "median, p25 and p75 of settled consideration per domain, with n"],
                ["fillVelocity()", "median days from posting to claim, and the direction of that wait"],
                ["regulatoryReach()", "unclaimed bricks and committed consideration per jurisdiction"],
                ["settledSeries()", "median settled consideration per week, optionally per domain"],
                ["refusals()", "the questions the record cannot answer, and the row that is missing"],
              ].map(([fn, what]) => (
                <div key={fn} style={{ display: "grid", gridTemplateColumns: "200px minmax(0,1fr)", gap: 12, alignItems: "baseline" }} className="cons-fn">
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink)" }}>{fn}</span>
                  <span style={{ fontSize: 12, color: "var(--color-ink-2)" }}>{what}</span>
                </div>
              ))}
              <Micro style={{ color: "var(--color-ink-4)", marginTop: 4 }}>src/lib/consensus.ts — the Market's price reference and the Analyst's pricing read the same functions.</Micro>
            </div>
          </Panel>
        </section>
      </div>
      <style>{`
        @media (max-width: 900px) { .cons-2 { grid-template-columns: minmax(0,1fr) !important; } .cons-fn { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Blk({ v, l }: { v: number; l: string }) {
  return (
    <span style={{ display: "grid", gap: 2 }}>
      <span className="fig" style={{ fontSize: 21, fontWeight: 560, color: "var(--color-oink)" }}>{v}</span>
      <Micro style={{ color: "var(--color-oink-3)", maxWidth: 130 }}>{l}</Micro>
    </span>
  );
}

const th: React.CSSProperties = { padding: "7px 10px", textAlign: "left", whiteSpace: "nowrap" };
const thr: React.CSSProperties = { ...th, textAlign: "right" };
const td: React.CSSProperties = { padding: "7px 10px", whiteSpace: "nowrap" };
