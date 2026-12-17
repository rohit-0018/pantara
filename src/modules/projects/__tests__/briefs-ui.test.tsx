// @spec Checklist 38, 39, 61 · briefs and alerts at the top of the project: the weekly brief with every line linked, the daily switch, the alerts
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/briefs", () => ({ setBriefsAction: async () => ({ ok: true }), setAlertAction: async () => ({ ok: true }) }));

import { Briefs } from "../ui/Briefs";
import { alertSettings, ALERTS } from "../briefs";
import type { BriefsRead } from "../brief-queries";

const at = new Date("2026-12-14T07:00:00Z");
const read = (o: Partial<BriefsRead> = {}): BriefsRead => ({
  projectId: "00000000-0000-0000-0000-000000000001", code: "P-CAFE1", canSet: true, telegram: false,
  weekly: { kind: "weekly", on: true, latest: { period: "2026-W51", at, lines: [
    { section: "results", text: "Done: Menu photos", href: "/jobs/J-100" },
    { section: "money", text: "Everything: £0.00 spent, £0.00 held, £388.00 left of £500.00 this month", href: "/projects/P-CAFE1#pots" },
    { section: "next", text: "Due Mon 21 Dec: Logo", href: "/jobs/J-101" },
  ] } },
  daily: { kind: "daily", on: false, latest: null },
  alerts: alertSettings([]).map((a) => ({ ...a, label: ALERTS[a.kind].label, says: ALERTS[a.kind].says, needs: ALERTS[a.kind].needs ?? null })),
  recent: [{ title: "Logo is late", href: "/jobs/J-101", at }],
  ...o,
});

describe("the Briefs section", () => {
  it("shows the latest weekly brief by section, each line a link to its source, and the switches for the owner", () => {
    const html = renderToStaticMarkup(<Briefs read={read()} />);
    expect(html).toContain('id="briefs"');
    for (const s of ["Results", "Money", "Next week"]) expect(html).toContain(s);
    expect(html).toContain('href="/jobs/J-100"');
    expect(html).toContain('href="/projects/P-CAFE1#pots"');
    expect(html).toContain("Switch on the daily brief");
    expect(html).toContain("Switch off the weekly brief");
    expect(html).toContain("Alerts · 4 on");
    expect(html).toContain("Needs Xero or QuickBooks connected");
    expect(html).toContain("Needs Google reviews connected");
    expect(html).toContain("Link Telegram");
    expect(html).toContain("Logo is late");
  });
  it("says why not to anyone but the owner, and what comes first when no brief is written yet", () => {
    const html = renderToStaticMarkup(<Briefs read={read({ canSet: false, telegram: true, weekly: { kind: "weekly", on: true, latest: null } })} />);
    expect(html).toContain("Only an owner changes a project&#x27;s briefs and alerts.");
    expect(html).not.toContain("Switch on the daily brief");
    expect(html).toContain("Your first weekly brief comes on Monday morning");
    expect(html).toContain("and on your Telegram");
    expect(renderToStaticMarkup(<Briefs read={null} />)).toBe("");
  });
});
