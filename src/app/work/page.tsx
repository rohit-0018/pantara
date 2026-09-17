import Link from "next/link";
import { Shell } from "@/components/Shell";
import { WorkActs, IssuerActs } from "@/components/WorkActs";
import { WorkKeys } from "@/components/WorkKeys";
import { JobState } from "@/components/JobState";
import { Doorway } from "@/components/Doorway";
import { Label, Panel, Chip, Btn, Refusal, Empty, MemberName, StateMark, DomainMark, Money } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { SpringNum, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Committed } from "@/components/Authored";
import { BRICKS, ME } from "@/lib/seed";
import { NOW, DAY } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp, until, money } from "@/lib/fmt";

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
import type { Brick } from "@/lib/types";
import { blockRoll, unlocks, readiness, isClosed } from "@/lib/blocks";
import { BlockTag, Waits, Holding } from "@/components/block";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

type BandId = "overdue" | "week" | "later" | "frozen" | "owed" | "rest";
/* ⛔ ROUND THREE R3-10 · A BAND HEADED "EVERYTHING ELSE YOU HOLD", FULL OF
   WORK YOU DO NOT HOLD. The labels were written for the held side and printed
   unchanged on the issued one. A label that is wrong on half its uses is a
   label with a missing argument. */
/* ⛔ ROUND THREE R3-18 · THE BAND COLOURS WERE STATE COLOURS, AND ONE CARD
   PROVED IT. In the Overdue band a card wore an AMBER "Delivered" StateMark
   inside a CRIMSON "Overdue" band rule beside an AMBER "This week" chip —
   three uses of two state inks within 300px meaning three different things.
   And `Frozen` took --color-disputed while the one card inside it IS disputed,
   so there the colour was right, which is exactly what made the other three
   wrong.

   A band is not a state and it is not a field. Four of the six are TIME, and
   this product does not spend colour on time any more than it spends colour on
   up and down — urgency is WEIGHT: the overdue rule is full ink, this week is
   ink-2, later is ink-3, the catch-all is ink-4. The two bands that really are
   states, Frozen and Ticked-not-paid, keep their state's hue, because there it
   is the same fact the StateMark on the card is stating. */
type Side = "held" | "issued";
const BANDS: { id: BandId; label: (s: Side) => string; test: (b: Brick) => boolean; gloss: string; hue: string }[] = [
  /* §AA4 · ONE DEFINITION OF OVERDUE. This counted anything past its date
     including jobs already ticked, so My Work said 17 overdue while the Market
     and the brick page said 3 — and 3 is the number that actually blocks you
     from taking more work. A finished job cannot be late. */
  { id: "overdue", label: () => "Overdue", test: (b) => b.deadline < NOW && (b.state === "held" || b.state === "delivered"), gloss: "The deadline has passed. Each of these is writing a consequence now, not later.", hue: "var(--color-ink)" },
  { id: "week", label: () => "This week", test: (b) => b.deadline >= NOW && b.deadline < NOW + 7 * DAY && b.state !== "disputed" && b.state !== "verified", gloss: "Inside seven days.", hue: "var(--color-ink-2)" },
  { id: "later", label: () => "Later", test: (b) => b.deadline >= NOW + 7 * DAY && b.state !== "disputed" && b.state !== "verified", gloss: "Beyond seven days.", hue: "var(--color-ink-3)" },
  /* ⛔ ROUND NINE · THE PAGE COUNTED 30 AND DREW 16.
     The three deadline bands did not partition the list. A job past its date
     whose state is not `held` or `delivered` matched the first test's second
     clause and neither of the others, so it rendered NOWHERE — and the jobs
     that fell through were precisely the two a member most needs to see: the
     DISPUTED ones, where money is frozen, and the VERIFIED ones, where both
     parties have ticked and the money has not released.

     A deadline is the wrong axis for either of them. A disputed job is not
     late, it is stopped; a verified job is not late, it is owed. So they get
     their own bands, ahead of the deadline ones, and every job the page counts
     is now a job the page draws. */
  { id: "frozen", label: () => "Frozen", test: (b) => b.state === "disputed", gloss: "The two sides disagree. The money is held and nothing releases until it ends.", hue: "var(--color-disputed)" },
  { id: "owed", label: () => "Ticked, not paid", test: (b) => b.state === "verified", gloss: "Both of you ticked it. The money has not moved yet.", hue: "var(--color-verified)" },
  /* ⛔ AND THE PARTITION IS STRUCTURAL, NOT CAREFUL. A predicate set that
     happens to cover everything today covers nothing tomorrow: this page
     counted 30 and drew 16 for exactly that reason. `rest` catches whatever
     the five above did not, so a job the page COUNTS is always a job the page
     DRAWS, whatever states are added to the model later. If this band is ever
     non-empty for a state that deserves its own, that is the signal to add
     one — not a reason to hide it. */
  { id: "rest", label: (s: Side) => s === "held" ? "Everything else you hold" : "Everything else you issued", test: () => true, gloss: "Not on a deadline clock: returned, expired, or waiting on somebody else's move.", hue: "var(--color-ink-4)" },
];

function custody(b: Brick, viewer: string): { hand: string; why: string } | null {
  if (b.state === "delivered") return { hand: b.issuer, why: "You ticked it. It closes when they tick it too." };
  if (b.state === "verified") return { hand: b.issuer, why: "Both of you ticked it. The held money is the issuer's to release." };
  if (b.state === "disputed") return { hand: "—", why: "A person decides. No automatic check may conclude this." };
  if (b.state === "returned") return { hand: b.issuer, why: "It went back to them." };
  if (b.holder && b.holder !== viewer) return { hand: b.holder, why: "You passed it on and they accepted." };
  return null;
}

export default async function MyWork({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const side = (one(sp, "side") ?? "held") as "held" | "issued";
  const band = one(sp, "band") as BandId | undefined;
  const hue = SURFACE_HUE.work;

  const held = BRICKS.filter((b) => b.holder === ME && !["settled", "returned", "expired"].includes(b.state));
  const issued = BRICKS.filter((b) => b.issuer === ME && b.state !== "settled");
  const all = (side === "held" ? held : issued).sort((a, z) => a.deadline - z.deadline);
  /* ⛔ ROUND THREE · THE SAME CRASH THE RACE HAD. `/work?band=bogus` returned
     500 on a non-null assertion over a URL parameter. The race agent found one
     instance; this is the second, and both are the same sentence: a URL a
     person can type is an input. An unknown band shows everything rather than
     taking the route down. */
  const chosen = BANDS.find((x) => x.id === band) ?? null;
  const rows = chosen ? all.filter(chosen.test) : all;
  const nearest = all.find((b) => b.state === "held") ?? all[0];
  /* ⛔ ROUND THREE R3-2 · A CHIP THAT CLAIMED 27 AND CONTAINED 0.
     `counts` filtered each band INDEPENDENTLY while the render loop is
     first-match-wins, so the catch-all was counted against the whole list and
     drawn against the remainder: "Everything else you hold · 27" over zero
     cards, and its URL rendered the entire page unchanged. The partition is
     right — it is what stopped the page counting 30 and drawing 16 — and its
     count was taken from the wrong function. One reduction, the renderer's
     own, used by both. */
  const counts = Object.fromEntries(BANDS.map((x) => [x.id, 0])) as Record<BandId, number>;
  for (const b of all) {
    const first = BANDS.find((x) => x.test(b));
    if (first) counts[first.id]++;
  }

  const qs = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const cur = { side: side === "held" ? undefined : side, band, ...p };
    for (const [k, v] of Object.entries(cur)) if (v) q.set(k, v);
    const s = q.toString(); return s ? `/work?${s}` : "/work";
  };

  /* §AG3 · the projects your work sits inside, and what is behind it */
  const inBlocks = [...new Set(all.filter((b) => b.block).map((b) => b.block!))]
    .map((id) => ({ roll: blockRoll(id)!, mine: all.filter((b) => b.block === id) }))
    .filter((x) => x.roll)
    .sort((a, z) => z.mine.length - a.mine.length);

  /* ⛔ ROUND THREE R3-4 · HALF THIS TAB'S HEADLINE FIGURES WERE THE OTHER
     SIDE'S. Both read `held`, hard-coded, on both sides — so `/work?side=issued`
     printed "0 overdue" and, 150px to its right, "£376k at risk if you do
     nothing". You could read "nothing is late" and "£376k is late" in one
     glance. They read the side you are on.

     And `atRisk` was `deadline < NOW` with no state test, so it counted the
     fourteen CLOSED jobs' money as at risk — which is most of what inflated
     £376k. A job both parties have ticked is not late; it is owed. Only work
     that is still running can be at risk. */
  const owed = all.filter((b) => ["delivered", "verified"].includes(b.state)).reduce((t, b) => t + totalGbp(b.consideration), 0);
  const RUNNING = ["open", "held", "delivered"];
  const atRisk = all.filter((b) => RUNNING.includes(b.state) && b.deadline < NOW).reduce((t, b) => t + totalGbp(b.consideration), 0);

  return (
    <Shell title="My Work" sub={`${all.length} open`} hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="state"
          eyebrow="My Work"
          icon="work"
          hue={hue}
          job="Which one bites first"
          state={[
            { figure: String(counts.overdue), label: "overdue" },
            { figure: mfig(owed), label: "delivered, not yet paid" },
            { figure: mfig(atRisk), label: "at risk if you do nothing" },
          ]}
          actions={<>
            <Btn href={qs({ side: side === "held" ? "issued" : undefined })} tone="brand">
              {side === "held" ? "What you issued" : "What you hold"}
            </Btn>
            <Btn href="/market" tone="ghost">Take more on</Btn>
          </>}
          /* ⛔ ROUND THREE R3-3 · THE BAND CONTROL EXISTED TWICE, 345 PIXELS
              APART, AND THE TWO COPIES HELD DIFFERENT SETS. The Doorway's four
              ways reached 12 of 27 jobs; the chip row below reached all 27 —
              so fifteen jobs, including every frozen and every unreleased one,
              were unreachable from the control the Doorway presents as the
              page's filter. And the ways were passed no `active`, so after
              clicking Overdue the upper copy looked unselected while the lower
              one looked selected.

              A page has one filter. The chip row is it: it is generated from
              BANDS, so it cannot fall behind the model the way a hand-written
              list of four did, and it sticks to the top of the viewport so it
              is reachable from anywhere in the list rather than only from the
              top of it. */
          aside={<div style={{ width: "100%", textAlign: "left" }}>
            {nearest && (
              <Link href={`/brick/${nearest.code}`}>
                <div className="hoverable" style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 22, display: "grid", gap: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                      <DomainMark id={nearest.domain} size={34} />
                      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                        {/* the surface's own Persimmon is a GROUND colour: as
                            12px type on white it reads 3.31:1 */}
                        <span style={{ fontSize: 12, fontWeight: 700, color: hue.deep }}>NEXT UP</span>
                        <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.024em" }}>{nearest.title}</span>
                      </span>
                    </span>
                    <StateMark state={nearest.state} showMeaning />
                  </div>
                  <NearestClock b={nearest} />
                </div>
              </Link>
            )}
          </div>}
        />


        <div className="wk-bar" style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Chip href={qs({ band: undefined })} active={!band} count={all.length}>Everything</Chip>
            {BANDS.map((x) => (
              <Chip key={x.id} href={qs({ band: band === x.id ? undefined : x.id })} active={band === x.id} count={counts[x.id]}
                hue={{ solid: x.hue, room: "var(--color-sunk)", deep: "var(--color-ink-2)" }}>{x.label(side)}</Chip>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {issued.length > 0 && (<>
              <Chip href={qs({ side: undefined, band: undefined })} active={side === "held"} count={held.length}>You are doing</Chip>
              <Chip href={qs({ side: "issued", band: undefined })} active={side === "issued"} count={issued.length}>You are waiting on</Chip>
            </>)}
            <WorkKeys side={side} />
          </div>
        </div>

        {/* §AG3 · WHAT YOU HOLD INSIDE SOMEBODY ELSE'S PROJECT.
            A job in a block is not a job on its own: finishing it late does not
            cost you and the issuer, it costs everybody behind you a start date.
            My Work was ordered by deadline alone, which cannot express that. */}
        {inBlocks.length > 0 && (
          <section style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                <span style={{ width: 3, height: 14, borderRadius: 2, background: "var(--color-brand)" }} />
                <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>Inside a project</h2>
                <SpringNum value={inBlocks.length} size={16} weight={700} tone="var(--color-ink-3)" />
              </span>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                Other people&rsquo;s start dates depend on these.
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(330px,1fr))", gap: 14 }}>
              {inBlocks.map(({ roll, mine: yours }) => {
                const freeing = yours.reduce((t, b) => t + unlocks(b.code).length, 0);
                return (
                  <Link key={roll.block.id} href={`/block/${roll.block.id}`} className="hoverable" style={{
                    position: "relative", overflow: "hidden", display: "grid", gap: 12, alignContent: "start",
                    background: "var(--color-brand-deep)", color: "var(--color-oink)",
                    borderRadius: "var(--r-card)", padding: 18,
                  }}>
                    <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: DOMAIN_HUE[roll.block.domain].solid }} />
                    <span style={{ display: "flex", alignItems: "center", gap: 9, paddingLeft: 8, flexWrap: "wrap" }}>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{roll.block.id}</span>
                      <span style={{ fontSize: 15.5, fontWeight: 650, letterSpacing: "-0.02em" }}>{roll.block.name}</span>
                    </span>
                    <span style={{ display: "flex", gap: 3, paddingLeft: 8 }}>
                      {roll.bricks.map((x) => (
                        <span key={x.code} title={x.code} style={{
                          flex: 1, height: 8, borderRadius: 2,
                          outline: yours.some((y) => y.code === x.code) ? "2px solid var(--color-oink)" : undefined, outlineOffset: 1,
                          background: isClosed(x) ? "var(--color-verified)"
                            : x.state === "held" || x.state === "delivered" ? "var(--color-brand)"
                            : "var(--color-oink-3)",
                        }} />
                      ))}
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--color-oink-2)", paddingLeft: 8, lineHeight: 1.5 }}>
                      You hold <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{yours.length}</span> of {roll.total}.{" "}
                      {freeing > 0
                        ? <>Closing {yours.length === 1 ? "it" : "them"} frees <span className="fig" style={{ fontWeight: 700, color: "var(--color-oink)" }}>{freeing}</span> {freeing === 1 ? "job" : "jobs"} for other people.</>
                        : <>Nothing in the block is waiting on you.</>}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {rows.length === 0 ? (
          <Panel><Empty title={side === "held" ? "You are not holding anything" : "You have not issued anything open"} hue={hue}>
            {side === "held"
              ? "Standing is written by deliveries somebody else ticked, so nothing here moves until you take a job. The Market has what is open."
              : "A job you post is money committed the moment somebody takes it, and nothing before that. The Workshop cuts one for you from a sentence."}
          </Empty></Panel>
        ) : (
          /* first band that matches wins, so no job appears twice and none is lost */
          (() => { const seen = new Set<string>(); return BANDS.map((bd) => {
            const group = rows.filter((b) => !seen.has(b.code) && bd.test(b));
            group.forEach((b) => seen.add(b.code));
            if (!group.length) return null;
            return (
              <section key={bd.id} style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: bd.hue }} />
                    <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>{bd.label(side)}</h2>
                    <SpringNum value={group.length} size={16} weight={700} tone="var(--color-ink-3)" />
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{bd.gloss}</span>
                </div>
                {/* §M10 · a stagger over an uncapped group animates the whole
                    of a member's work list on load. Twenty-four today; at real
                    scale it is unbounded, and the count is stated below. */}
                {/* ⛔ ROUND THREE R3-8 · OPENING ONE DISCLOSURE PUNCHED TWO 194px
                    HOLES. Measured on the Later row: heights [273, 273, 273] →
                    click one → [467, 467, 467]. A grid stretches its items to the
                    tallest in the row, and each card was also asked for
                    `height: 100%`, so one card growing dragged every sibling with
                    it and filled the gain with nothing. `align-items: start` lets
                    a card be exactly as tall as it is. The cards no longer line up
                    along their bottoms, and they were never meant to: what is on
                    them differs by state, and pretending otherwise cost 388px of
                    void every time somebody read a date. */}
                <Stagger style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14, alignItems: "start" }} gap={0.03}>
                  {group.slice(0, 36).map((b) => {
                    const c = custody(b, ME);
                    return (
                      <StaggerItem key={b.code}>
                        <div data-job={b.code} data-href={`/brick/${b.code}`}
                          style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 18, display: "grid", gap: 14, alignContent: "start", position: "relative", overflow: "hidden" }}>
                          <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: DOMAIN_HUE[b.domain].solid }} />
                          {/* ⛔ ROUND THREE R3-6 · NOT ONE OF THE 27 CARDS CARRIED ITS
                              CODE, and nine of them shared a title with another row on
                              the same page — three cards headed "Cut bundle by 140kB
                              without losing routes", and in the Ticked-not-paid band two
                              cards headed "Fee mechanism under adversarial ordering" sat
                              side by side, distinguishable only by £35.1k against £31.8k.
                              This product identifies work by code on /market, /brick,
                              /venture and /block, and on THIS PAGE the project tiles print
                              BL-0156 while the job cards hid the job's own code. A row
                              carries its identifier. */}
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, paddingLeft: 6, alignItems: "center" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                              <DomainMark id={b.domain} size={26} />
                              <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: DOMAIN_HUE[b.domain].deep }}>{b.code}</span>
                            </span>
                            {/* ⛔ ROUND THREE R3-14 · the card's own state moves when an
                                act moves it, and stays put when the act does not. */}
                            <JobState code={b.code} state={b.state} size="sm" />
                          </div>
                          {/* ⛔ ROUND THREE R3-7 · THE TAB'S PRIMARY OBJECT WAS THE ONLY
                              THING ON THE PAGE WITH NO HOVER STATE. On a 424x350 card the
                              clickable region was the ~270x20 title and nothing said so:
                              `closest('a[href]')` from the card centre was null, and
                              hovering it changed neither transform nor background — while
                              the nine project tiles and the NEXT UP card beside them are
                              `.hoverable` and lift 3px. The whole card is the link now,
                              and the controls inside it sit above that link rather than
                              inside it, so pressing Declare done does not navigate. */}
                          <Link href={`/brick/${b.code}`} className="hoverable wk-card-hit" aria-label={`${b.code} — ${b.title}`} />
                          <span style={{ paddingLeft: 6, position: "relative" }}>
                            <span style={{ fontSize: 15.5, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.3 }}>{b.title}</span>
                          </span>
                          <div style={{ paddingLeft: 6, position: "relative" }}><Consideration parts={b.consideration} /></div>
                          {(b.block || unlocks(b.code).length > 0 || readiness(b).state === "waiting") && (
                            <div style={{ display: "grid", gap: 5, paddingLeft: 6, position: "relative" }}>
                              <BlockTag b={b} />
                              <Waits b={b} />
                              <Holding code={b.code} />
                            </div>
                          )}
                          <div style={{ paddingLeft: 6, position: "relative" }}><Committed brick={b} viewer={ME} /></div>
                          {c && (
                            <div style={{ display: "grid", gap: 5, padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", marginLeft: 6, position: "relative" }}>
                              <Label>Next hand</Label>
                              {c.hand === "—"
                                ? <span style={{ fontSize: 13, fontWeight: 650 }}>A person</span>
                                : <MemberName handle={c.hand} size={13} squareSize={18} noLink />}
                              <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{c.why}</span>
                            </div>
                          )}
                          {/* ⛔ ROUND THREE R3-1 / R3-10 · the act set is derived from
                              the state, on both sides, and an act that cannot legally
                              happen is ABSENT rather than disabled. The issued side had
                              no verbs at all — nineteen jobs and £376k with nothing to
                              press — and it has its own set now. */}
                          <span style={{ position: "relative" }}>
                          {b.holder === ME ? (
                            <WorkActs code={b.code} state={b.state} transferable={!!b.transferable}
                              issuer={b.issuer} at={b.deliveredAt ?? b.verifiedAt ?? b.claimedAt} />
                          ) : b.issuer === ME ? (
                            <IssuerActs code={b.code} state={b.state} holder={b.holder}
                              at={b.deliveredAt ?? b.verifiedAt ?? b.claimedAt} />
                          ) : (
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingLeft: 6 }}>
                              <Btn size="sm" href={`/brick/${b.code}`}>Open it</Btn>
                            </div>
                          )}
                          </span>
                        </div>
                      </StaggerItem>
                    );
                  })}
                </Stagger>
                {group.length > 36 && (
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                    Showing 36 of {group.length} in this band. Narrow it with the state filter above.
                  </span>
                )}
              </section>
            );
          }); })()
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Why there is no grouping by field or price</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                Sorted by deadline. The date is what a missed job costs you.
              </span>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>A cap on how much a newcomer can hold</Label>
              <Refusal label="Not enforced, and the reason is structural">
                Nothing limits how much an unproven member may hold.
              </Refusal>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

function NearestClock({ b }: { b: Brick }) {
  const u = until(b.deadline);
  const totalDays = Math.max(1, Math.round((b.deadline - (b.claimedAt ?? b.postedAt)) / DAY));
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} over={u.overdue ? Math.abs(u.days) : 0} height={10} />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "baseline" }}>
        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
          <SpringNum value={Math.abs(u.days)} size={30} weight={800} display tone={u.overdue ? "var(--color-disputed)" : undefined} />
          <span style={{ fontSize: 14, color: "var(--color-ink-2)" }}>{u.overdue ? "days past the deadline" : "days left"}</span>
        </span>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
          Back on the market {dateLong(b.deadline + 14 * DAY)} if nothing happens
        </span>
        <Money gbp={totalGbp(b.consideration)} size={20} />
      </div>
    </div>
  );
}
