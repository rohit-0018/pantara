import Link from "next/link";
import { notFound } from "next/navigation";
import { ActBtn } from "@/components/ActBtn";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { KeyLine } from "@/components/Follow";
import { keyInfoSociety } from "@/lib/social";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, StateMark, DomainMark } from "@/components/prim";
import { BrickCard } from "@/components/brick";
import { BlockCard } from "@/components/block";
import { blockRoll } from "@/lib/blocks";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { SOCIETIES, MEMBERSHIPS, APPLICATIONS, BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { hydrateSocieties } from "@/lib/db/societies";
import { barClauses } from "@/lib/bar";
import { joinSociety } from "@/server/acts/joinSociety";
import { ADMIN_TRAIL, THREADS } from "@/lib/content";
import { standingOf, domainsWorked } from "@/lib/standing";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date, ago, totalGbp } from "@/lib/fmt";
import { BarGauge } from "@/components/BarGauge";
import { roomMeta } from "@/lib/surfaces";
import { past, STEPS } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return roomMeta(SOCIETIES.find((s) => s.id === decodeURIComponent(id))?.name, "societies");
}


export const dynamic = "force-dynamic";

/* ⛔ ROUND 38 · N2 · FOUR WALLS ON ONE PAGE — the roster at 14, the jobs at 6,
   the applications at 5 and the admin trail at 6. *A society can hold more
   members than fourteen, and a member at the bottom of that roster had no way
   to see the rest of the room they are in.* */
export default async function Society(
  { params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  /* ⛔ ROUND 28 · L2 · AND THE SOCIETIES A MEMBER MADE. *The table was two
     columns until this round; `hydrateSocieties()` tops up `SOCIETIES` and
     `MEMBERSHIPS` so a room created through the product resolves here without
     any of the 60-odd synchronous reads being edited.* */
  await hydrateSocieties();
  const you = await youAre();

  const { id } = await params;
  const s = SOCIETIES.find((x) => x.id === id);
  if (!s) notFound();
  const hue = SURFACE_HUE.societies;

  const roster = MEMBERSHIPS.filter((m) => m.society === id);
  const meIn = roster.find((m) => m.handle === you);
  const isAdmin = meIn?.role === "admin" || meIn?.role === "owner";
  const apps = APPLICATIONS.filter((a) => a.society === id);
  const jobs = BRICKS.filter((b) => b.society === id);
  const roomBlocks = [...new Set(jobs.map((b) => b.block).filter(Boolean) as string[])]
    .map((bid) => blockRoll(bid)!).filter(Boolean).slice(0, 2);
  const thread = THREADS.find((t) => t.society === id);
  const loose = jobs.filter((b) => !b.block);
  const openJobs = past(sp.jobs, 6, loose.length);
  const openRoster = past(sp.who, 14, roster.length);
  const openApps = past(sp.apps, 5, apps.length);
  const allTrail = ADMIN_TRAIL.filter((e) => e.scope === id);
  const openTrail = past(sp.trail, 6, allTrail.length);
  const trail = allTrail.slice(0, openTrail.cap);

  /* Both walls are conditions on the read. An outsider gets null, not zero. */
  const canSeeMembers = !s.hideMembers || !!meIn;
  const canSeeContent = s.contentWall === "public" || (s.contentWall === "members" && !!meIn) || (s.contentWall === "admins" && isAdmin);
  const mySt = standingOf(you);
  /* ⛔ ROUND NINE · THE DOOR ASSERTED A CLAUSE IT NEVER EVALUATED.
     A bar has FIVE clauses — `minDelivered`, `minStanding`, `domains`,
     `capital`, `entityKind` — and two were tested. The other three were
     RENDERED as requirements, in chips, and never compared to anything. So
     `/society/ew-counsel` showed ✓ Jobs confirmed 29/3, ✓ Standing 89/55, then
     "Fields · Legal" with no tick, no cross and no evaluation, and beneath it a
     1,250px persimmon bar reading "Join — you clear every clause."

     `first-cheque`'s bar is `{ minDelivered: 0, capital: [1m-10m, over-10m],
     domains: [CP], minStanding: 0 }`. Under the old code it admitted literally
     anybody. Every clause is read now, and a refusal names the FIRST one that
     failed and nothing else — which is what the panel beneath it has always
     claimed to do. */
  const meM = MEMBER_BY_HANDLE[you];
  const myDomains = domainsWorked(you);
  /* ⛔ ROUND 28 · L2 · THE FIVE CLAUSES MOVED TO `lib/bar.ts`, AND THE REASON
     IS THAT THE JOIN IS AN ACT NOW. *Until this round the control beside them
     was an `ActBtn` with `records=` and no `act` — so there was nothing for a
     surface-computed bar to disagree WITH.* **The moment a join writes a row, a
     bar the page computes and a bar the server checks are two bars.**
     ⚑ *Every clause is still read, and the refusal still names the FIRST one
     that failed and nothing else — this file's own round-14 comment above.* */
  const clauses = barClauses(you, s);
  const clears = clauses ? { delivered: clauses[0].ok, standing: clauses[1].ok } : null;
  const failedClause = clauses?.find((c) => !c.ok)?.say ?? null;

  return (
    <Shell title={s.name} sub={meIn ? `You are ${meIn.role} here` : "You are not in this room"} hue={hue} wide>
      {/* ⛔ ROUND 14 · S3 · AIR. The room measured whitespaceShare .892 and
          222 words above the fold, and the cuts above took words out without
          letting the page breathe — so the same fold simply pulled the next
          line up into it. The bands clear each other by a section. */}
      <div style={{ display: "grid", gap: 42, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Chip hue={{ solid: hue.solid, room: "rgba(255,255,255,.6)", deep: hue.deep }}>
                  {s.route === "bar" ? "Opens to a stated bar" : s.route === "application" ? "By application" : "By invitation"}
                </Chip>
                {/* ⛔ ROUND 14 · S3 · ONE CHIP, THEN FACTS. Up to five pills sat
                    in a row and only ONE of them is the thing a person came to
                    this page to learn — how the door works. The rest are
                    classification, and giving classification the same ground as
                    the door made the door invisible. They read as a line. */}
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--room-ink-2)", flexWrap: "wrap" }}>
                  {[
                    s.hideMembers ? "Roster hidden" : null,
                    `Content: ${s.contentWall}`,
                    s.inDirectory ? null : "Not in the directory",
                    /* ⛔ ROUND 28 · L2 · HIS WORD FOR IT. *`house` is true on five of the nine
                       and false on four, so this is not a label every room gets.* */
                    s.house ? "Pantara curated" : null,
                  /* the separator is a rule, not a character: a " · " between
                     items is three more tokens in the word count every time */
                  ].filter(Boolean).map((t, i) => (
                    <span key={t as string} style={i > 0 ? { paddingLeft: 9, borderLeft: "1px solid var(--color-line)" } : undefined}>{t}</span>
                  ))}
                </span>
              </div>
              <h1 className="display" style={{ fontSize: "clamp(24px, 4.2vw, 44px)" }}>{s.name}</h1>
              <p style={{ fontSize: 15, color: "var(--room-ink-2)", lineHeight: 1.45 }}>{s.blurb}</p>
              {/* ⛔ ROUND 16 · §J1 · A ROOM IS A PLACE YOU SPEAK IN. `Send` sat
                  at the bottom of the thread and the top of the room offered
                  nothing at all. */}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 2 }}>
                <Btn href="#talk" tone="brand">Say something in the room</Btn>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <Label tone={hue.deep}>Run by</Label>
                <MemberName handle={s.owner} size={13} squareSize={24} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              {/* ⛔ ROUND NINE · line one gated members correctly and the next
                  two undid it. A room whose content wall says "admins" printed
                  its job count and its confirmed count to anybody who opened the
                  URL. The author knew — the gate is right there on the first
                  figure — and the two beneath it were never given one. */}
              {/* ⛔ AND THE SAME ON ALL THREE: a room's own solid as a 32px
                  figure on that room's own tint reads 1.92:1 on Lime. The deep
                  step exists for precisely this and the ground is unchanged. */}
              <Fig v={canSeeMembers ? roster.length : null} l={canSeeMembers ? "members" : "roster withheld"} hue={hue.deep} />
              <Fig v={canSeeContent ? jobs.length : null} l={canSeeContent ? "jobs scoped here" : "work withheld"} hue="var(--color-brand-ink)" cap={canSeeContent ? s.cap : undefined} />
              <Fig v={canSeeContent ? jobs.filter((b) => ["verified", "settled"].includes(b.state)).length : null} l={canSeeContent ? "confirmed here" : "count withheld"} hue="var(--color-verified-deep)" />
            </div>
          </div>
        </Room>

        <section style={{ display: "grid", gap: 10 }}>
          <KeyLine figures={keyInfoSociety(id, { content: canSeeContent })} />
        </section>


        {!meIn && (
          <Panel hue={clears && clears.delivered && clears.standing ? STATE_HUE.verified : undefined}>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>The door</Label>
              {s.route === "invitation" ? (
                <span style={{ fontSize: 15, lineHeight: 1.55 }}>
                  Somebody inside brings you, or a private code resolves to this room.
                </span>
              ) : s.bar ? (
                <div style={{ display: "grid", gap: 14 }}>
                  <span style={{ fontSize: 15, lineHeight: 1.55 }}>
                    Clear the numbers and you are in.
                  </span>
                  <div style={{ display: "grid", gap: 10 }}>
                    {/* ⛔ ROUND 13 · §④ · `Clause` printed "92 / 70" in a
                        bordered box and left the reading to the visitor. The
                        only question anybody has at a door is how far off they
                        are — see `components/BarGauge.tsx`, where the length of
                        the sweep IS the surplus. */}
                    <BarGauge label="Jobs confirmed" need={s.bar.minDelivered} have={mySt.delivered} />
                    <BarGauge label="Standing" need={s.bar.minStanding} have={mySt.score} />
                    {s.bar.domains.length > 0 && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <Verdict ok={clauses![2].ok} />
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Fields</span>
                        {s.bar.domains.map((d) => <Chip key={d} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d].name}</Chip>)}
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                          {clauses![2].ok ? "you have confirmed work here" : "no confirmed work of yours in these"}
                        </span>
                      </div>
                    )}
                    {s.bar.capital.length > 0 && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <Verdict ok={clauses![3].ok} />
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Capital band</span>
                        {s.bar.capital.map((c) => <Chip key={c}>{CAPITAL_BAND_LABEL[c]}</Chip>)}
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                          {meM ? `yours is ${CAPITAL_BAND_LABEL[meM.capital]}` : "yours is not stated"}
                        </span>
                      </div>
                    )}
                    {s.bar.entityKind && s.bar.entityKind.length > 0 && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <Verdict ok={clauses![4].ok} />
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Registered as</span>
                        {s.bar.entityKind.map((k) => <Chip key={k}>{k}</Chip>)}
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                          {meM ? `you are ${meM.kind}` : "yours is not stated"}
                        </span>
                      </div>
                    )}
                  </div>
                  {failedClause ? (
                    <div style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 5 }}>
                      <Label>Refused, and the clause is named</Label>
                      <span style={{ fontSize: 13, fontWeight: 650 }}>{failedClause}</span>
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                        The clause you did not clear, and nothing else.
                      </span>
                    </div>
                  ) : (
                    /* ⛔ ROUND 28 · L2 · AN ACT, NOT A CLAIM. *This was an
                       `ActBtn` with `records=` and no `act`: it declared what it
                       would record and recorded nothing — and it could not have,
                       because the `societies` table was `id` and `label`, so no
                       act could check a bar.* */
                    <ActBtn label="Join — you clear every clause" act={joinSociety.bind(null, s.id)}
                      tone="brand" size="md" kind="decides"
                      ask="Joining puts your handle on the roster, which members can read. It is checked again on the way in."
                      done="Joined — you are on the roster" />
                  )}
                </div>
              ) : (
                <span style={{ fontSize: 15, lineHeight: 1.55 }}>You apply and an admin decides. A refusal names its reason.</span>
              )}
            </div>
          </Panel>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)", gap: 32, alignItems: "start" }} className="sd-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
            {canSeeContent ? (
              <>
                {thread && (
                  <section id="talk" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
                    <H level={2} >
                      The room's talk
                    </H>
                    <Panel pad={false}>
                      {/* ⛔ ROUND 14 · S3 · turns of a conversation clearing
                          each other by 14px read as a wall of text, and on a
                          page whose fold lands mid-thread that wall is most of
                          the 222 words a person meets before scrolling. 24. */}
                      <div style={{ display: "grid", gap: 24, padding: 26 }}>
                        {thread.messages.map((msg) => (
                          <div key={msg.id} style={{ display: "grid", gridTemplateColumns: "26px minmax(0,1fr)", gap: 12 }}>
                            <Avatar handle={msg.author} size={24} />
                            <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                              <span style={{ display: "flex", gap: 9, alignItems: "baseline", flexWrap: "wrap" }}>
                                <MemberName handle={msg.author} size={13} square={false} bold />
                                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{ago(msg.at)}</span>
                                {msg.analyst && <Chip hue={SURFACE_HUE.analyst}>reads only this room</Chip>}
                              </span>
                              <span style={{
                                fontSize: 15, lineHeight: 1.55,
                                padding: msg.analyst ? "13px 16px" : 0,
                                borderRadius: msg.analyst ? "var(--r-sm)" : 0,
                                background: msg.analyst ? SURFACE_HUE.analyst.room : "transparent",
                                color: msg.analyst ? SURFACE_HUE.analyst.deep : undefined,
                              }}>{msg.body}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ padding: "16px 22px", borderTop: "1px solid var(--color-line-2)", display: "flex", gap: 10, alignItems: "center" }}>
                        <input placeholder="Say something, or tag @pantara" style={{ flex: 1, height: 44, padding: "0 18px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 15 }} />
                        <ActBtn label="Cut a job" records="this room, scoped to it" kind="decides" ask="It opens a draft scoped to this room." done="Drafted — scoped to this room" />
                        <ActBtn label="Send" records="this room's thread" tone="brand" kind="asks" placeholder="Say something to the room" done="Sent to the room" />
                      </div>
                    </Panel>
                  </section>
                )}

                {jobs.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2}                       right={<Btn size="sm" href={`/market?room=${s.id}`}>Scope the market to this room</Btn>}>
                      The room's work
                    </H>
                    {/* §AG9 · a room holds projects as well as jobs, and the
                        projects come first: a block scoped to a room is the
                        room committing to something, which is a different act
                        from one of its members posting a job. */}
                    {roomBlocks.length > 0 && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
                        {roomBlocks.map((r) => <BlockCard key={r.block.id} roll={r} />)}
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 14 }}>
                      {loose.slice(0, openJobs.cap).map((b) => <BrickCard key={b.code} b={b} />)}
                      <PastEnd shown={Math.min(openJobs.cap, loose.length)} total={loose.length}
                        what="jobs in this room" past={openJobs} param="jobs" href={`/society/${id}`} />
                    </div>
                    <Panel tone="sunk">
                      <div style={{ display: "grid", gap: 7 }}>
                        <Label>When nobody inside takes it</Label>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                          A job with no taker is re-scoped outward, carrying its history.
                        </span>
                      </div>
                    </Panel>
                  </section>
                )}
              </>
            ) : (
              <Panel><Refusal label="This room's content is closed">
                {s.contentWall === "admins" ? "Only admins read this room's conversation and deal flow." : "Only members read this room."} The
                wall is a condition on the read, not something the interface is hiding from you — the read returns nothing.
              </Refusal></Panel>
            )}
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <Label>Roster</Label>
                {canSeeMembers ? (
                  <>
                    <StackBar height={12} showLegend parts={[
                      { label: "owner", value: roster.filter((r) => r.role === "owner").length, hue: "var(--color-brand)" },
                      { label: "admin", value: roster.filter((r) => r.role === "admin").length, hue: hue.solid },
                      { label: "member", value: roster.filter((r) => r.role === "member").length, hue: "var(--color-ink-4)" },
                    ]} />
                    <div style={{ display: "grid", gap: 8, maxHeight: 300, overflowY: "auto", overscrollBehavior: "contain" }}>
                      {roster.slice(0, openRoster.cap).map((r) => {
                        const st = standingOf(r.handle);
                        return (
                          <div key={r.handle} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <MemberName handle={r.handle} size={13} squareSize={22} />
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                              {/* ⛔ ROUND 14 · S3 · the bar directly above this
                                  list is a legend — "owner 1 · admin 2 ·
                                  member 23" — in the same three colours, so a
                                  filled pill on each of the three non-members
                                  is the legend said a second time, per row. */}
                              {r.role !== "member" && (
                                <span style={{ fontSize: 11.5, fontWeight: 700, color: hue.deep }}>{r.role}</span>
                              )}
                              <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{st.score || "—"}</span>
                            </span>
                          </div>
                        );
                      })}
                      {/* ⛔ AND THE REFUSAL IS RENDERED. *Driven:
                          `?who=42` fell back to fourteen in silence — the
                          refusal existed in `past()` and nothing read it, which
                          is `ROUND-15`'s rule and the second time this round.* */}
                      {openRoster.refused && (
                        <Refusal label="There is no such step">
                          The address asked to show <b style={{ fontWeight: 650 }}>“{openRoster.refused}”</b> of this roster.
                          It opens fourteen at a time — {STEPS.map((x) => 14 * x).filter((n) => n < roster.length).concat(roster.length).join(", ")} —
                          and nothing else. You are reading the first fourteen.
                        </Refusal>
                      )}
                      <PastEnd shown={Math.min(openRoster.cap, roster.length)} total={roster.length}
                        what="members in this room" past={openRoster} param="who" href={`/society/${id}`} />
                    </div>
                  </>
                ) : (
                  <Refusal label="Roster withheld">
                    This room hides its membership. From outside there is no count at all.
                  </Refusal>
                )}
              </div>
            </Panel>

            {isAdmin && apps.length > 0 && (
              <Panel>
                <div style={{ display: "grid", gap: 12 }}>
                  <Label>Applications, at their stage</Label>
                  {apps.slice(0, openApps.cap).map((a) => (
                    <div key={a.id} style={{ display: "grid", gap: 8, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <MemberName handle={a.handle} size={13} squareSize={20} />
                        <Chip hue={a.stage === "admitted" ? STATE_HUE.verified : a.stage === "refused" ? STATE_HUE.disputed : undefined}>{a.stage}</Chip>
                      </div>
                      {a.stage === "refused" && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>Failed: {a.refusedClause}</span>}
                      {a.stage === "waiting" && (
                        <div style={{ display: "flex", gap: 8 }}>
                          <ActBtn label="Admit" records="the admin trail" tone="brand" kind="decides" ask="They go on the roster and can read the room. Nothing is sent to them — they find it here." done="Admitted" /><ActBtn label="Refuse" records="the admin trail, with your reason" kind="decides" ask="It goes on the trail with your reason, and they may apply again. Nothing is sent to them." done="Refused" />
                        </div>
                      )}
                    </div>
                  ))}
                  <PastEnd shown={Math.min(openApps.cap, apps.length)} total={apps.length}
                    what="applications" past={openApps} param="apps" href={`/society/${id}`} />
                </div>
              </Panel>
            )}

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>The trail</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Append only. A removed member is told of the removal and its date.
                </span>
                <div style={{ display: "grid", gap: 9 }}>
                  {trail.map((e) => (
                    <div key={e.id} style={{ display: "grid", gap: 3 }}>
                      <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <Chip>{e.kind}</Chip>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(e.at)}</span>
                      </span>
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{e.detail}</span>
                    </div>
                  ))}
                  <PastEnd shown={Math.min(openTrail.cap, allTrail.length)} total={allTrail.length}
                    what="entries in the trail" past={openTrail} param="trail" href={`/society/${id}`} />
                </div>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .sd-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

/* the mark a clause carries when it is actually read */
function Verdict({ ok }: { ok: boolean }) {
  return ok
    ? <Seal size={17} />
    : <span aria-label="not cleared" style={{ width: 17, height: 17, borderRadius: "var(--r-xs)", border: "2px solid var(--color-disputed)", display: "inline-block" }} />;
}

/* ⛔ ROUND 13 · `Clause` IS DELETED, NOT LEFT BESIDE ITS REPLACEMENT. It was
   the only caller of itself and `BarGauge` answers the question it asked
   badly. A component nobody renders is the same fault class as a CSS class
   nobody renders, and `dead.mjs` only watches the CSS half. */

function Fig({ v, l, hue, cap }: { v: number | null; l: string; hue: string; cap?: number }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      {v === null
        ? <span className="display" style={{ fontSize: 32, opacity: 0.4 }}>—</span>
        : <SpringNum value={v} size={32} weight={800} display tone={hue} />}
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}{cap ? ` · cap ${cap}` : ""}</span>
    </div>
  );
}
