import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Panel, Label, H, Btn, Refusal } from "@/components/prim";
import { FlowCanvas } from "@/components/FlowCanvas";
import { HouseGate } from "@/components/HouseGate";
import { FLOWS, traceFor, flowCost, isHouse, STEPS } from "@/lib/house";
import { creditsOf } from "@/lib/credits";
import { SURFACE_HUE } from "@/lib/palette";
import { ago } from "@/lib/fmt";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export default async function FlowsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const hue = SURFACE_HUE.flows;

  /* The same rule Pantara Life already uses: a place you have not bought is
     shown, labelled, with nothing in it actionable. Hiding it entirely is how a
     product ends up selling a tier nobody can picture. */
  const preview = one(sp, "preview") === "1";
  if (!isHouse() && !preview) return <HouseGate name="Pantara Flows" hue={hue} what="build a run once and watch it execute" preview="/flows?preview=1" />;

  const id = one(sp, "f") ?? FLOWS[0].id;
  const flow = FLOWS.find((f) => f.id === id) ?? FLOWS[0];
  const cr = creditsOf();
  const cost = flowCost(flow);
  const totalRuns = FLOWS.reduce((t, f) => t + f.runs, 0);
  const totalSpent = FLOWS.reduce((t, f) => t + f.spent, 0);

  return (
    <Shell title="Pantara Flows" sub={flow.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
        {preview && !isHouse() && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "12px 17px", borderRadius: "var(--r-card)", background: hue.room, color: hue.deep,
          }}>
            <span style={{ fontSize: 13.5, fontWeight: 650 }}>You are looking at House without being on it. You can watch a run; nothing it would do is carried out.</span>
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
          state={[
            { figure: String(FLOWS.filter((f) => f.on).length), label: `of ${FLOWS.length} switched on` },
            { figure: String(totalRuns), label: "runs so far" },
            { figure: String(totalSpent), label: "credits they have spent" },
            { figure: String(cr.left), label: "credits left in the pool" },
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
              <span className="fig" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>· {flow.spent} credits spent over {flow.runs} runs</span>
            </span>
          </div>

          {/* R2-13b · `nodes` is initial-value-only state, so without a key the
              canvas kept the FIRST flow's steps when you switched flows. It was
              unreachable while §B4 ejected every switch; it is reachable now. */}
          <FlowCanvas key={flow.id} flow={flow} trace={traceFor(flow)} cost={cost} preview={preview && !isHouse()} />
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
          <Panel>
            <div style={{ display: "grid", gap: 11 }}>
              <Label>What a flow may reach</Label>
              <div style={{ display: "grid", gap: 8 }}>
                {(["when", "read", "do"] as const).map((role) => (
                  <div key={role} style={{ display: "grid", gap: 4 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                      {role === "when" ? "What starts it" : role === "read" ? "What it may read" : "What it may do"}
                    </span>
                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                      {STEPS.filter((b) => b.role === role).map((b) => b.name).join(" · ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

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
