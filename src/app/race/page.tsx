import * as React from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money } from "@/components/prim";
import { IdentitySquare } from "@/components/IdentitySquare";
import { SpringNum, Columns, StackBar, Area, Dial } from "@/components/draw";
import { board, bands, entries, unranked, FACE_LADDER, DOMAIN_IDS, type BoardId } from "@/lib/race";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE, SURFACE_HUE, STATE_HUE } from "@/lib/palette";
import { compact, ordinal } from "@/lib/fmt";
import { standingOf } from "@/lib/standing";
import { ME } from "@/lib/seed";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

const BOARDS: { id: BoardId; name: string; quantity: string; gloss: string; hue: { solid: string; room: string; deep: string } }[] = [
  { id: "height", name: "Height", quantity: "Jobs confirmed", gloss: "Confirmed deliveries and nothing else. Nothing you can do alone moves this.", hue: SURFACE_HUE.race },
  { id: "breadth", name: "Breadth", quantity: "Different fields", gloss: "How many separate fields somebody has confirmed work in.", hue: SURFACE_HUE.inbox },
  { id: "flow", name: "Flow", quantity: "Money settled", gloss: "Money that actually released — not money agreed.", hue: SURFACE_HUE.money },
];

export default async function Race({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const which = (one(sp, "b") ?? "height") as BoardId;
  const weighted = one(sp, "w") === "1";
  const meta = BOARDS.find((b) => b.id === which)!;
  const hue = meta.hue;

  const all = entries();
  const list = board(which, weighted);
  const top = list.slice(0, 3);
  const bs = bands(list, which);
  const none = unranked();
  const meRank = list.findIndex((e) => e.handle === ME);

  const val = (e: typeof list[number]) =>
    which === "height" ? (weighted ? Number(e.weightedHeight.toFixed(1)) : e.height)
    : which === "breadth" ? e.breadth : e.flow;

  return (
    <Shell title="The Race" sub="Only other people can move you" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 30 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 26, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "grid", gap: 14, maxWidth: 560 }}>
                <h1 className="display display-tight" style={{ fontSize: "clamp(32px, 5.4vw, 70px)" }}>
                  Three boards.<br />Three quantities.
                </h1>
                <p style={{ fontSize: 15.5, color: "var(--color-oink-2)", lineHeight: 1.5 }}>
                  Three shapes rather than one table with three filters, because height, breadth and flow are not the
                  same kind of fact. A position moves only when somebody other than you confirms the work.
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {BOARDS.map((b) => (
                  <Link key={b.id} href={`/race?b=${b.id}${weighted ? "&w=1" : ""}`}>
                    <div style={{
                      padding: "16px 20px", borderRadius: "var(--r-card)", display: "grid", gap: 3, minWidth: 150,
                      background: which === b.id ? b.hue.solid : "rgba(255,255,255,.07)",
                      color: which === b.id ? "#fff" : "var(--color-oink-2)",
                      transition: "background-color var(--d) var(--ease-out)",
                    }}>
                      <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.024em" }}>{b.name}</span>
                      <span style={{ fontSize: 12, color: "var(--room-ink-2)" }}>{b.quantity}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <span style={{ fontSize: 13.5, color: "var(--color-oink-2)" }}>{meta.gloss}</span>

            {/* Shape 1 — height is a podium of columns */}
            {which === "height" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, alignItems: "end", minHeight: 250 }}>
                {[top[1], top[0], top[2]].filter(Boolean).map((e) => {
                  const place = e === top[0] ? 1 : e === top[1] ? 2 : 3;
                  const h = (e.height / (top[0]?.height || 1)) * 170;
                  return (
                    <Link key={e.handle} href={`/record/${e.handle}`}>
                      <div style={{ display: "grid", gap: 10, justifyItems: "center", alignContent: "end" }}>
                        <IdentitySquare handle={e.handle} size={place === 1 ? 46 : 36} />
                        <span style={{ fontSize: 13.5, fontWeight: 650, color: e.face ? e.face.ink : "var(--color-oink)", textAlign: "center" }}>{e.name}</span>
                        <SpringNum value={e.height} size={place === 1 ? 40 : 30} weight={800} display tone={hue.solid} />
                        <div style={{ width: "100%", height: Math.max(20, h), borderRadius: "16px 16px 0 0", background: place === 1 ? hue.solid : "rgba(255,255,255,.16)", display: "grid", placeItems: "start center", paddingTop: 12 }}>
                          <span className="display" style={{ fontSize: 20, color: place === 1 ? "#fff" : "var(--color-oink-2)" }}>{ordinal(place)}</span>
                        </div>
                        <span style={{ fontSize: 11.5, color: "var(--color-oink-3)" }}>{e.verifiers} different checkers</span>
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
                    <span key={d} className="fig" style={{ fontSize: 9.5, color: "var(--color-oink-3)", textAlign: "center", fontWeight: 700 }}>{d}</span>
                  ))}
                  {list.slice(0, 12).map((e) => (
                    <React.Fragment key={e.handle}>
                      <Link href={`/record/${e.handle}`}>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0, height: 26 }}>
                          <IdentitySquare handle={e.handle} size={18} />
                          <span style={{ fontSize: 12.5, color: e.face ? e.face.ink : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                        </span>
                      </Link>
                      {DOMAIN_IDS.map((d) => (
                        <span key={d} title={`${e.name} · ${DOMAIN_BY_ID[d].name}`} style={{
                          height: 26, borderRadius: 7,
                          background: e.domains.includes(d) ? DOMAIN_HUE[d].solid : "rgba(255,255,255,.05)",
                        }} />
                      ))}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Shape 3 — flow is a river */}
            {which === "flow" && (
              <div style={{ display: "grid", gap: 11 }}>
                {list.slice(0, 10).map((e) => (
                  <Link key={e.handle} href={`/record/${e.handle}`}>
                    <div style={{ display: "grid", gridTemplateColumns: "200px minmax(0,1fr) 100px", gap: 14, alignItems: "center" }} className="flow-row">
                      <span style={{ display: "inline-flex", gap: 9, alignItems: "center", minWidth: 0 }}>
                        <IdentitySquare handle={e.handle} size={22} />
                        <span style={{ fontSize: 13, color: e.face ? e.face.ink : "var(--color-oink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                      </span>
                      <span style={{ height: 22, borderRadius: 99, background: "rgba(255,255,255,.07)", display: "block", overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", width: `${(e.flow / (list[0]?.flow || 1)) * 100}%`, background: hue.solid, borderRadius: 99 }} />
                      </span>
                      <span style={{ textAlign: "right" }}>
                        <SpringNum value={e.flow} prefix="£" compact size={17} weight={700} tone="var(--color-oink)" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Room>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.45fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="race-grid">
          <section style={{ display: "grid", gap: 14, minWidth: 0 }}>
            <H level={2} sub="Below the top, the field is cut where the real gaps in the distribution are — not at round numbers."
              right={which === "height" ? (
                <Chip href={`/race?b=height${weighted ? "" : "&w=1"}`} active={weighted}
                  title="The k-th job for the same client counts for 1/k. Turning it on visibly reorders the board.">
                  Discount repeat clients {weighted ? "on" : "off"}
                </Chip>
              ) : undefined}>
              The field
            </H>
            <div style={{ display: "grid", gap: 9 }}>
              {list.slice(0, 30).map((e, i) => {
                const bandStart = bs.find((b) => b.from === i);
                return (
                  <React.Fragment key={e.handle}>
                    {bandStart && (
                      <div style={{ display: "flex", gap: 10, alignItems: "baseline", padding: "12px 4px 4px" }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-ink-3)" }}>
                          {bandStart.hi} — {bandStart.lo}
                        </span>
                        <span style={{ fontSize: 12, color: "var(--color-ink-4)" }}>cut at a real gap in the distribution</span>
                      </div>
                    )}
                    <Link href={`/record/${e.handle}`}>
                      <div className="hoverable race-row" style={{
                        display: "grid", gridTemplateColumns: "34px auto minmax(0,1fr) auto 120px", gap: 14, alignItems: "center",
                        padding: "13px 18px", borderRadius: "var(--r-sm)",
                        background: e.handle === ME ? hue.room : "var(--color-surface)",
                      }}>
                        <span className="fig" style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink-3)" }}>{i + 1}</span>
                        <IdentitySquare handle={e.handle} size={26} />
                        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                          <span style={{ fontSize: 14, fontWeight: 650, color: e.face ? e.face.ink : undefined, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                          <span style={{ display: "flex", gap: 9, alignItems: "center" }}>
                            {e.face && <span style={{ fontSize: 11, fontWeight: 700, color: e.face.ink }}>{e.face.name}</span>}
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>{e.verifiers} checkers</span>
                          </span>
                        </span>
                        <SpringNum value={val(e)} prefix={which === "flow" ? "£" : undefined} compact={which === "flow"} size={20} weight={800} display />
                        <span className="hide-md" title={`90% credible interval ${e.standing.lo}–${e.standing.hi}`} style={{ display: "grid", gap: 4 }}>
                          <span style={{ position: "relative", display: "block", height: 6, borderRadius: 99, background: "var(--color-sunk)" }}>
                            <span style={{ position: "absolute", left: `${e.standing.lo}%`, width: `${Math.max(2, e.standing.hi - e.standing.lo)}%`, top: 0, bottom: 0, borderRadius: 99, background: hue.solid, opacity: 0.4 }} />
                            <span style={{ position: "absolute", left: `calc(${e.standing.score}% - 1.5px)`, top: -2, bottom: -2, width: 3, borderRadius: 99, background: hue.solid }} />
                          </span>
                          <span style={{ fontSize: 10.5, color: "var(--color-ink-4)" }}>standing {e.standing.score}, {e.standing.lo}–{e.standing.hi}</span>
                        </span>
                      </div>
                    </Link>
                  </React.Fragment>
                );
              })}
            </div>
            <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
              Every position carries the width of its own evidence, so a thin record and a thick one cannot read alike.
            </span>
          </section>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <Label>Earned faces</Label>
                {FACE_LADDER.map((f) => {
                  const holders = all.filter((e) => e.height >= f.at).length;
                  return (
                    <div key={f.tier} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 12, alignItems: "center", padding: "13px 15px", borderRadius: "var(--r-sm)", background: holders ? "var(--color-sunk)" : "transparent", opacity: holders ? 1 : 0.6 }}>
                      <span style={{ width: 30, height: 30, borderRadius: 10, background: f.ink }} />
                      <span style={{ display: "grid", gap: 2 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: f.ink }}>{f.name}</span>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>at {f.at} confirmed</span>
                      </span>
                      <span style={{ display: "grid", gap: 1, justifyItems: "end" }}>
                        <SpringNum value={holders} size={19} weight={800} display tone={holders ? f.ink : "var(--color-ink-4)"} />
                        <span style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{holders === 1 ? "member" : "members"}</span>
                      </span>
                    </div>
                  );
                })}
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  A face changes the ink on a member's name everywhere it appears. Nobody has reached Gold — the tier is
                  shown empty rather than the threshold being lowered.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>No position without a record</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <SpringNum value={none.length} size={30} weight={800} display />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>members hold no rank at all</span>
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Zero confirmed deliveries. They are not ranked last and they are never shown a near miss, because an
                  absent history and a poor one are different facts.
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {none.slice(0, 5).map((m) => <IdentitySquare key={m.handle} handle={m.handle} size={24} />)}
                </div>
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What no board reads</Label>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {["logins", "posts", "follows", "replies", "messages", "likes", "days present", "your tier", "payment"].map((x) => (
                    <span key={x} style={{ fontSize: 12, padding: "5px 11px", borderRadius: 99, background: "var(--color-surface)", color: "var(--color-ink-4)", textDecoration: "line-through" }}>{x}</span>
                  ))}
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  A board ranks only on things the ranked member cannot produce alone.
                </span>
              </div>
            </Panel>

            {meRank >= 0 && (
              <Panel hue={hue}>
                <div style={{ display: "grid", gap: 12, justifyItems: "center", textAlign: "center" }}>
                  <Label tone={hue.deep}>You, on this board</Label>
                  <span className="display" style={{ fontSize: 42, color: hue.deep }}>{ordinal(meRank + 1)}</span>
                  <span style={{ fontSize: 13 }}>of {list.length} ranked</span>
                  <Dial score={standingOf(ME).score} lo={standingOf(ME).lo} hi={standingOf(ME).hi} size={110} tone={hue.solid} label="standing" />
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
