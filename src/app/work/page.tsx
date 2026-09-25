import Link from "next/link";
import { hydrateJobs } from "@/lib/db/jobs";
import { pageMeta } from "@/lib/surfaces";
import { PLAIN } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { WorkActs, IssuerActs } from "@/components/WorkActs";
import { WorkKeys } from "@/components/WorkKeys";
import { WorkBands } from "@/components/WorkBands";
import { BANDS, bandCounts, type BandId, type Side } from "@/lib/bands";
import { JobState } from "@/components/JobState";
import { SharedJob } from "@/components/SharedJob";
import { Doorway } from "@/components/Doorway";
import { RunOut } from "@/components/RunOut";
import { Label, Panel, Chip, Btn, Refusal, Empty, MemberName, StateMark, DomainMark, Money } from "@/components/prim";
import { Consideration } from "@/components/brick";
import { SpringNum, Deplete, Stagger, StaggerItem } from "@/components/draw";
import { Committed } from "@/components/Authored";
import { BRICKS } from "@/lib/seed";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { NOW, DAY } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp, until, money } from "@/lib/fmt";
import { past, STEPS } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
import type { Brick } from "@/lib/types";
import { blockRoll, unlocks, readiness, isClosed } from "@/lib/blocks";
import { BlockTag, Waits, Holding } from "@/components/block";

import { SURFACE_BY_SLUG } from "@/lib/surfaces";

/* ⛔ ROUND 29 · N3 · THE PLACE'S NAME COMES FROM THE ONE LIST THAT HOLDS IT.
   *His words: "we had the studio replace the workshop but the workshop is still
   onthe front page." Six surfaces had TYPED the old name rather than read it,
   and a seventh wrote it into the stored record.* **`SURFACES` is where a place
   is named; nothing else may spell it.** */
const MAKE = SURFACE_BY_SLUG.make?.name ?? "Pantara Studio";

export const metadata = pageMeta("work");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;


function custody(b: Brick, viewer: string): { hand: string; why: string } | null {
  if (b.state === "delivered") return { hand: b.issuer, why: "You ticked it. It closes when they tick it too." };
  if (b.state === "verified") return { hand: b.issuer, why: "Both of you ticked it. The held money is the issuer's to release." };
  if (b.state === "disputed") return { hand: "—", why: "A person decides. No automatic check may conclude this." };
  if (b.state === "returned") return { hand: b.issuer, why: "It went back to them." };
  if (b.holder && b.holder !== viewer) return { hand: b.holder, why: "You passed it on and they accepted." };
  return null;
}

export default async function MyWork({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  /* ⛔ ROUND 23 · G3 · the jobs a member has moved, read back. */
  await hydrateJobs();
  /* ⛔ ROUND 25 · J6 · WHOSE WORK THIS IS. *It was the protagonist's, on the tab
     called My Work, for everybody.* `ME` is the fallback and not the answer. */
  await hydrate();
  const sp = await searchParams;
  const side = (one(sp, "side") ?? "held") as "held" | "issued";
  const band = one(sp, "band") as BandId | undefined;
  const hue = SURFACE_HUE.work;

  const held = BRICKS.filter((b) => b.holder === you && !["settled", "returned", "expired"].includes(b.state));
  /* §M7 · the ladder below reads the same figure `takeRefusals` reads */
  const myConfirmed = BRICKS.filter((b) => b.holder === you && ["verified", "settled"].includes(b.state)).length;
  const issued = BRICKS.filter((b) => b.issuer === you && b.state !== "settled");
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
  const counts = bandCounts(all);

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
      {/* ⛔ ROUND 22 · E5 · WHOSE LIFE THIS IS. The record is generated
          around one protagonist — `D4` named that boundary and it has not
          moved — so a member who is not them reads somebody else's figures
          here. Saying so is the only honest thing this round can do, and the
          sentence names what puts their own rows on it. */}
      {/* ⛔ ROUND 25 · J6 · `Generated` IS GONE FROM THIS SURFACE AND THAT IS
          THE POINT OF THE ROW. *It said "This is Ines's work, not yours — the
          figures below belong to the member this record was written around."
          True while the page read `ME`; false the moment it read the viewer,
          because the figures below are now the reader's own and there are
          none.* **`ROUND-15`'s sharpest fault is a stale claim nothing can
          find** — and this one would have gone on reassuring a member that
          somebody else's numbers were on screen while their own empty ones
          were. `E5`'s panel stays on the surfaces still generated around the
          protagonist, which `npm run me` counts. */}
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="state"
          eyebrow="My Work"
          icon="work"
          hue={hue}
                    /* ⛔ ROUND ELEVEN · FB3 · THE TAB SAYS WHAT IT IS FOR, ABOVE THE
              FOLD. Driven across eighteen tabs: **six put no sentence about
              their own purpose on the first screen** — this one showed a card’s deadline detail.
              ⚑ And the line is `surfaces.ts`'s `plain`, not a new one. `FB6`
              found the human description of each place already exists three
              times and the three disagree; **writing a fourth here would have
              been the fault, not the fix.** The browser tab (B7), the switcher
              and this door now read the same sentence. */
          job="Which one bites first"
          fact={PLAIN("work")}
          state={[
            { figure: String(counts.overdue), label: "overdue" },
            { figure: mfig(owed), label: "delivered, not yet paid" },
            { figure: mfig(atRisk), label: "at risk if you do nothing" },
          ]}
          /* ⛔ ROUND 16 · §J1 · THE SIDE SWITCH IS A FILTER AND IT WAS THE
             PRIMARY. `What you issued` / `What you hold` changes which rows you
             are reading; it does not do anything to any of them. It wore the
             brand fill on the one surface whose whole subject is work you owe
             somebody.

             ⚑ REFERO'S RULE ①, TAKEN FROM RUNEY (`692dbc64…`): the primary
             action sits with the fact that motivates it. The fact on this door
             is the countdown on the job that bites first, so the act is that
             job's act, attached to it, and the switch goes quiet. */
          actions={<>
            {nearest && (
              <Btn href={`/brick/${nearest.code}`} tone="brand">
                {side === "held" ? "Declare it done" : "Tick the one that bites first"}
              </Btn>
            )}
            {/* ⛔ ROUND 25 · J6 · AND WHEN THERE IS NO SUCH JOB, THE ACT IS THE
                ONE THAT MAKES ONE. *Once this page read the VIEWER, a member
                with nothing held met a door whose three figures were zeros and
                whose only controls were filters — `npm run job`: "nothing
                carries the brand fill."* **Round sixteen's rule does not stop
                applying because a member is new**, and `BRIEF-25` rules an
                empty account normal rather than stranded. ⚑ *It is HERE and not
                in the empty panel below, because refero's rule ① is that the
                act sits with the fact that motivates it — and the fact is the
                three zeros beside it.* */}
            {!nearest && (
              <Btn href={side === "held" ? "/market" : "/make"} tone="brand">
                {side === "held" ? "Find work that is open" : "Cut a job from a sentence"}
              </Btn>
            )}
            <Btn href={qs({ side: side === "held" ? "issued" : undefined })}>
              {side === "held" ? "What you issued" : "What you hold"}
            </Btn>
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
          /* ⛔ 9V V-F3 · THE RUN-OUT. The headline asks "Which one bites
              first" and this aside answered it with ONE card while twenty-seven
              jobs were open and three were already 140, 233 and 250 days past
              their deadline. A question with a single example under it is not
              an answer. The lane is all of them on one axis of time with now
              as a rule down the middle; the card is still here, as the lane's
              readout, and at rest it still carries the job that bites first —
              so the door says exactly what it said before and twenty-six more
              things when you sweep it. */
          aside={<div style={{ width: "100%", textAlign: "left" }}>
            <RunOut
              startCode={nearest?.code ?? ""}
              jobs={all.map((b) => {
                const u = until(b.deadline);
                const totalDays = Math.max(1, Math.round((b.deadline - (b.claimedAt ?? b.postedAt)) / DAY));
                return {
                  code: b.code, title: b.title, domain: b.domain, hue: DOMAIN_HUE[b.domain].solid,
                  state: b.state, gbp: totalGbp(b.consideration),
                  days: u.overdue ? -Math.abs(u.days) : u.days, overdue: u.overdue,
                  totalDays, elapsed: totalDays - u.days,
                  back: dateLong(b.deadline + 14 * DAY),
                  /* the same test the tab's own `atRisk` uses, and it must stay
                     the same one — two definitions of "still running" on one
                     page is R3-2 in a new place */
                  biting: RUNNING.includes(b.state),
                };
              })}
            />
          </div>}
        />


        <div className="wk-bar" style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "space-between" }}>
          {/* ⛔ ROUND THREE R3-14, THE OUTER HALF · the counts move when an act
              moves a job, using the RENDERER'S OWN reduction rather than a
              second copy of it — which is R3-2, and re-implementing the tests
              client-side would have been R3-2 in a new place. */}
          <WorkBands side={side} band={band}
            rows={all.map((b) => ({ code: b.code, state: b.state, deadline: b.deadline }))}
            total={all.length}
            qs={{
              all: qs({ band: undefined }),
              byBand: Object.fromEntries(BANDS.map((x) => [x.id, qs({ band: band === x.id ? undefined : x.id })])) as Record<BandId, string>,
            }} />
          {/* ⛔ ROUND 19 · S4 · THIS ROW PUSHED THE WHOLE PAGE 22px PAST A PHONE.
              Driven at 390: `documentElement.scrollWidth` 412 against a
              `clientWidth` of 390, and **no element's bounding box was past the
              edge** — which is why it had never been spotted by looking. The
              cause is here: a non-wrapping flex row whose content wants 397px in
              a 360px box, with `WorkKeys` crushed from 56px to 24px inside it.
              **A keyboard-shortcut button squeezed to 24 wide is not a control,
              it is a smudge.** It wraps now. */}
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minWidth: 0 }}>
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
                <SpringNum value={inBlocks.length} size={15} weight={700} tone="var(--color-ink-3)" />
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
                      <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{roll.block.name}</span>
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
                    <span style={{ fontSize: 13, color: "var(--color-oink-2)", paddingLeft: 8, lineHeight: 1.5 }}>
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
              : `A job you post is money committed the moment somebody takes it, and nothing before that. ${MAKE} cuts one for you from a sentence.`}
            {/* ⛔ ROUND 25 · J6 · AND THE WAY FORWARD WEARS THE BRAND. *Once this
                page reads the VIEWER, a member with no work sees a surface with
                no primary action on it at all — `npm run job` said so the run
                after: "nothing carries the brand fill."* **Round sixteen's rule
                does not stop applying because a member is new**, and `BRIEF-25`
                rules an empty account normal, not stranded. */}
            {/* ⚑ AND NOT A SECOND COPY OF THE CONTROL. *The act lives on the
                door above, with the figures that motivate it; a button here as
                well would be `ROUND THREE R3-3`'s two copies of one control,
                345 pixels apart.* */}
          </Empty></Panel>
        ) : (
          /* first band that matches wins, so no job appears twice and none is lost */
          (() => { const seen = new Set<string>(); return BANDS.map((bd) => {
            const group = rows.filter((b) => !seen.has(b.code) && bd.test(b));
            /* ⛔ ROUND 38 · N2 · A BAND OF A MEMBER'S OWN WORK ENDED AT 36.
               *And the line beneath it typed the 36 again — the same figure in
               two homes, so changing one made the other a lie.* ⚑ **The rung is
               per band, because the bands are the page's own division of the
               member's work and a member opening one is not asking to open the
               others.** */
            const open = past(sp[`more-${bd.id}`], 36, group.length);
            group.forEach((b) => seen.add(b.code));
            if (!group.length) return null;
            return (
              <section key={bd.id} style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: bd.hue }} />
                    <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>{bd.label(side)}</h2>
                    <SpringNum value={group.length} size={15} weight={700} tone="var(--color-ink-3)" />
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
                  {group.slice(0, open.cap).map((b) => {
                    const c = custody(b, you);
                    return (
                      <StaggerItem key={b.code}>
                        {/* ⛔ V-F4 · the card BECOMES the page it opens. Measured
                            on this route: 27 cards, 27 unique codes, which is
                            the condition `AnimateView`'s `name` requires. */}
                        <SharedJob code={b.code}>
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
                            <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.3 }}>{b.title}</span>
                          </span>
                          <div style={{ paddingLeft: 6, position: "relative" }}><Consideration parts={b.consideration} /></div>
                          {(b.block || unlocks(b.code).length > 0 || readiness(b).state === "waiting") && (
                            <div style={{ display: "grid", gap: 5, paddingLeft: 6, position: "relative" }}>
                              <BlockTag b={b} />
                              <Waits b={b} />
                              <Holding code={b.code} />
                            </div>
                          )}
                          <div style={{ paddingLeft: 6, position: "relative" }}><Committed brick={b} viewer={you} /></div>
                          {c && (
                            <div style={{ display: "grid", gap: 5, padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", marginLeft: 6, position: "relative" }}>
                              <Label>Next hand</Label>
                              {c.hand === "—"
                                ? <span style={{ fontSize: 13, fontWeight: 650 }}>A person</span>
                                : <MemberName handle={c.hand} size={13} squareSize={18} noLink />}
                              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{c.why}</span>
                            </div>
                          )}
                          {/* ⛔ ROUND THREE R3-1 / R3-10 · the act set is derived from
                              the state, on both sides, and an act that cannot legally
                              happen is ABSENT rather than disabled. The issued side had
                              no verbs at all — nineteen jobs and £376k with nothing to
                              press — and it has its own set now. */}
                          <span style={{ position: "relative" }}>
                          {b.holder === you ? (
                            <WorkActs code={b.code} state={b.state} transferable={!!b.transferable} holder={you}
                              issuer={b.issuer} at={b.deliveredAt ?? b.verifiedAt ?? b.claimedAt} />
                          ) : b.issuer === you ? (
                            <IssuerActs code={b.code} state={b.state} holder={b.holder}
                              at={b.deliveredAt ?? b.verifiedAt ?? b.claimedAt} />
                          ) : (
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingLeft: 6 }}>
                              <Btn size="sm" href={`/brick/${b.code}`}>Open it</Btn>
                            </div>
                          )}
                          </span>
                        </div>
                        </SharedJob>
                      </StaggerItem>
                    );
                  })}
                </Stagger>
                {open.refused && (
                  <Refusal label="There is no such step">
                    The address asked to show <b style={{ fontWeight: 650 }}>“{open.refused}”</b> of this band.
                    It opens thirty-six at a time — {STEPS.map((x) => 36 * x).filter((n) => n < group.length).concat(group.length).join(", ")} —
                    and nothing else. You are reading the first thirty-six.
                  </Refusal>
                )}
                <PastEnd shown={Math.min(open.cap, group.length)} total={group.length}
                  what="in this band" past={open} param={`more-${bd.id}`} href="/work" />
              </section>
            );
          }); })()
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Why there is no grouping by field or price</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                Sorted by deadline. The date is what a missed job costs you.
              </span>
            </div>
          </Panel>
          {/* ⛔ ROUND 15 · §M7 · THE ADMISSION IS GONE BECAUSE THE RULE EXISTS.
              This panel read *"Not enforced, and the reason is structural.
              Nothing limits how much an unproven member may hold."* The rule is
              in `takeRefusals` now, beside every other reason a job cannot be
              taken, and it is refused at the point of taking rather than
              announced here. What stays is the LADDER, because a cap a member
              cannot see the shape of is a cap they cannot plan around. */}
          <Panel>
            <div style={{ display: "grid", gap: 11 }}>
              <Label>A cap on how much a newcomer can hold</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                {/* ⛔ WALK RULE 20 CAUGHT THIS ONE, AND IT WAS RIGHT TO.
                    The line read "It is the record that lifts it, never the
                    plan" — a copula, an article and a refusal, which is the
                    shape `VOICE.md` §⑤② bans. The FACT was honest, so it is
                    said with a verb instead: your record does the lifting and
                    paying does not. Shorter, and it survives being read out. */}
                Held at once, by confirmed deliveries. Your record lifts this cap. Paying never will.
              </span>
              <div style={{ display: "grid", gap: 0 }}>
                {[[0, 2], [1, 3], [3, 5], [5, null]].map(([from, cap]) => {
                  const here = myConfirmed >= (from as number)
                    && (from === 5 || myConfirmed < ([1, 3, 5][[0, 1, 3].indexOf(from as number)] ?? 99));
                  return (
                    <div key={String(from)} style={{
                      display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline",
                      padding: "9px 12px", borderRadius: here ? "var(--r-xs)" : 0,
                      background: here ? "var(--color-sunk)" : "transparent",
                      boxShadow: here ? "none" : "inset 0 -1px 0 var(--color-line-2)",
                    }}>
                      <span style={{ fontSize: 13, fontWeight: here ? 700 : 550 }}>
                        {from === 5 ? "5 or more confirmed" : from === 0 ? "None confirmed yet" : `${from} to ${(from as number) === 1 ? 2 : 4} confirmed`}
                      </span>
                      <span className="fig" style={{ fontSize: 13, fontWeight: 700, color: cap === null ? "var(--color-verified-deep)" : "var(--color-ink-2)" }}>
                        {cap === null ? "no newcomer cap" : `${cap} at once`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                You have <span className="fig" style={{ fontWeight: 700, color: "var(--color-ink-2)" }}>{myConfirmed}</span> confirmed,
                so this rule {myConfirmed >= 5 ? "no longer applies to you" : "is the one that binds you first"}.
              </span>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

