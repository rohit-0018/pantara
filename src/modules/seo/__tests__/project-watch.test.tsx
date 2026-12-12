// @spec client call 2026-12-07 · always-on monitoring, switched from the project: its own website and the brand whose website that is
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { watchSite } from "../acts/watch";
import { projectWatchOf, watchLine } from "../project-watch";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
vi.mock("@/app/_actions/seo", () => ({ watchSiteAction: async () => ({ ok: true }), setWeeklyAction: async () => ({ ok: true }) }));
import { ProjectWatch } from "../ui/ProjectWatch";

async function house(plan: "house" | "standard" = "house") { const p = await makePerson(); const co = await makeCompany(p.id, { plan }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
const scanned = (me: Awaited<ReturnType<typeof house>>, site: string) => db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.co.id, requested_by: me.p.id, site, markets: "[]", state: "done", done_at: new Date(), findings: JSON.stringify({ findings: [], score: 0 }) }).execute();
const draw = (w: Awaited<ReturnType<typeof projectWatchOf>>, when = { site: null as string | null, brand: null as string | null }) => renderToStaticMarkup(<ProjectWatch w={w} when={when} gate={{ ok: true }} />);

describe("a project's weekly checks", () => {
  it("offers the switch for the project's own website once it was checked, at the address that was checked", async () => {
    const me = await house();
    const before = await projectWatchOf(me.co.id, "https://shop.example.com/about");
    expect(before.site).toMatchObject({ host: "shop.example.com", checked: false, next: null });
    expect(draw(before)).toContain("Check it once first");
    await scanned(me, "https://www.shop.example.com/"); await scanned(me, "https://other.example.com/");
    const ready = await projectWatchOf(me.co.id, "https://shop.example.com/about");
    expect(ready.site).toMatchObject({ url: "https://www.shop.example.com/", checked: true, next: null });
    expect(draw(ready)).toContain("Check every week");
    expect(await watchSite({ site: ready.site!.url, on: true }, { actor: me.actor })).toMatchObject({ ok: true });
    const on = await projectWatchOf(me.co.id, "https://shop.example.com/about");
    expect(on.site!.next).toBeInstanceOf(Date);
    expect(watchLine(on, { site: "18 Dec", brand: null })).toBe("shop.example.com next 18 Dec");
    expect(draw(on, { site: "18 Dec", brand: null })).toContain("Stop");
  });

  it("shows the brand whose website it is, never another of the company's, and never another company's", async () => {
    const me = await house(), them = await house();
    const brand = async (co: string, name: string, domain: string) => { const id = uuidv7(); await db().insertInto("ai_vis_projects").values({ id, company_id: co, name }).execute(); await db().insertInto("ai_vis_brands").values({ id: uuidv7(), company_id: co, project_id: id, name, is_target: true, domains: [domain], aliases: [] }).execute(); return id; };
    await brand(me.co.id, "Other", "other.example.com"); const mine = await brand(me.co.id, "Shop", "www.shop.example.com"); await brand(them.co.id, "Theirs", "rival.example.com");
    expect((await projectWatchOf(me.co.id, "https://shop.example.com"))!.brand).toMatchObject({ id: mine, name: "Shop", prompts: 0, next: null });
    const none = await projectWatchOf(me.co.id, "https://rival.example.com");
    expect(none.brand).toBeNull();
    expect(draw(none)).toContain("Set it up");
  });

  it("says what is missing: no address, and a plan without it", async () => {
    const me = await house(), free = await house("standard");
    const bare = await projectWatchOf(me.co.id, null);
    expect(bare).toMatchObject({ site: null, brand: null });
    expect(draw(bare)).toContain("No website address");
    const off = await projectWatchOf(free.co.id, "https://shop.example.com");
    expect(off.included).toBe(false);
    expect(watchLine(off, { site: null, brand: null })).toBe("Part of House");
    expect(draw(off)).toContain("See House");
    expect(draw(off)).not.toContain("Check every week");
  });
});
