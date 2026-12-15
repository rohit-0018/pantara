// @spec Checklist 14-15 · the ask that stands with Agree and Decline for the other side, Take it back for the side that asked, and every change
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/jobs", () => ({ decideChangeAction: async () => ({ ok: true }), withdrawChangeAction: async () => ({ ok: true }), askChangeAction: async () => ({ ok: true }) }));

import { Changes } from "../ui/job/Changes";
import type { JobChange } from "../change-queries";

const at = new Date("2026-12-15T10:00:00Z");
const open: JobChange = { id: "c1", state: "proposed", at, decidedAt: null, mine: false, by: "Acme", note: "The bridge doubled", criteria: null, lines: [{ term: "price", from: "£1,000", to: "£1,200" }] };
const past: JobChange = { id: "c0", state: "agreed", at, decidedAt: at, mine: true, by: "Me", note: null, criteria: null, lines: [{ term: "deadline", from: "2026-12-16", to: "2026-12-25" }] };
const gate = { ok: true as const };

describe("the Changes panel", () => {
  it("the other side answers; the side that asked takes it back; the price is kept when the money is held; every change is listed", () => {
    const them = renderToStaticMarkup(<Changes jobId="j" changes={[open, past]} canAsk priceLocked={null} criteria={["Done"]} gate={gate} />);
    for (const w of ["Acme asks", "£1,000", "£1,200", "The bridge doubled", "Agree", "Decline", "Agreed", "deadline 2026-12-16 → 2026-12-25", "asked by you"]) expect(them, w).toContain(w);
    expect(them).not.toContain("Ask for a change"); // answer the standing ask first
    const mine = renderToStaticMarkup(<Changes jobId="j" changes={[{ ...open, mine: true }]} canAsk priceLocked="The money is held at the current price, so the price stays." criteria={["Done"]} gate={gate} />);
    for (const w of ["You asked", "Take it back", "Ask for something else instead", "The money is held at the current price"]) expect(mine, w).toContain(w);
    expect(mine).not.toContain("New price");
    expect(renderToStaticMarkup(<Changes jobId="j" changes={[]} canAsk={false} priceLocked={null} criteria={[]} gate={gate} />)).toContain("its terms no longer change");
  });
});
