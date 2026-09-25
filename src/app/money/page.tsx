import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { PLAIN } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Waterfall } from "@/components/Waterfall";
import { MoneyMap } from "@/components/MoneyMap";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { WhereYouArePaid } from "@/components/WhereYouArePaid";
import { destinationsOf, payoutsOf } from "@/lib/db/paid";
import { hydrateJobs } from "@/lib/db/jobs";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Money as M, Fig, StateMark, DomainMark, Seal } from "@/components/prim";
import { Consideration, BrickRow } from "@/components/brick";
import { SpringNum, StackBar, Columns, Area, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Export } from "@/components/Export";
import { BRICKS, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds, linesFor, timingOf, upfrontMarket, type Bucket, cascadeFor } from "@/lib/money";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE, ASSET_TONE } from "@/lib/palette";
import { date, gbp, totalGbp, compact, money } from "@/lib/fmt";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

const WAY_ICON: Record<string, IconName> = { owed: "request", owing: "offer", held: "escrow", settled: "history" };

const mfig = (v: number) => { const m = money(v); return `${m.negative ? "−" : ""}£${m.figure}${m.unit}`; };
import { ASSET_LABEL, DISPUTE_STATE } from "@/lib/types";
import type { AssetKind } from "@/lib/types";

export const metadata = pageMeta("money");

export const dynamic = "force-dynamic";

/* ⛔ ROUND NINE · this map spent Confirm green on `cash` and six DOMAIN hues on
   the rest, so the FE violet marked a job and an equity bar in one screenful.
   The kinds read from `ASSET_TONE` now — one ink ramp ordered by liquidity,
   which borrows no meaning from anything. See `palette.ts`. */
const KIND_HUE = ASSET_TONE;

/* ⛔ ROUND 38 · N2 · THE LISTS ON THIS PAGE ENDED AT A NUMBER SOMEBODY TYPED.
   *Each gets its own rung, because they are different questions and opening one
   is not asking to open the others.* */
export default async function MoneyPage(
  { searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  /* ⛔ ROUND 25 · J6 · WHOSE MONEY THIS IS, READ FROM THE SESSION. *Every figure
     on this surface was `positionOf(you)` — the protagonist — so a member who
     joined at the door was shown somebody else's ledger, in full, as theirs.*
     ⚑ `you` is the fallback and not the answer: with no session the middleware
     has already turned the request round. */
  await hydrate();
  const hue = SURFACE_HUE.money;
  /* ⛔ ROUND 27 · K3 · THE JOBS A MEMBER HAS ACTUALLY MOVED. *Driven: a member
     took a job through the product and delivered it, and this page showed them
     owed £0 — because `positionOf` reads `BRICKS`, which is built at module
     load from the generated record, and nothing here had overlaid it.*
     **Step ⑤ again, on the surface whose whole subject is what a member is
     owed.** */
  await hydrateJobs();
  const p = positionOf(you);
  /* ⛔ ROUND 27 · K3 · AND WHERE IT GOES WHEN IT LEAVES. *Every figure on this
     page described money arriving and being held; there was no destination, no
     payout act and no failed-payout state anywhere in the product.* */
  const [dests, asks] = await Promise.all([destinationsOf(you), payoutsOf(you)]);
  /* §AF3 · the three states a payment timing introduces, which the four
     positions above cannot express: locked, moved, and merely promised. */
  const t = timingOf(you);
  const mkt = upfrontMarket();
  const deferred = deferredPositions(you);
  const unwound = unwindings(you);
  const disputes = disputeHolds(you);
  const assets = (Object.keys(p.byAsset) as AssetKind[]).filter((a) => Object.values(p.byAsset[a]).some((v) => v !== 0));
  /* What has come to you, or is on its way to you, in each kind. One
     direction: `settled` is netted both ways so only its positive part belongs
     here, and `owing` is money leaving and belongs in no bar titled "paid in
     what". The total is carried so the bar can state its own denominator. */
  const paidIn = (() => {
    const by: Record<string, number> = {};
    let total = 0;
    for (const a of assets) {
      const r = p.byAsset[a];
      const v = Math.max(0, r.settled) + r.owed + r.held;
      by[a] = v; total += v;
    }
    return { by, total };
  })();

  /* ⛔ ROUND 37 · N5 · THEIRS, OR NOTHING. *This read the member's own largest
     settled job `?? the biggest settled job in the entire record` — so a member
     who joined five minutes ago met CP-0577, £1,034,760, issued by `esther` and
     held by `tomasl`, neither of whom exists, under a heading answering what
     THEY have.* **`cascadeFor` cannot express that fallback, which is the point:
     the row says find the shape, not the line.** */
  const cascadeBrick = cascadeFor(you);
  const cascade = cascadeBrick ? cascadeOf(cascadeBrick) : [];

  const lines = linesFor(you);

  const figures = [
    { k: "owed", label: "Owed to you", v: p.owed, why: "Delivered, not yet released", hue: "var(--color-delivered-deep)" },
    { k: "owing", label: "You owe", v: p.owing, why: "Delivered to you, not yet released by you", hue: "var(--color-disputed)" },
    /* ⛔ ROUND NINE · this was `--color-open`, Steel, the state colour that
       means NOBODY HOLDS IT — on a figure labelled "Held in escrow", 400px
       above a tile strip that paints the same word Persimmon. A state hue means
       one thing wherever it appears. */
    { k: "held", label: "Held in escrow", v: p.held, why: "Committed, in contracts Pantara cannot reach", hue: "var(--color-held)" },
    { k: "settled", label: "Settled", v: p.settled, why: "Actually moved, netted both ways", hue: "var(--color-verified-deep)" },
  ];

  /* ⛔ ROUND 38 · N2 · a rung per list, each with its own total */
  const open_deferred = past(sp['deferred'], 6, (deferred).length);
  const open_unwound = past(sp['unwound'], 4, (unwound).length);
  return (
    <Shell title="Money" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="state"
          /* ⛔ §S6 · MEASURED: this door is 680px tall and its contents are 497
             — 183px, 27% of the room, held open by a hard-coded full-viewport
             floor and filled with nothing. /work and /workroom measure 18%,
             which is breathing room around a centred block; a quarter of a
             screen is a room asserting an importance its contents do not have.
             The floor is a prop now, and this is the door that measured its way
             out of one. */
          floor="auto"
          eyebrow="Money"
          icon="money"
          hue={hue}
                    /* ⛔ ROUND ELEVEN · FB3 · THE TAB SAYS WHAT IT IS FOR, ABOVE THE
              FOLD. Driven across eighteen tabs: **six put no sentence about
              their own purpose on the first screen** — this one showed nothing at all.
              ⚑ And the line is `surfaces.ts`'s `plain`, not a new one. `FB6`
              found the human description of each place already exists three
              times and the three disagree; **writing a fourth here would have
              been the fault, not the fix.** The browser tab (B7), the switcher
              and this door now read the same sentence. */
          job="Where it all stands"
          fact={PLAIN("money")}
          state={[
            { figure: mfig(p.net), label: "net · settled plus owed, minus owing" },
            { figure: mfig(p.owed), label: "owed to you" },
            { figure: mfig(p.held), label: "held in escrow" },
          ]}
          /* ⛔ ROUND 16 · §J1 · A LENS IS NOT AN ACTION, AND THIS ONE WAS
             WEARING THE ONE SIGNAL THE PRODUCT HAS FOR "PRESS THIS". `SCREENS.md`
             declares Money's primary as `none` and argues it: a ledger is a
             record of what other people's ticks did. Nothing on this surface
             moves money — §11 says releasing held money is a decision only a
             person makes, on the job, with both ticks — so a brand-filled
             control here would be the one place in the product implying
             otherwise. It is still the first way onward; it is no longer a
             button pretending to be an act. */
          actions={<Btn href="/money/assets">What it is paid in</Btn>}
          ways={figures.map((f) => ({
            href: `/money/${f.k}`, name: f.label, icon: WAY_ICON[f.k],
            figure: mfig(f.v), label: f.why, accent: f.hue,
          }))}
          /* ⛔ 9V V-F3 · THE NET, BUILT. The door's own caption spelled the
              arithmetic out in words — "net · settled plus owed, minus owing" —
              beside a figure that did not show it. A difference is the one kind
              of figure a single digit cannot explain. The three links stay
              under it; they are how you leave the door, and the waterfall is
              what you read before you do. */
          aside={<div style={{ display: "grid", gap: 22, width: "100%" }}>
            <Waterfall
              net={p.net}
              terms={[
                /* ⛔ SIGNED, AND `settled` IS NEGATIVE ON THIS POSITION. It is
                   netted both ways, so −£530k is what it is; clamping it at
                   zero — which the first version did, borrowing the clamp from
                   the "paid in what" bar where it IS right — drew £0 and lost
                   half a million out of a sum that has to add up. */
                { key: "settled", label: "settled", v: p.settled, hue: "var(--color-verified-deep)" },
                { key: "owed", label: "owed to you", v: p.owed, hue: "var(--color-delivered-deep)" },
                { key: "owing", label: "you owe", v: -Math.abs(p.owing), hue: "var(--color-disputed)" },
              ]}
              aside={{ label: "held in escrow", v: p.held, hue: "var(--color-held)",
                       why: "committed, in contracts Pantara cannot reach" }}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            {[["assets", "Paid in what"], ["cascade", "The cascade"], ["pending", "Still to come"]].map(([id, name]) => (
              <Link key={id} href={`/money/${id}`} className="way" style={{
                display: "inline-flex", alignItems: "center", height: 34, padding: "0 15px",
                borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: `color-mix(in srgb, ${hue.solid} 11%, ${hue.room})`,
                ["--way-lit" as string]: `color-mix(in srgb, ${hue.solid} 19%, ${hue.room})`,
              }}>{name}</Link>
            ))}
            </div>
          </div>}
        />


        {/* §AC3 · Money opened on three identical card grids and nothing moved,
            which is the wrong shape for it: this is one quantity in four states,
            and the only interesting thing about it is what moves between them.
            The movement goes first. */}
        {/* ⛔ ROUND 27 · K3 · IT SITS ABOVE THE MAP, because a member who cannot
            be paid needs to know that before they read four states of a number
            that cannot reach them. */}
        <WhereYouArePaid owed={p.owed} destinations={dests} payouts={asks} />

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="One quantity in four states. Each band is as wide as its share of everything in play.">
            Where it all is
          </H>
          <MoneyMap
            pools={figures.filter((f) => f.k !== "settled").map((f) => ({ ...f, href: `/money/${f.k}` }))}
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
              /* ⛔ TWO FIGURES CLAIMING "MONEY THAT ACTUALLY MOVED" ON ONE SCREEN.
                 "Settled" in the band above is a NET — what came to you minus
                 what you released — and it is negative. This is a GROSS, one
                 direction only. They differed by £425k with nothing saying so. */
              { k: "Released to you", v: t.released, note: `moved to you, one direction — "Settled" above is this netted against what you released`, hue: "var(--color-verified-deep)" },
              { k: "Outstanding", v: t.outstanding, note: "promised, with nothing locked behind it", hue: "var(--color-delivered-deep)" },
              { k: "Up front", v: t.upfront, note: "paid on signing across your jobs", hue: "var(--color-brand)" },
            ].map((x) => (
              <div key={x.k} style={{ background: "var(--color-surface)", padding: "20px 22px", display: "grid", gap: 5 }}>
                <Label>{x.k}</Label>
                <SpringNum value={x.v} prefix="£" compact size={24} weight={750} display tone={x.hue} />
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{x.note}</span>
              </div>
            ))}
          </div>

          {t.exposure.length > 0 && (
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label tone="var(--color-delivered-deep)">What you are carrying unpaid</Label>
                {/* ⛔ ROUND NINE · THE ITEMISATION ACCOUNTED FOR A FIFTH OF THE
                    FIGURE IT ITEMISED, AND THE PAGE NEVER SAID SO. The set is
                    the same set now, and this panel adds up out loud so it can
                    never silently drift from the figure above it again. */}
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  <span className="fig" style={{ fontWeight: 700 }}>{t.exposure.length}</span>{" "}
                  {t.exposure.length === 1 ? "job" : "jobs"} where nothing is locked behind the promise, coming to{" "}
                  <span className="fig" style={{ fontWeight: 700 }}>{gbp(t.exposure.reduce((s, x) => s + x.gbp, 0))}</span> —
                  the Outstanding figure above, itemised. The largest is{" "}
                  <span className="fig" style={{ fontWeight: 700 }}>{gbp(t.exposure[0].gbp)}</span>.
                  {t.exposure.some((x) => x.deferred) && (
                    <> <span className="fig" style={{ fontWeight: 700 }}>{t.exposure.filter((x) => x.deferred).length}</span> of
                    them sit on jobs that have already closed: the work is done and the money is deferred, not late.</>
                  )}
                </span>
                <div style={{ display: "grid", gap: 8 }}>
                  {t.exposure.slice(0, 4).map((x) => (
                    <div key={x.brick.code} style={{ display: "grid", gap: 4 }}>
                      <BrickRow b={x.brick} />
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", paddingLeft: 2 }}>
                        <span className="fig" style={{ fontWeight: 650 }}>{gbp(x.gbp)}</span>{" "}
                        {x.deferred ? "deferred — the job closed and this part has not released" : "promised, with nothing locked behind it"}
                      </span>
                    </div>
                  ))}
                  {t.exposure.length > 4 && (
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                      and <span className="fig" style={{ fontWeight: 650 }}>{t.exposure.length - 4}</span> more,{" "}
                      <span className="fig" style={{ fontWeight: 650 }}>{gbp(t.exposure.slice(4).reduce((s, x) => s + x.gbp, 0))}</span> between them.
                    </span>
                  )}
                </div>
              </div>
            </Panel>
          )}

          <Panel tone="sunk">
            <div style={{ display: "grid", gap: 6 }}>
              <Label>And what the market is offering</Label>
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>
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
            /* ⛔ ROUND 38 · N2 · a rung per position — owed, owing, held and
               settled are four different questions about a member's money, and
               opening one is not asking to open the others. */
            const open_owed = past(sp[`rows-${f.k}`], 6, rows.length);
            return (
              <section key={f.k} id={f.k} style={{ display: "grid", gap: 12, scrollMarginTop: 76 }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                  <H level={2} sub={f.why}>{f.label}</H>
                  <span style={{ display: "inline-flex", alignItems: "baseline", gap: 9 }}>
                    {/* ⛔ SOLID FILLS, DEEP WRITES. Amber at 26px on paper is
                        2.05:1 and Confirm 2.5 — on the tab whose entire subject
                        is these five figures. */}
                    <span className="fig" data-figure={mfig(f.v)} style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.03em", color: f.hue }}>{mfig(f.v)}</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{rows.length} {rows.length === 1 ? "job" : "jobs"}</span>
                  </span>
                </div>
                {rows.length === 0 ? <Panel><Empty title={`Nothing ${f.label.toLowerCase()}`} hue={hue}>{f.why}</Empty></Panel> : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 10 }}>
                    {rows.slice(0, open_owed.cap).map((r) => (
                      <Link key={r.brick.code} href={`/brick/${r.brick.code}`}>
                        <div className="hoverable" style={{ padding: 15, borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 8 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                              <DomainMark id={r.brick.domain} size={26} />
                              <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.brick.title}</span>
                            </span>
                            <M gbp={Math.abs(r.gbp)} size={15} />
                          </div>
                          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{r.why}</span>
                        </div>
                      </Link>
                    ))}
                    <PastEnd shown={Math.min(open_owed.cap, (rows).length)} total={(rows).length}
                      what={`${f.label.toLowerCase()} rows`} past={open_owed} param={`rows-${f.k}`} href="/money" />
                  </div>
                )}
                {rows.length > 6 && (
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>and {rows.length - 6} more behind this figure</span>
                )}
              </section>
            );
          })}
        </div>

        <section id="assets" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          {/* ⛔ ROUND NINE · THE BAR AND THE CARDS UNDER IT DISAGREED, AND THE
              BAR HAD NO DENOMINATOR. Its measure was
              `|settled| + owed + held`, so money that went OUT was folded into a
              bar titled "paid in what" — measured, the Cash segment carried
              £148k that Ines paid out — while `owing` was silently dropped. The
              legend read Equity £1.5m above a card reading
              `owed 568k · owing 1.12m · held 860k · settled 66.3k`, none of them
              £1.5m. One direction only now, stated in the title, with the total
              printed so the bar has something to be a share OF. */}
          <H level={2} sub={`${gbp(paidIn.total)} has come to you or is on its way to you, across ${assets.length} ${assets.length === 1 ? "kind" : "kinds"}. What you owe is not in this bar.`}>
            Paid in what
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              <StackBar height={18} showLegend
                parts={assets.map((a) => {
                  const v = paidIn.by[a];
                  return { label: ASSET_LABEL[a], value: v, display: `£${compact(v)}`, hue: KIND_HUE[a] };
                })} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(216px, 1fr))", gap: 12 }}>
                {assets.map((a) => {
                  const r = p.byAsset[a];
                  return (
                    <div key={a} style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 9 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 650 }}>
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

        {/* ⛔ ROUND NINE · 697 x 1,290 PIXELS OF EMPTY PAPER.
            The columns were `1.2fr / 1fr` with `alignItems: start`, and the left
            one held a single 298px section beside 1,588px of stacked sections on
            the right. The cascade is a wide object — one bar and its rows — so it
            takes the full width, and the three narrow sections share the row
            beneath it, which is what the columns were for. The rules are in
            `globals.css`: a `<style>` element inside a page stops the walk's band
            counter. */}
        <div className="money-grid">
          <section style={{ display: "grid", gap: 14 }}>
            {/* ⛔ ROUND 37 · N5 · AND WHERE THERE IS NONE, IT SAYS SO ONCE. *The
                heading answered "what happens to YOUR money" with a stranger's
                job — the row's END is that a member with nothing in play is told
                so, in words, once.* */}
            {!cascadeBrick ? (
              <Empty title="Nothing of yours has settled yet" hue={hue}>
                When a job you hold or issued is delivered and ticked by both
                sides, this is where you see what happened to every part of the
                price — who took what, and why.
              </Empty>
            ) : (<>
            <H level={2} sub={`${cascadeBrick.code} · ${gbp(totalGbp(cascadeBrick.consideration))}`}>The cascade</H>
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                {/* ⛔ ROUND NINE · two more domain hues were spent on something
                    that is not a domain. These segments are PARTIES to one
                    settlement, so they stay inside this tab's one free variable
                    — its ground — and the platform's own share is the quiet
                    one, because it is the smallest claim on the screen and
                    should look like it. */}
                <StackBar height={26} radius="var(--r-xs)"
                  parts={cascade.map((s, i) => ({ label: s.label, value: s.gbp, hue: [hue.solid, hue.deep, "var(--color-ink-3)"][i % 3] }))} />
                <div style={{ display: "grid", gap: 10 }}>
                  {cascade.map((seg, i) => (
                    <div key={seg.label} style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", gap: 12, alignItems: "start" }}>
                      <span style={{ width: 3, height: 14, borderRadius: 2, background: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4], marginTop: 5 }} />
                      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13, fontWeight: 650 }}>{seg.label}</span>
                          {seg.to && <MemberName handle={seg.to} size={13} squareSize={18} />}
                        </span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{seg.why}</span>
                      </span>
                      <span style={{ display: "grid", gap: 2, justifyItems: "end" }}>
                        <M gbp={seg.gbp} size={15} />
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{(seg.share * 100).toFixed(1)}%</span>
                      </span>
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                  Fixed shares, not a computation.
                </span>
              </div>
            </Panel>
            </>)}
          </section>

          <div style={{ display: "grid", gap: 18 }}>
            <section style={{ display: "grid", gap: 12 }}>
              <H level={3} >Still to come</H>
              {deferred.length === 0 ? <Panel><Empty title="Nothing deferred" hue={hue}>Every part of every price you hold is payable now or already paid. Vesting, cliffs and revenue shares would sit here.</Empty></Panel> : (
                <div style={{ display: "grid", gap: 10 }}>
                  {deferred.slice(0, open_deferred.cap).map((d) => {
                    /* ⛔ ROUND NINE · EVERY BAR HERE DREW ITS OWN OPPOSITE.
                       `pct` is the fraction VESTED, and `Deplete` draws what
                       REMAINS (`1 - elapsed/total`), so the bar rendered
                       `1 − vested`. And for every milestone part `pct` was 0, so
                       the bar rendered FULL. Measured at /money/pending: three
                       rows captioned "Cliff not reached — 12 months to go",
                       "On: Next priced round" and "On: First fee accrual", each
                       beside a completed bar. Four finished-looking bars beside
                       four captions saying nothing had happened.

                       `Deplete` was also the wrong object: its own comment says
                       it is a deadline draining toward the day it bites, and
                       vesting is the opposite motion. A part that vests draws
                       what it has vested; a part waiting on a milestone draws no
                       bar at all, because there is no fraction — there is a
                       condition, and the condition is already written below. */
                    const vested = d.part.vesting && d.monthsLeft !== null
                      ? Math.max(0, Math.min(1, (d.part.vesting.months - d.monthsLeft) / d.part.vesting.months))
                      : null;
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
                          <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{d.part.note}</span>
                          {vested === null ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "var(--color-ink-2)" }}>
                              <span aria-hidden style={{ width: 7, height: 7, borderRadius: "var(--r-pill)", border: "1.5px solid var(--color-ink-4)" }} />
                              Waits on a condition, not a clock — no part of it has vested.
                            </span>
                          ) : (
                            <span style={{ display: "grid", gap: 5 }}>
                              <StackBar height={8} total={100} parts={[
                                { label: "vested", value: Math.round(vested * 100), hue: KIND_HUE[d.part.kind] },
                                { label: "to go", value: 100 - Math.round(vested * 100), hue: "var(--color-sunk)" },
                              ]} />
                              <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                                {Math.round(vested * 100)}% vested
                              </span>
                            </span>
                          )}
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{d.releasesOn}</span>
                        </div>
                      </Link>
                    );
                  })}
                  <PastEnd shown={Math.min(open_deferred.cap, (deferred).length)} total={(deferred).length}
                    what="deferred parts" past={open_deferred} param="deferred" href="/money" />
                  {deferred.length > 6 && (
                    /* ⛔ ROUND NINE · the rail promised 18 rows and 11 were drawn,
                       with nothing saying where the others went. Every other
                       truncated list on this tab carries its remainder; these two
                       did not. A cap nobody states reads as "that is all of it". */
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                      and <span className="fig" style={{ fontWeight: 650 }}>{deferred.length - 6}</span> more deferred{" "}
                      {deferred.length - 6 === 1 ? "part" : "parts"}, <span className="fig" style={{ fontWeight: 650 }}>
                      {gbp(deferred.slice(6).reduce((s, d) => s + d.part.gbp, 0))}</span> between them.
                    </span>
                  )}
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
                        {/* §J3 · the frozen job's code opens the job, rather than
                            waiting for the button three lines below it. */}
                        <Link href={`/brick/${brick.code}`} className="fig hoverable" style={{ fontSize: 11.5, fontWeight: 600 }}>{brick.code}</Link>
                        <M gbp={totalGbp(brick.consideration)} size={15} />
                      </div>
                      <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                        {dispute.state === "decided" ? `Decided ${date(dispute.decidedAt!)} — ${dispute.outcome}` : `${DISPUTE_STATE[dispute.state] ?? "Open"} since ${date(dispute.at)}`}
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
                  {unwound.slice(0, open_unwound.cap).map((u) => (
                    <Panel key={u.brick.code}>
                      <div style={{ display: "grid", gap: 7 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                          <StateMark state={u.brick.state} size="sm" />
                          <M gbp={u.returned} size={15} />
                        </div>
                        <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{u.reason}</span>
                      </div>
                    </Panel>
                  ))}
                  <PastEnd shown={Math.min(open_unwound.cap, (unwound).length)} total={(unwound).length}
                    what="unwound settlements" past={open_unwound} param="unwound" href="/money" />
                  {unwound.length > 4 && (
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                      and <span className="fig" style={{ fontWeight: 650 }}>{unwound.length - 4}</span> more that came back,{" "}
                      <span className="fig" style={{ fontWeight: 650 }}>{gbp(unwound.slice(4).reduce((s, u) => s + u.returned, 0))}</span> between them.
                    </span>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>

        <Export handle={you} />

        <Panel tone="dark">
          <div style={{ display: "grid", gap: 10, maxWidth: "76ch" }}>
            <Label tone="var(--color-oink-2)">Where the money actually sits</Label>
            <span style={{ fontSize: 15, lineHeight: 1.6 }}>
              Cash moves through licensed processors and tokens through contracts Pantara cannot reach. It holds no client money.
            </span>
          </div>
        </Panel>
      </div>
    </Shell>
  );
}

function Small({ l, v }: { l: string; v: number }) {
  return (
    <span style={{ display: "grid", gap: 1 }}>
      <span style={{ fontSize: 10, color: "var(--color-ink-3)", fontWeight: 600 }}>{l}</span>
      <M gbp={v} size={13} weight={650} />
    </span>
  );
}
