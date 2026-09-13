import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, MemberName, Seal, Money } from "@/components/prim";
import { AnalystChat } from "@/components/AnalystChat";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { ANALYST_OPENING, METERING } from "@/lib/content";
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

export default function AnalystPage() {
  const hue = SURFACE_HUE.analyst;
  const mine = METERING.filter((m) => m.handle === ME);
  const last30 = mine.filter((m) => m.at > NOW - 30 * DAY);
  const spent = last30.reduce((t, m) => t + m.cost, 0);
  const allowance = 240;
  const gaps = REGISTRY.filter((t) => t.gap);
  const drafts = (ANALYST_OPENING.find((t) => t.drafts)?.drafts) ?? [];

  const byKind = ["analyst-question", "search", "decomposition", "delegated-action", "route-request"].map((k, i) => ({
    label: k.split("-")[0], value: last30.filter((m) => m.kind === k).reduce((t, m) => t + m.cost, 0),
    hue: [hue.solid, "var(--color-d-it)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)"][i],
  }));

  return (
    <Shell title="Pantara Analyst" sub="It answers from work that actually finished" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 20, maxWidth: 780 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 9, width: "fit-content", height: 32, padding: "0 14px", borderRadius: 99, background: "rgba(255,255,255,.1)", fontSize: 13, fontWeight: 600 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: hue.solid }} />
              Every claim names the rows behind it
            </span>
            <h1 className="display display-tight" style={{ fontSize: "clamp(32px, 5.6vw, 72px)" }}>
              Say what you want<br />in a sentence.
            </h1>
            <p style={{ fontSize: 17, color: "var(--color-oink-2)", lineHeight: 1.5, maxWidth: "50ch" }}>
              It turns an objective into an ordered set of priced jobs, finds people on what they have
              finished rather than what they claim, and tells you plainly when the record cannot answer.
            </p>
          </div>
        </Room>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.6fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="an-grid">
          <div style={{ minWidth: 0 }}>
            <AnalystChat turns={ANALYST_OPENING} drafts={drafts} />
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
                  Every question writes a metering row against you. Your tier's allowance is measured against
                  those rows and nothing else.
                </span>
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
                  Where a request fits no existing work type, it writes a flagged row rather than forcing the
                  request into a type that does not fit. New types are admitted through a governed route, not
                  at posting time.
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
