import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName } from "@/components/prim";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { METERING } from "@/lib/content";
import { BRICKS, ME, MEMBER_BY_HANDLE, MEMBERSHIPS, VENTURES } from "@/lib/seed";
import { NOW, DAY, DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { priceReference } from "@/lib/consensus";
import { gbp } from "@/lib/fmt";

export const dynamic = "force-dynamic";

interface Tier { id: string; name: string; price: string; limits: [string, string | number][]; hue: { solid: string; room: string; deep: string } }

const TIERS: Tier[] = [
  {
    id: "standard", name: "Standard", price: "Free, and whole",
    hue: STATE_HUE.verified,
    limits: [
      ["Jobs open at once", 12], ["Ventures running in parallel", 2], ["Rooms held", 3],
      ["Analyst units a month", 240], ["Network reach", "direct only"],
      ["Routes requested a month", 10], ["Decomposition depth", "9 jobs"],
    ],
  },
  {
    id: "operator", name: "Operator", price: "£34 a month",
    hue: SURFACE_HUE.premium,
    limits: [
      ["Jobs open at once", 60], ["Ventures running in parallel", 10], ["Rooms held", 15],
      ["Analyst units a month", 2000], ["Network reach", "one introduction out"],
      ["Routes requested a month", 200], ["Decomposition depth", "40 jobs"],
    ],
  },
  {
    id: "house", name: "House", price: "£180 a month",
    hue: SURFACE_HUE.analyst,
    limits: [
      ["Jobs open at once", "no cap"], ["Ventures running in parallel", "no cap"], ["Rooms held", 50],
      ["Analyst units a month", 12000], ["Network reach", "two introductions out"],
      ["Routes requested a month", "no cap"], ["Decomposition depth", "no cap"],
    ],
  },
];

const FREE_FOREVER = [
  "Post a job", "Take a job", "Fill a job", "Confirm somebody else's work",
  "Be paid", "Hold standing", "Join a room", "Be found",
];

export default function Premium() {
  const hue = SURFACE_HUE.premium;
  const me = MEMBER_BY_HANDLE[ME];
  const tier = TIERS[0];
  const openJobs = BRICKS.filter((b) => b.issuer === ME && b.state === "open").length;
  const myVentures = [...new Set(BRICKS.filter((b) => b.holder === ME || b.issuer === ME).map((b) => b.venture).filter(Boolean))].length;
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === ME).length;
  const units = METERING.filter((m) => m.handle === ME && m.at > NOW - 30 * DAY).reduce((t, m) => t + m.cost, 0);

  const usage = [
    { label: "Jobs open", used: openJobs, cap: 12, hue: SURFACE_HUE.market.solid },
    { label: "Ventures", used: myVentures, cap: 2, hue: SURFACE_HUE.work.solid },
    { label: "Rooms", used: myRooms, cap: 3, hue: SURFACE_HUE.societies.solid },
    { label: "Analyst units", used: units, cap: 240, hue: SURFACE_HUE.analyst.solid },
  ];
  const atLimit = usage.filter((u) => u.used >= u.cap);

  const rates = priceReference().filter((p) => !p.thin).slice(0, 6);

  return (
    <Shell title="Premium" sub="Money buys capacity, never position" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 20, maxWidth: 720 }}>
            <h1 className="display" style={{ fontSize: "clamp(30px, 5vw, 60px)" }}>
              You cannot buy a better place in anything anybody sees
            </h1>
            <p style={{ fontSize: 16, opacity: 0.85, lineHeight: 1.5 }}>
              Three plans. The free one is whole: posting, taking, filling, confirming, being paid, holding standing,
              joining rooms and being found never sit behind the paywall. Money buys capacity and the platform's own
              work — never a higher position in a match, a search result or a leaderboard.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {FREE_FOREVER.map((f) => (
                <span key={f} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "7px 13px", borderRadius: 99, background: "rgba(255,255,255,.62)", fontSize: 12.5, fontWeight: 600 }}>
                  <Seal size={14} />{f}
                </span>
              ))}
            </div>
          </div>
        </Room>

        {atLimit.length > 0 && (
          <Panel hue={STATE_HUE.delivered}>
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone="var(--color-delivered)">You have reached a limit</Label>
              <span style={{ fontSize: 15, lineHeight: 1.5 }}>
                {atLimit.map((u) => `${u.label} is at ${u.used} of ${u.cap}`).join(", ")}. Operator raises it to{" "}
                {atLimit.map((u) => TIERS[1].limits.find((l) => String(l[0]).toLowerCase().includes(u.label.split(" ")[0].toLowerCase()))?.[1]).join(", ")}.
              </span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                This is named at the point of the limit, and never as an interruption somewhere else.
              </span>
            </div>
          </Panel>
        )}

        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="Each plan is a set of numbers, not a list of feature names. A limit is tested against your open rows at the moment you act.">
            What each plan allows
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {TIERS.map((t) => {
              const current = t.id === "standard";
              return (
                <div key={t.id} style={{
                  padding: 24, borderRadius: "var(--r-card)",
                  background: current ? t.hue.room : "var(--color-surface)",
                  display: "grid", gap: 18, alignContent: "start",
                  outline: current ? `2px solid ${t.hue.solid}` : "none", outlineOffset: -2,
                }}>
                  <div style={{ display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>{t.name}</span>
                      {current && <Chip hue={t.hue}>Your plan</Chip>}
                    </div>
                    <span style={{ fontSize: 14, color: current ? t.hue.deep : "var(--color-ink-3)" }}>{t.price}</span>
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    {t.limits.map(([k, v]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{k}</span>
                        <span className="fig" style={{ fontSize: 14, fontWeight: 700 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <Btn full tone={current ? "ghost" : "brand"} disabled={current}>
                    {current ? "You are here" : `Move to ${t.name}`}
                  </Btn>
                </div>
              );
            })}
          </div>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="pr-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} sub="One place answers whether you hold a given thing, and every surface reads it.">Where you stand against your caps</H>
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                {usage.map((u) => (
                  <div key={u.label} style={{ display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{u.label}</span>
                      <span style={{ display: "inline-flex", gap: 6, alignItems: "baseline" }}>
                        <SpringNum value={u.used} size={18} weight={700} tone={u.used >= u.cap ? "var(--color-delivered)" : undefined} />
                        <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-3)" }}>/ {u.cap}</span>
                      </span>
                    </div>
                    <StackBar height={10} total={u.cap} parts={[
                      { label: "used", value: Math.min(u.used, u.cap), hue: u.used >= u.cap ? "var(--color-delivered)" : u.hue },
                      { label: "left", value: Math.max(0, u.cap - u.used), hue: "var(--color-sunk)" },
                    ]} />
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What a rate looks like from settled rows</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Setting a rate shows you a distribution, not a single comparable — and it is suppressed where the
                  sample is too small to describe.
                </span>
                <div style={{ display: "grid", gap: 9 }}>
                  {rates.map((r) => (
                    <div key={r.domain} style={{ display: "grid", gap: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                        <span>{DOMAIN_BY_ID[r.domain].name}</span>
                        <span className="fig" style={{ fontWeight: 650 }}>{gbp(r.median)}</span>
                      </div>
                      <div style={{ position: "relative", height: 7 }}>
                        <span style={{ position: "absolute", inset: "2px 0", borderRadius: 99, background: "var(--color-sunk)" }} />
                        <span style={{
                          position: "absolute", top: 0, bottom: 0, borderRadius: 99, background: DOMAIN_HUE[r.domain].solid, opacity: 0.34,
                          left: `${((r.p25 - r.low) / Math.max(1, r.high - r.low)) * 100}%`,
                          width: `${((r.p75 - r.p25) / Math.max(1, r.high - r.low)) * 100}%`,
                        }} />
                        <span style={{
                          position: "absolute", top: -2, bottom: -2, width: 3, borderRadius: 99, background: DOMAIN_HUE[r.domain].solid,
                          left: `${((r.median - r.low) / Math.max(1, r.high - r.low)) * 100}%`,
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel hue={STATE_HUE.verified}>
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-verified)">If you stop paying</Label>
                <span style={{ fontSize: 14, lineHeight: 1.55 }}>
                  You keep your record, your standing, your history and your rooms, and lose only capacity. A lapse
                  changes your entitlement state and alters no row in the record.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Where tier is allowed to matter, and where it is not</Label>
                <div style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "grid", gap: 4, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                    <span style={{ fontSize: 13.5, fontWeight: 650 }}>It may enter a queue</span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                      A paying member can be answered, verified or supported sooner.
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 4, padding: 14, borderRadius: "var(--r-sm)", background: STATE_HUE.disputed.room }}>
                    <span style={{ fontSize: 13.5, fontWeight: 650, color: STATE_HUE.disputed.deep }}>It never enters a score</span>
                    <span style={{ fontSize: 12.5, color: STATE_HUE.disputed.deep, opacity: 0.85, lineHeight: 1.45 }}>
                      Tier changes no position in a match, a search result or a leaderboard, and no category opens
                      because you paid — credential checks read the credential record, never the entitlement record.
                    </span>
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Paying for a team</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                One payment covers several named members under a company. The record stays attached to those members
                and never to the entity, so somebody who leaves takes their wall with them.
              </span>
            </div>
          </Panel>
          <Panel tone="dark">
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone="var(--color-oink-2)">The Engine, above the tiers</Label>
              <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                It reads a company from inside the platform against search and generative discovery, creates jobs out
                of that analysis, sends them to the market and adapts what comes back. Reading a company is free; the
                work that results is paid, and the modules are scoped by company size rather than by job count.
              </span>
              <Btn size="sm" tone="brand">Have it read your company</Btn>
            </div>
          </Panel>
        </div>
      </div>
      <style>{`@media (max-width: 1000px) { .pr-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}
