import { describe, it, expect } from "vitest";
import { consequence } from "../work-consequence";
import { OVERDUE_GRACE_DAYS } from "../schema";

const DAY = 86400_000;
const now = Date.UTC(2026, 9, 23, 12);
const row = (p: Partial<Parameters<typeof consequence>[0]>) => ({ state: "accepted", deadline: new Date(now + 5 * DAY), handed_on_at: null, mine: true, poster_name: "Tessellate", holder_name: "Northwind", ...p });
const value = (c: ReturnType<typeof consequence>, k: string) => c!.rows.find((r) => r.k === k)?.v;

describe("My Work's 'If you do nothing' says what the rules do, with the dates they use", () => {
  it("a held job before its deadline: the take-back date is the deadline plus the grace", () => {
    // @spec §A job · U3; 27 S-2
    const c = consequence(row({}), now)!;
    expect(c.label).toBe("If you do nothing");
    expect(c.days).toBe(5);
    expect(value(c, "Days remaining")).toBe("5");
    expect(value(c, "Grace after the deadline")).toBe(`${OVERDUE_GRACE_DAYS} days`);
    expect((value(c, "Can be taken back from") as Date).getTime()).toBe(now + (5 + OVERDUE_GRACE_DAYS) * DAY);
    expect(c.says).toContain("Tessellate is told");
    expect(c.says).toContain("not delivered on your record");
  });

  it("past the deadline and the grace, the poster may take it back now; the poster's card says so to them", () => {
    const late = { deadline: new Date(now - (OVERDUE_GRACE_DAYS + 1) * DAY) };
    const held = consequence(row(late), now)!;
    expect(held.days).toBe(-(OVERDUE_GRACE_DAYS + 1));
    expect(value(held, "Days past")).toBe(String(OVERDUE_GRACE_DAYS + 1));
    expect(held.says).toBe("Tessellate can take it back now, and that counts as not delivered on your record.");
    expect(consequence(row({ ...late, mine: false }), now)!.says).toMatch(/^You can take it back now\. Any held money goes back to you/);
  });

  it("a hand-on after the deadline starts the grace from the hand-on, as takeBack does", () => {
    const c = consequence(row({ deadline: new Date(now - 10 * DAY), handed_on_at: new Date(now - DAY) }), now)!;
    expect((value(c, "Can be taken back from") as Date).getTime()).toBe(now - DAY + OVERDUE_GRACE_DAYS * DAY);
    expect(c.says).toContain("overdue");
  });

  it("no deadline never goes overdue; an open job expires at its deadline; delivered and disputed wait on people; ended has none", () => {
    expect(consequence(row({ deadline: null }), now)!.says).toContain("never goes overdue");
    expect(consequence(row({ deadline: null }), now)!.days).toBeNull();
    const open = consequence(row({ state: "open", mine: false }), now)!;
    expect(open.says).toContain("expires");
    expect((value(open, "Comes off the market") as Date).getTime()).toBe(now + 5 * DAY);
    expect(consequence(row({ state: "delivered" }), now)!.says).toContain("neither of you can confirm for the other");
    expect(consequence(row({ state: "disputed" }), now)!.label).toBe("What is frozen");
    for (const state of ["confirmed", "paid", "withdrawn", "expired", "handed_back"]) expect(consequence(row({ state }), now)).toBeNull();
  });
});
