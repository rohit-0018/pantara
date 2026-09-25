import Link from "next/link";
import { hydrateJobs } from "@/lib/db/jobs";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { KeyLine } from "@/components/Follow";
import { keyInfoVenture } from "@/lib/social";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, MemberName, Money, StateMark, DomainMark } from "@/components/prim";
import { BrickCard } from "@/components/brick";
import { SpringNum, StackBar } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { VENTURES, BRICKS } from "@/lib/seed";
import { THREADS } from "@/lib/content";
import { JURISDICTION_NAME } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, SURFACE_HUE } from "@/lib/palette";
import { totalGbp, date } from "@/lib/fmt";
import { BRICK_STATES } from "@/lib/types";
import { VentureTape } from "@/components/VentureTape";
import { Acts, } from "@/components/Acts";
import { firstAct } from "@/lib/acts";
import { performAct } from "@/components/Acts";
import { withFrom } from "@/lib/from";
import { ActBtn } from "@/components/ActBtn";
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
  return roomMeta(VENTURES.find((v) => v.id === decodeURIComponent(id))?.name, "make");
}


export const dynamic = "force-dynamic";

export default async function Venture({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  /* ⛔ ROUND 23 · G6 · the acts on this wall are the viewer's. */
  await hydrateJobs();
  const { id } = await params;
  /* ⛔ ROUND 14 · S2 · THE PAGE HAD NO CONTROL ON IT AT ALL.
     `npm run measure` drives the first pressable thing on every route and
     reported `aliveOnClick 0` here — the only route in the product where
     nothing a pointer can reach changes anything. A venture is 44 jobs in six
     states and the state bar was sitting right there, counted and coloured and
     completely inert. Its legend is the filter now: press a state and the wall
     below is that state, press it again and it is the whole wall. The figures
     never change, because they are the venture and not the view. */
  const sp = await searchParams;
  const only = (Array.isArray(sp.st) ? sp.st[0] : sp.st) ?? null;
  const v = VENTURES.find((x) => x.id === id);
  if (!v) notFound();
  const hue = SURFACE_HUE.market;

  const jobs = BRICKS.filter((b) => b.venture === id).sort((a, z) => a.postedAt - z.postedAt);
  const done = jobs.filter((b) => ["verified", "settled"].includes(b.state));
  const value = jobs.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const holders = [...new Set(jobs.map((b) => b.holder).filter(Boolean))] as string[];
  /* everybody who has ever issued or held in it — the KeyLine's denominator,
     brought up here so the hero's figure can name what it is a fraction of */
  const people = new Set(jobs.flatMap((b) => [b.issuer, b.holder].filter(Boolean) as string[])).size;
  const thread = THREADS.find((t) => t.venture === id);
  const act = firstAct(jobs, you);
  /* ⛔ ROUND 19 · S2 · every door out of a venture carries the way back to it. */
  const home = `/venture/${v.id}`;
  const out = (href: string) => withFrom(href, home);
  const blocking = jobs.filter((b) => {
    if (["verified", "settled"].includes(b.state)) return false;
    const deps = b.dependsOn.map((c) => jobs.find((x) => x.code === c)).filter(Boolean);
    return b.state === "open" || b.state === "expired" || b.state === "disputed"
      || deps.some((d) => !["verified", "settled"].includes(d!.state));
  });

  /* ⛔ ROUND THREE R3-12 · 13.6% OF THE BAR WAS UNEXPLAINED TRACK. The
     enumeration named six states and the model has eight; `expired` and
     `returned` were the two it omitted, and they are exactly the two that were
     rendering as a tail with no legend — measured on /venture/ostium, four
     segments summing to 86.3% of a 420px track, 38 jobs legended against 44.
     A bar whose segments do not sum to its total is a bar that has told you
     nothing about the difference. It is derived from the jobs themselves now,
     in lifecycle order, so a state added to the model tomorrow appears here
     without anybody remembering to add it.

     `verified` and `settled` are both Confirm green and `expired` and
     `returned` are both Mute — that is correct, because each pair means the
     same thing about the work — and StackBar's 3px gap keeps two same-hue
     segments readable as two while the legend names both. */
  const byState = (BRICK_STATES)
    .map((st) => ({ st, label: STATE_HUE[st].label, value: jobs.filter((b) => b.state === st).length, hue: STATE_HUE[st].solid }))
    .filter((x) => x.value > 0);
  const wall = only ? jobs.filter((b) => b.state === only) : jobs;
  const onlyLabel = only ? byState.find((x) => x.st === only)?.label ?? null : null;
  const barSum = byState.reduce((t, x) => t + x.value, 0);

  /* ⛔ ROUND 38 · N2 · a rung per list, each with its own total */
  const open_blocking = past(sp['blocking'], 6, (blocking).length);
  return (
    <Shell title={v.name} hue={hue} wide>
      {/* ⛔ ROUND 14 · S3 · AIR. 4,592px of wall and the bands cleared each
          other by a paragraph. A section. */}
      <div style={{ display: "grid", gap: 42, paddingTop: 6 }}>
        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 26 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "grid", gap: 14, maxWidth: 620 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {/* ⛔ ROUND 14 · S3 · THREE PILLS, ONE FACT. What kind of
                      object this is earns a ground, because it is the thing the
                      reader is orienting on. Where it is registered and when it
                      started are the object's details, and a pill each made
                      them look like three equal claims. Same correction as the
                      room's header. */}
                  <Chip tone="brand">Venture</Chip>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 13, color: "var(--color-oink-2)" }}>
                    <span>{JURISDICTION_NAME[v.jurisdiction] ?? v.jurisdiction}</span>
                    <span style={{ paddingLeft: 9, borderLeft: "1px solid rgba(255,255,255,.22)" }}>Started {date(v.startedAt)}</span>
                  </span>
                </div>
                <h1 className="display" style={{ fontSize: "clamp(32px, 5vw, 62px)" }}>{v.name}</h1>
                <p style={{ fontSize: 15, color: "var(--color-oink-2)", lineHeight: 1.5 }}>{v.blurb}</p>
                {/* ⛔ ROUND 16 · §J1 · A VENTURE'S ACT IS THE JOB THAT IS
                    HOLDING IT UP. The door already states how many there are —
                    "4 jobs are holding it up" — and gave a reader no way to do
                    anything about it. Refero rule ①: the action sits with the
                    fact that motivates it. */}
                {/* ⛔ ROUND 19 · S1 · THE BRAND CAME OFF THIS AND THE GATE TOOK
                    IT OFF. `npm run job` reported two primaries above the fold
                    the moment a real act arrived, and round sixteen's rule
                    settles which one loses it: **the brand fill means one
                    thing — this is the control to press.** This control does
                    not ACT. It scrolls to an anchor on the page you are
                    already standing on, and it wore the brand for three rounds
                    because nothing else on the surface deserved it. Something
                    does now. ⚑ And its label stops promising an act it cannot
                    perform: `Take one of the 4` was a scroll. */}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4, alignItems: "center" }}>
                  {act && (
                    /* ⛔ ROUND 23 · G6 · THE VENTURE WALL'S HERO IS THE SAME
                       `firstAct` THE STUDIO'S IS, and it declared `records` —
                       "nothing has moved yet" — for exactly as long. *Two
                       surfaces, one computation, one wire: `Acts.tsx`
                       `performAct`.* */
                    <ActBtn kind="decides" tone="brand" size="lg"
                      label={act.label} ask={act.ask} done={act.done}
                      act={performAct.bind(null, act.id, act.moves.map((b) => b.code))} />
                  )}
                  <Btn href="#blocking" size="lg" tone={act ? "ghost" : "brand"}>
                    {blocking.length
                      ? `See the ${blocking.length} holding it up`
                      : "See what it is carrying"}
                  </Btn>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <Label tone="var(--color-oink-3)">Run by</Label>
                  {/* ⛔ ROUND THREE R3-5 · 1.05:1, AND IT IS THE WORST
                      CONTRAST VALUE IN THE PRODUCT. `--color-ink` #1b1420 on
                      `--color-brand-deep` #160c27 — the owner's name was a dark
                      smear on a dark ground in the hero of all fourteen venture
                      routes. `prim.tsx` documents this exact hazard in its own
                      comment and the caller walked into it; round two named it
                      and wrote the one-word fix; the shared contrast commit
                      opened this file and stopped sixty-five lines short of it;
                      and walk rule 17 is scoped to the shared chrome, so the
                      product's one contrast gate cannot see it. The word is
                      `onDark`. */}
                  <MemberName handle={v.owner} size={13} squareSize={24} onDark from={home} />
                </div>
              </div>
              <div style={{ display: "grid", gap: 18, justifyItems: "end" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 24 }}>
                  {/* ⛔ ROUND THREE R3-13 · THE HERO REPEATED THE KEYLINE AND
                      CONTRADICTED IT, 18 PIXELS APART: "32 of 44 confirmed" and
                      "£2.4m committed" appeared twice, and "25 people holding
                      work" sat beside "44 people who issued or hold" with
                      nothing naming either denominator. The hero keeps the two
                      figures that lead, and the people figure gains the
                      denominator that was the whole disagreement — 25 OF 44,
                      holding right now, against a KeyLine counting everybody
                      who has ever issued or held. The KeyLine drops the two it
                      was repeating. */}
                  <Fig v={done.length} l={`of ${jobs.length} confirmed`} hue="var(--color-verified)" />
                  <Fig v={value} l="committed across the venture" prefix="£" compact hue="var(--color-brand)" />
                  <Fig v={holders.length} l={`of ${people} people are holding work right now`} hue="var(--color-d-it)" />
                </div>
                <div style={{ width: "min(420px, 70vw)", display: "grid", gap: 8 }}>
                  <StackBar height={16} parts={byState} total={barSum} />
                  <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                    {byState.map((b) => {
                      const on = only === b.st;
                      return (
                        <Link key={b.label} href={on ? `#v-wall` : `?st=${b.st}#v-wall`} scroll={false}
                          aria-pressed={on}
                          style={{
                            display: "inline-flex", gap: 6, alignItems: "center", fontSize: 11.5,
                            color: on ? "#fff" : "var(--color-oink-2)", fontWeight: on ? 700 : 400,
                          }}>
                          <span style={{ width: 3, height: 12, borderRadius: 2, background: b.hue }} />{b.label} {b.value}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 10 }}>
          <KeyLine figures={keyInfoVenture(id)} />
        </section>


        {/* ⛔ ROUND 19 · S1 · THE CLASS, NOT THE PAGE. Driven before building:
            this surface named the act component ZERO times against the brick
            page's eight, and its one brand control was a jump link to an
            anchor further down itself. **"How the business you are building is
            being built" is his sentence about THIS page**, and a venture you
            can only watch is the same fault the Studio had, one level up.
            Same component, same computation — `lib/acts.ts` — so the two
            surfaces cannot drift into two answers. */}
        <Acts bricks={jobs} what="venture" primary={false} home={home} me={you} />

        {blocking.length > 0 && (
          <section id="blocking" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
            <H level={2} >
              {blocking.length} {blocking.length === 1 ? "job is" : "jobs are"} holding it up
            </H>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 14 }}>
              {blocking.slice(0, open_blocking.cap).map((b) => <BrickCard key={b.code} b={b} />)}
            </div>
          </section>
        )}

        {/* ⛔ ROUND 13 · §④ · THE TAPE. A venture is the biggest object in this
            product — 44 jobs, 25 people, £2.45m — and once you are inside its
            wall there is no way to know where you are in it. `measure` counted
            ONE moving element on 4,540px. See `components/VentureTape.tsx`. */}
        <section id="v-wall" style={{ display: "grid", gap: 14 }}>
          <H level={2} right={onlyLabel ? <Chip href="#v-wall" active>{onlyLabel} only — show all {jobs.length}</Chip> : undefined}>The wall</H>
          <VentureTape target="#v-wall" bricks={wall.map((b) => ({
            code: b.code, title: b.title, hue: DOMAIN_HUE[b.domain].solid,
            done: ["verified", "settled"].includes(b.state),
          }))} />
          <div style={{ display: "grid", gap: 10 }}>
            {wall.map((b, i) => {
              const h = DOMAIN_HUE[b.domain];
              const confirmed = ["verified", "settled"].includes(b.state);
              return (
                <Link key={b.code} href={out(`/brick/${b.code}`)}>
                  <div className="hoverable v-row" style={{
                    display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto",
                    /* ⛔ ROUND 14 · S3 · FORTY-FOUR FILLED ROWS. The same
                       correction /race needed: a ground on every row of a long
                       list carries no information about any of them. Only the
                       rows YOU issued or hold keep one, which on a wall of 44
                       is the thing a person is scanning for. The rest are
                       separated by a hairline, which is what a list has always
                       used. */
                    gap: 14, alignItems: "center", padding: "13px 18px",
                    borderRadius: b.issuer === you || b.holder === you ? "var(--r-sm)" : 0,
                    background: b.issuer === you || b.holder === you ? "var(--color-sunk)" : "transparent",
                    boxShadow: b.issuer === you || b.holder === you ? "none" : "inset 0 -1px 0 var(--color-line-2)",
                  }}>
                    {/* ⛔ ROUND 13 · F3 · THE 26px STATE SQUARE IS GONE AND
                        NOTHING TOOK ITS PLACE, WHICH IS THE POINT. It drew a
                        tick when a job was confirmed and its position in the
                        order when it was not — and the state word now sits at
                        the other end of the row in that state's own ink, and
                        the position in the order IS the position in the order.
                        Replacing it with a text tick was my first attempt and
                        `measure` refused it: forty-four boxes became forty-four
                        WORDS, and words are the other thing F3 counts.
                        ⛔ THIS IS THE TAPE PAYING FOR ITSELF. A 44-segment
                        minimap adds 44 painted marks to the route and the rule
                        is that the number must FALL "however much was added to
                        it" — so the wall gave back eighty-eight boxes for the
                        forty-four the tape costs, and no words. */}
                    {/* ⛔ ROUND 13 · F3 · THE 32px FIELD SQUARE RESTATES THE TWO
                        LETTERS PRINTED EIGHT PIXELS TO ITS RIGHT. Every brick
                        code on this wall opens with its own field — LE-0689,
                        DS-0234, SC-0563 — so the square was a coloured box
                        saying "LE" beside text saying "LE-0689", forty-four
                        times. The hue is the product's signature and it stays;
                        it moves onto the code itself, where it is doing two
                        jobs instead of one. Forty-four more painted boxes, and
                        the Ticker CLONES its items to fill the track, so the
                        tape's real cost is 88 and not 44 — measured, not
                        assumed. */}
                    <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                      <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: h.deep }}>{b.code}</span>
                        {b.dependsOn.length > 0 && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>after {b.dependsOn.join(", ")}</span>}
                        {b.holder && <MemberName handle={b.holder} size={11.5} squareSize={16} noLink />}
                      </span>
                    </span>
                    {/* ⛔ ROUND 13 · F3 · THE PILL COMES OFF ALL FORTY-FOUR
                        ROWS, FOR THE SAME REASON IT CAME OFF /block's GRAPH
                        NODES. Each row already carries a 26px state square on
                        its left — a tick when it is confirmed, its position in
                        the order when it is not — and then a second state
                        object, with its own ground and radius and colour bar,
                        on the right. Two encodings of one fact per row, 44
                        times. The word survives in its state's own ink; the
                        container does not. And this is the measured half of the
                        tape's cost: a 44-segment minimap ADDS 44 painted marks
                        to the route, so it had to pay for itself in boxes. */}
                    <span style={{ fontSize: 11.5, fontWeight: 650, color: STATE_HUE[b.state].deep, whiteSpace: "nowrap" }}>
                      {STATE_HUE[b.state].label}
                    </span>
                    <Money gbp={totalGbp(b.consideration)} size={13} />
                  </div>
                </Link>
              );
            })}
            <PastEnd shown={Math.min(open_blocking.cap, (blocking).length)} total={(blocking).length}
              what="jobs holding this up" past={open_blocking} param="blocking" href={`/venture/${id}`} />
          </div>
        </section>

        {thread && (
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>The room that built itself</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                {holders.length} people hold jobs cut from this venture, so a conversation exists between them.
                Nobody set it up and its membership is not stored — it is computed from who holds the work.
              </span>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {holders.slice(0, 10).map((h) => <Avatar key={h} handle={h} size={24} />)}
              </div>
              <Btn size="sm" href={out(`/inbox`)}>Open the room</Btn>
            </div>
          </Panel>
        )}
      </div>
      <style>{`@media (max-width: 760px) { .v-row { grid-template-columns: 30px auto minmax(0,1fr) auto !important; } .v-row > :nth-child(5) { display: none; } }`}</style>
    </Shell>
  );
}

function Fig({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 11.5, color: "var(--color-oink-2)", maxWidth: "15ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
