import Link from "next/link";
import { pageMeta, PLAIN } from "@/lib/surfaces";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, Money, DomainMark } from "@/components/prim";
import { RetestLadder } from "@/components/RetestLadder";
import { retests } from "@/lib/house";
import { ladderOf } from "@/lib/geo/retest";
import { SpringNum, Area, Columns, StackBar } from "@/components/draw";
import { Cartogram } from "@/components/Cartogram";
import { SavedViews } from "@/components/SavedViews";
import { demandTemperature, priceReference, fillVelocity, regulatoryReach, refusals, settledSeries, spread, blockMarket, fillByShape, THIN } from "@/lib/consensus";
import { Spread } from "@/components/Spread";
import { Board } from "@/components/Board";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";
/* §Q5 · the board reads from its own module now, not from the feed's. */
import { board, boardCell, boardRow, boardCol, valueAgainstWork, ubiquitous, fieldName } from "@/lib/board";
import { Withheld } from "@/components/Withheld";
import { isOperator } from "@/lib/house";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { BRICKS } from "@/lib/seed";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { gbp, compact, money, date, totalGbp } from "@/lib/fmt";
import type { DomainId } from "@/lib/types";

export const metadata = pageMeta("consensus");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function Consensus({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · the board itself is the whole market and rightly the same
     for everybody; what is NOT the same is whether the reader is an operator,
     and that gate read the protagonist's tier. */
  await hydrate();
  const you = await youAre();
  const sp = await searchParams;
  const focus = one(sp, "d") as DomainId | undefined;
  const hue = focus ? DOMAIN_HUE[focus] : SURFACE_HUE.consensus;

  /* ⛔ ROUND 14 · S3 · THE BOARD ARRIVES FROM `/wire`, WHERE IT WAS NEVER THE
     SUBJECT. Round three's argument for putting it there was that a wire
     service has three registers and the third is "where the market is" — true
     of a wire service, and not of THIS tab: `surfaces.ts` calls the Wire "the
     public feed". This tab is "what every kind of work costs and how fast it
     fills", which is the board's own sentence.
     The selection lives in the ADDRESS, not in component state, so a cell can
     be linked to, reloaded and shared, and the whole thing renders correct at
     rest with no client JavaScript. Both parameters are checked against the
     board's own axes. */
  const bd = board(12);
  const askedF = one(sp, "f");
  const askedM = one(sp, "m");
  const selF = askedF && bd.rows.some((r) => r.domain === askedF) ? askedF : undefined;
  const selM = askedM && bd.months.some((m) => m.key === askedM) ? askedM : undefined;
  const badSel = (askedF !== undefined && !selF) || (askedM !== undefined && !selM);

  const drill = selF && selM ? { rows: boardCell(selF, selM), what: `${DOMAIN_BY_ID[selF as keyof typeof DOMAIN_BY_ID]?.name ?? selF} · ${bd.months.find((m) => m.key === selM)!.label} ${bd.months.find((m) => m.key === selM)!.year}` }
    : selF ? { rows: boardRow(selF, bd.months), what: `${DOMAIN_BY_ID[selF as keyof typeof DOMAIN_BY_ID]?.name ?? selF} · the last ${bd.months.length} months` }
    : selM ? { rows: boardCol(selM), what: `every field · ${bd.months.find((m) => m.key === selM)!.label} ${bd.months.find((m) => m.key === selM)!.year}` }
    : null;

  const demand = demandTemperature();
  const price = priceReference();
  const velocity = fillVelocity();
  const reach = regulatoryReach();
  const refs = refusals();
  /* ⛔ G19 · the retests this record can actually show, and the ladder they add
     up to. `retests()` returns only the disclosed ones — `G18`: the held-out set
     is disclosed after settlement and not before. */
  const rts = retests();
  const ladder = ladderOf(rts);
  const series = settledSeries(focus ?? null, 26);
  const sp2 = spread();

  const rows = DOMAINS.map((d) => ({
    d,
    dem: demand.rows.find((x) => x.domain === d.id)!,
    pri: price.find((x) => x.domain === d.id)!,
    vel: velocity.find((x) => x.domain === d.id)!,
    spark: settledSeries(d.id, 14).map((s) => s.value),
  })).sort((a, z) => z.pri.median - a.pri.median);

  const thin = price.filter((p) => p.thin).length;
  const bm = blockMarket();
  const fills = fillByShape();
  /* ⛔ ROUND THREE · THE DOORWAY'S LARGEST FIGURE USED THE WORD "DISTRIBUTION"
     FOR THE SET THE GATING EXISTS TO EXCLUDE. It printed 925 settlements "in
     the distribution" while the Spread 800px below drew 812, because this
     counted every settled brick including the 113 in categories nothing can be
     posted to. The word is defined on this tab now, so the figure has to obey
     the definition. */
  const settled = BRICKS.filter((b) => b.state === "settled" && DOMAIN_BY_ID[b.domain]?.open);

  /* ⛔ ROUND 38 · N2 · a rung per list, each with its own total */
  const open_drill = past(sp['drill'], 12, drill?.rows.length ?? 0);
  return (
    <Shell title="The Consensus" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="doctrine"
          tone="dark" lit
          eyebrow="The Consensus"
          icon="consensus"
          hue={hue}
          job={<>What everything<br />actually costs</>}
          /* ⛔ ROUND 17 · §Q7 · HIS SENTENCE, ON THE FIRST SCREEN.
             *"This is the tab where we have data across the platform for users
             to access, and make insightful decisions based on it."* It had
             never been written down — not in `surfaces.ts`, not in `SPEC.md`,
             not on the page — and it is the sentence that settles whether the
             Board belongs in this room. `surfaces.ts` carries it as the tab's
             `plain` line now, and this is where a reader meets it.
             ⚑ The old `fact` said where the numbers come FROM, which is a
             caveat rather than a purpose. It has not been deleted: it moves
             down to the figures it qualifies. */
          fact={PLAIN("consensus")}
          /* ⛔ §J1 · A PRICE IS FOR PRICING SOMETHING. This surface answers
             "what does this cost" and had no way to spend the answer; the
             Workshop is where a number becomes a job. */
          actions={<Btn href="/make" tone="brand">Price a job from this</Btn>}
          state={[
            { figure: String(settled.length), label: "settlements in the distribution, all confirmed here" },
            { figure: String(BRICKS.filter((b) => b.state === "open").length), label: "unclaimed right now" },
            /* ⛔ ROUND NINE · this printed 0 beside a paragraph promising "a
               field under three settlements is left blank", because the
               distribution was counting rows in categories the tab calls
               empty. Two reasons, counted separately, because they are two
               different facts about a field. */
            { figure: String(price.filter((p) => p.closed || p.thin).length), label: "fields with no figure" },
          ]}
          ways={[
            { href: "/consensus/prices", name: "What a field pays", icon: "money", figure: `${price.filter((p) => !p.thin && !p.closed).length} of ${price.length}`, label: "fields with a distribution", accent: "var(--color-brand)" },
            { href: "/consensus/prices", name: "How fast it gets taken", icon: "clock", figure: String(velocity.length), label: "fields timed" },
            /* ⛔ ROUND 26 · K2 · THIS TILE PUT A PERSONAL LABEL ON A MARKET
               COUNT. *"Your saved views · 11 · you can pin" — eleven is the
               number of fields with a distribution, which is the tile ABOVE
               it, and nothing here was ever read off the reader.* **The figure
               is now what it counts, and the name is what the room is.** */
            { href: "/consensus/views", name: "Watch a field", icon: "eye", figure: String(price.filter((p) => !p.thin && !p.closed).length), label: "fields a condition can be set on" },
            { href: "/consensus/limits", name: "What it cannot tell you", icon: "close", figure: String(refs.length + 1), label: "questions it refuses to answer", accent: "var(--color-delivered)" },
          ]}
        />

        {/* ── the thing the page is named after ────────────────────────────
            §T5 · if a person would reach for it and not find it, build it.
            The Consensus was four links and no prices. */}
        {/* ⛔ ROUND THREE P1 · A WIRE SERVICE HAS THREE REGISTERS AND THIS TAB
            HAD ONE. The tape says what printed, the copy says what people said,
            and the BOARD says where the market is. There was no board. */}
        <Board months={bd.months} rows={bd.rows} cols={bd.cols} grand={bd.grand} max={bd.max}
          sel={{ f: selF, m: selM }} base="/consensus" />

        {/* ⛔ ROUND 17 · §Q10 · THE NEW DEPTH, AND IT IS OPERATOR-GATED.
            `lib/board.ts` carries the whole argument. Two things matter here:

            ⛔ THE BOARD ABOVE IS NOT GATED AND MUST NOT BE. It has been free
            since round fourteen, and Q10's condition is that gating retracts
            nothing — so it may only ever sit on depth that is NEW. Taking away
            what a cold account already has is the one move that would make
            `/premium`'s eight promises worth nothing.

            ⛔ AND THE LOCKED STATE IS THE SHAPE OF THE THING, NEVER A BLANK.
            `BRIEF-14`'s bones: a reader who cannot open it still learns that it
            is a table of fields with two figures each, which is enough to know
            whether it is worth paying for. A paywall over a grey rectangle is
            asking for money on trust. */}
        <section id="across" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          <H level={2} sub="Two shares of the same settled rows. A field carrying more money than work is a different career from one carrying more work than money.">
            Where the money goes against where the work goes
          </H>
          <Panel>
            {isOperator(you) ? (
              <div style={{ display: "grid", gap: 12 }}>
                {valueAgainstWork().map((r) => (
                  <Link key={r.domain} href={`/market?d=${r.domain}`} className="hoverable"
                    style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 88px 88px 74px", gap: 12, alignItems: "center", padding: "9px 0", borderTop: "1px solid var(--color-line-2)" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                      <DomainMark id={r.domain} size={22} />
                      <span style={{ fontSize: 13, fontWeight: 650 }}>{fieldName(r.domain)}</span>
                    </span>
                    <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{(r.jobShare * 100).toFixed(1)}% of jobs</span>
                    <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{(r.gbpShare * 100).toFixed(1)}% of money</span>
                    <span className="fig" style={{
                      fontSize: 13, fontWeight: 750, textAlign: "right",
                      color: r.gap >= 0 ? "var(--color-verified-deep)" : "var(--color-ink-3)",
                    }}>{r.gap >= 0 ? "+" : ""}{(r.gap * 100).toFixed(1)}</span>
                  </Link>
                ))}
                <Refusal label="And the reading this tab cannot give you">
                  Which fields travel together is not here, and it is not missing by accident:{" "}
                  {ubiquitous().length} of {DOMAINS.length} fields appear in at least nine ventures out of
                  ten, so every pair of them looks equally close. That is a fact about the ventures rather
                  than about the fields.
                </Refusal>
              </div>
            ) : (
              <Withheld shape="rows" hue={hue.solid}
                note={`Twelve fields, two shares each, and the gap between them. Operator opens it — and nothing that was free before is behind it.`} />
            )}
          </Panel>
        </section>

        {/* ─── ROUND 12 · G19 · WHICH KINDS OF WORK ACTUALLY MOVED A NUMBER ───
            ⛔ A FACT ONLY PANTARA CAN SEE, because it needs the work, the money,
            the two ticks and the WORLD'S second answer in one record. Nobody
            else holds all four.
            ⛔ AND IT COUNTS WITHOUT CONCLUDING. One retest has settled and the
            floor is eight, so this prints the ladder and the clause it refused
            on — which is the rule this whole surface already runs on, and a
            section that drew a conclusion from one row would be the one place
            on this platform arguing with its own standard. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="A job says what it will publish. Thirty days after it closes, the same frozen questions are read again — and so are ten nobody was paid to touch.">
            Which kinds of work moved a number
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <RetestLadder ladder={ladder} />
              {rts.map((r) => (
                <span key={r.brick} style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  <Link href={`/brick/${r.brick}`} className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{r.brick}</Link>
                  <span style={{ minWidth: 0 }}>{r.marketName} — {r.line}</span>
                </span>
              ))}
            </div>
          </Panel>
        </section>

        {badSel && (
          <Refusal label="That is not a cell on this board">
            The address named a field or a month the board does not have. It runs over the twelve fields this
            platform trades in and the last {bd.months.length} calendar months, and nothing outside those two axes
            can be selected. The board below is the whole of it, unfiltered.
          </Refusal>
        )}

        {drill && (
          <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", padding: "16px 20px 8px", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <span style={{ display: "grid", gap: 2 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  What is in that cell
                </span>
                <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{drill.what}</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 12 }}>
                <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)", display: "inline-flex", alignItems: "baseline", gap: 5 }}>
                  <SpringNum value={drill.rows.length} size={13} weight={750} tone="var(--color-ink)" /> settled
                </span>
                <Link href="/consensus"><span style={{ fontSize: 13, fontWeight: 650, color: "var(--color-ink-2)" }}>Clear</span></Link>
              </span>
            </div>

            {drill.rows.length === 0 ? (
              <p style={{ margin: "2px 0 12px", fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "62ch" }}>
                Nothing settled here, and that is the reading. This is the one place in the product
                that says where the market is thin, and both sides of it need to know.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 0 }}>
                {drill.rows.slice(0, open_drill.cap).map((b) => (
                  <Link key={b.code} href={`/brick/${b.code}`}>
                    <div className="row-hover" style={{
                      display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto auto", gap: 12, alignItems: "baseline",
                      padding: "9px 6px", borderBottom: "1px solid var(--color-line-2)",
                    }}>
                      <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: DOMAIN_HUE[b.domain].deep }}>{b.code}</span>
                      <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(b.settledAt!)}</span>
                      <SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={13} weight={700} tone="var(--color-ink)" />
                    </div>
                  </Link>
                ))}
                <PastEnd shown={Math.min(open_drill.cap, drill?.rows.length ?? 0)} total={drill?.rows.length ?? 0}
                  what="jobs behind this figure" past={open_drill} param="drill" href={`/consensus`} />
                {drill.rows.length > 12 && (
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", padding: "10px 6px" }}>
                    The first 12 of {drill.rows.length}, newest first. The rest are on the field&rsquo;s own page.
                  </span>
                )}
              </div>
            )}
          </section>
        )}

        <section style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 22, alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ display: "grid", gap: 8, maxWidth: 620 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                Every settlement, plotted
              </span>
              <h2 className="display" style={{ fontSize: "clamp(24px, 3vw, 32px)", letterSpacing: "-0.03em" }}>
                Where the money actually landed
              </h2>
              <p style={{ fontSize: 15, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                One outlined circle per settled job, on a log axis because this market settles at
                {" "}{`£${money(sp2.low).figure}${money(sp2.low).unit}`} and at {`£${money(sp2.high).figure}${money(sp2.high).unit}`}. The filled marker is the median
                and the band behind it is the middle half of the field. A field under three settlements is
                left blank rather than given a number nobody can stand behind, and a category that has not
                opened is left blank whatever the record holds in it.
              </p>
            </div>
            <Btn href="/consensus/prices" tone="ghost">The figures as a table</Btn>
          </div>
          <Spread rows={sp2.rows} low={sp2.low} high={sp2.high} />
        </section>

        {/* ── §AG7 · AND THE SAME QUESTIONS ABOUT PROJECTS ──────────────────
            A price reference answers what one job of a type costs. It cannot
            answer what a PROJECT of a given size costs, how long one takes, or
            how many of them finish — and a market reporting what jobs fill for
            while never reporting how many projects close is reporting half of
            itself. Blocks are rows, so all three are computable. */}
        <section style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gap: 8, maxWidth: 680 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
              Projects, not only jobs
            </span>
            <h2 className="display" style={{ fontSize: "clamp(24px, 3vw, 32px)", letterSpacing: "-0.03em" }}>
              What a whole project costs, and how many finish
            </h2>
            <p style={{ fontSize: 15, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
              <span className="fig" style={{ fontWeight: 700 }}>{bm.total}</span> blocks are running or finished.{" "}
              <span className="fig" style={{ fontWeight: 700 }}>{bm.closed}</span> closed entirely
              {bm.medianDays > 0
                ? <>, taking <span className="fig" style={{ fontWeight: 700 }}>{bm.medianDays}</span> days from opening to the last brick</>
                : <>, which is too few to say how long one takes</>}.{" "}
              <span className="fig" style={{ fontWeight: 700 }}>{bm.stalled}</span> are stalled — every unfinished brick in them is waiting on another.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px,1fr))", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden" }}>
            {bm.bands.map((b) => (
              <div key={b.label} style={{ background: "var(--color-surface)", padding: "20px 22px", display: "grid", gap: 8 }}>
                <Label>{b.label}</Label>
                {b.thin ? (
                  <>
                    <span style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink-3)" }}>No figure</span>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>
                      {b.n} {b.n === 1 ? "block" : "blocks"} of this size. Under three is not a distribution.
                    </span>
                  </>
                ) : (
                  <>
                    <SpringNum value={b.medianGbp} prefix="£" compact size={32} weight={750} display tone={hue.solid} />
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                      median across <span className="fig" style={{ fontWeight: 650 }}>{b.n}</span>, at{" "}
                      <span className="fig" style={{ fontWeight: 650 }}>{b.medianBricks}</span> bricks each
                    </span>
                    <span style={{ display: "grid", gap: 5, paddingTop: 4 }}>
                      <StackBar height={8} total={1} parts={[
                        { label: "closed", value: b.closedShare, hue: "var(--color-verified)" },
                        { label: "running", value: 1 - b.closedShare, hue: "var(--color-sunk)" },
                      ]} />
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                        <span className="fig" style={{ fontWeight: 650 }}>{Math.round(b.closedShare * 100)}%</span> of them have closed
                      </span>
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* fill velocity by SHAPE, which the per-field table cannot express */}
          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "grid", gap: 4 }}>
                <span style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.02em" }}>How fast each shape of job gets taken</span>
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  Median days from posting to somebody claiming it. A brick with people waiting behind it does not fill like one that stands alone.
                </span>
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                {fills.map((f) => {
                  const max = Math.max(...fills.map((x) => x.medianDays), 1);
                  return (
                    <div key={f.shape} style={{ display: "grid", gridTemplateColumns: "190px minmax(0,1fr) 92px", gap: 14, alignItems: "center" }} className="cons-fill">
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{f.label}</span>
                      <span style={{ height: 18, borderRadius: "var(--r-pill)", background: "var(--color-sunk)", display: "block", overflow: "hidden" }}>
                        <span style={{
                          display: "block", height: "100%", borderRadius: "var(--r-pill)",
                          width: f.thin ? "0%" : `${(f.medianDays / max) * 100}%`,
                          background: f.shape === "waiting" ? "var(--color-delivered)" : f.shape === "block" ? hue.solid : "var(--color-open)",
                        }} />
                      </span>
                      <span style={{ textAlign: "right", fontSize: 13, color: f.thin ? "var(--color-ink-3)" : "var(--color-ink)" }}>
                        {f.thin ? `${f.n} rows` : <><span className="fig" style={{ fontWeight: 700 }}>{f.medianDays}</span> days</>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Panel>
        </section>
      </div>
    </Shell>
  );
}

function Big({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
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
