import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf, Tile } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money } from "@/components/prim";
import { Probe } from "@/components/Probe";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { IdentitySquare } from "@/components/IdentitySquare";
import { SOCIETIES, MEMBERSHIPS, APPLICATIONS, ME, BRICKS, ACTIVE, MEMBER_BY_HANDLE } from "@/lib/seed";
import { ADMIN_TRAIL } from "@/lib/content";
import { standingOf } from "@/lib/standing";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date, totalGbp } from "@/lib/fmt";

export const dynamic = "force-dynamic";

const ROUTES: Record<string, { label: string; how: string }> = {
  invitation: { label: "By invitation", how: "Somebody inside has to bring you, or you arrive on a private code that resolves to one room." },
  application: { label: "By application", how: "You apply and an admin decides. A refusal names the clause you failed." },
  bar: { label: "By a stated bar", how: "Clear the numbers and you are in. The bar is built from columns the product already writes." },
};

export default function Societies() {
  const hue = SURFACE_HUE.societies;
  const myIds = MEMBERSHIPS.filter((m) => m.handle === ME).map((m) => m.society);
  const mine = SOCIETIES.filter((s) => myIds.includes(s.id));
  const directory = SOCIETIES.filter((s) => s.inDirectory && !myIds.includes(s.id));
  const hidden = SOCIETIES.filter((s) => !s.inDirectory && !myIds.includes(s.id));

  const counts = ACTIVE.map((m) => {
    const s = standingOf(m.handle);
    return { delivered: s.delivered, standing: s.score, n: 1 };
  });

  const trail = ADMIN_TRAIL.filter((e) => e.scope !== "platform").slice(0, 8);

  return (
    <Shell title="The Societies" sub="Closed rooms with their own door" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 12, maxWidth: 580 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>Everything private is private because a room holds it</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                A society decides who sees and takes which work. Put a job in front of a chosen audience instead of
                the whole market, and keep the terms inside the room.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={mine.length} l="rooms you are in" hue={hue.solid} />
              <Fig v={BRICKS.filter((b) => b.society && myIds.includes(b.society)).length} l="jobs scoped to your rooms" hue="var(--color-brand)" />
              <Fig v={directory.length} l="rooms you could apply to" hue={hue.solid} />
            </div>
          </div>
        </Room>

        <Shelf title="Your rooms" sub="Scoping the market to one of these shows only the jobs issued inside it">
          {mine.map((s) => {
            const roster = MEMBERSHIPS.filter((m) => m.society === s.id);
            const role = roster.find((m) => m.handle === ME)?.role ?? "member";
            const jobs = BRICKS.filter((b) => b.society === s.id);
            return (
              <Tile key={s.id} href={`/society/${s.id}`} hue={hue} title={s.name} wide
                mark={<Chip hue={role === "member" ? undefined : hue}>{role}</Chip>}
                sub={s.blurb}
                figure={
                  <div style={{ display: "flex", gap: 18, alignItems: "baseline" }}>
                    <span style={{ display: "grid", gap: 1 }}>
                      <span className="display" style={{ fontSize: 22 }}>{s.hideMembers ? "—" : roster.length}</span>
                      <span style={{ fontSize: 11, color: "var(--room-ink-2)" }}>{s.hideMembers ? "roster hidden" : "members"}</span>
                    </span>
                    <span style={{ display: "grid", gap: 1 }}>
                      <span className="display" style={{ fontSize: 22 }}>{jobs.length}</span>
                      <span style={{ fontSize: 11, color: "var(--room-ink-2)" }}>jobs</span>
                    </span>
                  </div>
                }
              />
            );
          })}
        </Shelf>

        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="Three ways in, chosen per room. Each failure names its reason.">How doors work</H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {Object.entries(ROUTES).map(([k, r]) => (
              <Panel key={k} hue={k === "bar" ? hue : undefined}>
                <div style={{ display: "grid", gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.022em" }}>{r.label}</span>
                  <span style={{ fontSize: 13.5, color: k === "bar" ? undefined : "var(--color-ink-2)", lineHeight: 1.5 }}>{r.how}</span>
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
                    {SOCIETIES.filter((s) => s.route === k).length} rooms use this
                  </span>
                </div>
              </Panel>
            ))}
          </div>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="soc-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} sub="A bar is built from columns the product already writes — jobs confirmed, capital band, entity kind, fields and standing. A freeform field is refused, because a door nobody can test is not a door.">
              Build a room
            </H>
            <Panel>
              <div style={{ display: "grid", gap: 20 }}>
                <div style={{ display: "grid", gap: 10 }}>
                  <input placeholder="Name the room" style={{ height: 46, padding: "0 18px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 15 }} />
                  <input placeholder="What is it for?" style={{ height: 46, padding: "0 18px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 14 }} />
                </div>
                <Probe counts={counts} />
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <Btn tone="brand">Create the room</Btn>
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                    It stays invitation-only until it holds ten members and one filled job.
                  </span>
                </div>
              </div>
            </Panel>
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>The wall a room may not build</Label>
                <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                  A room may hide its conversation, its membership and its deal flow — separately, each enforced at
                  the read rather than in the interface. An outsider gets a null member count, not a zero.
                </span>
                <div style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-verified-room)", display: "grid", gap: 7 }}>
                  <span style={{ display: "inline-flex", gap: 9, alignItems: "center", fontSize: 13.5, fontWeight: 700, color: "var(--color-verified)" }}>
                    <Seal size={16} /> What it can never hide
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    A confirmed delivery. It lands on both parties' public records, and no column can mark a standing
                    event private.
                  </span>
                </div>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Earned discovery</Label>
                <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                  At launch only Pantara's own rooms appear in search. A member-made room stays invitation-only until
                  it holds ten members and one filled job, may then enter the directory, and is capped at fifty.
                </span>
                <StackBar height={14} showLegend parts={[
                  { label: "in the directory", value: SOCIETIES.filter((s) => s.inDirectory).length, hue: hue.solid },
                  { label: "not yet discoverable", value: SOCIETIES.filter((s) => !s.inDirectory).length, hue: "var(--color-sunk)" },
                ]} />
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 10 }}>
                <Label>Rooms you cannot see from here</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  {hidden.length} rooms exist that are not in the directory and that you are not in. This page will
                  tell you they exist and will not tell you anything else about them.
                </span>
              </div>
            </Panel>
          </div>
        </div>

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="Every post, invitation, removal, promotion and archival records who did it and to whom. There is no delete path, inside a room or on the platform.">
            The trail
          </H>
          <div style={{ display: "grid", gap: 8 }}>
            {trail.map((e) => (
              <div key={e.id} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 14, alignItems: "center", padding: "13px 18px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                <Chip>{e.kind}</Chip>
                <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                  <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <MemberName handle={e.actor} size={12.5} squareSize={18} noLink />
                    <span style={{ color: "var(--color-ink-4)", fontSize: 12 }}>→</span>
                    <MemberName handle={e.subject} size={12.5} squareSize={18} noLink />
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-4)" }}>in {SOCIETIES.find((s) => s.id === e.scope)?.name ?? e.scope}</span>
                  </span>
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{e.detail}</span>
                </span>
                <span style={{ fontSize: 12, color: "var(--color-ink-4)" }}>{date(e.at)}</span>
              </div>
            ))}
          </div>
        </section>

        {directory.length > 0 && (
          <Shelf title="In the directory" sub="Rooms that earned their way into search">
            {directory.map((s) => (
              <Tile key={s.id} href={`/society/${s.id}`} hue={hue} title={s.name} sub={s.blurb} wide
                mark={<Chip>{ROUTES[s.route].label}</Chip>}
                figure={s.bar ? (
                  <span style={{ fontSize: 12.5, color: "var(--room-ink-2)" }}>
                    Needs {s.bar.minDelivered} confirmed · standing {s.bar.minStanding}
                  </span>
                ) : <span style={{ fontSize: 12.5, color: "var(--room-ink-2)" }}>Invitation only</span>}
              />
            ))}
          </Shelf>
        )}
      </div>
      <style>{`@media (max-width: 1000px) { .soc-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
