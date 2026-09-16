import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Tiers } from "@/components/Tiers";
import { Frames } from "@/components/Frames";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName } from "@/components/prim";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { METERING } from "@/lib/content";
import { BRICKS, ME, MEMBER_BY_HANDLE, MEMBERSHIPS, VENTURES } from "@/lib/seed";
import { NOW, DAY, DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { priceReference } from "@/lib/consensus";
import { gbp } from "@/lib/fmt";

import { STAGES } from "@/lib/progression";
import { creditsOf } from "@/lib/credits";
import { PRICE_OF } from "@/lib/pricing";
import { SURFACE_BY_SLUG } from "@/lib/surfaces";
import { CAPS, type Tier as PaidTier } from "@/lib/escalation";
import { blockAllowance, myBlocks } from "@/lib/blocks";

export const dynamic = "force-dynamic";

interface Tier { id: string; name: string; price: string; limits: [string, string | number][]; hue: { solid: string; room: string; deep: string } }

const TIERS: Tier[] = [
  {
    id: "standard", name: "Standard", price: PRICE_OF.standard.label,
    hue: STATE_HUE.verified,
    limits: [
      ["Blocks running at once", 1], ["Jobs open at once", 12], ["Ventures running in parallel", 2], ["Rooms held", 3],
      ["Credits a month, for the Analyst and the Clerk together", 360], ["Network reach", "direct only"],
      ["Routes requested a month", 10], ["Decomposition depth", "9 jobs"],
    ],
  },
  {
    id: "operator", name: "Operator", price: PRICE_OF.operator.label,
    hue: SURFACE_HUE.premium,
    limits: [
      ["Blocks running at once", 6], ["Jobs open at once", 60], ["Ventures running in parallel", 10], ["Rooms held", 15],
      ["Credits a month, for the Analyst and the Clerk together", 2000], ["Network reach", "one introduction out"],
      ["Routes requested a month", 200], ["Decomposition depth", "40 jobs"],
    ],
  },
  {
    id: "house", name: "House", price: PRICE_OF.house.label,
    hue: SURFACE_HUE.analyst,
    limits: [
      ["Blocks running at once", "no cap"], ["Jobs open at once", "no cap"], ["Ventures running in parallel", "no cap"], ["Rooms held", 50],
      ["Credits a month, for the Analyst and the Clerk together", 12000], ["Network reach", "two introductions out"],
      ["Routes requested a month", "no cap"], ["Decomposition depth", "no cap"],
    ],
  },
];

const TIER_ICON: Record<string, IconName> = { standard: "onboarding", operator: "spark", house: "premium" };
/* Each tier's second colour. The higher the tier, the further the gradient
   travels — Suno's rule that the brightest object is the one that matters. */
const TIER_GLOW: Record<string, string> = {
  standard: "var(--color-open)",
  operator: "var(--color-brand)",
  house: "var(--color-d-fe)",
};

const FREE_FOREVER = [
  "Post a job", "Take a job", "Fill a job", "Tick a delivery you received",
  "Be paid", "Hold standing", "Join a room", "Be found",
];

export default function Premium() {
  const hue = SURFACE_HUE.premium;
  const me = MEMBER_BY_HANDLE[ME];
  const tier = TIERS[0];
  const openJobs = BRICKS.filter((b) => b.issuer === ME && b.state === "open").length;
  const myVentures = [...new Set(BRICKS.filter((b) => b.holder === ME || b.issuer === ME).map((b) => b.venture).filter(Boolean))].length;
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === ME).length;
  /* §X2 · one pool. The tier cards were still selling "Analyst units" and a
     different number from the one the rail shows. */
  const cr = creditsOf();
  const units = cr.spent;

  /* §AD4/§AG6 · the block limit is read from the one cap table, not restated. */
  const allow = blockAllowance(ME, (me?.tier ?? "standard") as PaidTier);
  const mineBlocks = myBlocks(ME).owned.filter((r) => !r.block.closedAt);
  const usage = [
    { label: "Blocks running", used: allow.used, cap: CAPS.standard.blocks, hue: SURFACE_HUE.analyst.solid },
    { label: "Jobs open", used: openJobs, cap: CAPS.standard.open, hue: SURFACE_HUE.market.solid },
    { label: "Ventures", used: myVentures, cap: CAPS.standard.ventures, hue: SURFACE_HUE.work.solid },
    { label: "Rooms", used: myRooms, cap: CAPS.standard.rooms, hue: SURFACE_HUE.societies.solid },
    { label: "Credits", used: cr.spent, cap: cr.allowance, hue: SURFACE_HUE.analyst.solid },
  ];
  const atLimit = usage.filter((u) => u.used >= u.cap);

  const rates = priceReference().filter((p) => !p.thin).slice(0, 6);

  return (
    <Shell title="Premium" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="doctrine"
          eyebrow="Premium"
          icon="premium"
          hue={hue}
          job="Pay extra to make extra. Logical, no?"
          fact="Money buys capacity. It cannot buy a better place in anything anybody sees."
          state={[
            { figure: String(TIERS.length), label: "plans" },
            { figure: String(atLimit.length), label: atLimit.length === 1 ? "cap you are against" : "caps you are against" },
            { figure: String(FREE_FOREVER.length), label: "things money can never buy" },
          ]}
          actions={<Btn href="#plans" tone="brand">Compare the plans</Btn>}
          ways={TIERS.map((t) => {
            const [head, ...rest] = t.price.split(/,\s*|\s(?=a month)/);
            return {
              href: `#plan-${t.id}`, name: t.name, icon: TIER_ICON[t.id] ?? "premium",
              figure: head, label: rest.join(" "),
              accent: t.hue.solid, active: t.id === tier.id,
            };
          })}
        />

        {atLimit.length > 0 && (
          <Panel hue={STATE_HUE.delivered}>
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone="var(--color-delivered)">You have reached a limit</Label>
              <span style={{ fontSize: 15, lineHeight: 1.5 }}>
                {atLimit.map((u) => `${u.label} is at ${u.used} of ${u.cap}`).join(", ")}. Operator raises it to{" "}
                {atLimit.map((u) => TIERS[1].limits.find((l) => String(l[0]).toLowerCase().includes(u.label.split(" ")[0].toLowerCase()))?.[1]).join(", ")}.
              </span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                Named at the point of the limit.
              </span>
            </div>
          </Panel>
        )}

        {/* H2 · the reason to pay, stated as protection rather than capacity. */}
        <section style={{
          background: "var(--color-brand-deep)", color: "var(--color-oink)",
          borderRadius: "var(--r-room)", padding: "clamp(26px, 4vw, 48px)",
          display: "grid", gap: 20,
        }}>
          <div style={{ display: "grid", gap: 10, maxWidth: 640 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>
              What Operator actually covers
            </span>
            <h2 className="display" style={{ fontSize: "clamp(26px, 3.6vw, 46px)" }}>
              Protection you buy before you need it
            </h2>
            <p style={{ fontSize: 15.5, color: "var(--color-oink-2)", lineHeight: 1.5 }}>
              A job closes when both parties tick it. When they disagree, Pantara will read the contract and decide
              — but only for members on Operator or above, and only where a Clerk contract was signed on that job.
              Both conditions, not either.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            {[
              { t: "Standard, no contract", d: "You report it. A person reads the report and can restrict or remove on a pattern. No money moves.", ok: false },
              { t: "Standard, contract signed", d: "Still a report. The document exists but the cover does not.", ok: false },
              { t: "Operator, no contract", d: "Still a report. There is no agreed test to decide against.", ok: false },
              { t: "Operator, contract signed", d: "Escalation. Nothing releases either way while it runs, a person decides against the signed criteria, and there is one appeal to a different reviewer.", ok: true },
            ].map((x, i) => (
              <div key={x.t} className="arrive" style={{
                padding: 18, borderRadius: "var(--r-card)", display: "grid", gap: 8, alignContent: "start",
                background: x.ok ? "var(--color-verified)" : "rgba(255,255,255,.07)",
                color: x.ok ? "#fff" : "var(--color-oink)",
                ["--delay" as string]: `${i * 60}ms`,
              }}>
                <span style={{ fontSize: 13.5, fontWeight: 700 }}>{x.t}</span>
                <span style={{ fontSize: 12.5, lineHeight: 1.5, color: x.ok ? "rgba(255,255,255,.88)" : "var(--color-oink-2)" }}>{x.d}</span>
              </div>
            ))}
          </div>
        </section>

        {/* M1 · the frames, and what each tier opens. */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="A frame is cosmetic and says nothing about the record, which is exactly why it is safe to sell.">
            Frames you can equip
          </H>
          <Frames handle={ME} tier={(me?.tier ?? "standard") as "standard" | "operator" | "house"} />
        </section>

        <section id="plans" style={{ display: "grid", gap: 18, scrollMarginTop: 76 }}>
          <H level={2} >What each plan allows</H>
          <Tiers tiers={TIERS.map((t, i) => ({
            id: t.id, name: t.name,
            price: t.price.startsWith("£") ? t.price.split(" ")[0] : "Free",
            per: t.price.startsWith("£") ? "a month" : "and whole",
            icon: TIER_ICON[t.id], accent: t.hue.solid, glow: TIER_GLOW[t.id],
            limits: t.limits.map(([k, v]) => [k, String(v)] as [string, string]),
            /* §AC2 · the places that open at this tier, read from the same
               progression the switcher draws, so the two can never disagree */
            opens: (STAGES.find((st) => st.paid === t.id) ?? (t.id === "standard" ? STAGES[3] : undefined))
              ?.places.map((pl) => `${SURFACE_BY_SLUG[pl.slug]?.name ?? pl.slug} — ${pl.note}`) ?? [],
            /* a move DOWN takes things away, and the confirmation says so
               before it says anything else */
            losing: TIERS.findIndex((x) => x.id === t.id) < TIERS.findIndex((x) => x.id === tier.id)
              ? (STAGES.filter((st) => st.paid && TIERS.findIndex((x) => x.id === st.paid) > TIERS.findIndex((x) => x.id === t.id))
                  .flatMap((st) => st.places.map((pl) => SURFACE_BY_SLUG[pl.slug]?.name ?? pl.slug)))
              : undefined,
            current: t.id === tier.id,
            heft: i / (TIERS.length - 1),
          }))} />
        </section>

        {/* §AD4/§AG6 · THE LIMIT A PLAN ACTUALLY SELLS.
            Every other cap on this page is about volume. This one is about
            commitment: a block holds several people's work in an order, so how
            many you may run at once is the difference between the plans that
            a person can feel. It is stated with the three numbers side by side
            and with the block currently using the free slot named. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="A brick is one job and always free to post. A block is a project — it holds other people's work in an order, and that order is a claim on their time.">
            How many projects you may run
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: 2, borderRadius: "var(--r-card)", overflow: "hidden" }}>
                {TIERS.map((t) => {
                  const cap = CAPS[t.id as PaidTier].blocks;
                  const here = t.id === tier.id;
                  return (
                    <div key={t.id} style={{
                      background: here ? t.hue.room : "var(--color-sunk)", padding: "18px 20px",
                      display: "grid", gap: 5,
                    }}>
                      <Label tone={here ? t.hue.deep : undefined}>{t.name}</Label>
                      <span className="fig" style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em", color: here ? t.hue.deep : "var(--color-ink)" }}>
                        {cap === Infinity ? "No cap" : cap}
                      </span>
                      <span style={{ fontSize: 12, color: here ? t.hue.deep : "var(--color-ink-3)", opacity: here ? 0.8 : 1 }}>
                        {cap === Infinity ? "run as many as you like" : cap === 1 ? "one project at a time" : `${cap} projects at a time`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                <span style={{ fontSize: 14.5, lineHeight: 1.5 }}>
                  You are running <span className="fig" style={{ fontWeight: 700 }}>{allow.used}</span>
                  {allow.limit === Infinity ? " with no cap." : <> of <span className="fig" style={{ fontWeight: 700 }}>{allow.limit}</span>.</>}
                  {" "}
                  {allow.atLimit
                    ? "Closing one frees the slot; so does moving up a plan."
                    : allow.limit === Infinity ? "" : `You can open ${allow.left} more.`}
                </span>
                {mineBlocks.length > 0 && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {mineBlocks.map((r) => (
                      <Chip key={r.block.id} href={`/block/${r.block.id}`} hue={DOMAIN_HUE[r.block.domain]}>
                        {r.block.name}
                        <span className="fig" style={{ fontSize: 11, opacity: 0.7 }}>{r.done}/{r.total}</span>
                      </Chip>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="pr-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} >Where you stand against your caps</H>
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
                  A distribution. Suppressed under nine settlements.
                </span>
                <div style={{ display: "grid", gap: 9 }}>
                  {rates.map((r) => (
                    <div key={r.domain} style={{ display: "grid", gap: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                        <span>{DOMAIN_BY_ID[r.domain].name}</span>
                        <span className="fig" style={{ fontWeight: 650 }}>{gbp(r.median)}</span>
                      </div>
                      <div style={{ position: "relative", height: 7 }}>
                        <span style={{ position: "absolute", inset: "2px 0", borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }} />
                        <span style={{
                          position: "absolute", top: 0, bottom: 0, borderRadius: "var(--r-pill)", background: DOMAIN_HUE[r.domain].solid, opacity: 0.34,
                          left: `${((r.p25 - r.low) / Math.max(1, r.high - r.low)) * 100}%`,
                          width: `${((r.p75 - r.p25) / Math.max(1, r.high - r.low)) * 100}%`,
                        }} />
                        <span style={{
                          position: "absolute", top: -2, bottom: -2, width: 3, borderRadius: "var(--r-pill)", background: DOMAIN_HUE[r.domain].solid,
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
                  You keep your record, standing, history and rooms. Only capacity changes.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                {/* §AA4 · the door printed "8 things money can never buy" and the
                    eight were rendered nowhere in the tree. A figure with nothing
                    behind it, on the page whose thesis is that the figures come
                    from the record. */}
                <div style={{ display: "grid", gap: 10, paddingBottom: 18, marginBottom: 4, borderBottom: "1px solid var(--color-line-2)" }}>
                  <Label>The {FREE_FOREVER.length} things money can never buy</Label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
                    {FREE_FOREVER.map((f) => (
                      <span key={f} style={{
                        display: "inline-flex", alignItems: "center", gap: 8, minHeight: 32, padding: "6px 12px",
                        borderRadius: "var(--r-xs)", background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
                        fontSize: 12.5, fontWeight: 600,
                      }}>
                        <span aria-hidden>✓</span>{f}
                      </span>
                    ))}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    Free on every plan, and they always will be. A tier buys capacity and places, never
                    position on anybody's screen.
                  </span>
                </div>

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
                    <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                      No match, search result or board moves. No category opens because you paid.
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
                One payment, several named members. The record stays with the members.
              </span>
            </div>
          </Panel>
          <Panel tone="dark">
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone="var(--color-oink-2)">The Engine, above the tiers</Label>
              <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                It reads a company, cuts jobs from the analysis and sends them to the market.
              </span>
              <ActBtn label="Have it read your company" tone="brand" kind="asks" placeholder="Your site, or what you sell" done="Reading — the first figures land in SEO &amp; GEO" />
            </div>
          </Panel>
        </div>
      </div>
      <style>{`@media (max-width: 1000px) { .pr-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}
