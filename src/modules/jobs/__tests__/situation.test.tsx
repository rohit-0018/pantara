import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import { JobSituation } from "../ui/JobSituation";

const tz = { timezone: "Europe/London", dateFormat: "d MMM yyyy" } as never;
const job = (over: Record<string, unknown> = {}) => ({ code: "J-FEAAAC2", state: "paid", price: 120000n, currency: "GBP", deadline: null, poster_name: "R26 Works", holder_name: "Kestrel Audits", viewerIsPoster: false, viewerIsHolder: false, withdrawn_reason: null, paymentTerms: { hold: "on_accept" }, ...over });
const facts = { repostCode: null, disputedBy: null, disputedAt: null, invoiceNumber: null, iConfirmed: false, posterTicked: true, holderTicked: true, confirmedBy: [], endedAt: null };
const hold = { state: "released", amount: 120000n, currency: "GBP", payee_minor: 117000n, fee_minor: 3000n, rail_release_ref: "r" as string | null, releasePending: false };
const say = (j: ReturnType<typeof job>, h: typeof hold | null) => renderToStaticMarkup(<JobSituation job={j} hold={h} facts={facts} tz={tz} />);

describe("a job's sentence tells a stranger nothing about its money (26 C-9; DEVIATIONS 2026-10-17)", () => {
  it("a settled job reads as done to a stranger, with no amount released; the sides read the money", () => {
    const stranger = say(job(), null);
    expect(stranger).toContain("both sides confirmed the work");
    expect(stranger).not.toMatch(/released|£|paid/);
    expect(say(job({ state: "confirmed" }), null)).not.toMatch(/released|£/);
    expect(say(job({ viewerIsHolder: true }), hold)).toContain("released to you");
  });

  it("a job handed back says nothing to a stranger about whether money was held", () => {
    const stranger = say(job({ state: "handed_back" }), null);
    expect(stranger).toContain("Handed back by Kestrel Audits");
    expect(stranger).not.toMatch(/money|£|Re-post/);
    expect(say(job({ state: "handed_back", viewerIsPoster: true, paymentTerms: { hold: "none" } }), null)).toContain("No money was held");
  });
});

describe("a release waiting on the operator says when to expect it (26 C-32)", () => {
  it("the payee reads how long the confirmation takes", () => {
    const held = { ...hold, state: "released", rail_release_ref: null, releasePending: true };
    expect(say(job({ state: "confirmed", viewerIsHolder: true }), held)).toContain("an operator confirms it within two working days");
  });
});
