import { describe, expect, it } from "vitest";
import { inWords, needsNow, type WorkLike } from "../home";

const now = new Date("2026-11-23T12:00:00Z");
const h = (n: number) => new Date(+now + n * 3600_000);
const row = (id: string, o: Partial<WorkLike> = {}): WorkLike => ({ id, code: `J-${id}`, title: `Job ${id}`, state: "accepted", deadline: null, move: null, waitsOn: null, overdue: false, ...o });
const none = { messages: 0, notices: 0, owed: [] };

describe("Home: needs you now", () => {
  // @spec Kirill review 2026-11-22 · Home should surface overdue items
  it("puts late work first, the longest late at the top, then the member's moves, then what falls due within a week", () => {
    const { rows } = needsNow({
      overdue: [row("a", { deadline: h(-5), overdue: true, waitsOn: "Acme to deliver" }), row("b", { deadline: h(-50), overdue: true, move: "confirm" })],
      toMove: [row("c", { move: "deliver" }), row("d", { deadline: h(3), move: "fund £1,200" }), row("b", { deadline: h(-50), overdue: true, move: "confirm" })],
      next: [row("e", { deadline: h(24 * 10), waitsOn: "Acme to deliver" }), row("f", { deadline: h(30), waitsOn: "Acme to confirm" }), row("d", { deadline: h(3), move: "fund £1,200" })],
    }, none, now);
    expect(rows.map((r) => [r.key, r.kind])).toEqual([["b", "late"], ["a", "late"], ["d", "move"], ["c", "move"], ["f", "soon"]]);
    expect(rows[0]).toMatchObject({ what: "Your move: confirm", when: "2 days late", href: "/jobs/J-b" });
    expect(rows[1]).toMatchObject({ what: "Waiting on Acme to deliver", when: "5 hours late" });
    expect(rows[2]).toMatchObject({ what: "Your move: fund £1,200", when: "due in 3 hours" });
    expect(rows[3]!.when).toBeNull(); // a move with no deadline has no clock, and comes after the dated ones
  });

  it("adds unread messages, notices and money owed after the work, and says how many more there are past the cap", () => {
    const { rows, more } = needsNow({ overdue: [], toMove: [row("a", { move: "deliver" })], next: [] },
      { messages: 2, notices: 1, owed: [{ minor: 420000n, currency: "GBP" }, { minor: 0n, currency: "USD" }] }, now, 3);
    expect(rows.map((r) => r.kind)).toEqual(["move", "messages", "notices"]);
    expect(rows[1]).toMatchObject({ title: "2 unread messages", href: "/inbox" });
    expect(more).toBe(1); // the GBP owed row; a currency owing nothing is no row
  });

  it("is empty when nothing needs the member", () => {
    expect(needsNow({ overdue: [], toMove: [], next: [] }, none, now)).toEqual({ rows: [], more: 0 });
  });

  it("says a span in minutes, hours or days", () => {
    expect(inWords(20 * 60_000)).toBe("20 min");
    expect(inWords(3600_000)).toBe("1 hour");
    expect(inWords(30 * 3600_000)).toBe("1 day");
    expect(inWords(-3 * 86400_000)).toBe("3 days");
  });
});

describe("Home: the owner's own jobs", () => {
  // @spec Checklist 46 · the to-do list: Home lists the owner's own jobs beside the job moves, each to its project
  it("lists them after the member's moves and before what falls due, each to its project's run", () => {
    const { rows } = needsNow({ overdue: [], toMove: [row("c", { move: "confirm" })], next: [row("f", { deadline: h(30), waitsOn: "Acme to confirm" })] },
      { ...none, yours: [{ planId: "p1", seq: 2, title: "Open a business bank account", projectCode: "P-AB", projectTitle: "Bookkeeping in Leeds" }] }, now);
    expect(rows.map((r) => r.kind)).toEqual(["move", "yours", "soon"]);
    expect(rows[1]).toMatchObject({ key: "yours-p1-2", href: "/projects/P-AB#run", title: "Open a business bank account", what: "Yours to do · Bookkeeping in Leeds", when: null });
  });

  it("still shows a Yours row and a Rule row when late and Your-move jobs fill the six (QA 15 Dec Q15-7)", () => {
    const late = Array.from({ length: 6 }, (_, i) => row(`l${i}`, { deadline: h(-i - 1), overdue: true, move: "confirm" }));
    const { rows, more } = needsNow({ overdue: late, toMove: [row("m", { move: "fund" })], next: [] }, { ...none,
      rules: [{ ruleId: "r1", title: "Fix the site", heldWhy: null, projectCode: "P-R", projectTitle: "Rules" }],
      yours: [{ planId: "p1", seq: 2, title: "Open a business bank account", projectCode: "P-AB", projectTitle: "Bookkeeping" }] }, now, 6);
    expect(rows.map((r) => r.kind)).toEqual(["late", "late", "late", "move", "rule", "yours"]);
    expect(more).toBe(3);
  });

  it("gives each kind a slot in turn: two Rule rows and two Yours rows all show beside the late jobs (QA 15 Dec Q15-7)", () => {
    const late = Array.from({ length: 6 }, (_, i) => row(`l${i}`, { deadline: h(-i - 1), overdue: true, move: "confirm" }));
    const rules = [1, 2].map((i) => ({ ruleId: `r${i}`, title: `Rule work ${i}`, heldWhy: null, projectCode: "P-R", projectTitle: "Rules" }));
    const yours = [1, 2].map((i) => ({ planId: "p1", seq: i, title: `Own job ${i}`, projectCode: "P-AB", projectTitle: "Bookkeeping" }));
    const { rows, more } = needsNow({ overdue: late, toMove: [], next: [] }, { ...none, rules, yours }, now, 6);
    expect(rows.map((r) => r.key)).toEqual(["l5", "l4", "rule-r1", "rule-r2", "yours-p1-1", "yours-p1-2"]);
    expect(more).toBe(4);
  });
});

describe("Home: projects, live", () => {
  // @spec Kirill review 2026-11-22 · Home should surface diagrams and live status
  it("marks a step late when its date has passed and it is still live; a dispute is not lateness", async () => {
    const { projectsLive } = await import("../home");
    const t = +now;
    const [p] = projectsLive([{ id: "p", code: "P-A", title: "Launch", done: 2, due: new Date(t + 86400_000), jobs: [
      { id: "a", title: "A", state: "accepted", dueAt: t - 1000 }, { id: "b", title: "B", state: "disputed", dueAt: t - 1000 }, { id: "c", title: "C", state: "open", dueAt: t + 1000 }, { id: "d", title: "D", state: "open", dueAt: null },
    ] }], () => "24 Nov", t);
    expect(p!.jobs.map((j) => j.late)).toEqual([true, false, false, false]);
    expect(p!.due).toBe("24 Nov");
  });
});

describe("Home: work a Rule put on the to-do list", () => {
  // @spec Checklist 7.2, 43 · Suggest the work: it goes on the to-do list; work a limit held back says Pantara asks first
  it("lists it after the member's moves and before the owner's own jobs, each to its project's Rules", () => {
    const { rows } = needsNow({ overdue: [], toMove: [row("c", { move: "confirm" })], next: [] },
      { ...none, yours: [{ planId: "p1", seq: 2, title: "Open a business bank account", projectCode: "P-AB", projectTitle: "Cafe" }],
        rules: [{ ruleId: "r1", title: "Fix the problems on cafe.co.uk", heldWhy: null, projectCode: "P-AB", projectTitle: "Cafe" }, { ruleId: "r2", title: "Get cafe.co.uk named", heldWhy: "It does not fit in what is left in the pot.", projectCode: "P-AB", projectTitle: "Cafe" }] }, now);
    expect(rows.map((r) => r.kind)).toEqual(["move", "rule", "rule", "yours"]);
    expect(rows[1]).toMatchObject({ key: "rule-r1", href: "/projects/P-AB#rules", title: "Fix the problems on cafe.co.uk", what: "A Rule suggests it · Cafe" });
    expect(rows[2]).toMatchObject({ what: "Pantara asks first · Cafe" });
  });
});
