import Link from "next/link";
import { Shell } from "@/components/Shell";
import { LayerBar, LayerHead } from "@/components/Layer";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, Money, DomainMark } from "@/components/prim";
import { SpringNum, Area, Columns, StackBar } from "@/components/draw";
import { Cartogram } from "@/components/Cartogram";
import { SavedViews } from "@/components/SavedViews";
import { demandTemperature, priceReference, fillVelocity, regulatoryReach, refusals, settledSeries, THIN } from "@/lib/consensus";
import { overlayFor } from "@/lib/overlay";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { BRICKS } from "@/lib/seed";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { gbp, compact , money, dateLong } from "@/lib/fmt";
import type { DomainId } from "@/lib/types";

import { notFound } from "next/navigation";
import type { IconName } from "@/components/icons";
import { roomMeta } from "@/lib/surfaces";

/* ⛔ ROUND 20 · W1 · this room had no name — `lib/surfaces.ts` `roomMeta`. */
export async function generateMetadata({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return roomMeta(VIEWS.find((v) => v.id === view)?.name, "consensus");
}


export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;


const VIEWS = [
  { id: "prices", name: "What a field pays", icon: "money" as IconName,
    title: "What a field actually pays", fact: "The median of what settled, per field, with the spread around it. Never an asking price." },
  { id: "views", name: "Watch a field", icon: "eye" as IconName,
    /* §AA4 · this promised a pin control the page does not have. What it has is
       saved CONDITIONS — "Security & Audit median above £60k" — which either hold
       or do not, every time you open it. */
    title: "The comparisons you keep coming back to", fact: "Write a condition once — a field, a measure and a number — and it is answered against the record every time you open this." },
  { id: "limits", name: "What it cannot tell you", icon: "close" as IconName,
    title: "Where the record runs out", fact: "A field with too few settlements is not priced. It is marked thin and left blank." },
];

export function generateStaticParams() { return VIEWS.map((v) => ({ view: v.id })); }

export default async function ConsensusLayer({ params, searchParams }: { params: Promise<{ view: string }>; searchParams: Promise<SP> }) {
  const { view } = await params;
  const sp = await searchParams;
  const meta = VIEWS.find((v) => v.id === view);
  if (!meta) notFound();
  const focusRaw = (Array.isArray(sp.d) ? sp.d[0] : sp.d) as DomainId | undefined;
  const focus = focusRaw && DOMAIN_BY_ID[focusRaw] ? focusRaw : undefined;

  const hue = SURFACE_HUE.consensus;
  const price = priceReference();
  const velocity = fillVelocity();
  const thin = price.filter((p) => p.thin).length;
  const priced = price.filter((p) => !p.thin).length;
  const settled = BRICKS.filter((b) => b.state === "settled");
  const series = settledSeries(focus ?? null, 26);
  const demand = demandTemperature();
  const reach = regulatoryReach();
  const refs = refusals();
  /* §M7 · the dated external items the record holds, placed on the same 26
     weeks `series` draws. */
  const overlay = overlayFor(focus ?? null, 26);
  const rows = DOMAINS.map((d) => ({
    d,
    dem: demand.rows.find((x) => x.domain === d.id)!,
    pri: price.find((x) => x.domain === d.id)!,
    vel: velocity.find((x) => x.domain === d.id)!,
    spark: settledSeries(d.id, 14).map((s) => s.value),
  })).sort((a, z) => z.pri.median - a.pri.median);

  /* §AA4 · the limits pill read `thin`, which is 0, while the page it points at
     lists six refusals and the door says six. A pill counts what is on the page
     it opens, not a different quantity that happens to be nearby. */
  const count = (id: string) => id === "prices" ? priced : id === "views" ? priced : refusals().length + 1;
  /* and the headline on the limits page was "0 fields too thin to price" — on a
     page about where the record runs out, whose whole content is six refusals */
  const figure = meta.id === "prices" ? String(priced) : meta.id === "views" ? String(priced) : String(refusals().length + 1);
  const label = meta.id === "prices" ? "fields with enough settlements to price"
    /* ⛔ ROUND 26 · K2 · it counted fields and called them yours */
    : meta.id === "views" ? "fields a condition can be set on" : "questions it refuses to answer";

  return (
    <Shell title="The Consensus" sub={meta.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 22 }}>
        <LayerBar home="/consensus" homeName="The Consensus" here={meta.name} hue={hue}
          siblings={VIEWS.map((v) => ({ href: `/consensus/${v.id}`, name: v.name, icon: v.icon, count: count(v.id), active: v.id === meta.id }))} />

        {/* ⛔ ROUND 19 · S8 · the `actions` slot, filled. A reading of what
            the market pays is worth nothing until somebody prices work against
            it, and that is the one act this layer has. */}
        <LayerHead title={meta.title} fact={meta.fact} hue={hue} icon={meta.icon} figure={figure} label={label}
          actions={<Btn href="/make?t=make" tone="brand">Price a job against this</Btn>} />

        {meta.id === "prices" && (
          <div style={{ display: "grid", gap: 22 }}>

        <section id="prices" style={{ display: "grid", gap: 16, scrollMarginTop: 76 }}>
          <H level={2}             right={focus ? <Btn size="sm" href="/consensus">All fields</Btn> : undefined}>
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
                        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.022em" }}>{d.name}</span>
                      </span>
                      {!d.open && <Chip>not open yet</Chip>}
                    </div>

                    {pri.closed ? (
                      <div style={{ display: "grid", gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 650, color: "var(--color-ink-2)" }}>No price, because there is no market</span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                          This category is listed because the taxonomy holds it and priced at nothing because the
                          market does not. A category opens when its deliverables are objectively verifiable and
                          demand exists — not before, and not to make a grid look full.
                        </span>
                      </div>
                    ) : pri.thin ? (
                      <div style={{ display: "grid", gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 650, color: "var(--color-ink-2)" }}>Too thin to price</span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                          {pri.n} settled, and the floor is {THIN}. A median over that is one opinion with a decimal point.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                          <SpringNum value={pri.median} prefix="£" compact size={32} weight={800} display tone={h.solid} />
                          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>median of {pri.n}</span>
                        </div>
                        <div style={{ display: "grid", gap: 6 }}>
                          <div style={{ position: "relative", height: 8 }}>
                            <span style={{ position: "absolute", inset: "2px 0", borderRadius: "var(--r-pill)", background: on ? "rgba(255,255,255,.55)" : "var(--color-sunk)" }} />
                            <span style={{
                              position: "absolute", top: 0, bottom: 0, borderRadius: "var(--r-pill)", background: h.solid, opacity: 0.34,
                              left: `${((pri.p25 - pri.low) / Math.max(1, pri.high - pri.low)) * 100}%`,
                              width: `${((pri.p75 - pri.p25) / Math.max(1, pri.high - pri.low)) * 100}%`,
                            }} />
                            <span style={{
                              position: "absolute", top: -2, bottom: -2, width: 4, borderRadius: "var(--r-pill)", background: h.solid,
                              left: `${((pri.median - pri.low) / Math.max(1, pri.high - pri.low)) * 100}%`,
                            }} />
                          </div>
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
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

                    <Area values={spark} height={40} hue={h.solid} flat name={`${d.name} · settled`} money />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
          </div>
        )}

        {meta.id === "views" && (
        <SavedViews rows={price.filter((p) => !p.thin).map((p) => ({
          domain: p.domain, name: DOMAIN_BY_ID[p.domain].name, median: p.median,
          fill: velocity.find((v) => v.domain === p.domain)!.medianDaysToClaim,
        }))} />
        )}

        {meta.id === "limits" && (
          <div style={{ display: "grid", gap: 18 }}>
        <section id="limits" style={{ display: "grid", gap: 16, scrollMarginTop: 76 }}>
          <H level={2} >
            What it cannot tell you
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 14 }}>
            {[...refs, {
              /* ⛔ §M7 · THIS CARD USED TO SAY "No. The overlay needs an events
                  table with dated regulatory items, and no such table exists."
                  It does exist, and it has since whichever round added
                  `outsideEvent` — four posts carrying a source, a date and the
                  exact type code the item bears on. The overlay is drawn below.
                  What the refusal got RIGHT is kept and is now the whole of it:
                  four dates cannot say what a rule did to a price. */
              question: "Can a dated policy event explain a movement in this series?",
              why: `No, and the overlay below is careful about it. Four dated items is enough to say WHEN something happened and nowhere near enough to say what it did — so each one is a hairline on the week it fell in, never a shaded region, and the source is named so you can go and read it yourself. Nothing here matches a headline to a field by its words: an item lands on a series only where the type code it names is in that field.`,
              missing: "four items — too few to attribute anything",
            }].map((r, i) => (
              <div key={i} style={{ padding: 20, borderRadius: "var(--r-card)", background: "var(--color-surface)", display: "grid", gap: 9, alignContent: "start" }}>
                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.35 }}>{r.question}</span>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>{r.why}</span>
                {r.missing && (
                  <span style={{ display: "inline-flex", width: "fit-content", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-3)" }}>
                    {r.missing}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ⛔ §M7 · THE OVERLAY ITSELF. `lib/overlay.ts` holds the finding. */}
        <section id="overlay" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          <H level={2} sub={overlay.length
            ? `${overlay.length} dated ${overlay.length === 1 ? "item" : "items"} the record holds, on the weeks they fell in.`
            : "Nothing dated falls inside these 26 weeks."}>
            What happened outside, and when
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 16 }}>
              <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={92}
                hue={hue.solid} money name={`${focus ? DOMAIN_BY_ID[focus].name : "everything"} · settled that week`}
                marks={overlay.map((e) => ({ week: e.week!, label: e.headline }))} />
              {overlay.length > 0 ? (
                <div style={{ display: "grid", gap: 10 }}>
                  {overlay.map((e, i) => (
                    <div key={`${e.instrument}-${i}`} style={{ display: "grid", gap: 4, paddingLeft: 12, borderLeft: "3px solid var(--color-ink-4)" }}>
                      <span style={{ fontSize: 13, fontWeight: 650 }}>{e.headline}</span>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                        {e.source} · {dateLong(e.at)} · bears on <span className="fig">{e.instrument}</span> in {DOMAIN_BY_ID[e.domain].name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <Refusal label="Nothing dated in this window">
                  The record holds four external items and none of them falls inside the weeks drawn here.
                  Pick another field, or read them all on the Wire.
                </Refusal>
              )}
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "70ch" }}>
                {/* ⛔ WALK RULE 20 CAUGHT THE FIRST DRAFT OF THIS LINE — "A mark
                    is a date, not an explanation", a copula and an article and
                    a refusal, which is the shape VOICE.md §⑤② bans. The point
                    was right and it is made with verbs instead. */}
                A mark says when. It does not say why — read the item, then decide for yourself whether the
                line beside it moved.
              </span>
            </div>
          </Panel>
        </section>

        <Panel tone="sunk">
          <div style={{ display: "grid", gap: 12 }}>
            <Label>One computation</Label>
            <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "76ch" }}>
              This page, the Market's price reference and the Analyst's pricing read the same six functions.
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
                  <span className="fig" style={{ fontSize: 13, fontWeight: 600 }}>{fn}</span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{what}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
          </div>
        )}
      </div>
    </Shell>
  );
}

function Cell({ l, v, note }: { l: string; v: string; note: string }) {
  return (
    <div style={{ display: "grid", gap: 2 }}>
      <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)" }}>{l}</span>
      <span className="fig" style={{ fontSize: 17.5, fontWeight: 700 }}>{v}</span>
      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{note}</span>
    </div>
  );
}
