import * as React from "react";
import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money } from "@/components/prim";
import { Avatar } from "@/components/Picture";
import { SpringNum, Columns, StackBar, Area, Dial } from "@/components/draw";
import { FourPlaces } from "@/components/FourPlaces";
import { board, bands, entries, unranked, FACE_LADDER, DOMAIN_IDS, type BoardId } from "@/lib/race";
import { blockRecordOf } from "@/lib/blocks";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE, SURFACE_HUE, STATE_HUE, inkOn } from "@/lib/palette";
import { compact, ordinal, money } from "@/lib/fmt";
import { standingOf } from "@/lib/standing";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { past, STEPS } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

export const metadata = pageMeta("race");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

const BOARD_ICON: Record<BoardId, IconName> = { height: "race", breadth: "grid", flow: "money", chain: "box" };

const BOARDS: { id: BoardId; name: string; quantity: string; gloss: string; hue: { solid: string; room: string; deep: string } }[] = [
  { id: "height", name: "Height", quantity: "Jobs confirmed", /* ⛔ ROUND 14 · S3 · the second sentence said what the doorway's own
     fact says eleven lines above it ("Only the other party moves you") and
     what the sidebar says again at the bottom ("A board ranks only on
     things the ranked member cannot produce alone"). Three times, on one
     screen, is not emphasis. */
    gloss: "Confirmed deliveries and nothing else.", hue: SURFACE_HUE.race },
  { id: "breadth", name: "Breadth", quantity: "Different fields", gloss: "How many separate fields somebody has confirmed work in.", hue: SURFACE_HUE.inbox },
  { id: "flow", name: "Flow", quantity: "Money settled", gloss: "Money that actually released — not money agreed.", hue: SURFACE_HUE.money },
  /* §AG4 · eleven jobs delivered into eleven unrelated asks and eleven
     delivered inside one project that finished are not the same record. This
     board is the only one that can tell them apart, and like the other three
     nothing on it can be moved by the ranked member alone. */
  { id: "chain", name: "Chain", quantity: "Projects finished", gloss: "Projects somebody carried a job inside — and how many of those projects actually closed.", hue: SURFACE_HUE.make },
];

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
const BOARD_WORD = WORDS[BOARDS.length] ?? String(BOARDS.length);

export default async function Race({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  /* ⛔ ROUND THREE · `/race?b=<anything>` RETURNED HTTP 500.
     `BOARDS.find(...)!` on an unvalidated URL parameter. `?b=bogus`, `?b=` and
     `?b=HEIGHT` all threw `Cannot read properties of undefined (reading
     'hue')`. Four curls found it and nothing in `walk` looks for it — a URL a
     person can type is an input, and an input this product does not validate is
     an input it crashes on. An unknown board falls back to the default rather
     than taking the route down. */
  const asked = one(sp, "b");
  const meta = BOARDS.find((b) => b.id === asked) ?? BOARDS[0];
  const which = meta.id;
  const weighted = one(sp, "w") === "1";
  const hue = meta.hue;
  const unknownBoard = !!asked && asked !== which;

  const all = entries();
  /* ⛔ ROUND NINE · `w=1` WAS A LIVE URL PARAMETER THAT DID NOTHING ON THREE OF
     THE FOUR BOARDS. `race.ts` reads `weighted` only in the height branch, but
     every board link carried `&w=1` forward and the toggle chip renders only on
     Height — so turning it on and clicking Breadth gave a URL that claimed a
     state, showed no chip, and changed nothing. The discount is a statement
     about REPEAT CLIENTS ON ONE PERSON'S HEIGHT; it has no meaning on breadth,
     flow or chain. It belongs to Height and it travels nowhere else. */
  const weighting = which === "height" && weighted;
  const list = board(which, weighting);
  /* ⛔ ROUND 38 · N2 · THE BOARD NO LONGER ENDS AT A NUMBER SOMEBODY TYPED.
     *`caps.ts` classes this as a WALL: a leaderboard holds everybody who has
     finished work, and it stopped at twelve with nothing past it.* ⚑ `?more=`
     is validated against a closed set of rungs, exactly as `?b=` is validated
     against the boards — this page learned that lesson in round three when
     `/race?b=bogus` returned HTTP 500. */
  const open = past(sp.more, 12, list.length);

  const top = list.slice(0, 3);
  /* the field renders 30 — the bands must describe those 30 and no others */
  const FIELD = 30;
  const shown = list.slice(0, FIELD);
  const bs = bands(shown, which, weighting);
  const none = unranked();
  /* ⛔ THE UNRANKED ARE THEIR OWN LIST AND GET THEIR OWN RUNG. *A member opening
     the leaderboard is not asking to open the list of people who have not
     started, and the two totals are different questions.* */
  const openNone = past(sp.none, 5, none.length);
  /* ⛔ ROUND 26 · K2 · WHOSE PLACE THIS IS. *The brief calls this the sharp one
     and it is right: **a leaderboard that highlights the wrong person is worse
     than one that highlights nobody.** Four boards, a tinted row in a field of
     thirty, a four-places strip and a standing dial all said `ines`, to every
     member who opened the page.*
     ⚑ **NOTHING HERE OWES A NEW EMPTY STATE** — `meRank` already falls to `-1`,
     the doorway already reads "unranked", `FourPlaces` already takes `null`, and
     the standing panel is already behind `meRank >= 0`. **The structure was
     right and the subject was wrong**, which is the whole of this row. */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();
  const meRank = list.findIndex((e) => e.handle === you);

  const val = (e: typeof list[number]) =>
    which === "height" ? (weighting ? Number(e.weightedHeight.toFixed(1)) : e.height)
    : which === "breadth" ? e.breadth
    : which === "chain" ? e.landed
    : e.flow;

  return (
    <Shell title="The Race" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="doctrine"
          tone="dark" lit
          eyebrow="The Race"
          icon="race"
          hue={hue}
          /* ⛔ THE COUNT IS READ FROM THE BOARDS, NOT WRITTEN. It said "Three
             boards" for a full minute after the fourth one was added, which is
             exactly the class of contradiction this product keeps shipping. */
          job={<>{BOARD_WORD} boards.<br />{BOARD_WORD} quantities.</>}
          fact={`${BOARD_WORD} shapes, not one table with ${BOARDS.length} filters. Only the other party moves you.`}
          state={[
            { figure: String(all.length), label: "people with a place" },
            { figure: meRank >= 0 ? ordinal(meRank + 1) : "unranked", label: `you, on ${meta.name.toLowerCase()}` },
            { figure: String(none.length), label: "nobody has confirmed yet" },
          ]}
          ways={BOARDS.map((b) => {
            const lead = board(b.id, b.id === "height" && weighted)[0];
            const v = !lead ? "—"
              : b.id === "height" ? String(b.id === "height" && weighted ? lead.weightedHeight.toFixed(1) : lead.height)
              : b.id === "breadth" ? String(lead.breadth)
              : b.id === "chain" ? String(blockRecordOf(lead.handle).landed)
              : (() => { const m = money(lead.flow); return `£${m.figure}${m.unit}`; })();
            return {
              href: `/race?b=${b.id}${b.id === "height" && weighted ? "&w=1" : ""}`,
              name: b.name, icon: BOARD_ICON[b.id],
              figure: v, label: `${b.quantity.toLowerCase()} at the top`,
              accent: b.hue.solid, active: which === b.id,
            };
          })}
          aside={<div style={{ width: "100%", textAlign: "left", display: "grid", gap: 26 }}>
            <span style={{ fontSize: 13, color: "var(--color-oink-2)" }}>{meta.gloss}</span>

            {/* ⛔ 9V V-F3 · YOUR FOUR PLACES. The door said "10th — you, on
                height" beside a line reading "four shapes, not one table with
                four filters" — and answered only one of the four about you. The
                other three were four clicks away, one board at a time, which is
                the one-table-with-filters reading the headline refuses. All
                four at once, so the claim is checkable in a glance. */}
            <FourPlaces total={all.length}
              rows={BOARDS.map((b) => {
                const list = board(b.id, b.id === "height" && weighted);
                const i = list.findIndex((e) => e.handle === you);
                const lead = list[0];
                return {
                  id: b.id, name: b.name, hue: b.hue.solid,
                  place: i >= 0 ? i + 1 : null, of: list.length,
                  top: lead ? (MEMBER_BY_HANDLE[lead.handle]?.name ?? lead.handle).split(" ")[0] : "—",
                  href: `/race?b=${b.id}${b.id === "height" && weighted ? "&w=1" : ""}`,
                };
              })}
            />

            {/* Shape 1 — height is a podium of columns */}
            {which === "height" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, alignItems: "end", minHeight: 250 }}>
                {[top[1], top[0], top[2]].filter(Boolean).map((e) => {
                  const place = e === top[0] ? 1 : e === top[1] ? 2 : 3;
                  /* ⛔ ROUND NINE · the podium read `e.height` unconditionally
                     while the field 40px below read the weighted figure, so on
                     `?w=1` the same three people showed 144/85/72 up here and
                     88/62/56 down there. One quantity per board, everywhere on
                     the board. And the doorway printed 87.5 beside a field row
                     of 88, because one side used `toFixed(1)` and the other let
                     `SpringNum` default to no decimals. */
                  const hv = weighting ? e.weightedHeight : e.height;
                  const h = (hv / (weighting ? (top[0]?.weightedHeight || 1) : (top[0]?.height || 1))) * 170;
                  return (
                    <Link key={e.handle} href={`/record/${e.handle}`}>
                      <div style={{ display: "grid", gap: 10, justifyItems: "center", alignContent: "end" }}>
                        <Avatar handle={e.handle} size={place === 1 ? 46 : 36} />
                        {/* ⛔ THE EARNED FACE IS A LIGHT-GROUND INK. `face.ink` is
                            the tier's dark step, and on the podium's dark room it
                            read 2.43:1 — a tier the member earned made their name
                            LESS readable than no tier at all. On a dark ground the
                            tier's own solid is what carries it, which is the same
                            grammar the twelve domain marks use — `ink` is the
                            tier's fill and `write` is its dark step for paper. */}
                        <span style={{ fontSize: 13, fontWeight: 650, color: e.face ? e.face.lit : "var(--color-oink)", textAlign: "center" }}>{e.name}</span>
                        <SpringNum value={hv} decimals={weighting ? 1 : 0} size={place === 1 ? 44 : 32} weight={800} display tone={hue.solid} />
                        <div style={{ width: "100%", height: Math.max(20, h), borderRadius: "var(--r-card) var(--r-card) 0 0", background: place === 1 ? hue.solid : "rgba(255,255,255,.16)", display: "grid", placeItems: "start center", paddingTop: 12 }}>
                          {/* ⛔ white on the surface's Amber is 2.15:1, under even
                              the 3:1 floor large text gets — on the ordinal that
                              is the whole point of a podium. `inkOn` picks with
                              the same arithmetic the contrast lens uses. */}
                          <span className="display" style={{ fontSize: 20, color: place === 1 ? inkOn(hue.solid) : "var(--color-oink-2)" }}>{ordinal(place)}</span>
                        </div>
                        <span style={{ fontSize: 11.5, color: "var(--color-oink-3)" }}>{e.accepters} accepted their work</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Shape 2 — breadth is a coverage matrix */}
            {which === "breadth" && (
              <div style={{ overflowX: "auto" }} className="noscroll">
                <div style={{ display: "grid", gridTemplateColumns: `190px repeat(${DOMAIN_IDS.length}, 30px)`, gap: 5, minWidth: 560 }}>
                  <span />
                  {DOMAIN_IDS.map((d) => (
                    <span key={d} className="fig" style={{ fontSize: 10, color: "var(--color-oink-3)", textAlign: "center", fontWeight: 700 }}>{d}</span>
                  ))}
                  {list.slice(0, open.cap).map((e) => (
                    <React.Fragment key={e.handle}>
                      <Link href={`/record/${e.handle}`}>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0, height: 26 }}>
                          <Avatar handle={e.handle} size={17.5} />
                          <span style={{ fontSize: 13, color: e.face ? e.face.lit : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                        </span>
                      </Link>
                      {DOMAIN_IDS.map((d) => (
                        <span key={d} title={`${e.name} · ${DOMAIN_BY_ID[d].name}`} style={{
                          height: 26, borderRadius: "var(--r-xs)",
                          background: e.domains.includes(d) ? DOMAIN_HUE[d].solid : "rgba(255,255,255,.05)",
                        }} />
                      ))}
                    </React.Fragment>
                  ))}
                </div>
                {/* ⛔ AND AN ADDRESS THAT ASKS FOR SOMETHING THIS PRODUCT DOES
                    NOT OFFER IS REFUSED BY NAME. *The row's trap: a second query
                    parameter must not weaken the first, and `?b=` has been
                    validated against a closed set since round three. `?more=7`
                    quietly showing 12 is the silent default that refusal
                    exists to refuse.* */}
                <PastEnd shown={Math.min(open.cap, list.length)} total={list.length}
                  what="on this board" past={open} href={`/race?b=${which}`} />
              </div>
            )}

            {/* Shape 3 — flow is a river */}
            {which === "flow" && (
              <div style={{ display: "grid", gap: 11 }}>
                {list.slice(0, open.cap).map((e) => (
                  <Link key={e.handle} href={`/record/${e.handle}`}>
                    <div style={{ display: "grid", gridTemplateColumns: "200px minmax(0,1fr) 100px", gap: 14, alignItems: "center" }} className="flow-row">
                      <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                        <Avatar handle={e.handle} size={22} />
                        <span style={{ fontSize: 13, color: e.face ? e.face.lit : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                      </span>
                      <span style={{ height: 22, borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.07)", display: "block", overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", width: `${(e.flow / (list[0]?.flow || 1)) * 100}%`, background: hue.solid, borderRadius: "var(--r-pill)" }} />
                      </span>
                      <span style={{ textAlign: "right" }}>
                        <SpringNum value={e.flow} prefix="£" compact size={17.5} weight={700} tone="var(--color-oink)" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {/* Shape 4 — the chain is a rung ladder. One block per rung:
                filled where the whole project closed, hollow where it is still
                running. A long hollow row is somebody carrying a great deal of
                work inside projects that have not landed, which is a true and
                uncomfortable thing about a record and nothing else here says it. */}
            {which === "chain" && (
              <div style={{ display: "grid", gap: 11 }}>
                {list.slice(0, open.cap).map((e) => {
                  const rec = blockRecordOf(e.handle);
                  /* per member: their own record of projects, with its own total */
                  const openBlocks = past(sp[`blocks-${e.handle}`], 14, rec.blocks.length);
                  return (
                    <Link key={e.handle} href={`/record/${e.handle}`}>
                      <div style={{ display: "grid", gridTemplateColumns: "200px minmax(0,1fr) 92px", gap: 14, alignItems: "center" }} className="flow-row">
                        <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                          <Avatar handle={e.handle} size={22} />
                          <span style={{ fontSize: 13, color: e.face ? e.face.lit : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                        </span>
                        <span style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                          {rec.blocks.slice(0, openBlocks.cap).map((x) => (
                            <span key={x.block.id} title={`${x.block.name} — ${x.mine} of ${x.total} closed by them${x.closed ? ", project finished" : ", project still running"}`}
                              style={{
                                width: 26, height: 12, borderRadius: 3,
                                background: x.closed ? hue.solid : "transparent",
                                outline: x.closed ? "none" : "1.5px solid rgba(255,255,255,.28)", outlineOffset: -1,
                              }} />
                          ))}
                      <PastEnd shown={Math.min(openBlocks.cap, rec.blocks.length)} total={rec.blocks.length}
                        what="projects on this record" past={openBlocks} param={`blocks-${e.handle}`} href={`/race?b=${which}`} />
                          {rec.blocks.length === 0 && (
                            <span style={{ fontSize: 11.5, color: "var(--color-oink-3)" }}>no project work</span>
                          )}
                        </span>
                        <span style={{ textAlign: "right", display: "grid", gap: 1 }}>
                          <SpringNum value={rec.landed} size={17.5} weight={700} tone="var(--color-oink)" />
                          <span style={{ fontSize: 10, color: "var(--color-oink-3)" }}>of {rec.carried} carried</span>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>}
        />

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.45fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="race-grid">
          <section style={{ display: "grid", gap: 14, minWidth: 0 }}>
            <H level={2}               right={which === "height" ? (
                <Chip href={`/race?b=height${weighting ? "" : "&w=1"}`} active={weighting}
                  title="The k-th job for the same client counts for 1/k. Turning it on visibly reorders the board.">
                  Discount repeat clients {weighting ? "on" : "off"}
                </Chip>
              ) : undefined}>
              The field
            </H>
            <div style={{ display: "grid", gap: 9 }}>
              {shown.map((e, i) => {
                const bandStart = bs.find((b) => b.from === i);
                return (
                  <React.Fragment key={e.handle}>
                    {bandStart && (
                      <div style={{ display: "flex", gap: 10, alignItems: "baseline", padding: "12px 4px 4px" }}>
                        {/* §AA4 · a band of one value printed "9 — 9" and called it
                            "a real gap in the distribution". A gap of zero is not a
                            gap, and a band with one value in it is a value. */}
                        {/* ⛔ AND THE HEADER PRINTED THE RAW NUMBER. The flow
                            board read "2890345 — 2878810" and the weighted
                            height board "37.33333333333333 — 35.5". `bands()`
                            formats its own label with the board's own
                            formatter; this renders that label. */}
                        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-2)" }}>
                          {bandStart.label}
                        </span>
                        {/* ⛔ ROUND 14 · S3 · the caption is a statement about
                            how the BANDS are cut, and it was printed under
                            every band. Said once, at the first one. */}
                        {i === bs[0]?.from && (
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                            {bandStart.hi === bandStart.lo
                              ? "a band of one value is that value"
                              : "each band is cut at a real gap in the distribution"}
                          </span>
                        )}
                      </div>
                    )}
                    <Link href={`/record/${e.handle}`}>
                      <div className="hoverable race-row" style={{
                        display: "grid", gridTemplateColumns: "34px auto minmax(0,1fr) auto 120px", gap: 14, alignItems: "center",
                        /* ⛔ ROUND 14 · S3 · SIXTY FILLED ROWS MARK NOBODY.
                           A board is a ranking, and a ground on every rank is a
                           ground that carries no rank information — the number
                           in column one already says where each row is. Only
                           YOUR row keeps a ground, which is the one thing a
                           reader is scanning sixty rows to find. The rest are
                           separated by a hairline under each, which is what a
                           table has always used. */
                        padding: "12px 18px",
                        borderRadius: e.handle === you ? "var(--r-sm)" : 0,
                        background: e.handle === you ? hue.room : "transparent",
                        boxShadow: e.handle === you ? "none" : "inset 0 -1px 0 var(--color-line-2)",
                      }}>
                        <span className="fig" style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-3)" }}>{i + 1}</span>
                        <Avatar handle={e.handle} size={26} />
                        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                          <span style={{ fontSize: 13, fontWeight: 650, color: e.face ? e.face.write : undefined, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                          <span style={{ display: "flex", gap: 9, alignItems: "center" }}>
                            {e.face && <span style={{ fontSize: 11.5, fontWeight: 700, color: e.face.write }}>{e.face.name}</span>}
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{e.accepters} accepted</span>
                          </span>
                        </span>
                        <SpringNum value={val(e)} prefix={which === "flow" ? "£" : undefined} compact={which === "flow"} size={20} weight={800} display />
                        <span className="hide-md" title={`90% credible interval ${e.standing.lo}–${e.standing.hi}`} style={{ display: "grid", gap: 4 }}>
                          <span style={{ position: "relative", display: "block", height: 6, borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }}>
                            <span style={{ position: "absolute", left: `${e.standing.lo}%`, width: `${Math.max(2, e.standing.hi - e.standing.lo)}%`, top: 0, bottom: 0, borderRadius: "var(--r-pill)", background: hue.solid, opacity: 0.4 }} />
                            <span style={{ position: "absolute", left: `calc(${e.standing.score}% - 1.5px)`, top: -2, bottom: -2, width: 3, borderRadius: "var(--r-pill)", background: hue.solid }} />
                          </span>
                          <span style={{ fontSize: 10, color: "var(--color-ink-3)" }}>standing {e.standing.score}, {e.standing.lo}–{e.standing.hi}</span>
                        </span>
                      </div>
                    </Link>
                  </React.Fragment>
                );
              })}
            </div>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
              Every position carries the width of its own evidence.
            </span>
          </section>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <Label>Earned faces</Label>
                {FACE_LADDER.map((f) => {
                  /* ⛔ ROUND NINE · this was cumulative — everyone at or above
                     the threshold — but `earnedFace()` gives each member exactly
                     ONE face, the highest they have reached. So the panel said
                     more people hold Iron than actually wear it, and the three
                     rows summed past the membership. Each row counts the members
                     whose face IS this one. */
                  const holders = all.filter((e) => e.face?.name === f.name).length;
                  const atOrAbove = all.filter((e) => e.height >= f.at).length;
                  return (
                    /* ⛔ ROUND 14 · S3 · a ground on every face that anyone
                       wears is a ground on two rows out of three, and it
                       separates nothing. The tier's own ink is already the
                       30px mark on the left. Space between the rows, not a
                       box around each. */
                    <div key={f.tier} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 12, alignItems: "center", padding: "4px 0", opacity: holders ? 1 : 0.55 }}>
                      <span style={{ width: 30, height: 30, borderRadius: 10, background: f.ink }} />
                      <span style={{ display: "grid", gap: 2 }}>
                        {/* ⛔ the tier colour FILLS the 30px face beside this and WRITES
                            nothing: Gold measured 3.12:1 as type on paper and Verdigris
                            4.06. `write` is the same hue, deep enough to read. */}
                        <span style={{ fontSize: 13, fontWeight: 700, color: f.write }}>{f.name}</span>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>at {f.at} confirmed</span>
                      </span>
                      <span style={{ display: "grid", gap: 1, justifyItems: "end" }}>
                        <SpringNum value={holders} size={20} weight={800} display tone={holders ? f.ink : "var(--color-ink-3)"} />
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>
                          {holders === 1 ? "wears it" : "wear it"}
                          {atOrAbove > holders && <> · {atOrAbove} past it</>}
                        </span>
                      </span>
                    </div>
                  );
                })}
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  A face changes the ink on a name everywhere it appears.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>No position without a record</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <SpringNum value={none.length} size={32} weight={800} display />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>members hold no rank at all</span>
                </div>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Zero confirmed deliveries. Not ranked last.
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {/* ⛔ ROUND 29 · N4 · AND EACH OF THEM OPENS. *A row of five
                      faces under "no position without a record" is not a
                      constellation standing for a group — it is five people,
                      and their records are exactly where the sentence above
                      them is demonstrated.* **A stack may borrow its card's
                      door; this had no card and no door.** */}
                  {none.slice(0, openNone.cap).map((m) => (
                    <Link key={m.handle} href={`/record/${m.handle}`} aria-label={m.name}>
                      <Avatar handle={m.handle} size={24} />
                    </Link>
                  ))}
                  <PastEnd shown={Math.min(openNone.cap, none.length)} total={none.length}
                    what="who have not started" past={openNone} param="none" href={`/race?b=${which}`} />
                </div>
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What no board reads</Label>
                {/* ⛔ ROUND 14 · S3 · NINE PILLS FOR NINE THINGS THAT DO NOT
                    EXIST HERE. A pill is a ground, and a ground is what this
                    product gives a thing that IS counted — putting one round
                    each of the nine quantities no board reads dressed them as
                    the very thing the panel says they are not. Struck words on
                    the paper, which is what a deletion looks like. */}
                <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.7, textDecoration: "line-through", textDecorationColor: "var(--color-disputed)" }}>
                  {["logins", "posts", "follows", "replies", "messages", "likes", "days present", "your tier", "payment"].join("  ·  ")}
                </span>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  A board ranks only on things the ranked member cannot produce alone.
                </span>
              </div>
            </Panel>

            {meRank >= 0 && (
              <Panel hue={hue}>
                <div style={{ display: "grid", gap: 12, justifyItems: "center", textAlign: "center" }}>
                  {/* ⛔ ROUND 14 · S3 · THE FOURTH PRINTING OF YOUR OWN RANK.
                      The doorway states it, the four-places strip states it on
                      all four boards at once, and your row in the field is
                      tinted — so a 44px ordinal here was the fourth. What this
                      panel alone carries is STANDING, which is a different
                      quantity from rank and has an interval on it. That is all
                      it says now. */}
                  <Label tone={hue.deep}>Your standing, not your place</Label>
                  <Dial score={standingOf(you).score} lo={standingOf(you).lo} hi={standingOf(you).hi} size={110} tone={hue.solid} label="standing" />
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    How sure the record is of {ordinal(meRank + 1)}.
                  </span>
                </div>
              </Panel>
            )}
          </aside>
        </div>
      </div>
      <style>{`
        @media (max-width: 1040px) { .race-grid { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 820px) { .race-row { grid-template-columns: 30px auto minmax(0,1fr) auto !important; } .hide-md { display: none !important; } .flow-row { grid-template-columns: 130px minmax(0,1fr) 80px !important; } }
      `}</style>
    </Shell>
  );
}
