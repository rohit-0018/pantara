// @spec QA 15 Dec Q15-17 · 16 Dec M-2 · the plan page counts no You job among those to post or price
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PlanRail } from "../ui/PlanRail";

const brick = (seq: number, more: object) => ({ seq, title: `Job ${seq}`, price: null, currency: "GBP", fieldId: "GN", fieldName: "General", postedJobId: null, ...more });

describe("the plan page's Ready to post", () => {
  it("leaves the owner's own jobs out of what is to post and to price", () => {
    const board = { planId: "p", state: "draft", budget: null, posted: 0, total: 3, unpriced: [], bricks: [brick(1, { price: "100000" }), brick(2, { yours: { done: false, ready: [], links: [] } }), brick(3, { yours: { done: false, ready: [], links: [] } })] };
    const html = renderToStaticMarkup(<PlanRail board={board as never} studioHref="/studio" />);
    expect(html).toContain("of 1");
    expect(html).not.toMatch(/jobs? to price/);
  });
});

// @spec QA 16 Dec 4 · design/11: a viewer reads the jobs; only the controls give way to the reason
describe("a draft plan for a viewer", () => {
  it("lists every job read-only, with the reason in place of the form", async () => {
    const { PlanBoard } = await import("../ui/PlanBoard");
    const { actorFor, makeCompany, makePerson } = await import("../../../../tests/setup/helpers");
    const p = await makePerson(); const co = await makeCompany(p.id); const v = await makePerson();
    const { db } = await import("@/core/db/client");
    await db().insertInto("memberships").values({ person_id: v.id, company_id: co.id, role: "viewer" } as never).execute().catch(() => {});
    const viewer = await actorFor(v.id, co.id, "viewer");
    const row = (seq: number, title: string) => ({ seq, title, fieldId: "GN", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null });
    const html = renderToStaticMarkup(<PlanBoard plan={{ id: "p", objective: "A cafe", rows: [row(1, "Shop fit-out"), row(2, "Menu")] as never, estimate: { priced: {} } as never, state: "draft", updated_at: new Date() }} fields={[]} types={[]} hues={{}} actor={viewer} aiSeqs={[]} />);
    expect(html).toContain("Shop fit-out");
    expect(html).toContain("Menu");
    expect(html).not.toContain("Save the plan");
    expect(html).toMatch(/owner or a manager/);
  });
});
