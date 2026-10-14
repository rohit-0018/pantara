import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { PLACES } from "@/lib/places";
import { Shell } from "@/components/Shell";
import { Ceiling } from "@/components/Ceiling";
import { BorderBeam } from "@/components/BorderBeam";
import { Tiers, type CapRow } from "@/components/Tiers";
import { Frames } from "@/components/Frames";
import { Doorway } from "@/components/Doorway";
import type { IconName } from "@/components/icons";
import { Label, H, Panel, Chip, Btn } from "@/components/prim";
import { SpringNum, StackBar } from "@/components/draw";
import { BRICKS, MEMBER_BY_HANDLE, MEMBERSHIPS } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateProjects } from "@/lib/db/projects";
import { hydrate } from "@/lib/db/members";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { priceReference } from "@/lib/consensus";
import { gbp } from "@/lib/fmt";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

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

export default async function Premium(
  { searchParams }: { searchParams: Promise<{ frame?: string; rates?: string }> },
) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 36 · N3 · AND A MEMBER'S OWN PROJECTS COUNT. *`blocksOwnedBy`
     filters `BLOCKS` by owner and `blockAllowance` counts that — and the only
     `BLOCKS.push` in the product was `seed.ts`, so a member's own project could
     never count toward the limit they meet on this page, in either direction.* */
  await hydrateProjects();
  const you = await youAre();

  /* A locked frame links here naming itself. The card it lands on says what you
     came for — the other half of the chain `Frames.tsx` starts. */
  /* ⛔ ROUND 38 · N2 · ONE AWAIT, TWO PARAMETERS. *The page read `.frame` off
     the promise inline; a second reader would have awaited it twice.* */
  const sp = await searchParams;
  const wanted = sp.frame;
  const came = FRAMES.find((f) => f.id === wanted) ?? null;
  const hue = SURFACE_HUE.premium;
  const me = MEMBER_BY_HANDLE[you];
  /* ⛔ ROUND NINE · `const tier = TIERS[0]` — the plan you are on was
     HARDCODED to Standard, two lines above a `me?.tier` read that was correct.
     So the page had two answers to "which plan am I on": every member was
     painted "You are here" on Standard, the Doorway lit Standard, and because
     `losing` was computed against TIERS[0] no downgrade was ever detected —
     the switcher's entire "what you lose" branch was dead code for everybody.
     An Operator member was being sold Operator. */
  const myTier = tierOf(you);
  const tier = TIERS.find((t) => t.id === myTier) ?? TIERS[0];
  const next: PaidTier | null = myTier === "standard" ? "operator" : myTier === "operator" ? "house" : null;
  const openJobs = BRICKS.filter((b) => b.issuer === you && b.state === "open").length;
  const myVentures = [...new Set(BRICKS.filter((b) => b.holder === you || b.issuer === you).map((b) => b.venture).filter(Boolean))].length;
  const myRooms = MEMBERSHIPS.filter((m) => m.handle === you).length;
  /* §X2 · one pool. The tier cards were still selling "Analyst units" and a
     different number from the one the rail shows. */
  const cr = creditsOf(you);

  /* §AD4/§AG6 · the block limit is read from the one cap table, not restated. */
  const allow = blockAllowance(you, myTier);
  const mineBlocks = myBlocks(you).owned.filter((r) => !r.block.closedAt);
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

  const allRates = priceReference().filter((p) => !p.thin);
  const openRates = past(sp.rates, 6, allRates.length);
  const rates = allRates.slice(0, openRates.cap);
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

        {/* ⛔ ROUND 14 · S2 · THE ONLY LIGHT ON THE TAB THAT NEVER STOPS, AND
            IT IS ON THE ALARM. `npm run measure` read /premium `aliveAtRest 0`:
            the beam it already had is on the plan cards, 1,900px down, and
            `useInView` correctly switches it off while they are off screen — so
            the tab's first screen was still. The beam moves here, to the one
            statement on the page that is true RIGHT NOW rather than true of a
            plan you might buy. It is also the one the plan cards did not need:
            the recommended card already carried a brand ground, a radial haze
            and a chip spelling out why it was recommended. */}
        {atLimit.length > 0 && (
          <BorderBeam active from="var(--color-delivered)" to="var(--color-brand)" radius="var(--r-card)" thickness={2}>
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
              {/* ⛔ ROUND 14 · S3 · THE ONE THING THE DELETED SECTION HAD THAT
                  NOTHING ELSE DID. "How many projects you may run" was the
                  FOURTH statement of the projects cap on this page — after the
                  bars directly above, the plan table's "Projects at once" row,
                  and the caps panel below — and it restated it with its own
                  three-cell table and its own hundred words. What only it
                  carried was WHICH projects are holding the slots, and that
                  belongs here, where the limit is announced. */}
              {mineBlocks.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>Holding the slots</span>
                  {mineBlocks.map((r) => (
                    <Chip key={r.block.id} href={`/block/${r.block.id}`} hue={DOMAIN_HUE[r.block.domain]}>
                      {r.block.name}
                      <span className="fig" style={{ fontSize: 11.5 }}>{r.done}/{r.total}</span>
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          </Panel>
          </BorderBeam>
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
            monthly: PRICE_OF[t.id]?.amount ?? 0,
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
                {/* ─── ⛔ ROUND 40 · N3 · THIS COMPUTED A TOTAL OUT OF OTHER PEOPLE'S SETTLEMENTS ──

                    > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "No invented figures on a screen that asks for money."**
                    > *He was offered "allowed if labelled as illustrative" and rejected it.*

                    ⛔ **IT READ:** *"Operator adds 48 open-job slots. At £38,200,
                    the median settled rate across these fields, that is
                    £1,833,600 of work you could have open at once."* **Every one
                    of those figures but the slot count came from settled jobs
                    belonging to invented members, multiplied into a total, on
                    the screen that asks for the money.** ⚑ *The sentence even
                    carried its own hedge — "Slots are not income" — which is the
                    product knowing the figure was doing work it should not.*

                    ⛑ **WHAT SURVIVES IS THE SLOT COUNT, WHICH IS THE PLAN'S OWN
                    LIMIT FROM `CAPS`** — a number the platform issues to the
                    reader, which the round's one distinction says is legitimately
                    theirs. **The median, the product, and the distribution rows
                    below are gone from this tab.** ⛒ *`/consensus` is where a
                    rate distribution belongs and where it still lives; round nine
                    moved it here to make the record argue for the price, and his
                    ruling is that on this screen it may not.*

                    ⚑ **AND WHAT REPLACES IT IS NOT A NUMBER** — the row's own END.
                    *`/premium`'s `you: 0` figures beside every cap are untouched:
                    those are his.*                                            */}
                {next && extraSlots > 0 ? (
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                    {TIER_NAME[next]} adds <span className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{extraSlots}</span> open-job
                    slots — work you can have running at one time, not work you have.{" "}
                    <strong style={{ fontWeight: 650 }}>Slots are not income.</strong> What any of it settles at is
                    the market&rsquo;s answer and not this page&rsquo;s.
                  </span>
                ) : (
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    What a plan changes is what you are allowed to have running at once. Nothing here
                    estimates what that is worth.
                  </span>
                )}
                {/* ⛒ THE DISTRIBUTION ROWS WENT WITH THE SENTENCE THEY EXISTED
                    TO SOURCE. *Six domain medians drawn from settled jobs
                    belonging to invented members, on the screen that asks for
                    the money.* **`/consensus` is where a rate distribution
                    belongs and where it still lives** — round nine moved it here
                    to make the record argue for the price, and that is the
                    argument his ruling refuses. */}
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
                    {/* ⛔ ROUND 14 · S3 · EIGHT FILLED CHIPS BECOME EIGHT TICKS.
                        A tint on all eight distinguishes none of them from each
                        other, and the tick already says the one thing the
                        ground was saying. The colour stays — it is the verified
                        hue and this is the verified claim — it just stops being
                        a box. */}
                    {FREE_FOREVER.map((f) => (
                      <span key={f} style={{
                        display: "inline-flex", alignItems: "center", gap: 8, minHeight: 26,
                        color: "var(--color-verified-deep)", fontSize: 13, fontWeight: 600,
                      }}>
                        <span aria-hidden>✓</span>{f}
                      </span>
                    ))}
                  </div>
                  {/* the "If you stop paying" panel held thirteen words and a
                      Label, and said this list's own argument a second time.
                      Its clause is here, where the list it qualifies is. */}
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    Free on every plan, and they always will be. Paying buys you room to work, never
                    a better place on anybody&rsquo;s screen — and stop paying and you keep every one of
                    them, because only capacity was ever for sale.
                  </span>
                </div>

                <Label>What paying may move, and what it may not</Label>
                <div style={{ display: "grid", gap: 10 }}>
                  {/* a PAIR of tinted cards makes neither of them the point.
                      The refusal keeps its ground; the concession is a line. */}
                  <div style={{ display: "grid", gap: 4, padding: "0 0 4px" }}>
                    <span style={{ fontSize: 13, fontWeight: 650 }}>It may enter a queue</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                      Pay, and you get answered sooner. That is all a queue is.
                    </span>
                  </div>
                  {/* ⛔ ROUND 17 · §Q8 · WHAT A TIER DOES BUY, STATED BESIDE
                      WHAT IT DOES NOT — and the figures are read from the
                      record rather than written here. His ruling was "have a
                      think about what is best"; `lib/places.ts` carries the
                      answer and its reasoning so he can overrule it on sight.
                      ⚑ It sits ABOVE the refusal because the refusal is the
                      thing that has to be read last. */}
                  <div style={{ display: "grid", gap: 4, padding: "0 0 4px" }}>
                    <span style={{ fontSize: 13, fontWeight: 650 }}>It may be in more places</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                      A job inside a venture belongs to every field that venture touches. Standard lists it
                      in {PLACES.standard}, Operator in {PLACES.operator}, House in {PLACES.house} — the
                      same job, on more walls, in the order everybody else's is in.
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 4, padding: 14, borderRadius: "var(--r-sm)", background: STATE_HUE.disputed.room }}>
                    <span style={{ fontSize: 13, fontWeight: 650, color: STATE_HUE.disputed.deep }}>It never enters a score</span>
                    <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                      No match, search result or board moves. No category opens because you paid.
                    </span>
                    {/* ⛔ §Q9 · NOTHING ABOVE IS LIFTED, AND THE PAGE SAYS SO
                        EXACTLY WHERE A READER WOULD EXPECT THE OPPOSITE. A tier
                        page that adds a perk and goes quiet about its own
                        promises is a tier page whose promises stopped meaning
                        anything. The reason is arithmetic: this wall sorts by
                        MOST LOOKED AT, a count of real rows, so a paid boost
                        would not bend a display rule — it would make a true
                        figure lie. */}
                    <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.45, paddingTop: 6 }}>
                      More places is not a better place. The Market sorts by how many people opened a job,
                      which is a count of real rows — and a count you can buy is a count nobody can use.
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
              You both tick, or nothing closes. If you fall out, we will read the contract and decide for you —
              but only on Operator or above, and only where a Clerk contract was signed on that job.
              Both, not either.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            {[
              { t: "Standard, no contract", d: "You report it. A person reads the report and can restrict or remove on a pattern. No money moves.", ok: false },
              { t: "Standard, contract signed", d: "Still a report. The document exists but the cover does not.", ok: false },
              { t: "Operator, no contract", d: "Still a report. There is no agreed test to decide against.", ok: false },
              { t: "Operator, contract signed", d: "We escalate. Nothing moves either way while it runs, a person decides against the criteria you signed, and you get one appeal to someone new.", ok: true },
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

        {/* M1 · the frames, and what each tier opens. */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="A frame is paint. It says nothing about your record — that is exactly why we are willing to sell it.">
            Frames you can equip
          </H>
          <Frames handle={you} tier={(me?.tier ?? "standard") as "standard" | "operator" | "house"} />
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
