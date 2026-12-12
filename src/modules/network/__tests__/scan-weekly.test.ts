// A network scanned again every week (client status 2026-12-07, always-on monitoring: "recurring checks beyond these two").
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ usePathname: () => "/network", useRouter: () => ({ push: () => {}, refresh: () => {} }) })); // ActForm reads the router
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { TIERS } from "@/modules/agent/tiers";
import { watchScans, scanNetwork, countsSaid } from "../acts/scan";
import { runNetworkWatches } from "../jobs";
import { scanWatch, scanView, WATCH_MS } from "../scan-queries";
import { Weekly } from "../ui/Scan";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const DAY = 86_400_000;
async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
const lists = (id: string, field: string, kind: "worked" | "wanted") => db().insertInto("company_fields").values({ company_id: id, field_id: field, kind }).execute();
const notices = (personId: string) => db().selectFrom("notifications").select(["kind", "title", "href"]).where("person_id", "=", personId).where("kind", "=", "network.scan_found").orderBy("created_at").execute();
const weeklies = (companyId: string) => db().selectFrom("network_scans").select("id").where("company_id", "=", companyId).where("weekly", "=", true).execute();

describe("the weekly network scan", () => {
  it("is switched on and off by a member who acts for the company, and the week starts from the press", async () => {
    // @spec client status 2026-12-07 · always-on monitoring: recurring checks beyond these two
    const me = await company("Me");
    const on = await watchScans({ on: "on" }, { actor: me.actor });
    expect(on.ok && on.says).toMatch(/^Your network is scanned every week, next on .+\. You are told when it finds something new\.$/);
    const w = (await scanWatch(me.co.id))!;
    expect(w.person_id).toBe(me.p.id);
    expect(Math.abs(new Date(w.next_at).getTime() - (Date.now() + WATCH_MS))).toBeLessThan(60_000);
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: me.co.id, role: "viewer" }).execute();
    expect((await watchScans({ on: "on" }, { actor: await actorFor(viewer.id, me.co.id, "viewer") })).ok).toBe(false);
    const off = await watchScans({}, { actor: me.actor });
    expect(off.ok && off.says).toBe("Your network is no longer scanned every week.");
    expect(await scanWatch(me.co.id)).toBeNull();
  });

  it("scans each due company once a week, keeps the scan marked weekly, and tells its member only what is new", async () => {
    // @spec client status 2026-12-07 · always-on monitoring: recurring checks beyond these two
    await fields();
    const me = await company("Watcher"); await lists(me.co.id, "PR", "wanted");
    const s = await company("Supplier one"); await lists(s.co.id, "PR", "worked");
    shows(await watchScans({ on: "on" }, { actor: me.actor }));
    expect(await runNetworkWatches(new Date())).toBe(0); // not due yet
    const week = (n: number) => new Date(Date.now() + n * WATCH_MS + DAY);

    expect(await runNetworkWatches(week(1))).toBe(1);
    expect(await weeklies(me.co.id)).toHaveLength(1);
    expect(await notices(me.p.id)).toEqual([{ kind: "network.scan_found", title: "Your weekly network scan found 1 supplier", href: "/network#scan" }]);
    expect((await scanView(me.actor))!.weekly).toBe(true);
    expect(await runNetworkWatches(week(1))).toBe(0); // the next week was set as it ran: a second tick in the hour does nothing

    await runNetworkWatches(week(2)); // nothing new: a quiet week says nothing
    expect(await weeklies(me.co.id)).toHaveLength(2);
    expect(await notices(me.p.id)).toHaveLength(1);

    const t = await company("Supplier two"); await lists(t.co.id, "PR", "worked");
    await runNetworkWatches(week(3));
    expect((await notices(me.p.id)).map((n) => n.title)).toEqual(["Your weekly network scan found 1 supplier", "New in your network this week: 1 supplier"]);
    expect((await scanView(me.actor))!.items.filter((i) => i.fresh).map((i) => i.company?.name)).toEqual(["Supplier two"]);
  });

  it("ends when the member who switched it on has left, and compares a weekly scan with a scan pressed by hand", async () => {
    // @spec client status 2026-12-07 · always-on monitoring: recurring checks beyond these two
    await fields();
    const me = await company("Leaver co"); await lists(me.co.id, "FE", "wanted");
    const s = await company("FE shop"); await lists(s.co.id, "FE", "worked");
    shows(await scanNetwork({}, { actor: me.actor })); // pressed by hand first: the weekly one finds nothing new
    shows(await watchScans({ on: "on" }, { actor: me.actor }));
    await runNetworkWatches(new Date(Date.now() + WATCH_MS + DAY));
    expect(await notices(me.p.id)).toHaveLength(0);

    const heir = await makePerson(); // a company always keeps an owner
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: heir.id, company_id: me.co.id, role: "owner" }).execute();
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", me.p.id).where("company_id", "=", me.co.id).execute();
    expect(await runNetworkWatches(new Date(Date.now() + 2 * WATCH_MS + 2 * DAY))).toBe(1);
    expect(await scanWatch(me.co.id)).toBeNull();
    expect(await weeklies(me.co.id)).toHaveLength(1); // no scan for a member who is gone
  });

  it("runs from the hourly schedule, is a proposal in the Studio, and says itself on the Network", async () => {
    // @spec client status 2026-12-07 · always-on monitoring: recurring checks beyond these two
    const seeds = readFileSync(join(process.cwd(), "scripts", "seed-system.ts"), "utf8");
    expect(seeds).toMatch(/name: "network\.watch", cron: "55 \* \* \* \*", kind: "network\.watch"/);
    expect(readFileSync(join(process.cwd(), "src", "registry", "jobs.ts"), "utf8")).toContain(`import "@/modules/network/jobs";`);
    expect(TIERS["network.watchScans"]).toBe("commit");
    expect(countsSaid([{ kind: "supplier" }, { kind: "opening" }, { kind: "opening" }], true)).toBe("1 supplier, 2 open jobs");
    const me = await company("Reader");
    const draw = (watch: Parameters<typeof Weekly>[0]["watch"]) => renderToStaticMarkup(createElement(Weekly, { watch, action: async () => ({ ok: true as const, says: "" }), gate: { ok: true }, tz: me.actor.settings, me: me.p.id }));
    const off = draw(null);
    expect(off).toContain("Scan every week"); expect(off).toContain('name="on" value="on"');
    const on = draw({ next_at: new Date("2026-12-19T10:00:00Z"), person_id: "someone-else", person_name: "Ada" });
    expect(on).toContain("Stop weekly scans"); expect(on).toContain("Ada is told when it finds something new."); expect(on).not.toContain('name="on"');
    expect(draw({ next_at: new Date("2026-12-19T10:00:00Z"), person_id: me.p.id, person_name: null })).toContain("You are told when it finds something new.");
  });
});
