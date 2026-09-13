import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, StateMark, DomainMark } from "@/components/prim";
import { BrickCard } from "@/components/brick";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { IdentitySquare } from "@/components/IdentitySquare";
import { SOCIETIES, MEMBERSHIPS, APPLICATIONS, ME, BRICKS, MEMBER_BY_HANDLE } from "@/lib/seed";
import { ADMIN_TRAIL, THREADS } from "@/lib/content";
import { standingOf } from "@/lib/standing";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date, ago, totalGbp } from "@/lib/fmt";

export const dynamic = "force-dynamic";

export default async function Society({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = SOCIETIES.find((x) => x.id === id);
  if (!s) notFound();
  const hue = SURFACE_HUE.societies;

  const roster = MEMBERSHIPS.filter((m) => m.society === id);
  const meIn = roster.find((m) => m.handle === ME);
  const isAdmin = meIn?.role === "admin" || meIn?.role === "owner";
  const apps = APPLICATIONS.filter((a) => a.society === id);
  const jobs = BRICKS.filter((b) => b.society === id);
  const thread = THREADS.find((t) => t.society === id);
  const trail = ADMIN_TRAIL.filter((e) => e.scope === id).slice(0, 6);

  /* Both walls are conditions on the read. An outsider gets null, not zero. */
  const canSeeMembers = !s.hideMembers || !!meIn;
  const canSeeContent = s.contentWall === "public" || (s.contentWall === "members" && !!meIn) || (s.contentWall === "admins" && isAdmin);
  const mySt = standingOf(ME);
  const clears = s.bar
    ? { delivered: mySt.delivered >= s.bar.minDelivered, standing: mySt.score >= s.bar.minStanding }
    : null;
  const failedClause = clears && !clears.delivered ? `jobs confirmed ≥ ${s.bar!.minDelivered}`
    : clears && !clears.standing ? `standing ≥ ${s.bar!.minStanding}` : null;

  return (
    <Shell title={s.name} sub={meIn ? `You are ${meIn.role} here` : "You are not in this room"} hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Chip hue={{ solid: hue.solid, room: "rgba(255,255,255,.6)", deep: hue.deep }}>
                  {s.route === "bar" ? "Opens to a stated bar" : s.route === "application" ? "By application" : "By invitation"}
                </Chip>
                {s.hideMembers && <Chip>Roster hidden</Chip>}
                <Chip>Content: {s.contentWall}</Chip>
                {!s.inDirectory && <Chip>Not in the directory</Chip>}
                {s.house && <Chip hue={{ solid: "var(--color-brand)", room: "rgba(255,255,255,.6)", deep: "var(--color-brand)" }}>A Pantara room</Chip>}
              </div>
              <h1 className="display" style={{ fontSize: "clamp(28px, 4.2vw, 52px)" }}>{s.name}</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>{s.blurb}</p>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <Label tone={hue.deep}>Run by</Label>
                <MemberName handle={s.owner} size={14} squareSize={24} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={canSeeMembers ? roster.length : null} l={canSeeMembers ? "members" : "roster withheld"} hue={hue.solid} />
              <Fig v={jobs.length} l="jobs in this room" hue="var(--color-brand)" cap={s.cap} />
              <Fig v={jobs.filter((b) => ["verified", "settled"].includes(b.state)).length} l="confirmed here" hue="var(--color-verified)" />
            </div>
          </div>
        </Room>

        {!meIn && (
          <Panel hue={clears && clears.delivered && clears.standing ? STATE_HUE.verified : undefined}>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>The door</Label>
              {s.route === "invitation" ? (
                <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                  Invitation only. Somebody inside has to bring you, or you arrive on a private code that resolves to
                  this one room. There is no application form to fill in.
                </span>
              ) : s.bar ? (
                <div style={{ display: "grid", gap: 14 }}>
                  <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                    This room opens to anybody who clears its numbers. The bar is built from columns the product
                    already writes.
                  </span>
                  <div style={{ display: "grid", gap: 10 }}>
                    <Clause label="Jobs confirmed" need={s.bar.minDelivered} have={mySt.delivered} />
                    <Clause label="Standing" need={s.bar.minStanding} have={mySt.score} />
                    {s.bar.domains.length > 0 && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Fields</span>
                        {s.bar.domains.map((d) => <Chip key={d} hue={DOMAIN_HUE[d]}>{DOMAIN_BY_ID[d].name}</Chip>)}
                      </div>
                    )}
                    {s.bar.capital.length > 0 && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Capital band</span>
                        {s.bar.capital.map((c) => <Chip key={c}>{CAPITAL_BAND_LABEL[c]}</Chip>)}
                      </div>
                    )}
                  </div>
                  {failedClause ? (
                    <div style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 5 }}>
                      <Label>Refused, and the clause is named</Label>
                      <span style={{ fontSize: 14, fontWeight: 650 }}>{failedClause}</span>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                        No score, no ranking, no near miss — just the clause you did not clear.
                      </span>
                    </div>
                  ) : <Btn tone="brand">Join — you clear every clause</Btn>}
                </div>
              ) : (
                <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>You apply, and an admin decides. A refusal names its reason.</span>
              )}
            </div>
          </Panel>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="sd-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
            {canSeeContent ? (
              <>
                {thread && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub="A thread needs messages, mentions, the roster with roles and standing, applications at their stage, and a job attached by its code and rendered live.">
                      The room's talk
                    </H>
                    <Panel pad={false}>
                      <div style={{ display: "grid", gap: 14, padding: 22 }}>
                        {thread.messages.map((msg) => (
                          <div key={msg.id} style={{ display: "grid", gridTemplateColumns: "26px minmax(0,1fr)", gap: 12 }}>
                            <IdentitySquare handle={msg.author} size={26} />
                            <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                              <span style={{ display: "flex", gap: 9, alignItems: "baseline", flexWrap: "wrap" }}>
                                <MemberName handle={msg.author} size={13} square={false} bold />
                                <span style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>{ago(msg.at)}</span>
                                {msg.analyst && <Chip hue={SURFACE_HUE.analyst}>reads only this room</Chip>}
                              </span>
                              <span style={{
                                fontSize: 14.5, lineHeight: 1.55,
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
                        <input placeholder="Say something, or tag @pantara" style={{ flex: 1, height: 44, padding: "0 18px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 14.5 }} />
                        <Btn>Cut a job</Btn>
                        <Btn tone="brand">Send</Btn>
                      </div>
                    </Panel>
                  </section>
                )}

                {jobs.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub="Jobs issued inside this room. Selecting the room in the Market scopes it to exactly these, under the same filters and sorting."
                      right={<Btn size="sm" href={`/market?room=${s.id}`}>Scope the market to this room</Btn>}>
                      The room's work
                    </H>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 14 }}>
                      {jobs.slice(0, 6).map((b) => <BrickCard key={b.code} b={b} />)}
                    </div>
                    <Panel tone="sunk">
                      <div style={{ display: "grid", gap: 7 }}>
                        <Label>When nobody inside takes it</Label>
                        <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                          A job that finds no taker here is re-scoped outward carrying its history — the same object,
                          with its opens, its watchers and its thread intact. It is never reposted as a new one, because
                          a new object would lose the record of how long nobody wanted it.
                        </span>
                      </div>
                    </Panel>
                  </section>
                )}
              </>
            ) : (
              <Panel><Refusal label="This room's content is closed">
                {s.contentWall === "admins" ? "Only admins read this room's conversation and deal flow." : "Only members read this room."} The
                wall is a condition on the read, not something the interface is hiding from you — the query returns nothing.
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
                    <div style={{ display: "grid", gap: 8, maxHeight: 300, overflowY: "auto" }}>
                      {roster.slice(0, 14).map((r) => {
                        const st = standingOf(r.handle);
                        return (
                          <div key={r.handle} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <MemberName handle={r.handle} size={13} squareSize={22} />
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                              {r.role !== "member" && <Chip hue={hue}>{r.role}</Chip>}
                              <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{st.score || "—"}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <Refusal label="Roster withheld">
                    This room hides its membership. From outside you get no count at all — not a zero, which would
                    itself be a fact about the room.
                  </Refusal>
                )}
              </div>
            </Panel>

            {isAdmin && apps.length > 0 && (
              <Panel>
                <div style={{ display: "grid", gap: 12 }}>
                  <Label>Applications, at their stage</Label>
                  {apps.slice(0, 5).map((a) => (
                    <div key={a.id} style={{ display: "grid", gap: 8, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <MemberName handle={a.handle} size={13} squareSize={20} />
                        <Chip hue={a.stage === "admitted" ? STATE_HUE.verified : a.stage === "refused" ? STATE_HUE.disputed : undefined}>{a.stage}</Chip>
                      </div>
                      {a.stage === "refused" && <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>Failed: {a.refusedClause}</span>}
                      {a.stage === "waiting" && (
                        <div style={{ display: "flex", gap: 8 }}>
                          <Btn size="sm" tone="brand">Admit</Btn><Btn size="sm">Refuse</Btn>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Panel>
            )}

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>The trail</Label>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Append only. A removed member is told of the removal and its date, and there is no vouch.
                </span>
                <div style={{ display: "grid", gap: 9 }}>
                  {trail.map((e) => (
                    <div key={e.id} style={{ display: "grid", gap: 3 }}>
                      <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <Chip>{e.kind}</Chip>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>{date(e.at)}</span>
                      </span>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.4 }}>{e.detail}</span>
                    </div>
                  ))}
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

function Clause({ label, need, have }: { label: string; need: number; have: number }) {
  const ok = have >= need;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "12px 15px", borderRadius: "var(--r-sm)", background: ok ? "var(--color-verified-room)" : "var(--color-sunk)" }}>
      <span style={{ display: "inline-flex", gap: 9, alignItems: "center", fontSize: 13.5 }}>
        {ok ? <Seal size={17} /> : <span style={{ width: 17, height: 17, borderRadius: 99, border: "2px solid var(--color-ink-4)" }} />}
        {label}
      </span>
      <span className="fig" style={{ fontSize: 13, fontWeight: 650, color: ok ? "var(--color-verified)" : "var(--color-ink-2)" }}>
        {have} / {need}
      </span>
    </div>
  );
}

function Fig({ v, l, hue, cap }: { v: number | null; l: string; hue: string; cap?: number }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      {v === null
        ? <span className="display" style={{ fontSize: 32, opacity: 0.4 }}>—</span>
        : <SpringNum value={v} size={32} weight={800} display tone={hue} />}
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}{cap ? ` · cap ${cap}` : ""}</span>
    </div>
  );
}
