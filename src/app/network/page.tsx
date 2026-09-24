import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, DomainMark, StateMark } from "@/components/prim";
import { NetworkMap, type Detail } from "@/components/NetworkMap";
import { SpringNum, Columns, StackBar, Deplete } from "@/components/draw";
import { Avatar } from "@/components/Picture";
import { BrickCard } from "@/components/brick";
import { graphFor, type GraphMode, edges, neighbours, other, reach, capabilityInventory, concentration, reachableCapitalAndPermissions, blockedVentures, stalledBlocks, unblock, verticals, myRooms, sharesRoom, formationSeries, route } from "@/lib/network";
import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE, ACTIVE, VENTURES, SOCIETIES } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { ExportSubgraph } from "@/components/ExportSubgraph";
import { Verticals } from "@/components/Verticals";
import { Waiting } from "@/components/Waiting";
import { standingOf } from "@/lib/standing";
import { DOMAINS, DOMAIN_BY_ID, JURISDICTION_NAME } from "@/lib/taxonomy";
import { DOMAIN_HUE, SURFACE_HUE, STATE_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { date, compact, totalGbp } from "@/lib/fmt";
import { hash } from "@/lib/rng";
import type { DomainId } from "@/lib/types";

export const metadata = pageMeta("network");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
const MODE_IDS: GraphMode[] = ["reach", "rooms", "fields", "growth"];

export default async function Network({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const modeRaw = one(sp, "m") as GraphMode | undefined;
  const mode: GraphMode = modeRaw && MODE_IDS.includes(modeRaw) ? modeRaw : "reach";
  const depth = Math.min(3, Math.max(1, Number(one(sp, "d") ?? 2) || 2));
  const hue = SURFACE_HUE.network;
  const E = edges();
  /* ⛔ ROUND 26 · K2 · WHOSE NETWORK THIS IS. *Twenty-six reads of the
     protagonist on one page — the graph is centred on her, "You" is her node,
     every reach figure, capability inventory, concentration warning, blocked
     venture and stalled block is hers, and the export subgraph hands the reader
     her relationships as a file.* **Every function here already took a handle;
     not one of them was being given the reader's.** */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  const you = await youAre();
  const myEdges = neighbours(you);
  const r = reach(you);
  const cap = capabilityInventory(you);
  const conc = concentration(you);
  const reachable = reachableCapitalAndPermissions(you);
  const blocked = blockedVentures(you);
  const stalls = stalledBlocks(you);
  const verts = verticals(you);
  const rooms = myRooms(you);
  const formation = formationSeries(you);

  /* The graph, arranged. graphFor() computes positions for the mode and depth
     asked for; every mode puts the same confirmed lines somewhere different, so
     switching mode is a real move rather than a re-colour. */
  const g = graphFor(you, mode, depth);

  const firstOf = (h: string) => {
    const e = myEdges.find((x) => other(x, you) === h);
    if (!e) return "—";
    return date(Math.min(...e.bricks.map((b) => b.at)));
  };

  const details: Record<string, Detail> = Object.fromEntries(g.nodes.map((n) => {
    const st = standingOf(n.h);
    const e = myEdges.find((x) => other(x, you) === n.h);
    const rt = n.h === you || e ? null : route(you, n.h);
    return [n.h, {
      h: n.h, name: n.h === you ? "You" : n.name, handle: n.h,
      standing: st && st.delivered > 0 ? String(st.score) : "no record",
      confirmed: BRICKS.filter((b) => b.holder === n.h && ["verified", "settled"].includes(b.state)).length,
      together: n.h === you ? myEdges.length : e ? e.bricks.length : 0,
      gbpTogether: e ? e.volume : 0,
      firstAt: n.h === you ? (formation[0] ? date(formation[0].at) : "—") : firstOf(n.h),
      fields: [...new Set((e ? e.domains : n.domains as DomainId[]))].slice(0, 4).map((x) => DOMAIN_BY_ID[x as DomainId]?.name ?? String(x)),
      rooms: (n.h === you ? rooms : (sharesRoom(you, n.h) ? [sharesRoom(you, n.h)!] : [])).map((id) => SOCIETIES.find((x) => x.id === id)?.name ?? id),
      route: rt ? rt.slice(0, 3).map((step) => ({ via: step.to, name: MEMBER_BY_HANDLE[step.to]?.name ?? step.to })) : null,
      ring: n.ring,
    }];
  }));

  const hueOf: Record<string, string> = Object.fromEntries(DOMAINS.map((d) => [d.id, DOMAIN_HUE[d.id].solid]));

  const missingNames = cap.missing.map((d) => DOMAIN_BY_ID[d]);

  return (
    <Shell title="The Network" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          eyebrow="The Network"
          icon="network"
          hue={hue}
          job="Who has worked with whom"
          fact="A line exists only where both parties ticked the job."
          /* ⛔ §J1 · THE NETWORK'S ONE ACT, AND IT IS NOT AN INTRODUCTION.
             Twelve `Ask for an introduction` buttons already sit on the Pairs
             shelf and they are correct as they are — refero's rule ②: on a
             list, the row's act is quiet and the SCREEN still needs one of its
             own. What a person comes to this map to do is find somebody who
             can move a job that is stuck, so that is the door. */
          actions={<Btn href="#blocked" tone="brand">Find who can unblock you</Btn>}
          state={[
            { figure: String(myEdges.length), label: "people you have worked with" },
            /* ⛔ ROUND 14 · S3 · this figure and this label were printed again,
               word for word, in the "Who you can reach" tile eight lines below.
               The door's state row is about the PLATFORM; the tiles are about
               YOU. The blocked count is a platform fact and was nowhere. */
            { figure: String(ACTIVE.filter((m) => !E.some((e) => e.a === m.handle || e.b === m.handle)).length), label: "people with no line yet" },
            /* three true numbers with one noun between them: 803 on the
               platform, 743 inside this reach, 180 drawn. Each says what it
               counts. */
            { figure: String(E.length), label: "confirmed lines on the whole platform" },
          ]}
          ways={[
            { href: "#map", name: "The map", icon: "network", figure: String(g.totalLinks), label: "lines inside your reach" },
            { href: "#reach", name: "Who you can reach", icon: "spark", figure: String(r.second.size), label: "one introduction away" },
            /* ⛔ ROUND NINE · `#rooms` scrolled to "Pairs neither of you searched
               for", a shelf about introductions that mentions no room. The rooms
               panel lives inside `#reach` and had no anchor of its own; it has
               one now. */
            { href: "#your-rooms", name: "Through your rooms", icon: "societies", figure: String(rooms.length), label: "rooms you are in" },
            { href: "#blocked", name: "What is blocked", icon: "flame", figure: String(blocked.length), label: "ventures short of a skill", accent: "var(--color-disputed)" },
          ]}
        />

        <div id="map" style={{ scrollMarginTop: 76 }}>
          <NetworkMap nodes={g.nodes} links={g.links} me={you} mode={mode} depth={depth}
            details={details} hueOf={hueOf}
            counts={{ people: g.nodes.length, lines: g.totalLinks, reach: r.second.size }}
            reachAt={g.reachAt}
            undrawn={g.undrawn} />
        </div>

        {/* Blocked ventures, and the route out */}
        {/* §AG9 · THE SAME QUESTION, ASKED OF THE RIGHT OBJECT.
            "What is stuck in work you are part of" was asked of ventures, and a
            venture is the wrong unit for it: a venture outlives everything and
            never closes, so stuck inside one means very little. A block is
            bounded, it has an order, and a job stuck inside it has a countable
            queue behind it — which is the fact that makes it urgent. */}
        {stalls.length > 0 && (
          <section style={{ display: "grid", gap: 16 }}>
            <H level={2} sub="A job with people queued behind it is a different problem from a late job. This is the queue.">
              Projects held up
            </H>
            <div style={{ display: "grid", gap: 12 }}>
              {stalls.slice(0, 3).map(({ roll, holdingUp }) => (
                <Panel key={roll.block.id}>
                  <div style={{ display: "grid", gap: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "baseline" }}>
                      <Link href={`/block/${roll.block.id}`} className="hoverable">
                        <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em" }}>{roll.block.name}</span>
                      </Link>
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                        <SpringNum value={roll.done} size={13} weight={650} /> of {roll.total} closed ·{" "}
                        <SpringNum value={roll.waiting.length} size={13} weight={650} /> waiting
                      </span>
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {holdingUp.slice(0, 3).map((x) => (
                        <div key={x.brick.code} style={{
                          display: "grid", gridTemplateColumns: "28px minmax(0,1fr) auto", gap: 12, alignItems: "center",
                          padding: "12px 14px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
                        }}>
                          <DomainMark id={x.brick.domain} size={26} />
                          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                            <Link href={`/brick/${x.brick.code}`} className="hoverable">
                              <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{x.brick.title}</span>
                            </Link>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                              {x.why}{x.who && x.who !== you ? "" : x.who === you ? " You are holding it." : ""}
                            </span>
                          </span>
                          <span style={{
                            fontSize: 11.5, fontWeight: 650, padding: "3px 10px", borderRadius: "var(--r-pill)", whiteSpace: "nowrap",
                            background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)",
                          }}>
                            <span className="fig">{x.behind}</span> behind it
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          </section>
        )}

        {blocked.length > 0 && (
          <section id="blocked" style={{ display: "grid", gap: 16, scrollMarginTop: 76 }}>
            <H level={2} >What is stuck</H>
            <div style={{ display: "grid", gap: 14 }}>
              {blocked.slice(0, 3).map((bv) => (
                <Panel key={bv.venture.id}>
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                      <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                        <Link href={`/venture/${bv.venture.id}`}>
                          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.024em" }}>{bv.venture.name}</span>
                        </Link>
                        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{bv.venture.blurb}</span>
                      </div>
                      <div style={{ display: "grid", gap: 6, minWidth: 200 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span style={{ color: "var(--color-ink-3)" }}>confirmed</span>
                          <span className="fig" style={{ fontWeight: 650 }}>{bv.done}/{bv.total}</span>
                        </div>
                        <Deplete elapsed={bv.total - bv.done} total={bv.total} hue="var(--color-verified)" height={8} />
                      </div>
                    </div>
                    <div style={{ display: "grid", gap: 10 }}>
                      {bv.blocking.slice(0, 3).map(({ brick, waitingOn }) => {
                        const un = unblock(you, brick.domain);
                        return (
                          <div key={brick.code} style={{ display: "grid", gap: 10, padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                            <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                              <span style={{ display: "inline-flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                                <DomainMark id={brick.domain} size={28} />
                                <Link href={`/brick/${brick.code}`}>
                                  <span style={{ fontSize: 13, fontWeight: 650 }}>{brick.title}</span>
                                </Link>
                              </span>
                              <StateMark state={brick.state} size="sm" />
                            </div>
                            <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{waitingOn}</span>
                            {/* ⛔ §M8 · DEMAND PUBLICATION. The gap is already
                                shown to its owner, right here — what was
                                missing was any way to say so where somebody who
                                could fill it would read it. Only on an OPEN
                                job: an expired one needs re-posting and a held
                                one is not a gap. `lib/demand.ts` holds why the
                                waiter publishes rather than the issuer. */}
                            {brick.state === "open" && !brick.holder && (
                              <Waiting brick={brick} me={you} />
                            )}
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
                                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "7px 13px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 13 }}>
                                        <Avatar handle={c.handle} size={18} />
                                        {MEMBER_BY_HANDLE[c.handle]?.name}
                                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{c.verified} confirmed</span>
                                        {/* ⛔ ROUND NINE · this was `STATE_HUE.verified`.
                                            Confirm green means one thing on this
                                            platform — both parties ticked — and here
                                            it was being used to mean "one hop away".
                                            Distance is not a success state. */}
                                        <Chip>direct</Chip>
                                      </span>
                                    </Link>
                                  ))}
                                  {/* ⛔ ROUND NINE · FIVE DEAD PILLS PER BLOCKING BRICK.
                                      These were plain `<span>`s with the direct
                                      candidates' exact padding, radius, avatar and
                                      type — sixteen identical-looking people on the
                                      rendered page, eleven of which went somewhere
                                      and five of which did nothing at all. Being one
                                      introduction out is a reason to say WHO
                                      introduces you, not a reason to be unclickable. */}
                                  {un.oneIntroduction.slice(0, 2).map((c) => (
                                    <Link key={c.handle} href={`/record/${c.handle}`}>
                                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "7px 13px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 13 }}>
                                        <Avatar handle={c.handle} size={18} />
                                        {MEMBER_BY_HANDLE[c.handle]?.name}
                                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>{c.verified} confirmed</span>
                                        <Chip>via {MEMBER_BY_HANDLE[c.via[0]]?.name.split(" ")[0]}</Chip>
                                      </span>
                                    </Link>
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

        {/* ⛔ §M8 · REFUSAL AND TUNING. The shelf is its own client component
            now, because a refusal has to change what is in front of you on the
            press and not on the next round-trip. `lib/tuning.ts` holds why. */}
        <Verticals items={verts} />

        <div id="reach" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 16, scrollMarginTop: 76 }}>
          <Panel>
            <div style={{ display: "grid", gap: 14 }}>
              <Label>What your network can collectively do</Label>
              <Columns height={92} items={cap.covered.slice(0, 9).map((c) => ({
                label: c.domain, value: c.verified, hue: DOMAIN_HUE[c.domain].solid,
              }))} />
              <div style={{ display: "grid", gap: 7 }}>
                {cap.covered.slice(0, 4).map((c) => (
                  <span key={c.domain} style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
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
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                Counts only people whose terms allow an introduction.
              </span>
              <div style={{ display: "grid", gap: 8 }}>
                <Label>Who would have to make it</Label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[...r.second.entries()].slice(0, 5).map(([who, via]) => (
                    <span key={who} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 12px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 11.5 }}>
                      <Avatar handle={who} size={17} />
                      {MEMBER_BY_HANDLE[who]?.name.split(" ")[0]}
                      <span style={{ color: "var(--color-ink-3)" }}>via</span>
                      <Avatar handle={via[0]} size={17} />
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
                    <MemberName handle={t.who} size={13} squareSize={20} />
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
                      <Money gbp={t.volume} size={13} />
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{(t.share * 100).toFixed(0)}%</span>
                    </span>
                  </div>
                ))}
              </div>
              {conc.concentrated && (
                <span style={{ fontSize: 13, lineHeight: 1.45 }}>
                  More than 40% of your confirmed volume runs through one counterparty.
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
                      {who.slice(0, 4).map((h) => <Avatar key={h} handle={h} size={17} />)}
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

          <div id="your-rooms" style={{ scrollMarginTop: 76 }}>
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>Rooms overlaid on the map</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                {rooms.length} of your rooms sit inside this graph. A room may hide its conversation, its membership
                and its deal flow — it may never hide a confirmed delivery, which lands on both public records.
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {rooms.map((s) => <Chip key={s} href={`/society/${s}`} hue={SURFACE_HUE.societies}>{s}</Chip>)}
              </div>
            </div>
          </Panel>
          </div>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>Take it with you</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                The map, or any part of it, exported as data you own — consistent with the portable credential on
                your record. {formation.length} events, {myEdges.length} relationships.
              </span>
              {/* ⛔ ROUND 15 · §M8 · IT WRITES THE FILE NOW. The manifest's own
                  admission was "the export control is present and states what
                  it would produce. No file is generated" — a control that
                  describes a file it will not write. `ExportSubgraph` builds it
                  in the browser from the rows this page already holds, because
                  there is no server and an export that round-tripped would be a
                  lie about where the data lives. */}
              <ExportSubgraph who={you} rows={myEdges.flatMap((e) => {
                const them = other(e, you);
                return e.bricks.map((br) => ({
                  with: them,
                  name: MEMBER_BY_HANDLE[them]?.name ?? them,
                  brick: br.code,
                  field: DOMAIN_BY_ID[br.domain].name,
                  at: date(br.at),
                  gbp: br.gbp,
                  role: (BRICK_BY_CODE[br.code]?.holder === you ? "you delivered" : "they delivered") as "you delivered" | "they delivered",
                }));
              })} />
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
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
