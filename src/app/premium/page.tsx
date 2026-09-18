import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Ceiling } from "@/components/Ceiling";
import { Tiers, type CapRow } from "@/components/Tiers";
import { Frames } from "@/components/Frames";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn } from "@/components/prim";
import { SpringNum, StackBar } from "@/components/draw";
import { BRICKS, ME, MEMBER_BY_HANDLE, MEMBERSHIPS } from "@/lib/seed";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { priceReference } from "@/lib/consensus";
import { gbp } from "@/lib/fmt";

import { STAGES } from "@/lib/progression";
import { creditsOf } from "@/lib/credits";
import { PRICE_OF } from "@/lib/pricing";
import { SURFACE_BY_SLUG } from "@/lib/surfaces";
import { CAPS, tierOf, type Tier as PaidTier } from "@/lib/escalation";
import { blockAllowance, myBlocks } from "@/lib/blocks";
import { FRAMES } from "@/lib/frames";

export const metadata = pageMeta("premium");

export const dynamic = "force-dynamic";

interface Tier { id: PaidTier; name: string; price: string; caps: CapRow[]; hue: { solid: string; room: string; deep: string } }

/* ⛔ ROUND NINE · THE CAP TABLE WAS WRITTEN TWICE AND FOUR OF ITS ROWS WERE
   WRITTEN NOWHERE ELSE AT ALL.

   This file restated by hand every number that `escalation.ts` calls
   "⛔ ONE CAP TABLE, IN ONE PLACE". They happened to agree. The four rows that
   were not in `CAPS` — credits, network reach, routes, decomposition depth —
   were therefore claims with no enforcement anywhere in the tree, and one of
   them was actively false: the page sold 2,000 and 12,000 credits a month
   while `creditsOf()` returned 360 to everyone.

   The four rows are in `CAPS` now and every figure on this page is read from
   it. A number that appears on the pricing page and nowhere else is not a
   price, it is a wish. */
const ORDER: PaidTier[] = ["standard", "operator", "house"];
const TIER_NAME: Record<PaidTier, string> = { standard: "Standard", operator: "Operator", house: "House" };
const TIER_HUE: Record<PaidTier, { solid: string; room: string; deep: string }> = {
  standard: STATE_HUE.verified, operator: SURFACE_HUE.premium, house: SURFACE_HUE.analyst,
};

const fig = (v: number) => (v === Infinity ? "no cap" : v.toLocaleString("en-GB"));
/* "Decomposition depth" was the tab's last machine word. The mechanism in
   plain English is what one brief can be cut into. */
const REACH = ["", "the people you have worked with", "one introduction out", "two introductions out"];

const CAP_ROWS: { key: keyof typeof CAPS.standard; label: string; short?: string; show: (v: number) => string }[] = [
  { key: "blocks", label: "Projects running at once", short: "Projects at once", show: fig },
  { key: "open", label: "Jobs open at once", short: "Jobs open", show: fig },
  { key: "ventures", label: "Ventures running in parallel", short: "Ventures in parallel", show: fig },
  { key: "rooms", label: "Rooms held", show: fig },
  /* ⛔ ROUND THREE §S3 · THE PLAN TABLE NAMED TWO SPENDERS AND THE POOL HAS
     FOUR. /seo prices a full read at 12 credits out of this pool and a flow
     step that reads a market spends from it too, and neither could appear in
     the account of it — so the tab that takes the credits and the tab that
     sells them disagreed about what they are for. */
  { key: "credits", label: "Credits a month — the Analyst, the Clerk, market reads and flow steps, out of one pool", short: "Credits a month", show: fig },
  { key: "reach", label: "Network reach", show: (v) => REACH[v] ?? fig(v) },
  { key: "routes", label: "Routes requested a month", short: "Routes a month", show: fig },
  { key: "depth", label: "Jobs one brief can be cut into", short: "Jobs per brief", show: fig },
];

const TIERS: Tier[] = ORDER.map((id) => ({
  id, name: TIER_NAME[id], price: PRICE_OF[id].label, hue: TIER_HUE[id],
  caps: CAP_ROWS.map((r) => ({
    key: r.key, label: r.label, short: r.short, value: CAPS[id][r.key], display: r.show(CAPS[id][r.key]),
  })),
}));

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

export default async function Premium({ searchParams }: { searchParams: Promise<{ frame?: string }> }) {
  /* A locked frame links here naming itself. The card it lands on says what you
     came for — the other half of the chain `Frames.tsx` starts. */
  const wanted = (await searchParams).frame;
  const came = FRAMES.find((f) => f.id === wanted) ?? null;
  const hue = SURFACE_HUE.premium;
  const me = MEMBER_BY_HANDLE[ME];
  /* ⛔ ROUND NINE · `const tier = TIERS[0]` — the plan you are on was
     HARDCODED to Standard, two lines above a `me?.tier` read that was correct.
     So the page had two answers to "which plan am I on": every member was
     painted "You are here" on Standard, the Doorway lit Standard, and because
     `losing` was computed against TIERS[0] no downgrade was ever detected —
     the switcher's entire "what you lose" branch was dead code for everybody.
     An Operator member was being sold Operator. */
  const myTier = tierOf(ME);
  const tier = TIERS.find((t) => t.id === myTier) ?? TIERS[0];
  const next: PaidTier | null = myTier === "standard" ? "operator" : myTier === "operator" ? "house" : null;
  const openJobs = BRICKS.filter((b) => b.issuer === ME && b.state === "open").length;
  const myVentures = [...new Set(BRICKS.filter((b) => b.holder === ME || b.issuer === ME).map((b) => b.venture).filter(Boolean))].length;
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === ME).length;
  /* §X2 · one pool. The tier cards were still selling "Analyst units" and a
     different number from the one the rail shows. */
  const cr = creditsOf();

  /* §AD4/§AG6 · the block limit is read from the one cap table, not restated. */
  const allow = blockAllowance(ME, myTier);
  const mineBlocks = myBlocks(ME).owned.filter((r) => !r.block.closedAt);
  /* ⛔ AND THE CAPS WERE READ OFF THE WRONG TIER. Five literal
     `CAPS.standard.*` reads measured an Operator member against a Standard
     member's allowance and told them they were over a limit they were nowhere
     near. */
  const C = CAPS[myTier];
  const usage: { key: keyof typeof CAPS.standard; label: string; used: number; cap: number; hue: string }[] = [
    { key: "blocks", label: "Projects running", used: allow.used, cap: C.blocks, hue: SURFACE_HUE.analyst.solid },
    { key: "open", label: "Jobs open", used: openJobs, cap: C.open, hue: SURFACE_HUE.market.solid },
    { key: "ventures", label: "Ventures", used: myVentures, cap: C.ventures, hue: SURFACE_HUE.work.solid },
    { key: "rooms", label: "Rooms", used: myRooms, cap: C.rooms, hue: SURFACE_HUE.societies.solid },
    { key: "credits", label: "Credits", used: cr.spent, cap: cr.allowance, hue: SURFACE_HUE.analyst.solid },
  ];
  const atLimit = usage.filter((u) => u.used >= u.cap);

  /* The ladder's black tick — what you are running RIGHT NOW, per capacity.
     ⛔ Only where the record actually holds a figure. Network reach is not a
     usage, and nothing counts routes requested, so those axes carry the three
     notches and no marker rather than a number nobody measured. */
  const deepestCut = Math.max(0, ...mineBlocks.map((r) => r.total));
  const mineNow: Partial<Record<string, number>> = {
    blocks: allow.used, open: openJobs, ventures: myVentures, rooms: myRooms, credits: cr.spent,
    ...(deepestCut > 0 ? { depth: deepestCut } : {}),
  };

  /* "Recommended" is COMPUTED, never sold: the cheapest tier that clears every
     cap you are actually against. Against none, nothing is recommended and no
     card carries a beam. This product does not have a "most popular". */
  const recommended = atLimit.length === 0
    ? null
    : ORDER.find((id) => atLimit.every((u) => u.used < CAPS[id][u.key])) ?? "house";

  const rates = priceReference().filter((p) => !p.thin).slice(0, 6);
  const medianRate = rates.length ? [...rates].map((r) => r.median).sort((a, z) => a - z)[Math.floor(rates.length / 2)] : 0;
  const extraSlots = next && Number.isFinite(CAPS[next].open) ? CAPS[next].open - C.open : 0;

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
              <Label tone="var(--color-delivered-deep)">You have reached a limit</Label>
              {/* ⛔ ROUND NINE · this rendered, verbatim: "Blocks running is at 2
                  of 1, Ventures is at 12 of 2, Rooms is at 5 of 3. Operator
                  raises it to 6, 10, 15." Three bare numbers in an order the
                  reader had to reconstruct. One line per breach now, each
                  carrying its own denominator — the shape refero screen
                  cb59db82 (Reclaim, "Unlock your account") uses: the limit and
                  what clears it inside the same sentence. */}
              {/* ⛔ 9V V-F3 · THE CEILING. The sentence version is kept — it is
                  the accessible reading and it is what a screen reader gets —
                  and the bars sit above it, because a cap is a distance and
                  this page was arguing a distance in prose. */}
              <Ceiling nextName={next ? TIER_NAME[next] : null}
                rows={atLimit.map((u) => ({
                  key: u.key, label: u.label, used: u.used, cap: u.cap,
                  next: next ? CAPS[next][u.key] : null,
                }))} />

              <div style={{ display: "grid", gap: 7 }}>
                {atLimit.map((u) => (
                  <span key={u.key} style={{ fontSize: 15, lineHeight: 1.5 }}>
                    <strong style={{ fontWeight: 700 }}>{u.label}:</strong>{" "}
                    <span className="fig" style={{ fontWeight: 700 }}>{u.used}</span> running,{" "}
                    <span className="fig" style={{ fontWeight: 700 }}>{fig(u.cap)}</span> allowed.
                    {next && <> {TIER_NAME[next]} allows <span className="fig" style={{ fontWeight: 700 }}>{fig(CAPS[next][u.key])}</span>.</>}
                  </span>
                ))}
              </div>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                Named at the point of the limit.
              </span>
            </div>
          </Panel>
        )}

        {/* ⛔ ROUND NINE · THE ORDER WAS THE LARGEST SINGLE FAULT ON THIS TAB.
            Measured: at 1440 the prices were the fourth section, 1,792px down.
            At 390 they were at y 3,394 — FOUR FULL SCREENS — behind an
            escalation essay and 1,356px of cosmetic frames, five of whose six
            tiles are locked. A stranger asking what Premium costs read
            everything else the tab had to say first.

            Prices first now, with the ladder. Then where you stand. Then what
            the money actually covers. Frames last, where a cosmetic belongs. */}
        <section id="plans" style={{ display: "grid", gap: 18, scrollMarginTop: 76 }}>
          <H level={2} >What each plan allows</H>
          <Tiers mine={mineNow} recommended={recommended} tiers={TIERS.map((t, i) => ({
            id: t.id, name: t.name,
            price: t.price.startsWith("£") ? t.price.split(" ")[0] : "Free",
            per: t.price.startsWith("£") ? "a month" : "and whole",
            icon: TIER_ICON[t.id], accent: t.hue.solid, glow: TIER_GLOW[t.id],
            caps: t.caps,
            came: came && came.tier === t.id ? came.name : undefined,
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

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="pr-grid">
          <section style={{ display: "grid", gap: 14 }}>
            <H level={2} >Where you stand against your caps</H>
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                {usage.map((u) => (
                  <div key={u.label} style={{ display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{u.label}</span>
                      <span style={{ display: "inline-flex", gap: 6, alignItems: "baseline" }}>
                        {/* solid fills, deep writes — Amber as an 18px figure on
                            white is 2.15:1, and it is the figure that matters most
                            on this panel */}
                        <SpringNum value={u.used} size={17.5} weight={700} tone={u.used >= u.cap ? "var(--color-delivered-deep)" : undefined} />
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>/ {fig(u.cap)}</span>
                      </span>
                    </div>
                    {/* ⛔ ROUND NINE · `Math.min(u.used, u.cap)` meant a member at
                        12 of 2 drew exactly the same full bar as one at 2 of 2.
                        Six times over the limit was invisible on the panel whose
                        only job is to show where you stand. The overage is its
                        own segment now, in the disputed hue, and the track grows
                        to hold it. */}
                    {u.cap === Infinity ? (
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>No cap on your plan.</span>
                    ) : (
                      <StackBar height={10} total={Math.max(u.cap, u.used)} parts={[
                        { label: "used", value: Math.min(u.used, u.cap), hue: u.used >= u.cap ? "var(--color-delivered)" : u.hue },
                        ...(u.used > u.cap ? [{ label: "over", value: u.used - u.cap, hue: "var(--color-disputed)" }] : []),
                        { label: "left", value: Math.max(0, u.cap - u.used), hue: "var(--color-sunk)" },
                      ]} />
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                {/* ⛔ ROUND NINE · THIS PANEL BELONGED TO ANOTHER TAB. Six domain
                    rate distributions, on a page about plans, mentioning no
                    tier, no cap and no price of Pantara — the Consensus's
                    object sitting on the pricing page. Not deleted: re-bound.
                    It is now the only place on this tab where the RECORD argues
                    for the price instead of the page asserting it, and the
                    counter-line is in the same breath. */}
                <Label>What the money buys back</Label>
                {next && extraSlots > 0 && medianRate > 0 ? (
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                    {TIER_NAME[next]} adds <span className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{extraSlots}</span> open-job
                    slots. At <span className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{gbp(medianRate)}</span>, the median
                    settled rate across these fields, that is{" "}
                    <span className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{gbp(extraSlots * medianRate)}</span> of work you
                    could have open at once — <strong style={{ fontWeight: 650 }}>if you fill them</strong>. Slots are not income.
                    The distribution below is where those medians come from; it is suppressed under nine settlements.
                  </span>
                ) : (
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    A distribution of settled rates. Suppressed under nine settlements.
                  </span>
                )}
                <div style={{ display: "grid", gap: 9 }}>
                  {rates.map((r) => (
                    <div key={r.domain} style={{ display: "grid", gap: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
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
                <Label tone="var(--color-verified-deep)">If you stop paying</Label>
                <span style={{ fontSize: 13, lineHeight: 1.55 }}>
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
                        fontSize: 13, fontWeight: 600,
                      }}>
                        <span aria-hidden>✓</span>{f}
                      </span>
                    ))}
                  </div>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    Free on every plan, and they always will be. A tier buys capacity and places, never
                    position on anybody's screen.
                  </span>
                </div>

                <Label>Where tier is allowed to matter, and where it is not</Label>
                <div style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "grid", gap: 4, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                    <span style={{ fontSize: 13, fontWeight: 650 }}>It may enter a queue</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                      A paying member can be answered, verified or supported sooner.
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 4, padding: 14, borderRadius: "var(--r-sm)", background: STATE_HUE.disputed.room }}>
                    <span style={{ fontSize: 13, fontWeight: 650, color: STATE_HUE.disputed.deep }}>It never enters a score</span>
                    <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                      No match, search result or board moves. No category opens because you paid.
                    </span>
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        </div>

        {/* H2 · the reason to pay, stated as protection rather than capacity. */}
        <section style={{
          background: "var(--color-brand-deep)", color: "var(--color-oink)",
          borderRadius: "var(--r-room)", padding: "clamp(24px, 4vw, 48px)",
          display: "grid", gap: 20,
        }}>
          <div style={{ display: "grid", gap: 10, maxWidth: 640 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>
              What Operator actually covers
            </span>
            <h2 className="display" style={{ fontSize: "clamp(24px, 3.6vw, 46px)" }}>
              Protection you buy before you need it
            </h2>
            <p style={{ fontSize: 15, color: "var(--color-oink-2)", lineHeight: 1.5 }}>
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
                /* ⛔ ROUND NINE · this cell — the one in four that says YES, the
                   page's whole argument — was white on --color-verified at
                   2.62:1. The tab already does it right once, on the
                   FREE_FOREVER chips below: `room` ground, `deep` ink, 5.56:1.
                   "solid fills, deep writes" is the standing rule and it was
                   broken on the central claim. */
                background: x.ok ? "var(--color-verified-room)" : "rgba(255,255,255,.07)",
                color: x.ok ? "var(--color-verified-deep)" : "var(--color-oink)",
                ["--delay" as string]: `${Math.min(i * 60, 280)}ms`,
              }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{x.t}</span>
                <span style={{ fontSize: 13, lineHeight: 1.5, color: x.ok ? "var(--color-verified-deep)" : "var(--color-oink-2)" }}>{x.d}</span>
              </div>
            ))}
          </div>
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
                      <span className="fig" style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em", color: here ? t.hue.deep : "var(--color-ink)" }}>
                        {cap === Infinity ? "No cap" : cap}
                      </span>
                      {/* ⛔ OPACITY IS NOT A COLOUR: the tier's deep at 0.8 on
                          its own room tint reads 3.75:1. Full strength. */}
                      <span style={{ fontSize: 11.5, color: here ? t.hue.deep : "var(--color-ink-3)" }}>
                        {cap === Infinity ? "run as many as you like" : cap === 1 ? "one project at a time" : `${cap} projects at a time`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                <span style={{ fontSize: 15, lineHeight: 1.5 }}>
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
                        {/* the same: 0.7 opacity on a room tint put IT at 2.94:1
                            and Violet at 4.01. The chip's own colour, undimmed. */}
                        <span className="fig" style={{ fontSize: 11.5 }}>{r.done}/{r.total}</span>
                      </Chip>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </section>

        {/* M1 · the frames, and what each tier opens. */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="A frame is cosmetic and says nothing about the record, which is exactly why it is safe to sell.">
            Frames you can equip
          </H>
          <Frames handle={ME} tier={(me?.tier ?? "standard") as "standard" | "operator" | "house"} />
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Paying for a team</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                One payment, several named members. The record stays with the members.
              </span>
            </div>
          </Panel>
          <Panel tone="dark">
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone="var(--color-oink-2)">The Engine, above the tiers</Label>
              <span style={{ fontSize: 15, lineHeight: 1.55 }}>
                It reads a company, cuts jobs from the analysis and sends them to the market.
              </span>
              <ActBtn label="Have it read your company" records="the Engine's queue" tone="brand" kind="asks" placeholder="Your site, or what you sell" done="Reading — the first figures land in SEO &amp; GEO" />
            </div>
          </Panel>
        </div>
      </div>
      <style>{`@media (max-width: 1000px) { .pr-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}
