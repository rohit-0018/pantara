import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, DomainMark, StateMark } from "@/components/prim";
import { NetworkMap, type Node, type Edge as MapEdge } from "@/components/NetworkMap";
import { SpringNum, Columns, StackBar, Deplete } from "@/components/draw";
import { IdentitySquare } from "@/components/IdentitySquare";
import { BrickCard } from "@/components/brick";
import { edges, neighbours, other, reach, capabilityInventory, concentration, reachableCapitalAndPermissions, blockedVentures, unblock, verticals, myRooms, sharesRoom, formationSeries, route } from "@/lib/network";
import { BRICKS, MEMBER_BY_HANDLE, ME, ACTIVE, VENTURES } from "@/lib/seed";
import { standingOf } from "@/lib/standing";
import { DOMAINS, DOMAIN_BY_ID, JURISDICTION_NAME } from "@/lib/taxonomy";
import { DOMAIN_HUE, SURFACE_HUE, STATE_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { date, compact, totalGbp } from "@/lib/fmt";
import { hash } from "@/lib/rng";
import type { DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function Network() {
  const hue = SURFACE_HUE.network;
  const E = edges();
  const myEdges = neighbours(ME);
  const r = reach(ME);
  const cap = capabilityInventory(ME);
  const conc = concentration(ME);
  const reachable = reachableCapitalAndPermissions(ME);
  const blocked = blockedVentures(ME);
  const verts = verticals(ME);
  const rooms = myRooms(ME);
  const formation = formationSeries(ME);

  /* Deterministic layout: a stable angle and radius per handle, pulled toward
     the centre by how much confirmed volume the person carries. */
  const vol = new Map<string, number>();
  const deg = new Map<string, number>();
  for (const e of E) {
    vol.set(e.a, (vol.get(e.a) ?? 0) + e.volume);
    vol.set(e.b, (vol.get(e.b) ?? 0) + e.volume);
    deg.set(e.a, (deg.get(e.a) ?? 0) + 1);
    deg.set(e.b, (deg.get(e.b) ?? 0) + 1);
  }
  const maxVol = Math.max(...vol.values(), 1);
  const MAP_W = 1000, MAP_H = 560;
  const handles = [...new Set(E.flatMap((e) => [e.a, e.b]))];

  const nodes: Node[] = handles.map((h) => {
    const m = MEMBER_BY_HANDLE[h];
    const v = vol.get(h) ?? 0;
    const pull = Math.sqrt(v / maxVol);
    const ang = ((hash(h + "ang") % 3600) / 3600) * Math.PI * 2;
    const rad = (1 - pull * 0.72) * (MAP_H * 0.42) + ((hash(h + "r") % 40) - 20);
    return {
      handle: h, name: m?.name ?? h, hue: m?.hue ?? 0,
      x: MAP_W / 2 + Math.cos(ang) * rad * 1.7,
      y: MAP_H / 2 + Math.sin(ang) * rad,
      r: 5 + pull * 13,
      volume: v, degree: deg.get(h) ?? 0,
      domains: [], named: !!m?.consent.shownInNetwork,
      inRoom: !!sharesRoom(ME, h),
    };
  });
  const mine = nodes.find((n) => n.handle === ME);
  if (mine) { mine.x = MAP_W / 2; mine.y = MAP_H / 2; mine.r = Math.max(mine.r, 12); }

  const mapEdges: MapEdge[] = E.map((e) => ({
    a: e.a, b: e.b, w: e.weight, named: e.render === "named",
    bricks: e.bricks.slice(0, 5).map((bb) => ({ code: bb.code, gbp: bb.gbp, domain: bb.domain, at: date(bb.at) })),
  }));
  const replayMax = Math.max(...E.map((e) => e.bricks.length), 1);

  const missingNames = cap.missing.map((d) => DOMAIN_BY_ID[d]);

  return (
    <Shell title="The Network" sub="A line only where somebody else confirmed it" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 12, maxWidth: 600 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 58px)" }}>Who has worked with whom</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                A line exists only where a job between two parties was finished and confirmed by a third. No
                professional graph can say that about its own connections — and every line here opens onto the
                work behind it.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={myEdges.length} l="people you have confirmed work with" hue={hue.solid} />
              <Fig v={r.second.size} l="one introduction away" hue="var(--color-d-fe)" />
              <Fig v={E.length} l="lines on the whole map" hue="var(--color-brand)" />
            </div>
          </div>
        </Room>

        <NetworkMap nodes={nodes} edges={mapEdges} me={ME} replayMax={replayMax} />

        {/* Blocked ventures, and the route out */}
        {blocked.length > 0 && (
          <section style={{ display: "grid", gap: 16 }}>
            <H level={2} sub="Every venture you hold, the jobs blocking it, and who in reach could unblock each one.">What is stuck</H>
            <div style={{ display: "grid", gap: 14 }}>
              {blocked.slice(0, 3).map((bv) => (
                <Panel key={bv.venture.id}>
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                      <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                        <Link href={`/venture/${bv.venture.id}`}>
                          <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.024em" }}>{bv.venture.name}</span>
                        </Link>
                        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{bv.venture.blurb}</span>
                      </div>
                      <div style={{ display: "grid", gap: 6, minWidth: 200 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                          <span style={{ color: "var(--color-ink-3)" }}>confirmed</span>
                          <span className="fig" style={{ fontWeight: 650 }}>{bv.done}/{bv.total}</span>
                        </div>
                        <Deplete elapsed={bv.total - bv.done} total={bv.total} hue="var(--color-verified)" height={8} />
                      </div>
                    </div>
                    <div style={{ display: "grid", gap: 10 }}>
                      {bv.blocking.slice(0, 3).map(({ brick, waitingOn }) => {
                        const un = unblock(ME, brick.domain);
                        return (
                          <div key={brick.code} style={{ display: "grid", gap: 10, padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                            <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                              <span style={{ display: "inline-flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                                <DomainMark id={brick.domain} size={28} />
                                <Link href={`/brick/${brick.code}`}>
                                  <span style={{ fontSize: 14, fontWeight: 650 }}>{brick.title}</span>
                                </Link>
                              </span>
                              <StateMark state={brick.state} size="sm" />
                            </div>
                            <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{waitingOn}</span>
                            {un.absent ? (
                              <Refusal label="Nothing in your network can unblock this">
                                Nobody you can reach, directly or through one introduction, holds confirmed{" "}
                                {un.category.name} work. The category you would need is named rather than filled with the
                                nearest weak match.
                              </Refusal>
                            ) : (
                              <div style={{ display: "grid", gap: 8 }}>
                                <Label>Who could fill it</Label>
                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                  {un.direct.slice(0, 3).map((c) => (
                                    <Link key={c.handle} href={`/record/${c.handle}`}>
                                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "7px 13px", borderRadius: 99, background: "var(--color-surface)", fontSize: 12.5 }}>
                                        <IdentitySquare handle={c.handle} size={18} />
                                        {MEMBER_BY_HANDLE[c.handle]?.name}
                                        <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{c.verified} confirmed</span>
                                        <Chip hue={STATE_HUE.verified}>direct</Chip>
                                      </span>
                                    </Link>
                                  ))}
                                  {un.oneIntroduction.slice(0, 2).map((c) => (
                                    <span key={c.handle} style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "7px 13px", borderRadius: 99, background: "var(--color-surface)", fontSize: 12.5 }}>
                                      <IdentitySquare handle={c.handle} size={18} />
                                      {MEMBER_BY_HANDLE[c.handle]?.name}
                                      <span style={{ fontSize: 11, color: "var(--color-ink-3)" }}>via {MEMBER_BY_HANDLE[c.via[0]]?.name.split(" ")[0]}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          </section>
        )}

        {/* Verticals */}
        {verts.length > 0 && (
          <Shelf title="Pairs neither of you searched for" sub="Read from both sides of the record. Each says why it appeared.">
            {verts.slice(0, 8).map((v) => (
              <div key={v.who + v.domain} style={{ width: 300, flex: "0 0 auto", scrollSnapAlign: "start" }}>
                <div style={{ padding: 18, borderRadius: "var(--r-card)", background: v.bridging ? SURFACE_HUE.analyst.room : "var(--color-surface)", display: "grid", gap: 12, height: "100%", alignContent: "start" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                    <MemberName handle={v.who} size={14} squareSize={26} />
                    <DomainMark id={v.domain} size={26} />
                  </div>
                  {v.bridging && <Chip hue={SURFACE_HUE.analyst}>Bridges two clusters</Chip>}
                  <div style={{ display: "grid", gap: 5 }}>
                    {v.evidence.map((e, i) => (
                      <span key={i} style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.4 }}>· {e}</span>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    {v.theirBricks.map((c) => (
                      <Link key={c} href={`/brick/${c}`}><span className="fig" style={{ fontSize: 11, padding: "3px 9px", borderRadius: 99, background: "var(--color-sunk)" }}>{c}</span></Link>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                    <Btn size="sm" tone="brand">Ask for an introduction</Btn>
                    <Btn size="sm">Not relevant</Btn>
                  </div>
                </div>
              </div>
            ))}
          </Shelf>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>What your network can collectively do</Label>
              <Columns height={92} items={cap.covered.slice(0, 9).map((c) => ({
                label: c.domain, value: c.verified, hue: DOMAIN_HUE[c.domain].solid,
              }))} />
              <div style={{ display: "grid", gap: 7 }}>
                {cap.covered.slice(0, 4).map((c) => (
                  <span key={c.domain} style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                    <strong style={{ fontWeight: 650 }}>{DOMAIN_BY_ID[c.domain].name}</strong> · {c.people.length} people,{" "}
                    {c.verified} confirmed jobs, {c.jurisdictions.length} jurisdictions
                  </span>
                ))}
              </div>
              {missingNames.length > 0 && (
                <Refusal label="Nobody in reach covers these">
                  {missingNames.map((d) => d.name).join(", ")}. The gap is named rather than filled with the nearest weak match.
                </Refusal>
              )}
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>Reach, by distance</Label>
              <StackBar height={16} showLegend parts={[
                { label: "direct", value: r.direct.length, hue: hue.solid },
                { label: "one introduction away", value: r.second.size, hue: "var(--color-d-fe)" },
              ]} />
              <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                The second ring only counts people whose own terms allow an introduction at all. Somebody who has
                set introductions to nobody does not appear in it.
              </span>
              <div style={{ display: "grid", gap: 8 }}>
                <Label>Who would have to make it</Label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[...r.second.entries()].slice(0, 5).map(([who, via]) => (
                    <span key={who} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 12px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 12 }}>
                      <IdentitySquare handle={who} size={17} />
                      {MEMBER_BY_HANDLE[who]?.name.split(" ")[0]}
                      <span style={{ color: "var(--color-ink-4)" }}>via</span>
                      <IdentitySquare handle={via[0]} size={17} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          <Panel hue={conc.concentrated ? STATE_HUE.delivered : undefined}>
            <div style={{ display: "grid", gap: 14 }}>
              <Label tone={conc.concentrated ? "var(--color-delivered)" : undefined}>
                {conc.concentrated ? "Your reach leans on one person" : "How evenly your reach is spread"}
              </Label>
              <StackBar height={16} parts={conc.top.slice(0, 6).map((t, i) => ({
                label: MEMBER_BY_HANDLE[t.who]?.name ?? t.who, value: t.volume,
                hue: [hue.solid, "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)", "var(--color-ink-4)"][i],
              }))} />
              <div style={{ display: "grid", gap: 8 }}>
                {conc.top.slice(0, 4).map((t) => (
                  <div key={t.who} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                    <MemberName handle={t.who} size={12.5} squareSize={20} />
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
                      <Money gbp={t.volume} size={13} />
                      <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{(t.share * 100).toFixed(0)}%</span>
                    </span>
                  </div>
                ))}
              </div>
              {conc.concentrated && (
                <span style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                  More than 40% of your confirmed volume runs through one counterparty. That is a fact about your
                  exposure, not a judgement about them.
                </span>
              )}
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>Capital and permissions within reach</Label>
              <div style={{ display: "grid", gap: 9 }}>
                {[...reachable.capital.entries()].sort((a, z) => z[1].length - a[1].length).slice(0, 5).map(([band, who]) => (
                  <div key={band} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                    <span style={{ fontSize: 13 }}>{CAPITAL_BAND_LABEL[band as keyof typeof CAPITAL_BAND_LABEL]}</span>
                    <span style={{ display: "inline-flex", gap: 5, alignItems: "center" }}>
                      {who.slice(0, 4).map((h) => <IdentitySquare key={h} handle={h} size={17} />)}
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{who.length}</span>
                    </span>
                  </div>
                ))}
              </div>
              {reachable.permissions.size > 0 && (
                <div style={{ display: "grid", gap: 8 }}>
                  <Label>Regulatory permissions</Label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {[...reachable.permissions.entries()].map(([p, who]) => (
                      <Chip key={p} hue={DOMAIN_HUE.LE} count={who.length}>{p}</Chip>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>Rooms overlaid on the map</Label>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                {rooms.length} of your rooms sit inside this graph. A room may hide its conversation, its membership
                and its deal flow — it may never hide a confirmed delivery, which lands on both public records.
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {rooms.map((s) => <Chip key={s} href={`/society/${s}`} hue={SURFACE_HUE.societies}>{s}</Chip>)}
              </div>
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>Take it with you</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                The map, or any part of it, exported as data you own — consistent with the portable credential on
                your record. {formation.length} events, {myEdges.length} relationships.
              </span>
              <Btn size="sm">Export the subgraph</Btn>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
