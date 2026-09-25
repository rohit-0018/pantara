import Link from "next/link";
import { Shell } from "@/components/Shell";
import { LayerBar, LayerHead } from "@/components/Layer";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Money as M, Fig, StateMark, DomainMark, Seal } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { SpringNum, StackBar, Columns, Area, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Export } from "@/components/Export";
import { BRICKS, SETTLEMENTS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { positionOf, cascadeOf, unwindings, deferredPositions, exportRows, disputeHolds, linesFor, type Bucket, cascadeFor } from "@/lib/money";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE, ASSET_TONE } from "@/lib/palette";
import { date, gbp, totalGbp, compact, money } from "@/lib/fmt";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

const WAY_ICON: Record<string, IconName> = { owed: "request", owing: "offer", held: "escrow", settled: "history" };

const mfig = (v: number) => { const m = money(v); return `${m.negative ? "−" : ""}£${m.figure}${m.unit}`; };
import { ASSET_LABEL, DISPUTE_STATE } from "@/lib/types";
import type { AssetKind } from "@/lib/types";


import { notFound } from "next/navigation";
import { roomMeta } from "@/lib/surfaces";

/* ⛔ ROUND 20 · W1 · this room had no name — `lib/surfaces.ts` `roomMeta`. */
export async function generateMetadata({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return roomMeta(VIEWS.find((v) => v.id === view)?.name, "money");
}


export const dynamic = "force-dynamic";



/* ⛔ ROUND NINE · this map spent Confirm green on `cash` and six DOMAIN hues on
   the rest, so the FE violet marked a job and an equity bar in one screenful.
   The kinds read from `ASSET_TONE` now — one ink ramp ordered by liquidity,
   which borrows no meaning from anything. See `palette.ts`. */
const KIND_HUE = ASSET_TONE;


/* every kind a price can be paid in — the denominator the assets view needs,
   counted from the one table that defines them rather than written down here */
const ASSET_KINDS = Object.keys(ASSET_LABEL).length;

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

/* ⛔ ROUND 38 · N2 · a list on this page ended at a number somebody typed; the
   rung and its total sit with the list. */
export default async function MoneyLayer(
  { params, searchParams }: { params: Promise<{ view: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  const { view } = await params;
  const meta = VIEWS.find((v) => v.id === view);
  if (!meta) notFound();

  /* ⛔ ROUND 25 · J6 · WHOSE MONEY THIS IS, READ FROM THE SESSION. *Every figure
     on this surface was `positionOf(you)` — the protagonist — so a member who
     joined at the door was shown somebody else's ledger, in full, as theirs.*
     ⚑ `you` is the fallback and not the answer: with no session the middleware
     has already turned the request round. */
  await hydrate();
  const hue = SURFACE_HUE.money;
  const p = positionOf(you);
  const lines = linesFor(you);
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
  const rows = ["owed", "owing", "held", "settled"].includes(meta.id) ? lines[meta.id as Bucket] : [];
  const openDeferred = past(sp.deferred, 6, deferred.length);
  const openUnwound = past(sp.unwound, 4, unwound.length);

  const count = (id: string) =>
    id === "assets" ? assets.length
    : id === "cascade" ? cascade.length
    : id === "pending" ? deferred.length + disputes.length + unwound.length
    : lines[id as Bucket].length;

  const figure =
    meta.id === "assets" ? String(assets.length)
    /* ⛔ ROUND 37 · N5 · a member with nothing settled has no cascade figure,
       and an em dash is the honest answer where a number would be a stranger's. */
    : meta.id === "cascade" ? (cascadeBrick ? mfig(totalGbp(cascadeBrick.consideration)) : "—")
    : meta.id === "pending" ? String(deferred.length + disputes.length + unwound.length)
    : mfig(p[meta.id as Bucket]);

  /* ⛔ ROUND NINE · the headline "Cash is one of eight things" stood beside
     the figure 6, with nothing saying that one was about the schema and the
     other about this member. A stranger counted the cards and concluded the
     headline was wrong. The figure names its own denominator. */
  const label =
    meta.id === "assets" ? `of the ${ASSET_KINDS} kinds, in your position`
    : meta.id === "cascade" ? "settled on this one job"
    : meta.id === "pending" ? "rows with a date or a hold"
    : `across ${rows.length} ${rows.length === 1 ? "job" : "jobs"}`;

  return (
    <Shell title="Money" sub={meta.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 22 }}>
        <LayerBar home="/money" homeName="Money" here={meta.name} hue={hue}
          siblings={VIEWS.map((v) => ({ href: `/money/${v.id}`, name: v.name, icon: v.icon, count: count(v.id), active: v.id === meta.id }))} />

        {/* ⛔ ROUND 19 · S8 · `LayerHead` HAS CARRIED AN `actions` SLOT ALL
            ALONG AND FOUR SURFACES PASSED IT NOTHING. Round sixteen found the
            same thing one component over — *"`Doorway` has carried an
            `actions` slot since round nine and eight surfaces of twenty-one
            passed one — not a missing component, a prop nobody filled."*
            These four were never loaded by the gate that would have said so.

            ⚑ AND THE ACT IS THE ROW THE FIGURE IS MADE OF. A money view's
            whole subject is a set of jobs; the thing to do is open the one at
            the front of it, not to read the total again. */}
        <LayerHead title={meta.title} fact={meta.fact} hue={hue} icon={meta.icon} figure={figure} label={label}
          actions={rows.length
            ? <Btn href={`/brick/${rows[0].brick.code}`} tone="brand">Open the one at the front</Btn>
            : <Btn href="/market" tone="brand">Find work that pays</Btn>} />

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
                          <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.brick.title}</span>
                        </span>
                        <M gbp={Math.abs(r.gbp)} size={16} />
                      </div>
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{r.why}</span>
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
        )}

        {meta.id === "cascade" && !cascadeBrick && (
          <Panel><Empty title="Nothing of yours has settled yet" hue={hue}>
            When a job you hold or issued is delivered and ticked by both sides,
            this is where you see what happened to every part of the price.
          </Empty></Panel>
        )}
        {meta.id === "cascade" && cascadeBrick && (
          <section style={{ display: "grid", gap: 14 }}>
            <Label tone={hue.solid}>{cascadeBrick.code} · {gbp(totalGbp(cascadeBrick.consideration))}</Label>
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
          </section>
        )}

        {meta.id === "pending" && (
          <div style={{ display: "grid", gap: 18 }}>
            <section style={{ display: "grid", gap: 12 }}>
              <H level={3} >Still to come</H>
              {deferred.length === 0 ? <Panel><Empty title="Nothing deferred" hue={hue}>Every part of every price you hold is payable now or already paid. Vesting, cliffs and revenue shares would sit here.</Empty></Panel> : (
                <div style={{ display: "grid", gap: 10 }}>
                  {deferred.slice(0, openDeferred.cap).map((d) => {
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
                  <PastEnd shown={Math.min(openDeferred.cap, deferred.length)} total={deferred.length}
                    what="deferred parts" past={openDeferred} param="deferred" href={`/money/${meta.id}`} />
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
                        <span className="fig" style={{ fontSize: 11.5, fontWeight: 600 }}>{brick.code}</span>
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
                  {unwound.slice(0, openUnwound.cap).map((u) => (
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
                  <PastEnd shown={Math.min(openUnwound.cap, unwound.length)} total={unwound.length}
                    what="unwound settlements" past={openUnwound} param="unwound" href={`/money/${meta.id}`} />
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
        )}

        {meta.id === "settled" && (
          <div style={{ display: "grid", gap: 16 }}>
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
        )}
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
