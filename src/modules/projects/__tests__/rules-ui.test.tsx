// @spec Checklist 7, 8, 12, 43.1 · a Rule says its line, what happens when crossed, what it costs in credits; held work offers a per-job limit
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({ setRuleAction: async () => ({ ok: true }), switchRuleAction: async () => ({ ok: true }), removeRuleAction: async () => ({ ok: true }), putOffRuleWorkAction: async () => ({ ok: true }), undoRuleChangeAction: async () => ({ ok: true }), postRuleWorkAction: async () => ({ ok: true }), setPotAction: async () => ({ ok: true }) }));

import { Rules, rulesLine, creditWords } from "../ui/Rules";
import { potFigures } from "../pots";
import type { RuleView } from "../rule-queries";

const now = new Date("2026-12-14T12:00:00Z");
const rule: RuleView = {
  id: "r1", watch: "ai_mentions", host: "cafe.co.uk", line: 60, action: "start", active: true, says: "AI assistants name cafe.co.uk in at least 60% of answers",
  state: "crossed", found: "named in 42% of answers", checkedAt: now, waiting: true, heldWhy: "Pantara asks before every spend until you set a limit.", job: null,
  work: { title: "Get cafe.co.uk named more often", brief: "Improve the pages.", fieldId: "PR", criteria: ["Pages updated"], priceMinor: 8000n, currency: "GBP", days: 7 },
};
const read = { rules: [rule], changes: [{ id: "e1", at: now, name: "rule.set", says: "Set up the Rule “AI assistants name cafe.co.uk in at least 60% of answers”", who: "Sam", undone: false }] };
const restPot = { id: "p1", name: "Website", planId: null, planTitle: null, period: "month" as const, carryOver: false, currency: "GBP", askAbove: 0n, credits: 0,
  figures: potFigures({ sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, createdAt: now }, [], now) };
const checks = { host: "cafe.co.uk", ai: { on: true, credits: 24 }, site: { on: false } };
const gate = () => ({ ok: true as const });

describe("the Rules fold", () => {
  it("shows the Rule, its last check and credits, the work waiting with the reason, the first-time offer, and Undo for the owner only", () => {
    const html = renderToStaticMarkup(<Rules projectId="x" read={read} canSet isOwner gate={gate} checks={checks} fields={[{ id: "PR", name: "Protocol Engineering" }]} restPot={restPot} />);
    for (const w of ["AI assistants name cafe.co.uk in at least 60% of answers", "Start the work", "Crossed", "named in 42% of answers", "about 24 credits a week", "Waiting on you: Get cafe.co.uk named more often",
      "£89.60 with Pantara", "Pantara did not start it: Pantara asks before every spend", "Post the work", "Not now", "Let Pantara AI spend up to this per job without asking?", "Switch off", "Undo",
      "Add a Rule: keep AI mentions above a line", "Add a Rule: keep the website&#x27;s checks passing", "Rules about reviews come with the Google profile connection"]) expect(html, w).toContain(w);
    expect(rulesLine(read)).toBe("1 on · 1 crossed · 1 waiting on you");
    const manager = renderToStaticMarkup(<Rules projectId="x" read={read} canSet isOwner={false} gate={gate} checks={checks} fields={[]} restPot={restPot} />);
    expect(manager).not.toContain("Undo"); expect(manager).not.toContain("without asking?"); expect(manager).toContain("(owner only)");
    expect(rulesLine({ rules: [], changes: [] })).toBe("No Rules yet");
    expect(creditWords("site_problems", checks)).toContain("which is off");
    expect(creditWords("ai_mentions", { host: null, ai: null, site: null })).toContain("Set them up for this website under Monitoring first");
  });
  it("tells a viewer why there are no controls, and gives a phone 44 px to touch (QA 15 Dec Q15-13, Q15-19)", () => {
    const why = "A viewer reads; ask an owner or a manager to act for the company.";
    const html = renderToStaticMarkup(<Rules projectId="x" read={read} canSet={false} isOwner={false} gate={() => ({ ok: false as const, why })} checks={checks} fields={[]} restPot={restPot} />);
    expect(html).toContain(why);
    expect(html).not.toContain("<button");
    expect(renderToStaticMarkup(<Rules projectId="x" read={read} canSet isOwner gate={gate} checks={checks} fields={[]} restPot={restPot} />)).toContain("max-md:[&amp;_summary]:min-h-11");
  });
});
