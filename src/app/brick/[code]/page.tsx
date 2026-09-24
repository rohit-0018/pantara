import Link from "next/link";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { takeJob } from "@/server/acts/takeJob";
import { disputeJob } from "@/server/acts/disputeJob";
import { rescopeJob } from "@/server/acts/rescopeJob";
import { deliverJob } from "@/server/acts/deliverJob";
import { tickJob } from "@/server/acts/tickJob";
import { returnJob } from "@/server/acts/returnJob";
import { hydrateJobs } from "@/lib/db/jobs";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { SharedJob } from "@/components/SharedJob";
import { WhatIsLeft } from "@/components/WhatIsLeft";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark, DomainMark, Money as M, Fig } from "@/components/prim";
import { Consideration, BrickCard, BrickRow } from "@/components/brick";
import { changesOf } from "@/lib/market";
import { SpringNum, Deplete, StackBar, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Committed, VerifyStrike } from "@/components/Authored";
import { Dial } from "@/components/draw";
import { BRICKS, BRICK_BY_CODE, APPROVALS, SETTLEMENTS, VENTURES, SOCIETIES, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DISPUTES, CONTRACTS, CALLS, THREADS } from "@/lib/content";
import { DOMAIN_BY_ID, TYPE_BY_CODE, JURISDICTION_NAME, NOW, DAY } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, STATE_MEANS, SURFACE_HUE } from "@/lib/palette";
import { comparables } from "@/lib/consensus";
import { standingOf } from "@/lib/standing";
import { gateFor, waitingOn, takeRefusals } from "@/lib/escalation";
import { Approve } from "@/components/Approve";
import { ActBtn } from "@/components/ActBtn";
import { HowItEnds } from "@/components/HowItEnds";
import { destinationsOf } from "@/lib/db/paid";
import { canBePaid } from "@/lib/money/payout";
import { hydrateSettlements } from "@/lib/db/settled";
import { endingSaidBy } from "@/lib/db/endings";
import { OfferDesk } from "@/components/OfferDesk";
import { allOffersOn } from "@/lib/offers";
import { fieldsFor, placesSays } from "@/lib/places";
import { retests } from "@/lib/house";
import { RetestSlider } from "@/components/RetestSlider";
import { totalGbp, gbp, date, dateLong, until } from "@/lib/fmt";
import { ASSET_LABEL, TIMING_LABEL } from "@/lib/types";
import { PayTiming } from "@/components/block";
import { paySplit, jobMoney, readiness, unlocks, blockOf, blockRoll } from "@/lib/blocks";
import { Countdown } from "@/components/Countdown";
import { Attachments } from "@/components/Attachments";
import { attachmentsOn, mayOpen } from "@/lib/attach";
import { roomMeta } from "@/lib/surfaces";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return roomMeta(BRICK_BY_CODE[decodeURIComponent(code)]?.title, "market");
}


export const dynamic = "force-dynamic";

export default async function BrickPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  /* ⛔ ROUND 23 · G3 · STEP ⑤ — WHERE THE WRITE APPEARS. `BRICK_BY_CODE` is
     built at module load from the generated record; `hydrateJobs()` overlays
     the jobs a member has actually moved. **Without it, taking a job changes
     the table and nothing on any screen**, which the template calls a leak
     rather than a feature. */
  await hydrateJobs();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  /* ⛔ ROUND 27 · K2 · AND THE SETTLEMENTS A MEMBER CAUSED. *Step ⑤: without
     this, two members agree how a dispute ends, the money moves in the
     database, and this page — the one they agreed it on — says nothing.* */
  await hydrateSettlements();
  const b = BRICK_BY_CODE[decodeURIComponent(code)];
  const changes = b ? changesOf(b) : [];
  if (!b) notFound();

  const hue = DOMAIN_HUE[b.domain];
  const st = STATE_HUE[b.state];
  const type = TYPE_BY_CODE[b.typeCode];
  const venture = b.venture ? VENTURES.find((v) => v.id === b.venture) : null;
  const society = b.society ? SOCIETIES.find((x) => x.id === b.society) : null;
  const ticks = APPROVALS.filter((a) => a.brick === b.code);
  const wait = waitingOn(b);
  /* ⛔ ROUND 23 · G3 · WHOSE JOB THIS IS, READ FROM THE SESSION. *It was `ME`
     — the record's protagonist — so every member saw Ines's controls: the
     issuer's tick on somebody else's job, and no Take it on a job they could
     actually take.* **The acts below are written with a `where` that would have
     refused them anyway; this is the surface catching up with the statement.**
     ⚑ `ME` remains the fallback for a request with no session, which the
     middleware does not allow to reach here. */
  const you = await youAre();
  const gate = gateFor(you, b);
  /* ⛔ ROUND 27 · K2 · what this member already said about how it ends, so the
     panel shows them their own sentence rather than asking again. */
  const myEnding = b.state === "disputed" ? await endingSaidBy(b.code, you) : null;
  /* ⛔ ROUND 27 · K3 · AND THE ONE THE ROW ASKS FOR BY NAME: *"a member with no
     destination is told BEFORE they take paid work, not after they finish
     it."* **`takeRefusals` is pure and reads the generated record; this is a
     database read, so it is appended here rather than made async 40 call sites
     deep.** ⚑ *The SENTENCE comes from `canBePaid`, which the Money tab and the
     payout act also read — one function, so the three cannot disagree.* */
  const payStop = totalGbp(b.consideration) > 0 ? canBePaid((await destinationsOf(you))[0] ?? null) : null;
  const refusals = takeRefusals(you, b);
  const settles = SETTLEMENTS.filter((x) => x.brick === b.code).sort((a, z) => a.at - z.at);
  const dispute = DISPUTES.find((d) => d.brick === b.code);
  const contract = CONTRACTS.find((c) => c.brick === b.code);
  const calls = CALLS.filter((c) => c.subjectKind === "brick" && c.subject === b.code);
  const thread = THREADS.find((t) => t.messages.some((msg) => msg.brick === b.code));
  const deps = b.dependsOn.map((c) => BRICK_BY_CODE[c]).filter(Boolean);
  const blocks = BRICKS.filter((x) => x.dependsOn.includes(b.code));
  const comps = comparables(b.domain, b.typeCode);
  const mine = b.holder === you, issuedByMe = b.issuer === you;
  /* §M8 · the offers on this job, derived from the record. Empty for anything
     that is not an open, unheld job. */
  const offers = allOffersOn(b.code);
  /* §Q8 · the fields this job is listed in, and the sentence that says why */
  const places = fieldsFor(b);
  const u = until(b.deadline);
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  const live = b.state === "open" || b.state === "held";
  const escrowRows = SETTLEMENTS.filter((r) => r.brick === b.code).sort((x, y) => x.at - y.at);
  const bAttach = attachmentsOn("brick", b.code).map((a) => ({ a, ...mayOpen(a, you) }));
  const pay = paySplit(b.consideration);
  const jm = jobMoney(b);
  const ready = readiness(b);
  const frees = unlocks(b.code);
  const blk = blockOf(b);
  const roll = blk ? blockRoll(blk.id) : null;
  const metCount = b.criteria.filter((c) => c.status === "met").length;
  /* ⛔ G16 · only a scan-written job that SETTLED has one — `retests()` filters
     on `disclosed`, which is `G18`'s rule that the held-out set is shown after
     the money has moved and not before. */
  const retest = retests().find((r) => r.brick === b.code) ?? null;

  const steps = [
    { at: b.postedAt, label: "Posted", who: b.issuer, note: `Visible to ${b.visibility === "public" ? "everybody" : b.visibility === "society" ? society?.name ?? "a room" : "named parties only"}`, done: true },
    { at: b.claimedAt, label: "Taken", who: b.holder, note: "Money was held and the clock started, in one transaction.", done: !!b.claimedAt },
    { at: b.approvals.holder, label: "Handed over", who: b.holder, note: "The holder ticks that it is done as agreed. This releases nothing on its own.", done: !!b.approvals.holder },
    { at: b.approvals.issuer, label: "Accepted", who: b.issuer, note: "The issuer ticks that it works. Two ticks close the job, and that is the row that writes standing.", done: !!b.approvals.issuer },
    { at: b.settledAt, label: "Paid", who: b.issuer, note: "Held money released against the criteria.", done: !!b.settledAt },
  ];

  return (
    <Shell title={b.code} sub={b.title} hue={hue} wide>
      {/* ⛔ ROUND 14 · S3 · AIR. /brick measured whitespaceShare .883, the
          lowest of any route in the product, and the cuts above made the page
          shorter without making it any less packed. The bands clear each other
          by a section rather than by a paragraph. */}
      <div style={{ display: "grid", gap: 40, paddingTop: 6 }}>

        {/* ⛔ ROUND 9V · V-F4 · THE OTHER HALF OF THE SHARED ELEMENT. A job card
            on My Work carries `job-<code>` and so does this room, so pressing
            the card makes it BECOME this page rather than fading out while an
            unrelated page fades in. There is exactly one of this code in this
            view by definition, which is the condition the mechanism needs. */}
        <SharedJob code={b.code}>
        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 24 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              {/* ⛔ ROUND 13 · F3 · `showMeaning` COMES OFF HERE. The chip read
                  "Open · Nobody has taken this yet" and the sidebar 600px to
                  the right, under a heading "Who is on it", reads "Held by ·
                  Nobody has taken it" and then "Waiting on · Nobody has taken
                  it, so there is no tick to wait for". Three statements of one
                  fact above the fold. The chip keeps the meaning in its
                  `title`, which is what `showMeaning` is the alternative to. */}
              <StateMark state={b.state} />
              <Chip href={`/market?d=${b.domain}`} hue={{ solid: hue.solid, room: "rgba(255,255,255,.6)", deep: hue.deep }}>{DOMAIN_BY_ID[b.domain].name}</Chip>
              <Chip title={type?.requires.join(" · ")}><span className="fig" style={{ fontSize: 11.5 }}>{b.typeCode}</span></Chip>
              <Chip>{JURISDICTION_NAME[b.jurisdiction] ?? b.jurisdiction}</Chip>
              {society && <Chip href={`/society/${society.id}`} hue={SURFACE_HUE.societies}>{society.name}</Chip>}
              {b.transferable && <Chip title="Can be handed on — to somebody who accepts">Transferable</Chip>}
              {b.splitWith && <Chip>Split between two</Chip>}
              {type?.gap && <Chip hue={STATE_HUE.delivered}>No registry type fits this</Chip>}
              {/* ⛔ ROUND 12 · G13 · THE BRICK WEARS ITS ORIGIN, and the origin
                  is a door back to the evidence. A machine proposed this job; a
                  person signed it; and anybody holding it can walk backwards
                  from here to the hundred and fifty answers that did not name
                  the issuer. **That walk is `BRIEF-12` G13's own test, and if
                  it breaks anywhere the round did not ship.** */}
              {b.origin && (
                <Chip href={`/evidence/${b.origin.market}`} hue={SURFACE_HUE.seo}>
                  Written from the {b.origin.marketName} scan
                </Chip>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 34, alignItems: "end" }} className="bk-hero">
              <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
                <span className="fig" style={{ fontSize: 13, fontWeight: 600, color: "var(--room-ink-3)" }}>{b.code}</span>
                <h1 className="display" style={{ fontSize: "clamp(24px, 4.2vw, 52px)" }}>{b.title}</h1>
                <p style={{ fontSize: 15, color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "58ch" }}>{b.brief}</p>
                {/* ⛔ ROUND 12 · G16 + G17 · THE SECOND TICK IS THE WORLD, AND
                    IT LANDS HERE. On the brick and on the issuer — never on the
                    holder, who controlled the pages they published and did not
                    control the model. Their record gets the act and the two
                    ticks like every other job, and nothing else. */}
                {retest && (
                  <span className="rt-mark" style={{ color: retest.mark === "flat" ? "var(--color-ink-2)" : "var(--color-ink)" }}>
                    <span aria-hidden className="rt-ring" style={{
                      borderColor: retest.mark === "moved" ? "var(--color-verified-deep)"
                        : retest.mark === "moved-with-control" ? "var(--color-ink)"
                        : "var(--color-ink-3)",
                    }} />
                    {retest.mark === "moved" ? "The world answered differently"
                      : retest.mark === "moved-with-control" ? "The market moved, and so did this"
                      : retest.mark === "flat" ? "The world answered the same way"
                      : "Not readable"}
                  </span>
                )}
                {retest && <RetestSlider retest={retest} tone={hue.solid} />}
                {retest && (
                  <p style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "58ch" }}>
                    {retest.line}{" "}
                    <Link href={`/evidence/${retest.market}`} style={{ fontWeight: 650, textDecoration: "underline", textUnderlineOffset: 3 }}>
                      Read what they said
                    </Link>.
                  </p>
                )}
                {b.origin && (
                  <p style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "58ch" }}>
                    The Analyst wrote it from {b.origin.read}. {MEMBER_BY_HANDLE[b.issuer]?.name ?? b.issuer} signed it on{" "}
                    {new Date(b.origin.signedAt).toISOString().slice(0, 10)} — nothing here posts without that.{" "}
                    <Link href={`/evidence/${b.origin.market}`} style={{ fontWeight: 650, textDecoration: "underline", textUnderlineOffset: 3 }}>
                      Read the answers it was written against
                    </Link>.
                  </p>
                )}
                {/* ⛔ ROUND 16 · §J1 · A JOB IS THE OBJECT THIS WHOLE PRODUCT IS
                    ABOUT AND IT HAD NO ACT ABOVE THE FOLD. Everything a person
                    can do to a brick — take it, tick it, decide on an offer,
                    read why they cannot — lived in panels six hundred pixels
                    down, and which of them applies depends on who is reading.
                    So the door says WHICH ONE IS YOURS, in one control, and
                    lands on it. Four readers, four sentences, one button. */}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 2 }}>
                  <Btn href="#act" tone="brand" size="lg">
                    {mine ? "Declare it done"
                      : issuedByMe ? (offers.length ? "Decide on an offer" : "Your side of it")
                      : b.state === "open" ? (refusals.length ? "See why you cannot take it" : "Take it")
                      : "What is happening to it"}
                  </Btn>
                </div>
              </div>
              {/* ⛔ ROUND 30 · M6 · THE HEADLINE FIGURE IS MARKED. *A gate that
                  reads the first `£n` on this page reads whatever happens to be
                  first — and one did, and passed on £5 where the job is worth
                  £32,800.* **`data-price` is the number, in pence-free GBP, so
                  the record can be asked rather than the prose read** — the
                  same reason `Avatar` carries `data-who` (round 29) and a
                  payout row carries `data-payout` (`M5`). */}
              <div data-price={totalGbp(b.consideration)} style={{ display: "grid", gap: 12, justifyItems: "end" }}>
                <SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={44} weight={800} display tone={hue.solid} />
                <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>{b.consideration.length === 1 ? ASSET_LABEL[b.consideration[0].kind] : `${b.consideration.length} instruments`}</span>
                {/* §AF2 · WHAT YOU GET UP FRONT AND WHAT YOU GET LATER, without
                    reading a paragraph. A job paying half on signing and a job
                    paying everything at the end are different jobs at the same
                    price, and the headline figure cannot tell them apart. */}
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 9, padding: "6px 12px",
                  borderRadius: "var(--r-pill)",
                  background: pay.upfront ? "var(--color-brand)" : "rgba(255,255,255,.55)",
                  color: pay.upfront ? "#fff" : "var(--room-ink-2)",
                  fontSize: 13, fontWeight: 650, whiteSpace: "nowrap",
                }}>
                  {pay.upfront
                    ? <>{gbp(pay.upfront)} on signing · {gbp(pay.deferred)} after</>
                    : <>Nothing up front · all {gbp(pay.total)} after the work</>}
                </span>
                {live && (
                  <div style={{ display: "grid", gap: 7, width: 200 }}>
                    <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} over={u.overdue ? Math.abs(u.days) : 0} height={8} />
                    <span style={{ fontSize: 13, color: "var(--room-ink-2)", textAlign: "right" }}>
                      {/* ⛔ ROUND 13 · §④ · THE DEADLINE RUNS NOW. `until()`
                          rounds to the nearest day, so eleven hours left read
                          "today" and thirteen read "1 day left" — a holder
                          deciding whether to claim needs the difference and the
                          record already held it. The server still renders the
                          rounded sentence, so the page is complete before any
                          script runs; the clock replaces it once it is going.
                          `components/Countdown.tsx` carries the source. */}
                      <Countdown at={b.deadline} overdue={u.overdue}
                        fallback={u.overdue ? `${Math.abs(u.days)} days past the deadline` : `${u.days} days left`} />
                      <span style={{ color: "var(--color-ink-3)" }}> · due {dateLong(b.deadline)}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* ⛔ 9V V-F3 · WHAT IS LEFT. This page held the answer to "what
                still has to happen before this pays" in TWO SEPARATE PLACES —
                the criteria a third of the way down, and the five stages
                further down again — and a reader had to assemble it from two
                lists that never appear on screen together. Six things, in
                order, at the door. */}
            <WhatIsLeft closed={!!b.settledAt}
              rows={[
                /* ⛔ ROUND 15 · §M5 · A CRITERION THAT RELEASES MONEY SAYS SO,
                   HERE, IN THE LIST A HOLDER READS FIRST. `Milestone
                   acceptance` was `partial` because the money and the test were
                   two unconnected halves of one job: three ordered criteria on
                   one side, "60% on acceptance, 40% on a vest" on the other,
                   and nothing joining them. A holder deciding what to do next
                   needs to know which line pays. */
                ...b.criteria.map((c, i) => {
                  const pays = b.consideration.filter((p) => p.onCriterion === c.id);
                  const sum = pays.reduce((t, p) => t + p.gbp, 0);
                  return {
                    key: `c${i}`, label: `Criterion ${i + 1} · ${c.text}`,
                    done: c.status === "met",
                    who: c.status === "failed" ? "failed" : c.status === "met" ? undefined : "open",
                    pays: sum > 0 ? `releases ${gbp(sum)}` : undefined,
                  };
                }),
                { key: "h", label: "The holder ticks that it is done as agreed", done: !!b.approvals.holder, who: b.holder ?? "unclaimed" },
                { key: "i", label: "The issuer ticks that it works", done: !!b.approvals.issuer, who: b.issuer },
                { key: "p", label: "The held money is released", done: !!b.settledAt },
              ]}
            />
          </div>
        </Room>
        </SharedJob>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.55fr) minmax(0,1fr)", gap: 34, alignItems: "start" }} className="bk-grid">
          <div style={{ display: "grid", gap: 34, minWidth: 0 }}>

            {/* ⛔ ROUND 10 · §AK4 + §AK5 · WHAT THE ISSUER ATTACHED, AND IT SITS
                ABOVE "WHAT COUNTS AS DONE" ON PURPOSE. His words: *"attach
                documents to bricks which you choose… for people to read."* The
                only reason to read one is to decide whether to take the job,
                and that decision is made against the criteria — so the material
                comes first and the test comes second, which is the order a
                person actually reads them in.

                ⛔ AND A BRICK'S ATTACHMENTS ARE ALMOST ALWAYS OPEN, by seed and
                by argument: a document nobody may read cannot inform a decision
                to take a job. The reach mechanism is the same one; what changes
                is which end of it this object lives at. */}
            {bAttach.length > 0 && (
              <section style={{ display: "grid", gap: 14 }}>
                <H level={2}>What the issuer attached</H>
                <Attachments mine={b.issuer === you} rows={bAttach} hue={hue.solid}
                  note="Read before you take it. Nothing here changes the criteria below — those are the whole test." />
              </section>
            )}

            {/* Criteria — drawn as progress, then listed */}
            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} >
                What counts as done
              </H>
              <Panel>
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8 }}>
                      <SpringNum value={metCount} size={32} weight={800} display tone="var(--color-verified-deep)" />
                      <span style={{ fontSize: 15, color: "var(--color-ink-3)" }}>of {b.criteria.length} met</span>
                    </span>
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <StackBar height={10} total={b.criteria.length} parts={[
                        { label: "met", value: metCount, hue: "var(--color-verified)" },
                        { label: "failed", value: b.criteria.filter((c) => c.status === "failed").length, hue: "var(--color-disputed)" },
                        { label: "open", value: b.criteria.filter((c) => !["met", "failed"].includes(c.status)).length, hue: "var(--color-sunk)" },
                      ]} />
                    </div>
                  </div>
                  {/* ⛔ ROUND 13 · F3 · THE SAME THREE CRITERIA WERE PRINTED
                      TWICE ON THIS PAGE, 400px APART. `WhatIsLeft` at the door
                      lists every criterion in order with its status — that is
                      the whole reason 9V put it there, to stop the answer to
                      "what still has to happen" living in two places — and this
                      section then printed all three again as three bordered
                      cards. Three places, not two.
                      So this section stops being a second list and becomes what
                      it should always have been: the progress, and the EVIDENCE
                      — only the criteria somebody has argued with or failed.
                      On a brick where nothing is contested it is a bar and a
                      figure, which is the honest amount of screen that fact
                      deserves. */}
                  {(() => {
                    const contested = b.criteria.filter((c) => c.counteredText || c.status === "failed");
                    if (!contested.length) return (
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                        Nobody has argued with any of them.
                      </span>
                    );
                    return (
                      <div style={{ display: "grid", gap: 10 }}>
                        {contested.map((c) => {
                          const i = b.criteria.indexOf(c);
                          const tone = c.status === "failed" ? "var(--color-disputed-deep)" : "var(--color-ink-3)";
                          return (
                            <div key={c.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 14, alignItems: "start", padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                              <span style={{ width: 20, height: 20, borderRadius: "var(--r-xs)", border: `2px solid ${tone}`, display: "grid", placeItems: "center" }} className="fig">
                                <span style={{ fontSize: 10, fontWeight: 700, color: tone }}>{i + 1}</span>
                              </span>
                              <span style={{ display: "grid", gap: 6, minWidth: 0 }}>
                                <span style={{ fontSize: 13, lineHeight: 1.5 }}>{c.text}</span>
                                {c.counteredText && (
                                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", padding: "9px 12px", borderRadius: 10, background: "var(--color-surface)" }}>
                                    <strong style={{ fontWeight: 700 }}>Countered · </strong>{c.counteredText}
                                  </span>
                                )}
                              </span>
                              <span style={{ fontSize: 11.5, fontWeight: 650, color: tone, textTransform: "capitalize" }}>{c.status}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </Panel>
            </section>

            <section style={{ display: "grid", gap: 14 }}>
              {/* ⛔ ROUND 14 · S3 · THIS SUB WAS THE DOOR'S PILL, RE-TYPED.
                  The header of this page carries "Nothing up front · all
                  £31,600 after the work" beside the figure, in the one place a
                  person reads before they scroll. Saying it again as the
                  caption of the section that then DRAWS it is the third
                  statement of one fact on one screen. */}
              <H level={2}>The price</H>
              <Panel>
                <div style={{ display: "grid", gap: 22 }}>
                  {/* §AF2 · when each part arrives */}
                  <PayTiming parts={b.consideration} />
                  {/* §AF3 · HELD, RELEASED AND OUTSTANDING ARE THREE DIFFERENT
                      THINGS ON ONE JOB. Held is in escrow now. Released has
                      been paid. Outstanding is a promise with a date on it —
                      and it is the figure a person carrying a job for three
                      months is actually exposed to. */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px,1fr))", gap: 2, borderRadius: "var(--r-sm)", overflow: "hidden" }}>
                    {[
                      { k: "Held", v: jm.held, note: "in escrow now" },
                      { k: "Released", v: jm.released, note: "already paid" },
                      { k: "Outstanding", v: jm.outstanding, note: "promised, not held" },
                    ].map((x) => (
                      /* ⛔ ROUND 14 · S3 · A BOX AROUND A ZERO. Two of these
                         three are £0 on most bricks — the money is held and
                         nothing has been released or promised — and giving a
                         zero the same filled cell as the live figure says the
                         three are equally worth looking at. The one carrying
                         money keeps its ground. */
                      <div key={x.k} style={{ background: x.v ? "var(--color-sunk)" : "transparent", padding: "14px 16px", display: "grid", gap: 3 }}>
                        <Label>{x.k}</Label>
                        <span className="fig" style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em", color: x.v ? "var(--color-ink)" : "var(--color-ink-3)" }}>{gbp(x.v)}</span>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{x.note}</span>
                      </div>
                    ))}
                  </div>
                  {/* ⛔ ROUND 14 · S3 · ON A ONE-PART JOB THIS IS `PayTiming`
                      AGAIN. Both draw the same row — the amount, the condition
                      it moves on, and whether it is held — and on the great
                      majority of bricks there is exactly one part, so the
                      reader got "£31.6k · On acceptance of every criterion"
                      twice, eighty pixels apart. It earns its place the moment
                      there are two parts to tell apart. */}
                  {b.consideration.length > 1 && (
                    <Consideration parts={b.consideration} compactMode={false} held={b.state !== "open" && b.state !== "expired"} />
                  )}
                </div>
              </Panel>

              {/* ⛔ §AA2 · the record knew this job had been cut, or its date
                  moved, and the job's own page never said so. */}
              <Panel tone={changes.length ? undefined : "sunk"}>
                <div style={{ display: "grid", gap: changes.length ? 12 : 6 }}>
                  <Label tone={changes.length ? "var(--color-disputed)" : undefined}>
                    {changes.length ? "The terms have moved since it was posted" : "The terms have not moved"}
                  </Label>
                  {changes.length === 0 ? (
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                      Posted {date(b.postedAt)} at this price and this date, and neither has been changed since.
                    </span>
                  ) : changes.map((c, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 13, alignItems: "start" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", height: 24, padding: "0 10px",
                        borderRadius: "var(--r-pill)", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
                        background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)",
                      }}>{c.what === "price" ? "price cut" : "date moved"}</span>
                      <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 9, flexWrap: "wrap" }}>
                          <span className="fig" style={{ fontSize: 13, textDecoration: "line-through", color: "var(--color-ink-3)" }}>{c.from}</span>
                          <span aria-hidden style={{ color: "var(--color-ink-3)" }}>→</span>
                          <span className="fig" style={{ fontSize: 15, fontWeight: 800, letterSpacing: "-0.03em" }}>{c.to}</span>
                          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(c.at)}</span>
                        </span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{c.note}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </Panel>
              {/* ⛔ ROUND 15 · §M5 · THE ESCROW SAYS WHAT IT HOLDS AND WHAT LET
                  EACH PART GO. It showed an address and a boolean — and the
                  boolean was stored on the brick while the money was stored in
                  `SETTLEMENTS`, two sources for one fact that could disagree
                  and no way to notice. The lock is DERIVED from the rows now,
                  and each row names its own cause.

                  ⚑ The standing admission stays and is permanent: no contract
                  is deployed, and pretending otherwise in a demo would be the
                  one lie this object cannot afford. */}
              {b.escrow && (
                <Panel tone="sunk">
                  <div style={{ display: "grid", gap: 11 }}>
                    <Label>Escrow</Label>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-2)", wordBreak: "break-all" }}>{b.escrow.contract}</span>
                      <Chip hue={escrowRows.some((r) => r.kind === "hold" && !escrowRows.some((x) => x.kind === "release" && x.part === r.part)) ? STATE_HUE.open : STATE_HUE.verified}>
                        {(() => {
                          const stillHeld = escrowRows.filter((r) => r.kind === "hold" && !escrowRows.some((x) => x.kind === "release" && x.part === r.part));
                          if (stillHeld.length) return `${gbp(stillHeld.reduce((t, r) => t + r.gbp, 0))} locked`;
                          return escrowRows.some((r) => r.kind === "refund") ? "Returned to the issuer" : "Everything released";
                        })()}
                      </Chip>
                    </div>
                    {escrowRows.length > 0 && (
                      <div style={{ display: "grid", gap: 6 }}>
                        {escrowRows.filter((r) => r.kind !== "hold").map((r) => (
                          <span key={r.id} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 11.5, flexWrap: "wrap" }}>
                            <span className="fig" style={{ fontWeight: 700, color: "var(--color-verified-deep)" }}>{gbp(r.gbp)}</span>
                            <span style={{ color: "var(--color-ink-2)" }}>{r.kind === "refund" ? "returned" : r.cause ?? "released"}</span>
                            <span className="fig" style={{ marginLeft: "auto", color: "var(--color-ink-3)" }}>{date(r.at)}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                      Pantara cannot reach this contract and holds no client money. No contract is deployed —
                      these rows are the record of what the escrow condition would have done.
                    </span>
                  </div>
                </Panel>
              )}
            </section>

            {/* ⛔ ROUND 27 · K2 · THIS SECTION WAS GATED ON A FIXTURE ROW, AND
                THE DRIVE FOUND IT IN ONE PASS. *`dispute` is
                `DISPUTES.find(...)` — the GENERATED record — so a job two real
                members disputed through the product had `state = 'disputed'`
                and **no disagreement section at all**, which means no way to
                end it.* **The section is about the STATE; the generated detail
                is one thing inside it.** */}
            {(dispute || b.state === "disputed") && (
              <section style={{ display: "grid", gap: 14 }}>
                <H level={2} >The disagreement</H>
                <Panel hue={STATE_HUE.disputed}>
                  <div style={{ display: "grid", gap: 16 }}>
                    {dispute && (
                    <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
                      <Party label="Raised by" handle={dispute.raisedBy} />
                      <Party label="Against" handle={dispute.against} />
                      <div style={{ display: "grid", gap: 5 }}>
                        <Label tone="var(--color-disputed-deep)">Arbitrator</Label>
                        {dispute.arbitrator ? <MemberName handle={dispute.arbitrator} size={13} /> : <span style={{ fontSize: 13 }}>Not yet routed</span>}
                      </div>
                    </div>
                    )}
                    {(dispute?.criteria ?? []).slice(0, 3).map((c) => (
                      <div key={c.id} style={{ display: "grid", gap: 5, padding: "13px 15px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{c.claim}</span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{c.evidence}</span>
                        {c.finding && <Chip hue={c.finding === "failed" ? STATE_HUE.disputed : STATE_HUE.verified}>Found: {c.finding}</Chip>}
                      </div>
                    ))}
                    <Refusal label="Never decided automatically">
                      A person decides. Automatic checks may restrict, flag and queue.
                    </Refusal>

                    {/* ⛔ ROUND 27 · K2 · AND UNTIL THIS ROUND THAT WAS THE END
                        OF THE PAGE. *A dispute was a state change and nothing
                        else: `refund` is a settlement kind no act wrote, so a
                        buyer who rejected the work had their money sitting
                        still with no mechanism to return it.* **`HowItEnds`
                        carries the three endings and the authority this product
                        does not have.** */}
                    <HowItEnds code={b.code} price={totalGbp(b.consideration)}
                      mine={mine || issuedByMe} said={myEnding} />
                  </div>
                </Panel>
              </section>
            )}

            <section style={{ display: "grid", gap: 14 }}>
              <H level={2}>What happened, and when</H>
              <div style={{ display: "grid", gap: 0 }}>
                {steps.map((t, i) => (
                  <div key={t.label} style={{ display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 16 }}>
                    <div style={{ display: "grid", justifyItems: "center", gap: 0 }}>
                      <span style={{
                        width: 22, height: 22, borderRadius: "var(--r-xs)", marginTop: 4,
                        /* ⛔ ROUND THREE §8 · A CONFIRM TICK THAT HAS NEVER
                           RENDERED ON ANY OF 1,468 PAGES. Both this line and
                           the one below tested `t.label === "Confirmed"`, and
                           the `steps` array has no such label — it is
                           Posted · Taken · Handed over · Accepted · Paid.
                           Measured: `document.querySelectorAll('path[d^="M2.6 6.2"]')`
                           on /brick/PR-0108 → 0. The green mark and the confirm
                           colour were unreachable code on every brick page in
                           the product, on the one timeline whose whole argument
                           is that two ticks close the job.
                           The tick belongs on ACCEPTED — the issuer's tick, the
                           second of the two, the row that writes standing — and
                           it is the one step where confirm green means what
                           SYSTEM-9 §② says it means. */
                        background: t.done ? (t.label === "Accepted" ? "var(--color-verified)" : hue.solid) : "var(--color-sunk)",
                        border: t.done ? "none" : "2px dashed var(--color-ink-4)",
                        display: "grid", placeItems: "center",
                      }}>
                        {t.done && t.label === "Accepted" && <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </span>
                      {i < steps.length - 1 && <span style={{ width: 2, flex: 1, minHeight: 26, background: t.done ? hue.solid : "var(--color-line)", opacity: t.done ? 0.35 : 1 }} />}
                    </div>
                    {/* ⛔ §8b · AND A STEP THAT HAS NOT HAPPENED WAS FADED TO
                        `opacity: 0.5` — four of five on PR-0108. SYSTEM-9 §②
                        forbids a transparent copy of the primary ink for exactly
                        this reason: "not yet" at half alpha cannot be
                        contrast-checked, and it reads as unfinished rather than
                        as future. A step ahead of you is drawn in the quiet ink
                        this product already has, at full strength. */}
                    <div style={{ display: "grid", gap: 5, paddingBottom: 22, color: t.done ? undefined : "var(--color-ink-3)" }}>
                      <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{t.label}</span>
                        {t.at && <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{dateLong(t.at)}</span>}
                        {!t.done && <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>not yet</span>}
                      </div>
                      {t.who && t.done && <MemberName handle={t.who} size={13} squareSize={20} />}
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45, maxWidth: "62ch" }}>{t.note}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* H1 · both ticks, shown side by side, and what is missing said
                  plainly. Neither party can tick for the other. */}
              <Approve
                code={b.code}
                waiting={wait}
                holder={b.holder ? { handle: b.holder, name: MEMBER_BY_HANDLE[b.holder]?.name ?? b.holder, at: b.approvals.holder ? date(b.approvals.holder) : null, note: ticks.find((a) => a.by === "holder")?.note ?? null } : null}
                issuer={{ handle: b.issuer, name: MEMBER_BY_HANDLE[b.issuer]?.name ?? b.issuer, at: b.approvals.issuer ? date(b.approvals.issuer) : null, note: ticks.find((a) => a.by === "issuer")?.note ?? null }}
                me={you}
                gate={{ ...gate, tierLabel: gate.tier === "standard" ? "Standard" : gate.tier === "operator" ? "Operator" : "House" }}
              />
            </section>

            {/* §AD6 · WHERE THIS JOB SITS. Three different questions, and they
                were being answered in one undifferentiated grid: what it
                belongs to, what must close before it, and what is waiting
                behind it. A job blocking four other people's work is a
                different job from one blocking none, and the record knew. */}
            {(blk || deps.length > 0 || frees.length > 0) && (
              <section style={{ display: "grid", gap: 16 }}>
                <H level={2} sub={blk
                  ? `Part of ${blk.name}, which is ${roll ? `${roll.done} of ${roll.total} closed` : "in progress"}.`
                  : "This job stands alone. Nothing else in the market depends on when it finishes."}>
                  Where it sits
                </H>

                {blk && roll && (
                  <Link href={`/block/${blk.id}`} className="hoverable" style={{
                    position: "relative", overflow: "hidden", display: "grid", gap: 12,
                    background: "var(--color-brand-deep)", color: "var(--color-oink)",
                    borderRadius: "var(--r-card)", padding: "20px 22px",
                  }}>
                    <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: DOMAIN_HUE[blk.domain].solid }} />
                    <span style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", paddingLeft: 8 }}>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{blk.id}</span>
                      <span style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.02em" }}>{blk.name}</span>
                    </span>
                    <span style={{ display: "flex", gap: 3, paddingLeft: 8 }}>
                      {roll.bricks.map((x) => (
                        <span key={x.code} title={x.code} style={{
                          flex: 1, height: 8, borderRadius: 2,
                          outline: x.code === b.code ? "2px solid var(--color-oink)" : undefined, outlineOffset: 1,
                          background: x.state === "settled" || x.state === "verified" ? "var(--color-verified)"
                            : x.state === "held" || x.state === "delivered" ? "var(--color-brand)"
                            : "var(--color-oink-3)",
                        }} />
                      ))}
                    </span>
                    <span style={{ fontSize: 13, color: "var(--color-oink-2)", paddingLeft: 8 }}>
                      Job {roll.bricks.findIndex((x) => x.code === b.code) + 1} of {roll.total} · {roll.ready.length} of them can be taken today →
                    </span>
                  </Link>
                )}

                {/* Stacked, not side by side: a row squeezed into a 300px
                    column truncates its title to three letters, and the whole
                    point of naming what blocks what is that you can read it. */}
                <div style={{ display: "grid", gap: 22 }}>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label tone={ready.state === "waiting" ? "var(--color-delivered)" : undefined}>
                      {deps.length ? (ready.state === "waiting" ? "Must close before this can start" : "Closed before this could start") : "Nothing comes first"}
                    </Label>
                    {deps.length === 0 ? (
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                        It can be taken the moment somebody wants it.
                      </span>
                    ) : deps.map((d) => <BrickRow key={d.code} b={d} hideBlock />)}
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Label>{frees.length ? "Waiting on this one" : "Nothing waits on it"}</Label>
                    {frees.length === 0 ? (
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                        Finishing late costs you and the issuer. It costs nobody else their start date.
                      </span>
                    ) : (
                      <>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                          <span className="fig" style={{ fontWeight: 700 }}>{frees.length}</span>{" "}
                          {frees.length === 1 ? "job cannot start" : "jobs cannot start"} until this one closes.
                        </span>
                        {frees.slice(0, 4).map((d) => <BrickRow key={d.code} b={d} hideBlock />)}
                      </>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>

          <aside style={{ display: "grid", gap: 22, alignContent: "start", position: "sticky", top: "calc(var(--topbar) + 10px)" }} className="bk-flank">
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <Label>Who is on it</Label>
                <Party label="Issued by" handle={b.issuer} standing />
                {b.holder ? <Party label="Held by" handle={b.holder} standing /> : (
                  <div style={{ display: "grid", gap: 5 }}><Label>Held by</Label><span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>Nobody has taken it</span></div>
                )}
                {b.splitWith && <Party label="Split with" handle={b.splitWith} standing />}
                {wait.closed ? (
                  <div style={{ display: "grid", gap: 5 }}>
                    <Label>Closed by</Label>
                    <span style={{ fontSize: 13, color: "var(--color-verified-deep)" }}>Both parties ticked it</span>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 5 }}>
                    <Label>Waiting on</Label>
                    {/* §AA4 · this read "The holder's tick" on a job with no
                        holder, which is a tick nobody can give. */}
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                      {!b.holder ? "Nobody has taken it, so there is no tick to wait for"
                        : wait.waitingOn === "issuer" ? "The issuer's tick"
                        : wait.waitingOn === "holder" ? "The holder's tick" : "Nobody"}
                    </span>
                  </div>
                )}
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 10 }}>
                <Label>If nothing happens</Label>
                <Committed brick={b} viewer={you} alwaysOpen />
              </div>
            </Panel>

            {(mine || issuedByMe) && (
              <Panel hue={SURFACE_HUE.work} id="act">
                <div style={{ display: "grid", gap: 10 }}>
                  <Label tone={SURFACE_HUE.work.deep}>{mine ? "Your options" : "Your side"}</Label>
                  {/* ⛔ ROUND NINE · THESE SIX BUTTONS CRASHED THE PAGE.
                      `Btn` throws in development when it has no href, no
                      onClick and is not a submit — a guard added to stop dead
                      controls shipping. Six of them here had no handler, so
                      5.7% of brick pages returned HTTP 500 and the guard's
                      crash WAS the shipped behaviour. A guard that takes the
                      page down is worse than the fault it prevents.

                      They are real acts now, through `ActBtn`, which is the
                      component that exists for exactly this: a `says` act
                      writes and shows what it wrote, and a `decides` act asks
                      first, because handing work back changes somebody else's
                      position and those are never one click away. */}
                  {mine ? (
                    <>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {/* ⛔ ROUND 23 · G3 · THE ACT, NOT A PILL. `returnJob`'s
                            `where` is the guard: only the holder, only while it
                            is held. */}
                        <ActBtn label="Hand it back" act={returnJob.bind(null, b.code)} kind="decides" size="sm"
                          ask="The job returns to the Market carrying its history, and the hold is released. Your record keeps the row."
                          done="Handed back — it is on the Market again" />
                        {b.transferable
                          ? <ActBtn label="Hand it on" records="this job's record, and the issuer's inbox" kind="asks" size="sm"
                              ask="Name who you are offering it to. They have to accept; nothing moves until they do."
                              placeholder="Their handle" done="Offered on" />
                          : <Btn size="sm" disabled title="Not marked transferable at issuance">Hand it on</Btn>}
                      </div>
                      <ActBtn label="Declare it done" act={deliverJob.bind(null, b.code)} kind="decides" tone="brand" full
                        ask="This is your tick. It says the work was handed over as agreed. It releases nothing on its own — the job closes when the issuer ticks it too."
                        done="Ticked — waiting on the issuer" />
                      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                        This is your tick. It closes when the issuer ticks it too.
                      </span>
                    </>
                  ) : (
                    <div style={{ display: "grid", gap: 8 }}>
                      <ActBtn label="Tick that it is done" act={tickJob.bind(null, b.code)} kind="decides" size="sm" full
                        ask="This says the work does what was agreed. It is the second tick, it closes the job, and it is the row that writes their standing."
                        done="Ticked — the job is closed and the money releases" />
                      {/* ⛔ ROUND 23 · G7 · `rescopeJob` EXISTS AND THE STUDIO
                          PRESSES IT. This control said "nothing has moved yet"
                          about the same act, on the job's own page — one act
                          with two answers depending on which door you came
                          through. */}
                      <ActBtn label="Re-scope it outward" act={rescopeJob.bind(null, b.code)} kind="decides" size="sm" full
                        ask="Nobody inside the room took it. Re-scoping widens the audience and the job carries its history with it."
                        done="Re-scoped — it is visible to the whole market" />
                      {/* ⛔ ROUND 27 · K2 · AND THE OTHER ANSWER TO A DELIVERY,
                          WHICH HAD NO CONTROL AT ALL. *`disputeJob` has existed
                          since round 23 — one statement, guarded, tested — and
                          **nothing in the product pressed it.** Driven: the
                          issuer's panel offered "Tick that it is done" and
                          "Re-scope it outward" and no way to say no.* **A tick
                          with no refusal beside it is a form with one button,
                          and `K2` cannot resolve a dispute nobody can raise.** */}
                      {b.state === "delivered" && (
                        <ActBtn label="It is not what I asked for" act={disputeJob.bind(null, b.code)} kind="decides" size="sm" full
                          ask="This says the work does not do what was agreed. It holds the money where it is — it does not move it — and the two of you then say how it should end."
                          done="Disputed — it is on the record as unfinished" />
                      )}
                    </div>
                  )}
                </div>
              </Panel>
            )}

            {/* ⛔ §M8 · THE ACCEPTANCE EVENT. An issuer standing on their own
                open job is the person the Clerk's §1 is written for, and until
                now this page gave them nothing to decide: the offer lived as
                one line of body text on an Inbox card, under a button that set
                a boolean. `lib/offers.ts` holds why the fourth consequence is
                the point. */}
            {issuedByMe && b.state === "open" && !b.holder && offers.length > 0 && (
              <Panel hue={SURFACE_HUE.clerk}>
                <OfferDesk brick={b} offers={offers} />
              </Panel>
            )}

            {/* O1 · every reason this job cannot be taken, at the point of
                taking it, each with what clears it. A control that is simply
                missing teaches nothing. */}
            {!mine && !issuedByMe && b.state === "open" && (
              <Panel hue={refusals.length ? STATE_HUE.delivered : SURFACE_HUE.market} id="act">
                <div style={{ display: "grid", gap: 11 }}>
                  {/* ⛔ ROUND THREE §9 · THE MARKET'S MOST IMPORTANT REFUSAL WAS
                      THE LEAST READABLE STRING ON THE TAB. Amber as TYPE on its
                      own room measured 1.91:1 at 12px, on the label that tells a
                      member they cannot take the job they came to take. Solid
                      fills, deep writes. */}
                  <Label tone={refusals.length ? "var(--color-delivered-deep)" : SURFACE_HUE.market.deep}>
                    {refusals.length ? "You cannot take this yet" : "You can take this"}
                  </Label>
                  {refusals.length === 0 ? (
                    <>
                      <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                        Taking it holds the money and starts the clock, in one transaction.
                      </span>
                      {/* ⛔ ROUND 27 · K3 · TOLD, NOT BLOCKED, AND THE DISTINCTION
                          IS THE WHOLE OF IT. *The row says "a member with no
                          destination is TOLD before they take paid work, not
                          after they finish it." The first draft appended it to
                          `refusals`, which is the list that DISABLES the
                          control — and with no payments partner connected that
                          stops every member taking every paid job, which is the
                          product not working rather than the product being
                          honest.* **A warning above the act; the act stays.**
                          ⚑ The sentence is `canBePaid`'s, which the Money tab
                          and the payout act also read. */}
                      {payStop && (
                        <span style={{
                          display: "grid", gap: 3, padding: "10px 12px", borderRadius: "var(--r-sm)",
                          background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)",
                          fontSize: 11.5, lineHeight: 1.45,
                        }}>
                          <b style={{ fontWeight: 700 }}>Before you take this: {payStop.rule.toLowerCase()}</b>
                          <span>{payStop.why} {payStop.clears}.</span>
                        </span>
                      )}
                      <ActBtn label="Take it" act={takeJob.bind(null, b.code)} kind="decides" tone="brand" full
                        ask="Taking it holds the money and starts the clock, in one transaction. The deadline is binding from that moment."
                        done="Taken — the money is held and the clock is running" />
                    </>
                  ) : (
                    <div style={{ display: "grid", gap: 9 }}>
                      {refusals.map((r) => (
                        <div key={r.rule} style={{ display: "grid", gap: 4, padding: 12, borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                          <span style={{ fontSize: 13, fontWeight: 700 }}>{r.rule}</span>
                          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{r.why}</span>
                          <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", paddingTop: 2 }}>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{r.clears}</span>
                            {r.href && <Btn size="sm" href={r.href}>Go</Btn>}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>
            )}

            {/* ⛔ ROUND 17 · §Q8 · WHERE THIS JOB IS LISTED, AND WHY.
                A tier buys PLACES, never POSITION — `lib/places.ts` carries the
                argument — so the one thing a reader has to be able to check is
                which lists this job is in and how it got there. It sits beside
                `opens` on purpose: `opens` is the figure a paid boost would
                have corrupted, and this is the mechanism that leaves it alone. */}
            <Panel>
              <div style={{ display: "grid", gap: 9 }}>
                <Label>Where it is listed</Label>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  <Chip hue={DOMAIN_HUE[b.domain]}>{DOMAIN_BY_ID[b.domain].name}</Chip>
                  {places.extra.map((d) => (
                    <Chip key={d} href={`/market?d=${d}`} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d].name}</Chip>
                  ))}
                </div>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{placesSays(b)}</span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ display: "grid", gap: 3 }}>
                  <SpringNum value={b.opens} size={24} weight={800} display />
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>opens</span>
                </div>
                <div style={{ display: "grid", gap: 3 }}>
                  <SpringNum value={b.watchers} size={24} weight={800} display />
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>watching</span>
                </div>
              </div>
            </Panel>

            <Panel pad={false}>
              <div style={{ padding: "16px 20px 8px" }}><Label>Read next</Label></div>
              <div style={{ display: "grid", paddingBottom: 8 }}>
                {venture && <Flank href={`/venture/${venture.id}`} l="Venture" v={venture.name} />}
                {society && <Flank href={`/society/${society.id}`} l="Society" v={society.name} />}
                {thread && <Flank href={`/inbox?t=${thread.id}`} l="Thread" v={thread.title} />}
                {/* ⛔ ROUND 21 · D6 · THE DOOR TO THE CLERK IS ALWAYS HERE, AND
                    THE DRIVE THAT FOUND IT MISSING WAS FOLLOWING A SENTENCE.
                    §⑦ asks for one walk — a post names a job, you follow it to
                    the job and on to the Clerk — and it stopped dead on every
                    OPEN job, because the door only existed once a contract did.
                    ⚑ A job with no contract is not a job with nothing to say
                    about one: the Clerk is what drafts it, and "not drafted
                    yet" is a fact this page holds and was keeping to itself. */}
                {contract
                  ? <Flank href={`/clerk?c=${contract.id}`} l="Contract" v={`Version ${contract.version}`} />
                  : <Flank href={`/clerk?b=${b.code}`} l="Contract" v="Not drafted yet" />}
                {calls.length > 0 && <Flank href="/workroom" l="Calls" v={`${calls.length} about this`} />}
                <Flank href={`/consensus?d=${b.domain}`} l="What this costs" v={DOMAIN_BY_ID[b.domain].name} />
              </div>
            </Panel>

            {comps.length > 0 && (
              <Panel pad={false}>
                <div style={{ padding: "16px 20px 8px" }}><Label>What this type settles for</Label></div>
                <div style={{ paddingBottom: 10 }}>
                  {comps.slice(0, 5).map((c) => (
                    <Link key={c.brick} href={`/brick/${c.brick}`}>
                      <div className="hoverable" style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 20px" }}>
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{c.brick}</span>
                        <M gbp={c.gbp} size={13.5} />
                      </div>
                    </Link>
                  ))}
                </div>
              </Panel>
            )}
          </aside>
        </div>
      </div>
      <style>{`
        @media (max-width: 1080px) { .bk-grid { grid-template-columns: minmax(0,1fr) !important; } .bk-flank { position: static !important; } .bk-hero { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Party({ label, handle, standing }: { label: string; handle: string; standing?: boolean }) {
  const s = standingOf(handle);
  return (
    <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
      <Label>{label}</Label>
      <MemberName handle={handle} size={15} squareSize={26} />
      {standing && s.delivered > 0 && (
        <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "var(--color-ink-3)" }}>
          <span style={{ display: "inline-flex", width: 44, height: 5, borderRadius: "var(--r-pill)", background: "var(--color-sunk)", overflow: "hidden" }}>
            <span style={{ width: `${s.score}%`, background: "var(--color-verified)", borderRadius: "var(--r-pill)" }} />
          </span>
          {s.score} · {s.delivered} confirmed
        </span>
      )}
    </div>
  );
}

function Flank({ href, l, v }: { href: string; l: string; v: string }) {
  return (
    <Link href={href} className="hoverable">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 20px", alignItems: "center" }}>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{l}</span>
        <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v}</span>
      </div>
    </Link>
  );
}
