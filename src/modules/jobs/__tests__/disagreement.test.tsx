import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import { Disagreement } from "../ui/job/Disagreement";

const base = { raisedBy: "R26 Works", against: "Kestrel Audits", at: "23 Oct 2026", decided: null, held: true, roomHref: "/inbox/r" };
const say = (over: Partial<Parameters<typeof Disagreement>[0]> = {}) => renderToStaticMarkup(<Disagreement {...base} reason="The docs miss failover." outside={false} {...over} />);

describe("the disagreement on a disputed job (pantara1 brick)", () => {
  it("the two sides read the poster's reason and the three money endings; a stranger reads only that a person decides", () => {
    const side = say();
    expect(side).toContain("The docs miss failover.");
    expect(side).toMatch(/Release.*Refund.*Split/s);
    expect(side).toContain("Never decided automatically.");
    const stranger = say({ reason: null, outside: true, roomHref: null });
    expect(stranger).not.toContain("failover");
    expect(stranger).not.toMatch(/Refund|Split|held money/);
    expect(stranger).toContain("Never decided automatically.");
  });

  it("with nothing held the endings are whose account stands; once decided it says the outcome and the reason", () => {
    expect(say({ held: false })).toContain("The poster&#x27;s account");
    const done = say({ decided: { decision: "split", reason: "Half was met", at: "24 Oct 2026", noMoney: false } });
    expect(done).toContain("Decided: split between the two.");
    expect(done).toContain("Half was met.");
    expect(done).not.toContain("the room"); // nothing more to add once it is decided
  });
});
