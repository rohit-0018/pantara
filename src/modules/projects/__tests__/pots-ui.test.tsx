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
});
