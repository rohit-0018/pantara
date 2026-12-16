// @spec Checklist 46 · QA 15 Dec Q15-7: one to-do list; Home, My Work and the project's "Waiting on you" count the same work
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { needsNow, toDoOf, type WorkLike } from "@/modules/assistant/home";
import { NeedsNow } from "@/modules/assistant/ui/home/NeedsNow";
import { planFigures, nowOf } from "../plan-figures";
import type { ProjectView } from "../project-queries";
import type { Brick } from "../workspace-queries";

const brick = (seq: number, title: string, o: Partial<Brick> = {}) => ({ planId: "p", seq, title, price: "60000", currency: "GBP", after: [], criteria: ["Done"], scope: null, postedJobId: null, capital: null, hue: { solid: "#000", room: "#fff", deep: "#000" }, fieldName: "Research", fieldId: "RS", jobState: null, ...o }) as unknown as Brick;
const job = (id: string, title: string): WorkLike => ({ id, code: `J-${id}`, title, state: "delivered", deadline: null, move: "confirm it is done", waitsOn: null, overdue: false });

// one project: a plan job handed in, a job added to the project handed in, the owner's own job, and work a Rule put on the list
const bricks = [brick(1, "Logo", { postedJobId: "j1", jobState: "delivered" }), brick(2, "Open a business bank account", { yours: { done: false } } as Partial<Brick>)];
const p = { isOwner: true, jobs: [{ id: "j1", title: "Logo", state: "delivered" }, { id: "j2", title: "Menu copy", state: "delivered" }], figures: { ready: 0, waiting: 0, held: 0, closed: 0, total: 2, stopped: 0 } } as unknown as ProjectView;
const yours = [{ planId: "p", seq: 2, title: "Open a business bank account", projectCode: "P-1", projectTitle: "Cafe" }];
const rules = [{ ruleId: "r1", title: "Fix the site", heldWhy: null, projectCode: "P-1", projectTitle: "Cafe" }];
const late = Array.from({ length: 6 }, (_, i) => ({ ...job(`l${i}`, `Late ${i}`), overdue: true, deadline: new Date(Date.now() - (i + 1) * 3600_000) }));

describe("one to-do list", () => {
  it("Home, My Work's Yours to do and the project's Waiting on you agree on the same work", () => {
    const home = needsNow({ overdue: [], toMove: [job("j1", "Logo"), job("j2", "Menu copy")], next: [] }, { messages: 0, notices: 0, owed: [], yours, rules });
    const plan = planFigures([{ planId: "p", at: "now", done: [], market: [], bricks }], [], p.jobs.filter((j) => j.state === "delivered"));
    const now = nowOf(p, plan, 0, rules.length);
    expect(home.rows.map((r) => r.kind)).toEqual(["move", "move", "rule", "yours"]);
    expect(now).toMatchObject({ confirm: 2, yours: 1, rules: 1, waiting: home.rows.length }); // j1 counted once, j2 added directly
    expect(plan.names.waiting).toEqual(["Logo", "Menu copy"]);
    const work = toDoOf({ yours, rules });
    expect(work).toEqual(home.rows.filter((r) => r.kind === "rule" || r.kind === "yours"));
    // a busy Home still reaches them, and My Work draws them
    expect(needsNow({ overdue: late, toMove: [], next: [] }, { messages: 0, notices: 0, owed: [], yours, rules }, new Date(), 6).rows.filter((r) => r.kind === "rule" || r.kind === "yours")).toEqual(work);
    const html = renderToStaticMarkup(<NeedsNow rows={work} />);
    for (const w of ["Yours to do · Cafe", "A Rule suggests it · Cafe", "/projects/P-1#run", "/projects/P-1#rules"]) expect(html, w).toContain(w);
  });
});
