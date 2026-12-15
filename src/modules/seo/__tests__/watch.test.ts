// @spec client call 2026-12-07 · always-on monitoring: a site checked again every week speaks only when something changed
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { watchSite } from "../acts/watch";
import { runWatches, runScan } from "../jobs";
import { weeklySitesOf } from "../seo-queries";
import { setFetchForTests, extract, checklist, type Finding } from "../analyse";
import { changeOf, changeNotice, WATCH_MS, MAX_WATCHED } from "../watch";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const GOOD = `<html lang="en"><head><title>Northwind Protocol Labs · rollup engineering</title><meta name="description" content="Rollup and bridge engineering for protocol teams that ship on a date, from Lisbon."><meta property="og:title" content="Northwind"><link rel="canonical" href="https://x.test/"><meta name="viewport" content="width=device-width"><script type="application/ld+json">{"@type":"Organization","name":"Northwind Protocol Labs"}</script></head><body><h1>Northwind</h1><a href="mailto:hi@x.test">Write to us</a></body></html>`;
const SITE = "https://example.com/";
afterEach(() => setFetchForTests(null));
const serve = (html: string, status = 200) => setFetchForTests((async () => new Response(html, { status })) as typeof fetch);

async function house() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
type Me = Awaited<ReturnType<typeof house>>;
const checked = (me: Me, site = SITE, markets: string[] = []) => db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.co.id, requested_by: me.p.id, site, markets: JSON.stringify(markets), state: "done", done_at: new Date(),
  findings: JSON.stringify({ findings: checklist({ ...extract(200, GOOD), reach: { ms: 200, https: true } }), score: 100 }) }).execute();
/** One week on: the due site is scanned, as the queue would. */
async function week(me: Me, n: number) {
  await runWatches(new Date(Date.now() + n * (WATCH_MS + 60_000)));
  const s = await db().selectFrom("visibility_scans").select(["id", "requested_by"]).where("company_id", "=", me.co.id).where("state", "=", "queued").execute();
  for (const x of s) await runScan(x.id);
  return s;
}
const told = (me: Me) => db().selectFrom("notifications").select(["kind", "title", "body"]).where("person_id", "=", me.p.id).where("kind", "like", "seo.%").orderBy("created_at").execute();

describe("a site checked every week", () => {
  it("is switched on for a checked site on House, keeps its markets, and is switched off", async () => {
    const free = await makePerson(); const co = await makeCompany(free.id);
    expect(await watchSite({ site: SITE, on: true }, { actor: await actorFor(free.id, co.id, "owner") })).toMatchObject({ ok: false, code: "plan" });
    const me = await house();
    expect(await watchSite({ site: SITE, on: true }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-checked" });
    await checked(me, SITE, ["UK"]);
    expect(await weeklySitesOf(me.co.id)).toEqual([{ site: SITE, next: null }]);
    expect(await watchSite({ site: SITE, on: true }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await db().selectFrom("site_watches").select("markets").where("company_id", "=", me.co.id).executeTakeFirst()).toEqual({ markets: ["UK"] });
    expect((await weeklySitesOf(me.co.id))[0]!.next).toBeInstanceOf(Date);
    expect(await watchSite({ site: SITE, on: false }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await weeklySitesOf(me.co.id)).toEqual([{ site: SITE, next: null }]);
  });

  it("holds a company to its limit, and a viewer may not switch it", async () => {
    const me = await house();
    for (let i = 0; i <= MAX_WATCHED; i++) await checked(me, `https://s${i}.example.com/`);
    for (let i = 0; i < MAX_WATCHED; i++) expect(await watchSite({ site: `https://s${i}.example.com/`, on: true }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await watchSite({ site: `https://s${MAX_WATCHED}.example.com/`, on: true }, { actor: me.actor })).toMatchObject({ ok: false, code: "limit" });
    expect(await watchSite({ site: "https://s0.example.com/", on: true }, { actor: me.actor })).toMatchObject({ ok: true }); // one already on stays on
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), company_id: me.co.id, person_id: v.id, role: "viewer" }).execute();
    expect(await watchSite({ site: "https://s0.example.com/", on: false }, { actor: await actorFor(v.id, me.co.id, "viewer") })).toMatchObject({ ok: false });
  });

  it("says nothing while nothing moves, names what broke, and then what came right", async () => {
    const me = await house(); await checked(me); await watchSite({ site: SITE, on: true }, { actor: me.actor });
    serve(GOOD);
    expect(await week(me, 1)).toHaveLength(1);
    expect(await told(me)).toEqual([]);
    expect(await runWatches(new Date())).toBe(0); // not due again until a week on
    serve(GOOD.replace("<head>", `<head><meta name="robots" content="noindex">`));
    await week(me, 2);
    expect(await told(me)).toMatchObject([{ kind: "seo.site_changed", title: "1 check on example.com now fails", body: "The page asks engines not to index it." }]);
    await week(me, 3); // still broken: told once
    expect(await told(me)).toHaveLength(1);
    serve(GOOD);
    await week(me, 4);
    expect((await told(me))[1]).toMatchObject({ title: "example.com improved", body: "The page is indexable." });
  });

  it("a site that is down is told; a plan without scans ends it, said once; a member who left ends it", async () => {
    const me = await house(); await checked(me); await watchSite({ site: SITE, on: true }, { actor: me.actor });
    serve("down", 503);
    await week(me, 1);
    expect(await told(me)).toMatchObject([{ kind: "seo.site_changed", title: "This week's check of example.com could not read the site", body: expect.stringContaining("503") }]);
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", me.co.id).execute();
    expect(await week(me, 2)).toEqual([]);
    expect((await told(me)).filter((n) => n.kind === "seo.watch_ended")).toHaveLength(1);
    expect(await db().selectFrom("site_watches").selectAll().where("company_id", "=", me.co.id).execute()).toEqual([]);
    const two = await house(); await checked(two); await watchSite({ site: SITE, on: true }, { actor: two.actor });
    const other = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), company_id: two.co.id, person_id: other.id, role: "owner" }).execute();
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("company_id", "=", two.co.id).where("person_id", "=", two.p.id).execute();
    expect(await week(two, 1)).toEqual([]);
    expect(await db().selectFrom("site_watches").selectAll().where("company_id", "=", two.co.id).execute()).toEqual([]);
  });
});

describe("what changed", () => {
  const f = (key: string, ok: boolean, o: Partial<Finding> = {}): Finding => ({ key, ok, says: `${key} ${ok ? "fine" : "bad"}.`, fix: null, field: null, ...o });
  it("a check the earlier scan did not have is news when it fails; a market it did not have is not", () => {
    const c = changeOf([f("title", true)], [f("title", true), f("https", false), f("speed", true), f("geo:Brazil", false, { market: "Brazil" }), f("geo:?:X", false, { note: true })]);
    expect(c.broke.map((x) => x.key)).toEqual(["https"]);
    expect(c.fixed).toEqual([]);
  });
  it("what broke leads, what came right follows, and nothing moved says nothing", () => {
    expect(changeNotice("a.co", { broke: [f("https", false), f("h1", false)], fixed: [f("og", true)] })).toEqual({ title: "2 checks on a.co now fail", body: "https bad. h1 bad. Came right: og fine." });
    expect(changeNotice("a.co", { broke: [], fixed: [] })).toBeNull();
  });
});

describe("a finished check, for a project's Rules", () => {
  // @spec Checklist 7 · a Rule is read on the weekly checks that already run: how many problems the website check found, or that it was down
  it("says how many checks failed, and that a site which did not answer could not be read", async () => {
    const me = await house(); await checked(me); await watchSite({ site: SITE, on: true }, { actor: me.actor });
    const said = () => db().selectFrom("events").select("data").where("name", "=", "seo.site_checked").where("subject_id", "=", me.co.id).orderBy("at").orderBy("id").execute();
    serve(GOOD.replace("<head>", `<head><meta name="robots" content="noindex">`));
    await week(me, 1);
    serve("down", 503);
    await week(me, 2);
    expect((await said()).map((e) => e.data)).toEqual([{ companyId: me.co.id, host: "example.com", problems: 1 }, { companyId: me.co.id, host: "example.com", problems: null }]);
  });
});
