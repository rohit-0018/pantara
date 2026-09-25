import Link from "next/link";
import { hydrateJobs } from "@/lib/db/jobs";
import { hydrateProjects } from "@/lib/db/projects";
import { SHAPE_SAID } from "@/lib/making";
import { youAre } from "@/lib/db/session";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Label, H, Panel, Chip, Btn, MemberName, Empty, DomainMark } from "@/components/prim";
import { ActBtn } from "@/components/ActBtn";
import { BrickRow } from "@/components/brick";
import { DepGraph, PayTiming } from "@/components/block";
import { Studio } from "@/components/Studio";
import { firstAct } from "@/lib/acts";
import { performAct } from "@/components/Acts";
import { withFrom } from "@/lib/from";
import { Stagger, StaggerItem, SpringNum } from "@/components/draw";
import { blockRoll, readiness, isClosed, paySplit, depth, unlocks } from "@/lib/blocks";
import { BLOCKS, VENTURES, SOCIETIES } from "@/lib/seed";
import { DOMAIN_HUE } from "@/lib/palette";
import { Attachments } from "@/components/Attachments";
import { attachmentsOn, mayOpen } from "@/lib/attach";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { gbp, date } from "@/lib/fmt";
import { BLOCK_STATE_LABEL } from "@/lib/types";
import type { Brick } from "@/lib/types";
import { Steps } from "@/components/Steps";
import { roomMeta } from "@/lib/surfaces";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = blockRoll(decodeURIComponent(id));
  return roomMeta(r?.block.name, "make");
}


export const dynamic = "force-dynamic";

export async function generateStaticParams() { return BLOCKS.map((b) => ({ id: b.id })); }

/* ─── A PROJECT IS READ BY ITS ORDER, SO THE PAGE IS ORDER-LED ───────────────

   The first version of this page was a hero, a panel and a two-column split —
   which is the house pattern, and `walk` rule 11 said so: it fingerprinted
   identically to the Workroom and to Money. It was right. A block is not
   another dashboard; it is a sequence, and the only reading of it that matters
   is what can start now and what is behind what.

   So: a dark BAND rather than a hero — the same ground the block wears on the
   market wall, so a project looks like a project wherever you meet it — then
   the graph, then THE STEPS, which are the bricks grouped by how deep in the
   chain they sit. Step one is everything that can begin today. Nothing in the
   product is laid out this way, because nothing else in the product is a
   sequence.                                                                  */

/* ⛔ ROUND 38 · N2 · THE PAGE TAKES ITS ADDRESS'S PARAMETERS NOW. *A project's
   job list ended at thirty with nothing past it, and a page that cannot read
   `?more=` cannot offer one.* */
export default async function BlockPage(
  { params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 23 · G6 · whose acts these are, and the jobs a member has moved. */
  await hydrateJobs();
  /* ⛔ ROUND 36 · N3 · AND THE PROJECTS, OR A MEMBER'S OWN BLOCK IS A 404 AT ITS
     OWN ADDRESS. *`agreeCut` returns `/block/BL-xxxx` as the way onward — the
     one link the act itself hands the member — and this page knew only the
     fixture's blocks.* */
  await hydrateProjects();
  const you = await youAre();
  const { id } = await params;
  const roll = blockRoll(decodeURIComponent(id));
  if (!roll) notFound();
  const { block, bricks } = roll;

  /* ⛔ ROUND 19 · S1 · the one act the hero carries, or null. Same sort as the
     panel below, so the two can never disagree about which act is first. */
  const act = firstAct(bricks, you);
  /* ⛔ ROUND 19 · S2 · this page's own doors carry the way back. */
  const home = `/block/${block.id}`;
  const out = (href: string) => withFrom(href, home);
  const hue = DOMAIN_HUE[block.domain];
  /* ⛔ ROUND 26 · K1 · WHAT THIS MEMBER MAY OPEN, AND WHAT IS THEIRS. *The page
     read the session for its hero act in round 23 and then went back to the
     protagonist for three answers below — so an attachment's lock, the jobs
     counted as "yours", and the ownership of the block's own files were all
     Ines's, on a page every member reaches.* */
  const blAttach = attachmentsOn("block", block.id).map((a) => ({ a, ...mayOpen(a, you) }));
  const venture = block.venture ? VENTURES.find((v) => v.id === block.venture) : null;
  const society = block.society ? SOCIETIES.find((s) => s.id === block.society) : null;
  const allParts = bricks.flatMap((b) => b.consideration);
  const split = paySplit(allParts);
  const mine = bricks.filter((b) => b.holder === you);

  /* the steps: one group per rank in the chain */
  const steps: Brick[][] = [];
  for (const b of bricks) { const d = depth(b.code); (steps[d] ??= []).push(b); }
  const ranks = steps.map((rows, i) => ({ i, rows: rows ?? [] })).filter((x) => x.rows.length);

  return (
    <Shell title={block.id} sub={block.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        {/* ── the band. Dark, like the block's own card on the wall. ─────── */}
        <section style={{
          position: "relative", overflow: "hidden", borderRadius: "var(--r-room)",
          background: "var(--color-brand-deep)", color: "var(--color-oink)",
          padding: "34px clamp(20px, 3.4vw, 44px)",
          display: "grid", gap: 24,
        }}>
          <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 6, background: hue.solid }} />
          <div style={{ display: "grid", gap: 12, paddingLeft: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span className="fig" style={{ fontSize: 13, color: "var(--color-oink-2)" }}>{block.id}</span>
              <span style={{
                fontSize: 11.5, fontWeight: 650, padding: "3px 10px", borderRadius: "var(--r-pill)",
                background: "color-mix(in srgb, var(--color-oink) 14%, transparent)",
              }}>{BLOCK_STATE_LABEL[roll.state]}</span>
              <span style={{ fontSize: 13, color: "var(--color-oink-2)" }}>
                {/* ⛔ ROUND 14 · S3 · "4 bricks" is the denominator of the
                    CLOSED figure four lines below, and "3 deep" is the number
                    "The order" states as a sentence and "The steps" draws as
                    three headings. What only this line has is the date. */}
                opened {date(block.openedAt)}
              </span>
              {/* ⛔ ROUND 36 · N3 · WHAT ITS OWNER CHOSE, WHERE THEY CHOSE IT.
                  *The Studio asks for one brick, in order, or run wide, prices
                  the three apart, and the answer reached no column and no
                  surface.* ⚑ **ABSENT ON THE GENERATED RECORD AND SILENT WHEN
                  ABSENT** — the fixture's 24 blocks were never asked, and a
                  default printed here would be this product inventing a
                  decision on a member's behalf. `SHAPE_SAID` is `making.ts`'s,
                  beside the three shapes themselves. */}
              {block.shape && (
                <span style={{ fontSize: 13, color: "var(--color-oink-2)" }}>
                  posted {SHAPE_SAID[block.shape]}
                </span>
              )}
            </div>
            <h1 style={{
              fontFamily: "var(--font-display)", fontSize: "clamp(24px, 4.2vw, 46px)",
              letterSpacing: "-0.038em", lineHeight: 1.02, margin: 0,
            }}>{block.name}</h1>
            <p style={{ fontSize: 15, color: "var(--color-oink-2)", lineHeight: 1.5, maxWidth: "62ch", margin: 0 }}>
              {block.objective}
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingTop: 2 }}>
              <MemberName handle={block.owner} size={13} squareSize={22} onDark from={home} />
              {/* oink-3 on this ground is 4.14:1 — oink-2 is the readable step */}
              <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>holds the block</span>
              {venture && <Link href={out(`/venture/${venture.id}`)} className="hoverable" style={{ fontSize: 13, fontWeight: 600, color: "var(--color-oink-2)" }}>{venture.name} →</Link>}
            </div>
          </div>

          <div style={{ display: "flex", gap: 34, flexWrap: "wrap", paddingLeft: 10 }}>
            {[
              { k: "Ready now", v: roll.ready.length, note: roll.ready.length ? "can be taken today" : "nothing free to start" },
              { k: "Waiting", v: roll.waiting.length, note: "on something else" },
              { k: "In hand", v: roll.held.length, note: "being worked on" },
              { k: "Closed", v: roll.done, note: `of ${roll.total}` },
            ].map((x) => (
              <div key={x.k} style={{ display: "grid", gap: 2, minWidth: 108 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>{x.k}</span>
                <SpringNum value={x.v} size={32} display />
                <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{x.note}</span>
              </div>
            ))}
            <div style={{ display: "grid", gap: 2, minWidth: 150 }}>
              {/* `--color-oink-3` on this ground is 4.14:1 at 11px — the
                  dark-ground family's second step reads. */}
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Worth</span>
              {/* ⛔ ROUND 23 · G6 · THE COMMITTED TOTAL CARRIES ITS OWN EXACT
                  VALUE, AND NOT IN `data-figure`. *`gbp()` rounds to "£1.2m"
                  and `W6`'s rule — the page and the Studio print the same
                  committed total — is an equation, which a rounded string
                  cannot carry.* **But `data-figure` already means something
                  else in this repo: `at-rest` rule C reads it as what the
                  element SHOWS, to catch a figure stopped at its animation
                  start value.** *Driven: the first version of this line put the
                  exact pounds there and turned three honest figures into six
                  findings.* So the exact value is `data-gbp` and the two
                  contracts stay one each. */}
              <span className="fig" data-gbp={roll.gbp} style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.035em" }}>{gbp(roll.gbp)}</span>
              <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
                {roll.upfront ? `${gbp(roll.upfront)} of it up front` : "nothing up front"}
              </span>
            </div>
          </div>

          {/* ⛔ ROUND THREE B7 · A PROJECT PAGE WITH NO VERB. Measured: ZERO
              `<button>` in `<main>` and 28 links. The band said "Ready now 0 ·
              nothing free to start" and there was no way to do anything about
              it — not to say you want it when it opens, not to reach the person
              holding it, not to see the field it belongs to. A reader who wants
              this project could only leave.

              The control declares what it is (`walk` rule 18): nothing on a
              preview posts, so it says where the request is written rather than
              printing a confirmation for something that did not happen. */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", paddingTop: 20 }}>
            {/* ⛔ ROUND 16 · §J1 · THE ACT WORE INK, NOT BRAND. This is the one
                thing a reader does to a project — take a step that is open —
                and it was styled as a second-tier control on a page with no
                first tier at all. */}
            {/* ⛔ ROUND 19 · S1 · THIS CONTROL WAS FOR A STRANGER, IN THE HERO
                OF A PAGE A MEMBER OPENS BECAUSE THEY HOLD WORK IN IT. *Take
                one of the N that are open* is the act of somebody with no
                relationship to the project; a member holding a job in it came
                to tick that job, and until now that act existed only on the
                job's own page, below a dependency graph. **Round sixteen: the
                primary action sits with the fact that motivates it.**

                ⚑ AND THE OUTSIDER'S ACT IS NOT DELETED — it is one of the five
                `lib/acts.ts` computes, so a member with no work in this project
                still gets exactly the control they had. It simply stopped
                outranking the one that closes something. */}
            {act ? (
              /* ⛔ ROUND 23 · G6 · THE HERO CONTROL OF THE WHOLE STUDIO, AND
                 IT DECLARED `records` — "nothing has moved yet" — on the one
                 surface `BRIEF-19` built the act computation for. It performs
                 the act now, through the same wire the panel below uses, so
                 the two can no more disagree about what a press DOES than
                 `firstAct` lets them disagree about which act is first. */
              <ActBtn kind="decides" tone="brand"
                label={act.label} ask={act.ask} done={act.done}
                act={performAct.bind(null, act.id, act.moves.map((b) => b.code))} />
            ) : (
              <ActBtn
                kind="decides"
                tone="brand"
                label="Tell me when a step opens"
                ask={`Nothing here is takeable yet — ${roll.waiting.length} ${roll.waiting.length === 1 ? "job is" : "jobs are"} waiting on something else and ${roll.held.length} ${roll.held.length === 1 ? "is" : "are"} in hand. Nothing here watches for you yet — this notes that you looked, and the jobs are here when they open.`}
                done="Noted here"
                records="nothing yet — this project has no watch list"
              />
            )}
            <Btn href={out(`/record/${block.owner}`)} size="sm">Who is running it</Btn>
            <Btn href={out(`/market?d=${block.domain}`)} size="sm">Open work in this field</Btn>
          </div>
        </section>

        {/* ── the graph ─────────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} /* ⛔ ROUND 13 · F3 · THE LEGEND CAME OFF THE HEADING. "Solid lines are
                dependencies already satisfied; dashed ones are still waiting"
                is a key to a diagram, and a key belongs on the diagram or
                nowhere — read 400px above it, before the reader has seen a
                single line, it is twelve words of instruction for a picture
                they have not looked at yet. The dashes are legible without it.
                What is left is the only sentence here that is a FACT about this
                project rather than about how to read one. */
            sub={roll.critical === 1
              /* ⛔ ROUND 36 · N3 · "1 jobs in sequence". *Every block in the
                 generated record carries dependencies, so the singular case had
                 never rendered — and the first project a member made has no
                 chain at all until `N4` writes one.* **A sentence about a chain
                 is not a sentence when there is no chain.** */
              ? "Nothing in it waits on anything else — every job can start today."
              : `Nothing closes this block faster than ${roll.critical} jobs in sequence.`}>
            The order
          </H>
          <Panel><DepGraph id={block.id} /></Panel>
        </section>

        {/* ⛔ ROUND 10 · §AK4 + §AK5 · WHAT THE BLOCK CARRIES. His words: *"if
            you are building a new company or a new block from an existing
            company you should be able to add the logo of your company or
            anything you choose."* A block is the object a company actually
            presents — four jobs, one objective, one holder — so this is where
            a mark and a set of documents belong more than anywhere else in the
            product. Same component, same reach rules, the block's own hue. */}
        {blAttach.length > 0 && (
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2}>What it carries</H>
            {/* the note's second sentence said "readable by anyone who can see
                the block", which is what every row's own reach already says in
                one word. */}
            <Attachments mine={block.owner === you} rows={blAttach} hue={hue.solid}
              note="Attached by whoever holds the block." />
          </section>
        )}

        {/* ── the steps. The spine of the page and of the project. ───────── */}
        <section style={{ display: "grid", gap: 18 }}>
          {/* ⛔ ROUND 14 · S3 · the first sentence explained the grouping, and the
              grouping explains itself: the headings read "Step 1 · 1 of 1
              closed", "Step 2 · Somebody is on these already". Twelve words for
              a thing the reader has already understood by the time they reach
              them. */}
          <H level={2} sub="Everything in step one can begin today.">
            The steps
          </H>
          {/* ⛔ ROUND 13 · §④ · the steps are wrapped so the reader can ask for
              only the ones with work in them — `components/Steps.tsx`. The map
              below is unchanged; it returns a node per step instead of
              rendering straight into a div. */}
          <Steps steps={ranks.map(({ i, rows }) => {
              /* ⛔ ROUND 38 · N2 · THE CAP IS PER STEP, AND SO IS THE SENTENCE.
                 *Driven: one `open` shared across the steps printed "One job in
                 this project" three times — true of each step and false of the
                 project, because the total it was quoting was the step's.*
                 **A list says what IT holds, not what the page is about.** */
              const open = past(sp[`step-${i}`], 30, rows.length);
              /* §AH2 · A DEPENDENCY UNLOCKING, SEEN AT REST.
                 A step is FREE when everything it waits on has closed — which
                 includes step one, and includes every later step whose whole
                 upstream is finished. Marking only step one would have said the
                 chain never moves. The tile carries the field's colour the
                 moment a step opens, so a reader sees how far the block has
                 actually unlocked without tracing a single edge. */
              /* ⛔ ROUND THREE B8 · A STEP WHOSE ROWS ARE ALL CLOSED IS DONE,
                 NOT FREE. `rows.every(b => readiness(b).state !== "waiting")` is
                 TRUE when every row has settled, so three of six steps on
                 BL-0130 invited you to take work — "Nothing comes before these.
                 They can be taken today." — and not one of their bricks was
                 takeable: step 1 and 2 Settled, step 3 Held and both-ticked.
                 Four hundred pixels above, the band said "Ready now 0 · nothing
                 free to start". Two elements on one page asserting opposite
                 facts, and the band was the one telling the truth.
                 Three states, because there are three: done, open, waiting. */
              const closed = rows.every((b) => ["settled", "verified", "expired", "returned"].includes(b.state));
              const takeable = rows.filter((b) => b.state === "open" && readiness(b).state !== "waiting");
              const free = !closed && takeable.length > 0;
              const node = (
                <div key={i} className="bl-step" style={{
                  display: "grid", gridTemplateColumns: "180px minmax(0,1fr)", gap: 24,
                  padding: "22px 0", borderTop: "1px solid var(--color-line)",
                }}>
                  <div style={{ display: "grid", gap: 6, alignContent: "start" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                      {/* ⛔ ROUND 14 · S3 · THE NUMERAL WAS PRINTED TWICE AND
                          BOXED ONCE. A filled 26px tile reading "1" sat beside
                          the words "Step 1" — the same digit, in a container,
                          eight pixels apart. The tile's ground was carrying the
                          step's state, so the state moves to a 3px rule and the
                          digit is said once. */}
                      <span aria-hidden style={{
                        width: 3, height: 17, borderRadius: "var(--r-pill)",
                        background: free ? hue.solid : closed ? "var(--color-verified)" : "var(--color-line)",
                      }} />
                      <span style={{ fontSize: 15, fontWeight: 650 }}>Step {i + 1}</span>
                    </span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                      {/* ⛔ ROUND 13 · F3 · A CLOSED STEP SAID "Every job in
                          this step has closed." with "1 of 1 closed" printed
                          directly under it. The count is the sentence, and it
                          is the sentence in every other state too — so a closed
                          step now says nothing, which is the right amount of
                          screen for a step nobody has to do anything about. */}
                      {closed ? ""
                        : free && i === 0 ? `Nothing comes before ${takeable.length === 1 ? "this" : "these"}. ${takeable.length === 1 ? "It can" : `${takeable.length} can`} be taken today.`
                        : free ? `Everything ${takeable.length === 1 ? "this" : "these"} waited on has closed. ${takeable.length === 1 ? "It is" : `${takeable.length} are`} open now.`
                        : rows.some((b) => b.state === "held" || b.state === "delivered") ? "Somebody is on these already."
                        : `Waiting on something in step ${i}.`}
                    </span>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                      {rows.filter(isClosed).length} of {rows.length} closed
                    </span>
                  </div>
                  {/* §M10 · a step's row count is bounded by the block's size,
                      and a block is bounded by design — but the stagger is
                      capped anyway so one enormous step cannot animate a
                      hundred rows at once. */}
                  <Stagger gap={0.03} style={{ display: "grid", gap: 8 }}>
                    {rows.slice(0, open.cap).map((b) => (
                      <StaggerItem key={b.code}>
                        <div style={{ display: "grid", gap: 5 }}>
                          <BrickRow b={b} hideBlock />
                          <span style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 11.5, color: "var(--color-ink-3)", paddingLeft: 16 }}>
                            {readiness(b).state === "waiting" && (
                              <span>Cannot be taken until {b.dependsOn.join(" and ")} {b.dependsOn.length > 1 ? "close" : "closes"}.</span>
                            )}
                            {unlocks(b.code).length > 0 && (
                              <span>Frees <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink-2)" }}>{unlocks(b.code).length}</span> when it closes.</span>
                            )}
                          </span>
                        </div>
                      </StaggerItem>
                    ))}
                    <PastEnd shown={Math.min(open.cap, rows.length)} total={rows.length}
                      what="jobs in this step" past={open} param={`step-${i}`} href={`/block/${block.id}`} />
                  </Stagger>
                </div>
              );
              return { key: `s${i}`, takeable: takeable.length, node };
            })} />
        </section>

        {/* ── the money ─────────────────────────────────────────────────── */}
        {/* ⛔ ROUND 18 · §③ · THE STUDIO, AND IT IS FOUR THINGS THIS PAGE DID NOT
            CARRY. Driven before a line was written: it already had the order,
            the steps, what it carries, when the money arrives, where it belongs
            and your part in it. **It had no answer to who is on this, when does
            it land, what has the money actually done, or where do we talk.**
            `components/Studio.tsx` is those four, in the order
            `notes/studio-references.md` ① takes from Runey. */}
        <Studio block={block} bricks={bricks} me={you} />

        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub={split.upfront
            ? `${gbp(split.upfront)} of ${gbp(split.total)} is paid when a brick is taken, before any of it is delivered.`
            : `Every part of ${gbp(split.total)} is paid after the work, not before it.`}>
            When the money arrives
          </H>
          <Panel><PayTiming parts={allParts} notes={false} /></Panel>
        </section>

        {/* ── the small print, and your own part ─────────────────────────── */}
        <section style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 20, alignItems: "start" }} className="bl-foot">
          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <H level={3}>Where it belongs</H>
              <div style={{ display: "grid", gap: 11 }}>
                {venture && <Row k="Venture"><Link href={out(`/venture/${venture.id}`)} className="hoverable" style={{ fontWeight: 600, fontSize: 13 }}>{venture.name}</Link></Row>}
                {society && <Row k="Room"><Link href={out(`/society/${society.id}`)} className="hoverable" style={{ fontWeight: 600, fontSize: 13 }}>{society.name}</Link></Row>}
                <Row k="Fields">
                  <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {block.domains.map((d) => <Chip key={d} href={out(`/market?d=${d}`)} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d].name}</Chip>)}
                  </span>
                </Row>
                <Row k="Target"><span className="fig" style={{ fontSize: 13 }}>{date(block.targetAt)}</span></Row>
              </div>
              {block.fromAsk && (
                <div style={{ padding: "14px 16px", background: "var(--color-sunk)", borderRadius: "var(--r-sm)" }}>
                  <Label>Decomposed from</Label>
                  <p style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, margin: "6px 0 0" }}>&ldquo;{block.fromAsk}&rdquo;</p>
                </div>
              )}
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <H level={3}>Your part in it</H>
              {mine.length === 0 ? (
                <Empty title="You hold none of these" hue={hue}>
                  {roll.ready.length
                    ? `${roll.ready.length} of them can be taken today.`
                    : "Nothing in it is free to start at the moment."}
                </Empty>
              ) : (
                <>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                    You hold <span className="fig" style={{ fontWeight: 650 }}>{mine.length}</span> of these.
                  </span>
                  {mine.map((b) => <BrickRow key={b.code} b={b} hideBlock />)}
                </>
              )}
            </div>
          </Panel>
        </section>
      </div>
    </Shell>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "88px minmax(0,1fr)", gap: 12, alignItems: "center" }}>
      <Label>{k}</Label>
      <span style={{ minWidth: 0 }}>{children}</span>
    </div>
  );
}
