import Link from "next/link";
import { Shell } from "@/components/Shell";
import { AskBox } from "@/components/AskBox";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, MemberName, Seal, Money } from "@/components/prim";
import { AnalystChat } from "@/components/AnalystChat";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { ANALYST_OPENING, METERING, CLERK_PRICE } from "@/lib/content";
import { working, evidenceCount } from "@/lib/working";
import { ME, MEMBER_BY_HANDLE, BRICKS } from "@/lib/seed";
import { REGISTRY } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { NOW, DAY } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

const CAN = [
  ["Break an objective into priced jobs", "Ordered, with dependencies, at prices drawn from what the same type actually settled for."],
  ["Find people from a description", "Ranked on confirmed work, never on profile text, and it names the jobs that put each one where it is."],
  ["Read the market", "Movements in demand, settled pricing and fill speed, by field and by period."],
  ["Assess a venture or a counterparty", "What is proven, what is open, who is attached — and what the record does not hold."],
  ["Act on your instruction", "Post, filter, claim, tag, split, prepare settlement. Every act writes the rows your own would, plus the instruction that authorised it."],
  ["Write things", "Briefs, specifications, tokenomics, artwork. Marked as model output, never as a claim from the record."],
];

const WONT = [
  ["Return anything you are not allowed to see", "Permission rows are read before every retrieval, so consent settings, visibility, category access and your autonomy setting all hold. It stays usable around private rooms without disclosing what is in them."],
  ["Judge a counterparty for you", "It will show you what the record says and let you decide."],
  ["Post anything without you", "Nothing it drafts reaches the Market until you authorise it."],
  ["Compute a figure from too few rows", "Under three settlements it says so instead of printing a median."],
];

type SP = Record<string, string | string[] | undefined>;

export default async function AnalystPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "";
  const hue = SURFACE_HUE.analyst;
  const mine = METERING.filter((m) => m.handle === ME);
  const last30 = mine.filter((m) => m.at > NOW - 30 * DAY);
  /* I4 · two meters, never pooled. The Analyst spends the Analyst's allowance
     and nothing else; the Clerk's calls are counted on their own row. */
  const spent = last30.filter((m) => m.meter === "analyst").reduce((t, m) => t + m.cost, 0);
  const clerkSpent = last30.filter((m) => m.meter === "clerk").reduce((t, m) => t + m.cost, 0);
  const clerkCalls = last30.filter((m) => m.kind === "clerk-call").length;
  const allowance = 240;
  const clerkAllowance = 120;
  const gaps = REGISTRY.filter((t) => t.gap);
  const drafts = (ANALYST_OPENING.find((t) => t.drafts)?.drafts) ?? [];

  const byKind = ["analyst-question", "search", "decomposition", "delegated-action", "route-request"].map((k, i) => ({
    label: k.split("-")[0], value: last30.filter((m) => m.kind === k).reduce((t, m) => t + m.cost, 0),
    hue: [hue.solid, "var(--color-d-it)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)"][i],
  }));

  return (
    <Shell title="Pantara Analyst" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <AskBox allowance={allowance} used={spent} steps={working()} rows={evidenceCount()} examples={[
          "Break this objective into priced jobs",
          "Who has actually delivered audit work?",
          "What does a token opinion cost, and how long does it take?",
          "What is my network missing?",
          "Find me somebody who has settled in three jurisdictions",
        ]} />

        <div id="ask" style={{ scrollMarginTop: 76 }} />
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.6fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="an-grid">
          <div style={{ minWidth: 0 }}>
            <AnalystChat turns={ANALYST_OPENING} drafts={drafts} asked={q} />
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <Label>Your allowance this month</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <SpringNum value={spent} size={32} weight={800} display tone={hue.solid} />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>of {allowance} units</span>
                </div>
                <StackBar height={10} total={allowance} parts={[
                  { label: "spent", value: spent, hue: hue.solid },
                  { label: "left", value: Math.max(0, allowance - spent), hue: "var(--color-sunk)" },
                ]} />
                <Columns height={64} items={byKind} showValues />
                <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  Each question writes a metering row.
                </span>

                {/* I4 · the Clerk's meter sits beside it and is never added to
                    it. A month of questions must not silently eat the cover you
                    were relying on for a call. */}
                <div style={{ display: "grid", gap: 9, paddingTop: 12, borderTop: "1px solid var(--color-line-2)" }}>
                  <Label tone={SURFACE_HUE.clerk.solid}>The Clerk, counted separately</Label>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <SpringNum value={clerkSpent} size={26} weight={800} display tone={SURFACE_HUE.clerk.solid} />
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>of {clerkAllowance} units</span>
                  </div>
                  <StackBar height={8} total={clerkAllowance} parts={[
                    { label: "spent", value: clerkSpent, hue: SURFACE_HUE.clerk.solid },
                    { label: "left", value: Math.max(0, clerkAllowance - clerkSpent), hue: "var(--color-sunk)" },
                  ]} />
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    {clerkCalls} {clerkCalls === 1 ? "call" : "calls"} this month · {CLERK_PRICE.perCall} on opening, {CLERK_PRICE.perMinute} a minute after.
                    Never taken from the allowance above.
                  </span>
                </div>

                <Btn href="/premium" size="sm">See what each plan allows</Btn>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What it can do</Label>
                {CAN.map(([t, d]) => (
                  <div key={t} style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 650 }}>{t}</span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{d}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What it will not do</Label>
                {WONT.map(([t, d]) => (
                  <div key={t} style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 650 }}>{t}</span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{d}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel hue={{ room: "var(--color-delivered-room)" }}>
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-delivered)">Gaps it has flagged</Label>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  Where nothing in the registry fits, it flags a gap.
                </span>
                {gaps.map((g) => (
                  <div key={g.code} style={{ padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 3 }}>
                    <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{g.code}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{g.name}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </aside>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .an-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}
