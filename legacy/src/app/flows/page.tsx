import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Panel, Label, H, Btn, Refusal } from "@/components/prim";
import { FlowCanvas } from "@/components/FlowCanvas";
import { DayRule } from "@/components/DayRule";
import { HouseGate } from "@/components/HouseGate";
import { FLOWS, traceFor, flowCost, runsFor, dayOf, isHouse } from "@/lib/house";
import { creditsOf } from "@/lib/credits";
import { CAPS } from "@/lib/escalation";
import { SURFACE_HUE } from "@/lib/palette";
import { ago, compact } from "@/lib/fmt";

export const metadata = pageMeta("flows");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function FlowsPage({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  const sp = await searchParams;
  const hue = SURFACE_HUE.flows;

  /* The same rule Pantara Life already uses: a place you have not bought is
     shown, labelled, with nothing in it actionable. Hiding it entirely is how a
     product ends up selling a tier nobody can picture. */
  const preview = one(sp, "preview") === "1";
  /* ⛔ 9V · WHAT IS BEHIND THE GATE, COUNTED — third caller of the shared gate.
     Figures, never content: how many runs have happened, how many flows are
     switched on out of how many exist, and what they have spent. A run's STEPS
     are the work; the count of runs is not. */
  if (!isHouse(you) && !preview) {
    return <HouseGate name="Pantara Flows" hue={hue} what="build a run once and watch it execute" preview="/flows?preview=1"
      /* ⛔ ROUND 40 · N3 · THE FIGURES ON THIS DOOR WERE NOT THE READER'S.
         > **HIS RULING, 2026-09-25: "No invented figures on a screen that asks for money."**
         *Driven: this gate quoted "85 runs already on the sheet", "1 switched on" and "610 credits they have spent between them" — every one of them read off the fixture,
         to a member who has nothing of their own behind it.* ⛑ **What replaces
         them is not a number** — the row's END — *and `HouseGate` renders no
         strip at all when `behind` is absent, so nothing reads zero in their
         place.* ⚑ *`withheld` is the component's own answer for a door with no
         worked example: show the SHAPE, never a borrowed instance.* */
      withheld={{ shape: "canvas", note: "A run built from blocks, watched while it executes, and changed by dragging. Each block does a real thing the platform does, and every run spends credits from your own pool." }} />;
  }

  const id = one(sp, "f") ?? FLOWS[0].id;
  const flow = FLOWS.find((f) => f.id === id) ?? FLOWS[0];
  const cr = creditsOf(you);
  const cost = flowCost(flow);
  const totalRuns = FLOWS.reduce((t, f) => t + f.runs, 0);
  const totalSpent = FLOWS.reduce((t, f) => t + f.spent, 0);
  const house = CAPS.house.credits;
  const day = dayOf();

  return (
    <Shell title="Pantara Flows" sub={flow.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
        {preview && !isHouse(you) && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "12px 17px", borderRadius: "var(--r-card)", background: hue.room, color: hue.deep,
          }}>
            {/* ⛔ §B10 · THE POOL THE FIGURES BELOW ARE DRAWN AGAINST, NAMED.
                The tab printed the flows' spend directly beside `cr.left` — ines's
                STANDARD remainder — as if one came out of the other. It never
                did: `METERING` generates analyst and clerk rows and nothing
                else, and the arithmetic proved it (if the spend had come out of
                the 360, `left` would not still be 189). Two accounts, two
                sentences, and neither pretending to be the other. */}
            <span style={{ fontSize: 13, fontWeight: 650 }}>
              You are looking at House without being on it. A run reads your real record and posts nothing,
              and your own {cr.left} credits are not touched by anything on this screen.
            </span>
            <Btn href="/premium" size="sm" tone="brand">See what House opens</Btn>
          </div>
        )}

        <Doorway
          shape="state"
          eyebrow="Pantara Flows"
          icon="split"
          hue={hue}
          job="What is running without you"
          fact="A flow is steps joined in an order. Every step is a real function of this platform, and every
                one that costs credits says so before you switch anything on."
          /* ⛔ §B13 · THE LEAD FIGURE WAS THE LEAST INFORMATIVE OF THE FOUR.
             "1", set at clamp(56px, 8.4vw, 108px), meaning one of two flows is
             switched on — while 85 runs, the spend and the pool sat at a third
             of that size. The tab's headline asks what is RUNNING. Lead with it.
             And every figure here is now the sum of rows on the sheet below,
             not a seeded literal: `runsFor()` generates the ledger and `spent`
             is what those rows add up to. */
          state={[
            { figure: String(totalRuns), label: "runs, every one on the sheet below" },
            { figure: String(totalSpent), label: "credits these two have spent between them" },
            { figure: `${FLOWS.filter((f) => f.on).length} of ${FLOWS.length}`, label: "switched on" },
            { figure: compact(house), label: "credits a month, the pool House runs on" },
          ]}
          actions={<>
            <Btn href="/seo" tone="ghost">Where the figures come from</Btn>
            <Btn href="/premium#credits" tone="ghost">Top up</Btn>
          </>}
          /* ⛔ §B4 · THE ONLY TWO LINKS ON THIS TAB THAT STAY ON THIS TAB BOTH
             EJECTED YOU TO THE PAYWALL. `preview` is now the only door into
             Pantara Flows for a Standard account, and this href dropped it, so
             the first click landed on the gate: measured, /flows?f=india&preview=1
             → click the other flow → /flows?f=reply, zero nodes, gate only. A
             gated surface has to carry its own pass forward on every internal
             link it draws. */
          ways={FLOWS.map((f) => ({
            href: preview ? `/flows?f=${f.id}&preview=1` : `/flows?f=${f.id}`, name: f.name, icon: "split",
            figure: String(f.runs), label: f.on ? `on · last ran ${ago(f.lastRun)}` : "switched off",
            active: f.id === flow.id,
            accent: f.on ? hue.solid : "var(--color-ink-3)",
          }))}
          /* ⛔ THE 312px OF EMPTY LAVENDER, EARNED. Three rounds of agents have
             measured this room at 776px tall and 1300 wide with its rightmost
             text ending at x 988 — and the tab's own object at y 1101. It was
             not too tall. It was empty. The day goes in it, and the tab answers
             its headline above the fold for the first time. */
          aside={<DayRule day={day} hue={hue} />}
        />

        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "flex-end", flexWrap: "wrap" }}>
            {/* §B12 + Lens 2 · "token" is workflow-software jargon and it was the
                name of the one thing on this tab that did not move; and the second
                sentence contradicted the preview banner 900px above it. Say what
                happens instead. */}
            <H level={2} sub="Press run. Each step lights when it fires and prints what it actually did, and the cost counts up as it goes.">
              {flow.name}
            </H>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
              <span aria-hidden style={{ width: 9, height: 9, borderRadius: "var(--r-pill)", background: flow.on ? "var(--color-verified)" : "var(--color-ink-4)" }} />
              <span style={{ fontSize: 13, fontWeight: 650 }}>{flow.on ? "Switched on" : "Switched off"}</span>
              <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>· {flow.spent} credits spent over {flow.runs} runs</span>
            </span>
          </div>

          {/* R2-13b · `nodes` is initial-value-only state, so without a key the
              canvas kept the FIRST flow's steps when you switched flows. It was
              unreachable while §B4 ejected every switch; it is reachable now. */}
          <FlowCanvas key={flow.id} flow={flow} trace={traceFor(flow)} cost={cost}
            runs={runsFor(flow)} spentAll={totalSpent} houseAllowance={CAPS.house.credits} preview={preview && !isHouse(you)} />
        </section>

        {/* ⛔ R2-18 · TWO LISTS OF THE SAME THIRTEEN THINGS, 500px APART. This
            panel printed every step in `STEPS` with the interaction and the
            prices removed, 500px under a palette that prints the same thirteen
            WITH both — and the palette now has a search over them. A second copy
            of a list is not a summary of it; it is a copy that will go stale.
            The space it freed went to the sheet. What a flow may NEVER do stays,
            because that list exists nowhere else and it is the best writing on
            the tab. */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
          <Panel tone="sunk">
            <div style={{ display: "grid", gap: 12 }}>
              <Label>What a flow may never do</Label>
              {[
                ["Settle money", "A release is a decision a person takes, on a row that cannot be deleted. No step moves money."],
                ["Tick a delivery", "Both parties tick, and neither of them is a machine acting for them."],
                ["Post without a hold, unless you remove the hold", "Every flow shipped here stops before it acts in public. Taking that step out is a deliberate act and it is logged."],
                ["Spend past the pool", "When the credits run out the run stops where it is and tells you which step it stopped at."],
              ].map(([t, d]) => (
                <Refusal key={t} label={t}>{d}</Refusal>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </Shell>
  );
}
