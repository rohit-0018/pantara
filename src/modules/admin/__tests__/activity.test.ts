// What members do, kept to explore the product (design/41): a page names no ids, a visit or click keeps the person only with their
// analytics consent, a Studio turn is always kept with its tools and failures, the operator's queries add them up, and 180 days is the end.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { routeName, recordVisit, recordTurn, pruneActivity, CLICKS } from "@/core/activity";
import { activitySummary, toolUse, recentTurns, personTrail, topPages, activePeople } from "../activity-queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { isPublic } from "@/core/public-routes";

const turn = (o: Partial<Parameters<typeof recordTurn>[0]["data"]> = {}) => ({ model: "anthropic/claude-haiku-5.5", by: "model", outcome: "answered", ms: 4200, credits: 3, tools: ["planning_rules", "ask_member"], failed: [], refused: [], parts: { text: 1, ask: 1 }, words: 9, files: 0, stopped: false, workspace: 0, preview: false, ...o });
async function thread(personId: string, companyId: string) {
  const id = crypto.randomUUID();
  await db().insertInto("assistant_threads").values({ id, company_id: companyId, person_id: personId, title: "t", screen: "/studio", surface: "studio" }).execute();
  return id;
}

describe("routeName", () => {
  it("drops ids, codes, handles and the query, so screens group and carry nobody's id", () => {
    expect(routeName("/studio/01a22f7a-d16b-7706-a115-6b2018e39973/ai/01a22f7a-d16b-7706-a115-6b2018e39974")).toBe("/studio/:id/ai/:id");
    expect(routeName("/jobs/J-SC4K2P9?tab=money")).toBe("/jobs/:code");
    expect(routeName("/record/harbor-mint-labs")).toBe("/record/:handle");
    expect(routeName("/projects/P-RJ12")).toBe("/projects/:code");
    expect(routeName("/")).toBe("/");
    expect(routeName("/Money/<script>")).toBe("/money/script");
  });
});

describe("a page visit or a click", () => {
  it("keeps the person only with their analytics consent; without it, only the plan", async () => {
    const yes = await makePerson(); const coY = await makeCompany(yes.id);
    const no = await makePerson(); const coN = await makeCompany(no.id);
    await db().insertInto("consents").values({ person_id: yes.id, key: "analytics", allowed: true }).execute();
    await recordVisit({ personId: yes.id, companyId: coY.id }, "page", "/studio");
    await recordVisit({ personId: no.id, companyId: coN.id }, "page", "/studio");
    await recordVisit(null, "page", "/market");
    const rows = await db().selectFrom("activity").select(["person_id", "company_id", "plan", "name"]).where("kind", "=", "page").execute();
    expect(rows).toContainEqual({ person_id: yes.id, company_id: coY.id, plan: "standard", name: "/studio" });
    expect(rows).toContainEqual({ person_id: null, company_id: null, plan: "standard", name: "/studio" });
    expect(rows).toContainEqual({ person_id: null, company_id: null, plan: null, name: "/market" });
  });
  it("the beacon is open to a signed-out visitor (prod 2026-12-01: the proxy sent it to sign in)", () => {
    expect(isPublic("/api/activity")).toBe(true);
  });
  it("only fixed click names exist", () => {
    expect(CLICKS).toContain("studio.preview_open");
    expect(CLICKS.every((c) => /^[a-z]+\.[a-z_]+$/.test(c))).toBe(true);
  });
});

describe("Studio turns, as the operator reads them", () => {
  it("are kept with their tools and failures, added up, listed by what failed, and followed per person", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const t = await thread(p.id, co.id);
    await recordTurn({ personId: p.id, companyId: co.id, threadId: t, surface: "studio", data: turn() });
    await recordTurn({ personId: p.id, companyId: co.id, threadId: t, surface: "studio", data: turn({ tools: ["terminal", "terminal", "write_file"], failed: ["terminal"], workspace: 3, preview: true, ms: 30000 }) });
    await recordTurn({ personId: p.id, companyId: co.id, threadId: t, surface: "project", data: turn({ outcome: "refused", tools: [] }) });
    await db().insertInto("consents").values({ person_id: p.id, key: "analytics", allowed: true }).execute();
    await recordVisit({ personId: p.id, companyId: co.id }, "page", "/studio");

    const s = await activitySummary(7);
    expect(s).toMatchObject({ turns: 3, people: 1, withFailure: 1, refused: 1, workspace: 1, credits: 9 });
    expect(s.pages).toBe(4); // three from the consent test above, one here
    const tools = await toolUse(7);
    expect(tools.find((x) => x.tool === "terminal")).toEqual({ tool: "terminal", used: 2, failed: 1 });
    const failed = await recentTurns(7, "failed");
    expect(failed).toHaveLength(2);
    expect((await recentTurns(7, "slow"))[0]!.data.ms).toBe(30000);
    const trail = await personTrail(p.id, 7);
    expect(trail!.trail.filter((x) => x.kind === "turn")).toHaveLength(3);
    expect(trail!.trail.some((x) => x.kind === "page" && x.what === "/studio")).toBe(true);
    expect((await topPages(7)).pages.find((x) => x.name === "/studio")).toMatchObject({ visits: 3, people: 2 }); // two people consented, one did not
    expect((await activePeople(7)).map((x) => x.person_id)).toContain(p.id);
  });

  it("goes after 180 days", async () => {
    await recordVisit(null, "page", "/old");
    await db().updateTable("activity").set({ at: sql<Date>`now() - interval '181 days'` }).where("name", "=", "/old").execute();
    await recordVisit(null, "page", "/new");
    expect(await pruneActivity()).toBe(1);
    const names = (await db().selectFrom("activity").select("name").execute()).map((r) => r.name);
    expect(names).toContain("/new");
    expect(names).not.toContain("/old");
  });
});
