import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, Money, DomainMark } from "@/components/prim";
import { SpringNum, Area, Columns, StackBar } from "@/components/draw";
import { Cartogram } from "@/components/Cartogram";
import { SavedViews } from "@/components/SavedViews";
import { demandTemperature, priceReference, fillVelocity, regulatoryReach, refusals, settledSeries, THIN } from "@/lib/consensus";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { BRICKS } from "@/lib/seed";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { gbp, compact } from "@/lib/fmt";
import type { DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Consensus({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const focus = one(sp, "d") as DomainId | undefined;
  const hue = focus ? DOMAIN_HUE[focus] : SURFACE_HUE.consensus;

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
    spark: settledSeries(d.id, 14).map((s) => s.value),
  })).sort((a, z) => z.pri.median - a.pri.median);

  const thin = price.filter((p) => p.thin).length;
  const settled = BRICKS.filter((b) => b.state === "settled");

  return (
    <Shell title="The Consensus" sub="Every figure from one computation" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 30 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
                <h1 className="display display-tight" style={{ fontSize: "clamp(32px, 5.2vw, 68px)" }}>
                  What everything<br />actually costs
                </h1>
                <p style={{ fontSize: 15.5, color: "var(--color-oink-2)", lineHeight: 1.5 }}>
                  Computed from work finished and confirmed here. A settlement made off the platform is recorded at a
                  lower evidence grade and never enters these numbers — which is why they are worth reading.
                </p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
                <Big v={settled.length} l="settlements in the distribution" hue="var(--color-oink)" />
                <Big v={BRICKS.filter((b) => b.state === "open").length} l="unclaimed right now" hue="var(--color-brand)" />
                <Big v={thin} l="fields too thin to price" hue="var(--color-delivered)" />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.1fr) minmax(0,1fr)", gap: 30 }} className="cons-2">
              <div style={{ display: "grid", gap: 12 }}>
                <Label tone="var(--color-oink-2)">
                  Median settled per week {focus ? `· ${DOMAIN_BY_ID[focus].name}` : "· whole market"}
                </Label>
                <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={150} hue={focus ? hue.solid : "var(--color-brand)"} />
                <span style={{ fontSize: 12, color: "var(--color-oink-3)" }}>
                  {series.filter((s) => s.n === 0).length} of {series.length} weeks had no settlement at all. They draw zero and are not interpolated.
                </span>
              </div>
              <div style={{ display: "grid", gap: 12 }}>
                <Label tone="var(--color-oink-2)">Unclaimed work, by jurisdiction</Label>
                <Cartogram rows={reach} />
              </div>
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="Every field, ordered by what it settles for. A field under three settlements says so instead of printing a median."
            right={focus ? <Btn size="sm" href="/consensus">All fields</Btn> : undefined}>
            Field by field
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 }}>
            {rows.map(({ d, dem, pri, vel, spark }) => {
              const h = DOMAIN_HUE[d.id];
              const on = focus === d.id;
              return (
                <Link key={d.id} href={on ? "/consensus" : `/consensus?d=${d.id}`}>
                  <div className="hoverable" style={{
                    padding: 20, borderRadius: "var(--r-card)", display: "grid", gap: 16, height: "100%", alignContent: "start",
                    background: on ? h.room : "var(--color-surface)",
                    outline: on ? `2px solid ${h.solid}` : "none", outlineOffset: -2,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                      <span style={{ display: "grid", gap: 6, minWidth: 0 }}>
                        <DomainMark id={d.id} size={30} />
                        <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.022em" }}>{d.name}</span>
                      </span>
                      {!d.open && <Chip>not open yet</Chip>}
                    </div>

                    {pri.thin ? (
                      <div style={{ display: "grid", gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 650, color: "var(--color-ink-3)" }}>Too thin to price</span>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                          {pri.n} settled, and the floor is {THIN}. A median over that is one opinion with a decimal point.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                          <SpringNum value={pri.median} prefix="£" compact size={34} weight={800} display tone={h.solid} />
                          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>median of {pri.n}</span>
                        </div>
                        <div style={{ display: "grid", gap: 6 }}>
                          <div style={{ position: "relative", height: 8 }}>
                            <span style={{ position: "absolute", inset: "2px 0", borderRadius: 99, background: on ? "rgba(255,255,255,.55)" : "var(--color-sunk)" }} />
                            <span style={{
                              position: "absolute", top: 0, bottom: 0, borderRadius: 99, background: h.solid, opacity: 0.34,
                              left: `${((pri.p25 - pri.low) / Math.max(1, pri.high - pri.low)) * 100}%`,
                              width: `${((pri.p75 - pri.p25) / Math.max(1, pri.high - pri.low)) * 100}%`,
                            }} />
                            <span style={{
                              position: "absolute", top: -2, bottom: -2, width: 4, borderRadius: 99, background: h.solid,
                              left: `${((pri.median - pri.low) / Math.max(1, pri.high - pri.low)) * 100}%`,
                            }} />
                          </div>
                          <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
                            Half land between {gbp(pri.p25)} and {gbp(pri.p75)}
                          </span>
                        </div>
                      </>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, paddingTop: 4 }}>
                      <Cell l="Open per filled" v={dem.thin ? "—" : dem.shrunk.toFixed(2)}
                        note={dem.thin ? "too thin" : `pulled toward ${demand.marketMean.toFixed(2)}`} />
                      <Cell l="Days to be taken" v={vel.thin ? "—" : String(vel.medianDaysToClaim)}
                        note={vel.thin ? "too thin" : vel.trend > 0 ? `slowing by ${vel.trend}` : vel.trend < 0 ? `speeding up by ${Math.abs(vel.trend)}` : "steady"} />
                    </div>

                    <Area values={spark} height={40} hue={h.solid} flat />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <SavedViews rows={price.filter((p) => !p.thin).map((p) => ({
          domain: p.domain, name: DOMAIN_BY_ID[p.domain].name, median: p.median,
          fill: velocity.find((v) => v.domain === p.domain)!.medianDaysToClaim,
        }))} />

        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="A screen that prints only what it knows is a screen you cannot calibrate. These are the questions this one cannot answer, and the row that is missing in each case.">
            What it cannot tell you
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 14 }}>
            {[...refs, {
              question: "Can a dated policy event be placed against this demand series?",
              why: "No. The overlay needs an events table with dated regulatory items, and no such table exists. It is drawn nowhere rather than sketched from headlines, because an overlay assembled from keywords would be a claim the record cannot support.",
              missing: "events table — does not exist",
            }].map((r, i) => (
              <div key={i} style={{ padding: 20, borderRadius: "var(--r-card)", background: "var(--color-surface)", display: "grid", gap: 9, alignContent: "start" }}>
                <span style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.35 }}>{r.question}</span>
                <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>{r.why}</span>
                {r.missing && (
                  <span style={{ display: "inline-flex", width: "fit-content", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-3)" }}>
                    {r.missing}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <Panel tone="sunk">
          <div style={{ display: "grid", gap: 12 }}>
            <Label>One computation</Label>
            <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "76ch" }}>
              Every figure on this page, in the Market's price reference and in the Analyst's pricing comes from the
              same six functions. A drawing and the sentence beside it cannot disagree, because both read the same
              module — and every chart declares the figure it draws in the markup.
            </span>
            <div style={{ display: "grid", gap: 8 }}>
              {[
                ["demandTemperature()", "open ÷ filled per field, pulled toward the market mean by n/(n+k)"],
                ["priceReference()", "median, quartiles and sample size of settled prices per field"],
                ["fillVelocity()", "median days from posting to being taken, and whether that is moving"],
                ["regulatoryReach()", "unclaimed work and committed money per jurisdiction"],
                ["settledSeries()", "median settled price per week, optionally per field"],
                ["refusals()", "the questions the record cannot answer, and the row that is missing"],
              ].map(([fn, what]) => (
                <div key={fn} style={{ display: "grid", gridTemplateColumns: "210px minmax(0,1fr)", gap: 14, alignItems: "baseline" }} className="cons-fn">
                  <span className="fig" style={{ fontSize: 12.5, fontWeight: 600 }}>{fn}</span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{what}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>
      <style>{`
        @media (max-width: 1000px) { .cons-2 { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 620px) { .cons-fn { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Big({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={34} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--color-oink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}

function Cell({ l, v, note }: { l: string; v: string; note: string }) {
  return (
    <div style={{ display: "grid", gap: 2 }}>
      <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>{l}</span>
      <span className="fig" style={{ fontSize: 17, fontWeight: 700 }}>{v}</span>
      <span style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{note}</span>
    </div>
  );
}
