import { describe, it, expect } from "vitest";
import { projectSpan, sequence, nextAsks } from "../glance";

const NOW = Date.UTC(2026, 10, 20);
const d = (day: number) => new Date(Date.UTC(2026, 10, day));
const row = (code: string, state: string, derived: string, over: Record<string, unknown> = {}) => ({
  code, title: `Title ${code}`, state, derived, step: 0, deadline: null as Date | null, posted_at: d(1) as Date | null, accepted_at: null as Date | null,
  delivered_at: null as Date | null, confirmed_at: null as Date | null, paid_at: null as Date | null, ...over,
});

describe("the project at a glance", () => {
  it("spans from the first post to the last due date of work still to do, and counts what is late", () => {
    // Kirill 2026-11-22: the head shows the project's timeline
    const rows = [row("A", "paid", "done", { deadline: d(30) }), row("B", "accepted", "running", { posted_at: d(3), deadline: d(24) }), row("C", "open", "blocked", { deadline: d(22) }), row("D", "withdrawn", "ended", { deadline: d(40) })];
    expect(projectSpan(rows, NOW)).toEqual({ from: d(1), to: d(24), daysLeft: 4, overdue: 0 });
    expect(projectSpan(rows, +d(23))!.overdue).toBe(1);
    expect(projectSpan(rows, +d(25) + 1)!.daysLeft).toBe(-1);
    expect(projectSpan([], NOW)).toBeNull();
  });

  it("puts the work in sequence: closed oldest first, then in hand, then next by step and due date; ended work is left out", () => {
    const rows = [
      row("N2", "open", "blocked", { step: 1, deadline: d(25) }), row("N1", "open", "open", { step: 0, deadline: d(28) }),
      row("H", "delivered", "running", { accepted_at: d(5), delivered_at: d(9) }), row("C2", "paid", "done", { confirmed_at: d(8), paid_at: d(10) }),
      row("C1", "confirmed", "done", { confirmed_at: d(6) }), row("X", "expired", "ended"),
    ];
    expect(sequence(rows).map((b) => `${b.kind}:${b.code}:${b.word}`)).toEqual(["done:C1:Closed", "done:C2:Settled", "now:H:Delivered", "next:N1:Open", "next:N2:Waiting"]);
    expect(sequence(rows).find((b) => b.code === "H")!.at).toEqual(d(9));
  });

  it("suggests three next steps from the project's state, the most pressing first", () => {
    const late = [row("A", "accepted", "running", { deadline: d(10) }), row("B", "open", "blocked")];
    expect(nextAsks(late, NOW)).toEqual(["Title A is late. What now?", "What frees Title B?", "What should I post next?"]);
    expect(nextAsks([], NOW)).toEqual(["Break this project into jobs", "What would it cost?", "How long would it take?"]);
    // a project already cut into a plan is never asked to be broken down again (user 2026-11-27)
    expect(nextAsks([], NOW, { bricks: 18, ai: 0, post: 17, unpriced: 1 })).toEqual(["Which of these jobs can Pantara AI make?", "Price the 1 job with no price", "Post the 17 jobs that are ready"]);
    expect(nextAsks([], NOW, { bricks: 5, ai: 2, post: 0, unpriced: 0 })[0]).toBe("Make the 2 jobs Pantara AI can do now");
    // @spec Kirill, Telegram 2026-12-07 · a piece already made is improved, never offered to be made again
    expect(nextAsks([], NOW, { bricks: 1, ai: 0, post: 0, unpriced: 0, made: "Layer-1 blockchain website" })[0]).toBe("Improve the Layer-1 blockchain website");
    expect(nextAsks([row("A", "paid", "done")], NOW)[0]).toBe("Write a wrap-up of this project");
    const long = nextAsks([row("A", "open", "open", { title: "A very long job title that goes on and on" })], NOW)[0]!;
    expect(long).toBe("Who could take A very long job title that…?");
    expect(nextAsks([row("A", "open", "open")], NOW).every((s) => !/[–—]|--/.test(s))).toBe(true);
  });
});
