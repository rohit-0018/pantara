// @spec Checklist 45 · each pot shows its size and what's committed, held, spent and left, the credits its plan used, and a warning at 80%
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({ setPotAction: async () => ({ ok: true }), removePotAction: async () => ({ ok: true }), undoPotChangeAction: async () => ({ ok: true }), setManagerLimitAction: async () => ({ ok: true }) }));

import { Pots, potsLine } from "../ui/Pots";
import { potFigures } from "../pots";

const now = new Date("2026-12-14T12:00:00Z");
const figures = potFigures({ sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, createdAt: now }, [{ price: 22000n, currency: "GBP", state: "open", postedAt: now, hold: null }], now);
const read = {
  pots: [{ id: "p1", name: "Marketing", planId: "pl", planTitle: "Launch the cafe", period: "month" as const, carryOver: false, currency: "GBP", askAbove: 0n, figures, credits: 75 }],
  total: { GBP: { size: 30000n, used: figures.used, left: figures.left } }, free: [], hasRest: false, managersUpTo: { minor: 0n, currency: "GBP" },
  changes: [{ id: "e1", at: now, name: "pot.set", says: "Set up the pot “Marketing”", who: "Sam", undone: false }],
};
const gate = () => ({ ok: true as const });

describe("the Budget pots fold", () => {
  it("shows the pot's columns, its credits and the warning, the total on the line, and Undo for the owner only", () => {
    const html = renderToStaticMarkup(<Pots projectId="x" read={read} canSet isOwner gate={gate} />);
    for (const w of ["Marketing", "Launch the cafe", "£300 a month", "Committed", "£246.40", "Held", "Spent", "Left", "£53.60", "Credits used", "75", "82% used", "Pantara asks before every spend.", "Set up the pot “Marketing”", "Undo", "Managers may set a pot"]) expect(html, w).toContain(w);
    expect(potsLine(read)).toBe("£53.60 left of £300");
    const manager = renderToStaticMarkup(<Pots projectId="x" read={read} canSet isOwner={false} gate={gate} />);
    expect(manager).not.toContain("Undo"); expect(manager).not.toContain("Managers may set a pot"); expect(manager).toContain("Change");
    expect(potsLine({ ...read, pots: [], total: {} })).toBe("No pots yet · Pantara asks before every spend");
  });
  it("tells a viewer why there are no controls, and gives a phone 44 px to touch (QA 15 Dec Q15-13, Q15-19)", () => {
    const why = "A viewer reads; ask an owner or a manager to act for the company.";
    const html = renderToStaticMarkup(<Pots projectId="x" read={read} canSet={false} isOwner={false} gate={() => ({ ok: false as const, why })} />);
    expect(html).toContain(why);
    expect(html).not.toContain("<button");
    expect(renderToStaticMarkup(<Pots projectId="x" read={read} canSet isOwner gate={gate} />)).toContain("max-md:[&amp;_summary]:min-h-11");
  });
  it("says the page's reason once across sections, and why when the member may act but not here (QA 15 Dec Q15-13)", async () => {
    const { sayOnce } = await import("@/core/authz");
    const why = "A viewer reads; ask an owner or a manager to act for the company.", gateOnce = sayOnce({ ok: false, why });
    const twice = renderToStaticMarkup(<><Pots projectId="x" read={read} canSet={false} isOwner={false} gate={gateOnce} /><Pots projectId="y" read={read} canSet={false} isOwner={false} gate={gateOnce} /></>);
    expect(twice.split(why).length - 1).toBe(1);
    expect(renderToStaticMarkup(<Pots projectId="x" read={read} canSet={false} isOwner={false} gate={gate} />)).toContain("Only an owner or a manager of the project&#x27;s company sets its pots.");
  });
  it("a viewer reads the reason once, in what the page shows first, not in a form they never see (QA 15 Dec R-13)", async () => {
    const { sayOnce } = await import("@/core/authz");
    const { WhyNot } = await import("@/ui/WhyNot");
    const why = "A viewer reads; ask an owner or a manager to act for the company.", gate = sayOnce({ ok: false, why });
    const lead = gate(); // as the project page takes it, under the head
    const html = renderToStaticMarkup(<>{!lead.ok && <WhyNot why={lead.why} />}<Pots projectId="x" read={read} canSet={false} isOwner={false} gate={gate} /></>);
    const visible = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'");
    expect(visible.split(why).length - 1).toBe(1);
  });
});
