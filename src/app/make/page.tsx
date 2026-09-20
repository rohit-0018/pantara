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
import { blockAllowance, myBlocks } from "@/lib/blocks";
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
  const mine = myBlocks(ME);

  return (
    <Shell title="Make" sub={tab === "accept" ? "What you accept" : "Bricks and blocks"} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

        {/* ⛔ ROUND 16 · §J1 · THE WORKSHOP'S ACT WAS EIGHT HUNDRED PIXELS DOWN,
            AND WHAT SAT AT THE TOP WAS A TAB. `Make work` and `What you accept`
            are two jobs on one surface and the chip says which you are on —
            that is navigation, and navigation is not an action. The act is
            posting what you cut, and it lives at the bottom of the desk. This
            names it at the top and lands on it. */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Chip href="/make" active={tab === "make"}>Make work</Chip>
          <Chip href="/make?t=accept" active={tab === "accept"}>What you accept</Chip>
          <span style={{ flex: 1 }} />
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

            {mine.owned.length > 0 && (
              <section style={{ display: "grid", gap: 14, paddingTop: 10, borderTop: "1px solid var(--color-line)" }}>
                <H level={2} sub="Everything you have already put up as a project.">Blocks you are running</H>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 12 }}>
                  {mine.owned.map((r) => (
                    <Link key={r.block.id} href={`/block/${r.block.id}`} className="hoverable" style={{
                      display: "grid", gap: 9, padding: 18, borderRadius: "var(--r-card)",
                      background: "var(--color-surface)", alignContent: "start",
                    }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{r.block.id}</span>
                        <span style={{
                          fontSize: 11.5, fontWeight: 650, padding: "2px 8px", borderRadius: "var(--r-pill)",
                          background: DOMAIN_HUE[r.block.domain].room, color: DOMAIN_HUE[r.block.domain].deep,
                        }}>{r.done}/{r.total} closed</span>
                      </span>
                      <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.25 }}>{r.block.name}</span>
                      <span style={{ display: "flex", gap: 12, fontSize: 11.5, color: "var(--color-ink-3)", flexWrap: "wrap" }}>
                        <span className="fig" style={{ fontWeight: 650, color: "var(--color-ink)" }}>{gbp(r.gbp)}</span>
                        <span>{r.ready.length} ready</span>
                        <span>{r.waiting.length} waiting</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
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
