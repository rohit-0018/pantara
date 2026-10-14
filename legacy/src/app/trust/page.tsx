import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { TheLine } from "@/components/TheLine";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName, StateMark, DomainMark } from "@/components/prim";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { REPORTS, DISPUTES, BLOCKED_PAIRS, RATE_LIMITS, ADMIN_TRAIL } from "@/lib/content";
import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE, APPROVALS } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { ringPairs } from "@/lib/rings";
import { date, dateLong, totalGbp , money } from "@/lib/fmt";
import { NOW, DAY } from "@/lib/taxonomy";
import { DISPUTE_STATE } from "@/lib/types";
import type { ReportReason } from "@/lib/types";
import { Countdown } from "@/components/Countdown";
import { Appeals } from "@/components/Appeals";
import { decisions, mayAppeal, seededAppeals, type Verdict } from "@/lib/appeal";

const tfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export const metadata = pageMeta("trust");

export const dynamic = "force-dynamic";

const REASON_LABEL: Record<ReportReason, string> = {
  "non-delivery": "Work not delivered",
  "misrepresented-record": "Record misrepresented",
  abuse: "Abuse",
  "off-platform-solicitation": "Asked to settle off the platform",
  "reciprocal-verification": "Two people only ever confirming each other",
  impersonation: "Impersonation",
  "rate-abuse": "Flooding a mechanism",
};

/* ⛔ T9 · a sanction's own evidence, on the sanction. `REPORTS` is the record the
   whole ladder is built on and the cards that state an outcome never named one. */
function Reports({ of }: { of: string }) {
  const rows = REPORTS.filter((r) => r.subjectKind === "member" && r.subject === of)
    .sort((a, z) => a.at - z.at);
  if (!rows.length) return null;
  return (
    <div style={{ display: "grid", gap: 6, paddingTop: 2 }}>
      <Label>{rows.length === 1 ? "The report behind it" : `The ${rows.length} reports behind it`}</Label>
      {rows.map((r) => (
        <div key={r.id} style={{ display: "grid", gap: 3, padding: "9px 12px", borderRadius: "var(--r-xs)", background: "var(--color-paper)" }}>
          <span style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 650 }}>{REASON_LABEL[r.reason]}</span>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(r.at)}</span>
          </span>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{r.text}</span>
        </div>
      ))}
    </div>
  );
}

export default async function Trust() {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  /* §M8 · the appeal, computed on the server so the resting page already holds
     every window and every verdict. */
  const decisionRows = decisions();
  const seeded = seededAppeals();
  const verdicts: Record<string, Verdict> = Object.fromEntries(
    decisionRows.map((d) => [d.id, mayAppeal(d, you, seeded)]),
  );
  const hue = SURFACE_HUE.trust;
  /* ⛔ ROUND THREE T6 · THE MOST COLOURFUL OBJECT ON THE TAB WAS THE ONE PLACE
     COLOUR MEANT NOTHING. Seven report reasons were painted with SIX DOMAIN
     HUES — `#f0a020` `#8b47e0` `#31b4ee` `#7bc618` `#cc2ba8` `#5f7392`, measured
     on the rendered bars. SYSTEM-9 §②, the product's signature rule: the twelve
     domain hues mean ONE thing, a field, and a hue is never spent on
     decoration. A report reason is not a field. It is also the first thing the
     eye lands on in `#reports`, and it is why that section read like a generic
     analytics dashboard rather than like Pantara.
     One ink, ordered by volume: the commonest reason is the darkest, so the
     chart's colour says the same thing its heights do instead of saying
     nothing. */
  const reasonRows = (Object.keys(REASON_LABEL) as ReportReason[])
    .map((r) => ({ r, value: REPORTS.filter((x) => x.reason === r).length }));
  const reasonTop = Math.max(1, ...reasonRows.map((x) => x.value));
  const byReason = reasonRows.map(({ r, value }) => ({
    label: r.split("-")[0], value,
    hue: `color-mix(in srgb, ${hue.deep} ${28 + Math.round((value / reasonTop) * 62)}%, var(--color-sunk))`,
  }));
  const open = REPORTS.filter((r) => r.state === "open");
  /* the moment the queue started waiting, read off the record */
  const oldestOpen = open.length ? Math.min(...open.map((r) => r.at)) : null;
  const restricted = Object.values(MEMBER_BY_HANDLE).filter((m) => m.restricted);
  const removed = Object.values(MEMBER_BY_HANDLE).filter((m) => m.removed);
  /* ⛔ ROUND THREE T2/T3/T4/T5 · THE ESCALATION LADDER.

     T2 · ITS FOUR RUNGS COUNTED THREE DIFFERENT THINGS. `Flagged` counted
     PAIRS, `Capped` counted RATE-LIMIT ROWS (22 rows belonging to 20 members),
     and the other two counted MEMBERS — drawn as one ascending sequence, which
     asserts they are comparable. They are not. Every rung counts PEOPLE now,
     because a rung is a thing done to a person.

     T3 · ITS BARS WERE FOUR HARDCODED CONSTANTS. Measured heights 27/44/61/78px
     = exactly `k × 78`, while the counts went 1 · 22 · 1 · 1 — so the only
     chart-shaped object in the section rose smoothly left to right WHILE ITS OWN
     NUMBERS WENT DOWN, UP TWENTY-TWO-FOLD, AND BACK DOWN. SYSTEM-9 §④.2: motion
     that would read identically reversed is decoration, and these bars would
     read identically with any data at all. The bar is the count now.

     T4 · `solid` FILLS, `deep` WRITES — `#f0a020` on paper is 2.05:1 against a
     floor of 3, on a 26px figure: the worst string on the tab. Commit `3d8f85c`
     said "applied product-wide"; it missed this object.

     T5 · AND THREE OF THE FOUR BORROWED A JOB-STATE HUE WHOSE DOCUMENTED
     MEANING IS SOMETHING ELSE. `palette.ts` defines `delivered` as "done,
     waiting on the other party's tick" — amber here meant "capped" while amber
     four routes away means a job is finished. A sanction is not a job state, so
     the ladder is one ink at four depths, which is what a ladder is. */
  const liveDisputes = DISPUTES.filter((d) => d.state !== "decided");
  /* T1 · the reader's own disputes lead, then the live ones, then the decided */
  const isMine = (d: (typeof DISPUTES)[number]) => {
    const b = BRICK_BY_CODE[d.brick];
    return d.raisedBy === you || d.against === you || b?.holder === you || b?.issuer === you;
  };
  const mine = DISPUTES.filter(isMine);
  const shownDisputes = [...DISPUTES]
    .sort((a, z) => (Number(isMine(z)) - Number(isMine(a)))
      || (Number(z.state !== "decided") - Number(a.state !== "decided")))
    .slice(0, 4);
  const frozen = liveDisputes.reduce((t, d) => { const b = BRICK_BY_CODE[d.brick]; return t + (b ? totalGbp(b.consideration) : 0); }, 0);

  /* ⛔ ROUND THREE T17 · THE DETECTOR LIVED IN THIS FILE, SO THE MARK IT
     COMPUTES LANDED ON ZERO WALLS. `MANIFEST.tsv:61` and `manifest.ts` both
     claim "the mark lands on both walls", and driven against the record:

       /record/junia   200 → 0 occurrences of "reciprocal" / "carries the mark"
       /record/roland  200 → 2, and both are his removal REASON string, not the
                             detector's mark

     So the one place it appeared to land was a member whose wall says it only
     because he had already been removed. A rule enforced on one route and
     claimed on two is a rule the product does not have. It is
     `src/lib/rings.ts` now, and `/record/[handle]` reads it. */
  const reciprocal = ringPairs();

  /* every rung counts PEOPLE — see the note beside `liveDisputes` */
  const flaggedPeople = new Set(reciprocal.flatMap(([k]) => k.split("|"))).size;
  const cappedPeople = new Set(RATE_LIMITS.map((r) => r.handle)).size;
  const rungs = [
    { n: "Flagged", v: flaggedPeople, d: "A mark on both walls", t: 0.30 },
    { n: "Capped", v: cappedPeople, d: "Posting and claiming rate limited", t: 0.52 },
    { n: "Restricted", v: restricted.length, d: "No new work. May finish what is held", t: 0.76 },
    { n: "Removed", v: removed.length, d: "A person decided, on an undeletable row", t: 1 },
  ].map((step, _i, all) => ({
    ...step,
    /* severity reads as DEPTH, volume reads as SIZE — one ink, four steps */
    h: `color-mix(in srgb, ${hue.deep} ${Math.round(step.t * 100)}%, var(--color-ink-4))`,
    k: step.v / Math.max(1, ...all.map((x) => x.v)),
  }));

  return (
    <Shell title="Trust & Safety" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        {/* ⛔ ROUND 14 · S3 · THE DOOR SAID ITS THREE FIGURES TWICE, 150px
              APART. `state` printed "13 reports waiting on a person · £134k
              frozen behind a disagreement · 1 restricted, still finishing" and
              `ways` printed "Waiting on a person 13 open reports · Frozen money
              £134k behind a disagreement · Restricted members 1 still
              finishing" — the same three numbers with the same three captions,
              once as text and once as a link. The links win: they go somewhere.
              The live wait-clock moves onto the first of them, which is where
              somebody who cares about the queue is already pointing. */}
        <Doorway
          shape="doctrine"
          eyebrow="Trust"
          icon="trust"
          hue={hue}
          job="Two things a machine may never conclude"
          fact="Removing a member, and releasing held money. A person decides both, on an undeletable row."
          /* ⛔ §J1 · THE ACT THIS SURFACE EXISTS FOR. `File it` was inside a
             panel most of the way down; a person who arrives here has
             something to report. */
          actions={<Btn href="#reports" tone="brand">File a report</Btn>}
          ways={[
            { href: "#reports", name: "Waiting on a person", icon: "request", figure: String(open.length), accent: "var(--color-brand)",
              /* ⛔ NO `label` ON THIS ONE. The tile's NAME is "Waiting on a
                 person" and its figure is 13 — "open reports" after that is the
                 third word for the same fact, and the slot is better spent on
                 the thing nothing else says: how long the oldest one has been
                 waiting, live. */
              note: oldestOpen ? <Countdown at={oldestOpen} overdue verb="waiting" fallback={`${Math.floor((NOW - oldestOpen) / DAY)}d waiting`} /> : undefined },
            { href: "#frozen", name: "Frozen money", icon: "escrow", figure: tfig(frozen), label: "behind a disagreement", accent: "var(--color-disputed)" },
            { href: "#restricted", name: "Restricted members", icon: "close", figure: String(restricted.length), label: "still finishing", accent: "var(--color-delivered)" },
          ]}
          /* ⛔ 9V V-F3 · THE LINE. The headline names the two things a machine
              may never conclude and the line under it names them — **the most
              important sentence in this product's safety model, and it was a
              sentence.** Nothing drew the boundary, so a reader could not see
              what the machine DOES do, or how much is standing on the far side
              of the line waiting for a person. */
          aside={<TheLine
            automatic={[
              { label: "rate limits held", n: RATE_LIMITS.length },
              { label: "pairs blocked", n: BLOCKED_PAIRS.length },
              { label: "reports filed and routed", n: REPORTS.length },
              { label: "disagreements open", n: DISPUTES.length },
              { label: "money held on claim", n: null },
              { label: "a row nobody can delete, per act", n: null },
            ]}
            human={[
              { label: "Removing a member", figure: String(restricted.length), label2: "restricted, still finishing", href: "#restricted" },
              { label: "Releasing held money", figure: tfig(frozen), label2: "frozen behind a disagreement", href: "#frozen" },
            ]}
          />}
        />

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="ts-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
            <section id="reports" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              {/* ⛔ ROUND THREE T7 · THE CHART COUNTED 34 AND THE HERO COUNTED
                  13, AND NEITHER SAID WHICH. `byReason` filters `REPORTS` with
                  no state clause, so the seven columns sum to ALL 34 — 13 open,
                  7 restricted, 6 dismissed, 4 appealed, 4 removed — while the
                  hero twelve inches above reads "13 reports waiting on a
                  person". SYSTEM-9 §⑤.3: a figure carries its denominator. This
                  one now carries the whole breakdown, so the two numbers stop
                  contradicting each other and start explaining each other. */}
              <H level={2} sub={`All ${REPORTS.length} ever filed, by what was reported: ${open.length} still waiting on a person, ${REPORTS.length - open.length} already answered.`}>
                What people report
              </H>
              <Panel>
                <div style={{ display: "grid", gap: 20 }}>
                  <Columns height={104} showValues items={byReason} />
                  <div style={{ display: "grid", gap: 10 }}>
                    {(Object.keys(REASON_LABEL) as ReportReason[]).slice(0, 5).map((r) => {
                      const n = REPORTS.filter((x) => x.reason === r);
                      if (!n.length) return null;
                      return (
                        <div key={r} style={{ display: "grid", gap: 5, padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ fontSize: 13, fontWeight: 650 }}>{REASON_LABEL[r]}</span>
                            <span className="fig" style={{ fontSize: 13, fontWeight: 700 }}>{n.length}</span>
                          </div>
                          <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{n[0].text}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Panel>
            </section>

            <section id="frozen" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              {/* ⛔ ROUND THREE T1 · THE ONE DISPUTE THE READER IS A PARTY TO WAS
                  THE FIFTH ROW, AND THE PAGE RENDERED FOUR. `DISPUTES[4]` is
                  `dis-FE-0199` — lucia against ines, state `evidence`, £15,200
                  of the VIEWER'S money frozen, on a brick she holds and has
                  already ticked. It was cut by one index. The four that did
                  render were disputes between strangers, on a tab whose whole
                  subject is what to do when somebody fails you.
                  Yours come first, because a page about disagreement should open
                  on the one you are in.
                  ⛔ T11 · AND THE FROZEN FIGURE AND THE FROZEN LIST WERE TWO
                  DIFFERENT SUMS FOUR INCHES APART. The hero said £134k (all six
                  LIVE disputes); the list showed four cards summing £110,500, of
                  which only £45,600 was live — the rest sat on decided disputes
                  whose money has already moved. Nothing said nine exist, six are
                  live, or four were shown. The heading carries all three. */}
              <H level={2} sub={`${liveDisputes.length} live of ${DISPUTES.length} on the record, ${tfig(frozen)} frozen between them. ${mine.length ? "Yours first." : "None of them is yours."}`}>
                Disagreements over delivery
              </H>
              <div style={{ display: "grid", gap: 12 }}>
                {shownDisputes.map((d) => {
                  const b = BRICK_BY_CODE[d.brick];
                  if (!b) return null;
                  return (
                    <Panel key={d.id} hue={d.state === "decided" ? STATE_HUE.verified : STATE_HUE.disputed}>
                      <div style={{ display: "grid", gap: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                          <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
                            <DomainMark id={b.domain} size={28} />
                            <Link href={`/brick/${b.code}`}><span style={{ fontSize: 15, fontWeight: 650 }}>{b.title}</span></Link>
                          </span>
                          <Chip hue={d.state === "decided" ? STATE_HUE.verified : STATE_HUE.disputed}>
                            {d.state === "decided" ? `Decided · ${d.outcome}` : DISPUTE_STATE[d.state]}
                          </Chip>
                        </div>
                        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Raised by</Label><MemberName handle={d.raisedBy} size={13} squareSize={20} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Against</Label><MemberName handle={d.against} size={13} squareSize={20} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Money held</Label><Money gbp={totalGbp(b.consideration)} size={15} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Decided by</Label>
                            {d.decidedBy ? <MemberName handle={d.decidedBy} size={13} squareSize={20} /> : <span style={{ fontSize: 13 }}>Nobody yet</span>}
                          </span>
                        </div>
                        {d.criteria.filter((c) => c.finding === "failed").slice(0, 1).map((c) => (
                          <div key={c.id} style={{ display: "grid", gap: 5, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                            <span style={{ fontSize: 13, fontWeight: 650 }}>{c.claim}</span>
                            <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{c.evidence}</span>
                          </div>
                        ))}
                        {d.state !== "decided" && (
                          <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                            Nothing releases in either direction. One appeal, to a different reviewer.
                          </span>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>
            </section>

            {/* ⛔ §M8 · THE APPEAL. `/trust` carried the rule as one sentence
                under one dispute card — "One appeal, to a different reviewer" —
                which told a reader the rule exists and nothing about whether it
                still applies to them. `lib/appeal.ts` holds why it could not be
                built until the appeal came out of the report's outcome enum. */}
            <Panel>
              <Appeals decisions={decisionRows} verdicts={verdicts} seeded={seeded} me={you} />
            </Panel>

            <section id="restricted" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              <H level={2} >
                Restriction, then removal
              </H>
              {/* E3 · the ladder, drawn. Four steps from a flag to a removal,
                  each carrying what it costs and how many are standing on it
                  right now. It replaces four sentences that said the same. */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 4 }}>
                {/* ROUND THREE T2/T3/T4/T5 — four faults in one object. See the
                    note beside `rungs`. */}
                {rungs.map((step, i) => (
                  <span key={step.n} className="arrive" style={{
                    flex: 1, minWidth: 0, display: "grid", gap: 8, alignContent: "end",
                    ["--delay" as string]: `${Math.min(i * 70, 280)}ms`,
                  }}>
                    <span style={{ display: "grid", gap: 3, paddingLeft: 2 }}>
                      <span className="fig" data-figure={String(step.v)} style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.04em", color: step.h }}>{step.v}</span>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{step.n}</span>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.3 }}>{step.d}</span>
                    </span>
                    <span className="grow-y" style={{
                      display: "block", height: `${step.k * 78}px`, borderRadius: "10px 10px 0 0",
                      background: step.h, transformOrigin: "bottom center",
                      ["--delay" as string]: `${Math.min(i * 70, 280)}ms`,
                    }} />
                  </span>
                ))}
              </div>

              <div style={{ display: "grid", gap: 12 }}>
                {restricted.map((m) => (
                  <Panel key={m.handle} hue={STATE_HUE.delivered}>
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <MemberName handle={m.handle} size={13} squareSize={24} />
                        <Chip hue={STATE_HUE.delivered}>Restricted {date(m.restricted!.from)}</Chip>
                      </div>
                      <span style={{ fontSize: 13, lineHeight: 1.5 }}>{m.restricted!.reason}</span>
                      {/* ⛔ ROUND THREE T9 · THE CAUSAL CHAIN THIS TAB EXISTS TO
                          TEACH OCCURRED ZERO TIMES IN THE RECORD. Seven reports
                          carried `state: "restricted"` and not one of their
                          subjects was restricted; four carried `"removed"` and
                          not one of theirs was removed — while the only
                          restricted member had no report behind him and the only
                          removed member had none either. The seed now puts the
                          reports where the sanction is, and the card shows them,
                          because a sanction whose evidence is not on the page is
                          the exact fault this surface keeps finding elsewhere. */}
                      <Reports of={m.handle} />
                    </div>
                  </Panel>
                ))}
                {removed.map((m) => (
                  <Panel key={m.handle} tone="sunk">
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <MemberName handle={m.handle} size={13} squareSize={24} />
                        <Chip tone="solid">Removed {date(m.removed!.at)}</Chip>
                      </div>
                      <span style={{ fontSize: 13, lineHeight: 1.5 }}>{m.removed!.reason}</span>
                      {/* T9 · the reports that led here — see the note on the
                          restricted card above */}
                      <Reports of={m.handle} />
                      <div style={{ display: "grid", gap: 6, padding: 14, borderRadius: "var(--r-sm)", background: STATE_HUE.verified.room }}>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 650, color: STATE_HUE.verified.deep }}>
                          <Seal size={15} /> What survives them
                        </span>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                          Open asks closed, unstarted work returned. Confirmed deliveries stay, marked.
                        </span>
                      </div>
                    </div>
                  </Panel>
                ))}
              </div>
            </section>
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Report somebody</Label>
                <select style={{ height: 44, padding: "0 16px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13 }}>
                  {(Object.keys(REASON_LABEL) as ReportReason[]).map((r) => <option key={r}>{REASON_LABEL[r]}</option>)}
                </select>
                <textarea placeholder="What happened? This is held separately from the reason above."
                  rows={4} style={{ padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 13, resize: "vertical" }} />
                <ActBtn label="File it" records="Trust & Safety, where a person reads it" tone="brand" size="md" kind="decides" ask="A person reads this. On a pattern they can restrict or remove somebody. It moves no money, and you cannot take it back once it is filed." done="Filed — a person reads it, and the row is permanent" />
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  The reason comes from a fixed list. Your text is stored beside it.
                </span>
                {/* H3 · what a report will and will not do, before it is filed. */}
                <div style={{ display: "grid", gap: 7, padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700 }}>What this does</span>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It is recorded and read by a person. On a pattern it can restrict a member, and then remove them.
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, paddingTop: 2 }}>What it does not do</span>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It does not move money and it does not decide who was right about the work. That needs Operator
                    and a signed contract on the job.
                  </span>
                  <Btn size="sm" href="/premium">What escalation needs</Btn>
                </div>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Confirming is not a favour you can trade</Label>
                <div style={{ display: "grid", gap: 8 }}>
                  <Rule t="You cannot confirm your own work" d="Refused at the write, not warned about afterwards." ok />
                  <Rule t="Pairs who only ever confirm each other get flagged" d={`${reciprocal.length} ${reciprocal.length === 1 ? "pair carries" : "pairs carry"} the mark, and it lands on both walls.`} />
                </div>
                {/* ⛔ ROUND THREE T15 · TWO SENTENCES FOUR INCHES APART SAID
                    OPPOSITE THINGS ABOUT THE SAME RULE, INSIDE ONE PANEL. The
                    line above says pairs who only confirm each other ARE flagged
                    — so they can and they are marked for it. This said they
                    cannot. The mechanism the product implements is the first,
                    and `walk` rule 15 cannot catch this because each line is
                    defensible on its own. It says what the flag is FOR. */}
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Two people confirming each other is not refused — a great deal of real work
                  happens between the same two people. What is measured is whether that pair is
                  all either of them has, and the mark says so without deciding anything about
                  the work.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Blocking</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <SpringNum value={BLOCKED_PAIRS.length} size={24} weight={800} display tone={hue.solid} />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>blocks in place</span>
                </div>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Neither side can message, call or confirm.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Caps that fired</Label>
                <StackBar height={12} showLegend parts={["post", "message", "claim", "report"].map((k, i) => ({
                  label: k, value: RATE_LIMITS.filter((r) => r.mechanism === k).length,
                  hue: [hue.solid, "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-it)"][i],
                }))} />
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Posting, messaging, claiming and filing are capped, and the cap that fired is a row.
                </span>
              </div>
            </Panel>

            <Panel tone="dark">
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-oink-2)">Removing content leaves a mark</Label>
                <span style={{ fontSize: 13, lineHeight: 1.55 }}>
                  A removed message leaves a tombstone naming who removed it.
                </span>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .ts-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

function Rule({ t, d, ok }: { t: string; d: string; ok?: boolean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "20px minmax(0,1fr)", gap: 11, alignItems: "start" }}>
      {ok ? <Seal size={19} /> : <span style={{ width: 19, height: 19, borderRadius: "var(--r-xs)", background: STATE_HUE.delivered.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 800 }}>!</span>}
      <span style={{ display: "grid", gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{d}</span>
      </span>
    </div>
  );
}

function Fig({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", maxWidth: "15ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
