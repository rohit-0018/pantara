import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Panel, Label, H, Btn, Chip, MemberName, Empty } from "@/components/prim";
import { MakeDesk, type PriceNote } from "@/components/MakeDesk";
import { AcceptForm } from "@/components/Accept";
import { BrickRow } from "@/components/brick";
import { shapes, priced } from "@/lib/making";
import { defaultAcceptance, designatedFor, designatedCount } from "@/lib/accept";
import { makeBlockRefusals, type Tier } from "@/lib/escalation";
import { blockAllowance, myBlocks, floorFor } from "@/lib/blocks";
import { actsOn } from "@/lib/acts";
import { Floor } from "@/components/Floor";
import { FrozenMoney } from "@/components/Frozen";
import { frozenSum } from "@/lib/frozen";
import { ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { ASSET_LABEL } from "@/lib/types";
import type { AssetKind } from "@/lib/types";
import { gbp } from "@/lib/fmt";

export const metadata = pageMeta("make");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

const OBJECTIVE = "I want to launch a settlement layer for physical commodity delivery on mainnet in twelve weeks.";

export default async function Make({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const tab = (one(sp, "t") ?? "make") as "make" | "accept";
  const hue = SURFACE_HUE.make;
  const me = MEMBER_BY_HANDLE[ME];
  const tier = (me?.tier ?? "standard") as Tier;

  const cuts = shapes(OBJECTIVE);
  const prices: Record<string, PriceNote> = {};
  for (const s of cuts) for (const r of s.bricks) if (!prices[r.typeCode]) prices[r.typeCode] = priced(r.domain, r.typeCode);

  const allow = blockAllowance(ME, tier);
  const refusals = makeBlockRefusals(ME).filter((r) => !r.rule.includes("running"));

  const seeded = defaultAcceptance(ME);
  const count = designatedCount(seeded);
  const designated = designatedFor(seeded, 6);
  /* ⛔ ROUND 20 · W2 · EVERY PROJECT YOU ARE IN, not only the ones you run.
     Driven for `ines`: 2 owned, 9 holding — the floor showed 18% of itself. */
  const floor = floorFor(ME, actsOn);
  /* ⛔ ROUND 20 · W3 · money that cannot move. Computed at request time and
     never stored: an age goes stale at one day per day. */
  const stuck = frozenSum(ME);

  return (
    <Shell title="Make" sub={tab === "accept" ? "What you accept" : "Bricks and blocks"} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

        {/* ⛔ ROUND 16 · §J1 · THE WORKSHOP'S ACT WAS EIGHT HUNDRED PIXELS DOWN,
            AND WHAT SAT AT THE TOP WAS A TAB. `Make work` and `What you accept`
            are two jobs on one surface and the chip says which you are on —
            that is navigation, and navigation is not an action. The act is
            posting what you cut, and it lives at the bottom of the desk. This
            names it at the top and lands on it. */}
        {/* ⛔ ROUND 20 · W2 · THE TAB ROW IS GONE. *"Post a brick or a block"*
            was never two tabs: the analyst returns three cuts and **one IS a
            brick, a sequence IS a block**, and the choice is priced rather
            than tabbed. A tab row on the surface he called clunky is the
            complaint rebuilt.

            ⚑ THE CLAIM IS KEPT AND THE TAB IS NOT: *What you accept* is one
            line at the foot of the bench carrying its own count, below. */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {tab === "make" && <Btn href="#desk" tone="brand">Make work</Btn>}
          {/* ⛔ ROUND THREE B3 · "Running 2 of 1 blocks." `ME` is standard, the
              cap is 1, and she owns two — so the chrome asserted an impossible
              ratio on every load of the tab. Over the cap is a real state and it
              deserves its own sentence; "2 of 1" is not one. */}
          <span style={{ fontSize: 13, color: allow.limit !== Infinity && allow.used > allow.limit ? "var(--color-delivered-deep)" : "var(--color-ink-3)" }}>
            {allow.limit === Infinity
              ? <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> blocks, no cap</>
              : allow.used > allow.limit
              ? <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> blocks · your plan allows <span className="fig" style={{ fontWeight: 650 }}>{allow.limit}</span></>
              : <>Running <span className="fig" style={{ fontWeight: 650 }}>{allow.used}</span> of <span className="fig" style={{ fontWeight: 650 }}>{allow.limit}</span> blocks</>}
          </span>
        </div>

        {tab === "make" ? (
          <>
            <span id="desk" style={{ display: "block", scrollMarginTop: 76 }} />
            <MakeDesk shapes={cuts} prices={prices} objective={OBJECTIVE} hue={hue}
              refusals={refusals}
              allowance={{ used: allow.used, limit: allow.limit, atLimit: allow.atLimit }} />

            {/* ⛔ ROUND 20 · W2 · THE CLAIM IS KEPT AND THE TAB IS NOT. One
                line at the foot of the bench, carrying its own count. */}
            <Link href="/make?t=accept" className="mk-accept" style={{ ["--fl-deep" as string]: hue.deep }}>
              <b>What you will accept</b>
              <span>A standing declaration, not a search — work arrives designated to you with the clauses it satisfied attached.</span>
              <em className="fig">{count} matched to it right now</em>
            </Link>

            {/* ⛔ ROUND 20 · W3 · ABOVE THE FLOOR, BECAUSE IT IS ABOUT EVERY
                project at once and the floor is one row per project. A member
                opening the Workshop learns without looking for it that
                finished work is sitting behind an unpressed signature. */}
            <FrozenMoney sum={stuck} home="/make" />

            <Floor rows={floor} />
          </>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)", gap: 26, alignItems: "start" }} className="mk-split">
            <section style={{ display: "grid", gap: 4 }}>
              <div style={{ display: "grid", gap: 9, paddingBottom: 6 }}>
                <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(24px, 3.4vw, 44px)", letterSpacing: "-0.035em", lineHeight: 1.06, margin: 0 }}>
                  What you will accept
                </h1>
                <p style={{ fontSize: 15, color: "var(--color-ink-2)", lineHeight: 1.5, margin: 0, maxWidth: "60ch" }}>
                  A standing declaration, not a search. Set it once and work arrives designated to you,
                  with the clauses it satisfied attached. Every line below is a refusal as much as a preference.
                </p>
              </div>
              <AcceptForm
                seeded={seeded}
                domains={DOMAINS.map((d) => d.id)}
                assets={Object.keys(ASSET_LABEL) as AssetKind[]}
                count={count}
              />
            </section>

            {/* ⛔ B5 · this panel moved into `Accept.tsx`. It was a server
                component rendering `designatedFor(seeded, 6)` — the SEEDED
                declaration — so it showed six Token jobs under a form that had
                just refused Token, and six jobs under "Nothing is being matched
                to you." A panel that names what your declaration catches has to
                be reading the declaration. */}
          </div>
        )}
      </div>
    </Shell>
  );
}
