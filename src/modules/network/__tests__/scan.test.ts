// Network scans (client status 2026-12-07: "Network: scans for suppliers, partners and opportunities").
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ usePathname: () => "/network", useRouter: () => ({ push: () => {}, refresh: () => {} }) })); // ActForm reads the router
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { LIMITS } from "@/core/rate";
import { TIERS } from "@/modules/agent/tiers";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { scanNetwork } from "../acts/scan";
import { scanView, scanFor, SCANS_KEPT, PER_POSTER, type ScanItem } from "../scan-queries";
import { Scan, reasonsOf, readOf, emptyOf, andList, NAMED } from "../ui/Scan";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

type Co = Awaited<ReturnType<typeof company>>;
async function company(name: string, o: { plan?: "standard" | "operator" | "house" } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name, ...o });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
const lists = (c: Co, field: string, kind: "worked" | "wanted") => db().insertInto("company_fields").values({ company_id: c.co.id, field_id: field, kind }).execute();
async function postJob(poster: Co, field: string) {
  return shows(await post({ title: `${field} work by ${poster.co.handle}`, description: "", fieldId: field, price: "1000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Done" }],
    paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string; code: string };
}
/** A job the poster posts and the holder delivers, both confirming. */
async function done(poster: Co, holder: Co, field: string) {
  const j = await postJob(poster, field);
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
  await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}
const names = (ids: string[]) => andList(ids.map((id) => ({ PR: "Protocol Engineering", FE: "Front End" })[id] ?? id));

/** Me does PR (delivered one for A) and buys FE (posted one). Around it: a proven FE supplier two steps out, a listed one, a partner, a buyer
 *  with an open PR job, and companies a scan must never name. */
let built: Awaited<ReturnType<typeof build>> | undefined;
/** One world for the file: tests share the database, so a second would be found by the first one's scans. */
const world = async () => (built ??= await build());
async function build() {
  await fields();
  const me = await company("Me", { plan: "operator" }); // Operator reaches one introduction out (Plans p3)
  const a = await company("Atlas"); const s2 = await company("Sable"); const s = await company("Saffron"); const p = await company("Pine");
  const b = await company("Birch"); const h = await company("Hidden"); const d = await company("Demo co"); const out = await company("Unlisted");
  await lists(me, "PR", "worked");
  await done(a, me, "PR"); // Me delivered PR for Atlas: a line, and proof of what Me does
  await done(a, s2, "FE"); // Sable delivered FE for Atlas, openly: two steps from Me, through Atlas
  await postJob(me, "FE"); // what Me buys
  await lists(s, "FE", "worked");
  await lists(p, "FE", "worked"); await lists(p, "PR", "wanted");
  const open = await postJob(b, "PR"); // Birch buys PR, and the job is open
  const offered = await postJob(b, "PR"); // made a direct offer below: nobody else's to see
  await db().updateTable("jobs").set({ direct: true }).where("id", "=", offered.jobId).execute();
  await lists(h, "FE", "worked"); await db().insertInto("record_visibility").values({ company_id: h.co.id, field: "fields", audience: "nobody" }).execute();
  await lists(d, "FE", "worked"); await db().updateTable("companies").set({ demo: true }).where("id", "=", d.co.id).execute();
  await lists(out, "FE", "worked"); await db().updateTable("companies").set({ in_directory: false }).where("id", "=", out.co.id).execute();
  return { me, a, s2, s, p, b, h, d, out, open };
}

describe("network scans", () => {
  it("find suppliers, partners, buyers and open jobs from real rows, each with its reasons and the way to an introduction, and never a hidden, demo or unlisted company", async () => {
    // @spec client status 2026-12-07 · Network: scans for suppliers, partners and opportunities
    const w = await world();
    const o = await scanNetwork({}, { actor: w.me.actor });
    expect(o.ok).toBe(true);
    expect(o.says).toMatch(/^Scanned: 2 suppliers, 1 partner, 1 open job, 2 buyers\.$/);
    const v = (await scanView(w.me.actor))!;
    const by = (k: string) => v.items.filter((i) => i.kind === k).map((i) => i.job ? i.job.title : i.company!.name);
    expect(by("supplier")).toEqual(["Sable", "Saffron"]); // delivered work ranks above a listing
    expect(by("partner")).toEqual(["Pine"]);
    expect(by("opening")).toEqual([`PR work by ${w.b.co.handle}`]); // the direct offer is not offered to Me
    expect(by("buyer").sort()).toEqual(["Atlas", "Birch"]);
    const all = v.items.map((i) => i.company?.name ?? i.job?.poster_name);
    for (const never of ["Hidden", "Demo co", "Unlisted", "Me"]) expect(all).not.toContain(never);
    expect(v.first).toBe(true); expect(v.items.every((i) => !i.fresh)).toBe(true); // nothing is "new" on the first scan

    const sable = v.items.find((i) => i.company?.name === "Sable")!;
    expect(sable).toMatchObject({ hops: 2, delivered: 1, mutuals: 1 });
    expect(reasonsOf(sable, names)).toEqual(["Delivered 1 job in Front End, confirmed by both sides", "One introduction away, through Atlas", "1 company you have worked with has worked with them too"]);
    expect(reasonsOf(v.items.find((i) => i.company?.name === "Saffron")!, names)).toEqual(["Lists Front End on their record"]);
    expect(reasonsOf(v.items.find((i) => i.company?.name === "Pine")!, names)).toEqual(["Lists Front End on their record", "Their record says they are looking for Protocol Engineering"]);
    expect(reasonsOf(v.items.find((i) => i.company?.name === "Atlas")!, names)).toEqual(["Posted 1 job in Protocol Engineering this year", "You have worked with them"]);
    expect(reasonsOf(v.items.find((i) => i.kind === "opening")!, names)).toEqual(["You delivered 1 job in Protocol Engineering"]);
    expect(readOf(v.read, names)).toBe("What you do: Protocol Engineering (1 delivered). What you buy: Front End (1 posted this year).");
    const html = renderToStaticMarkup(createElement(Scan, { view: v, action: async () => ({ ok: true as const, says: "" }), gate: { ok: true }, tz: w.me.actor.settings }));
    expect(html).toContain("Suppliers · 2"); expect(html).toContain("Partners · 1"); expect(html).toContain("Open jobs for you · 1"); expect(html).toContain("Buyers · 2");
    expect(html).toContain("One introduction away, through Atlas");
    expect(html).toContain(`/network?path=${encodeURIComponent(`@${w.s2.co.handle}`)}#path`); // Sable, two steps out: the path finder asks for the introduction
    expect(html).toContain("Scan again");
    const never = renderToStaticMarkup(createElement(Scan, { view: null, action: async () => ({ ok: true as const, says: "" }), gate: { ok: true }, tz: w.me.actor.settings }));
    expect(never).toContain("Scan now"); expect(never).toContain("Nothing is guessed");
  });

  it("say what is new since the scan before, keep only the newest few, and read each company again when shown", async () => {
    // @spec client status 2026-12-07 · Network: scans for suppliers, partners and opportunities
    const w = await world();
    shows(await scanNetwork({}, { actor: w.me.actor }));
    const n = await company("Newcomer"); await lists(n, "FE", "worked");
    shows(await scanNetwork({}, { actor: w.me.actor }));
    const v = (await scanView(w.me.actor))!;
    expect(v.first).toBe(false);
    expect(v.items.filter((i) => i.fresh).map((i) => i.company?.name)).toEqual(["Newcomer"]);
    // a company found only on its listing that later hides its fields drops out; one found on delivered work stays, unquoted on its list
    await db().insertInto("record_visibility").values([{ company_id: w.s.co.id, field: "fields", audience: "nobody" }, { company_id: w.s2.co.id, field: "fields", audience: "nobody" }]).execute();
    await lists(w.s2, "FE", "worked");
    const after = (await scanView(w.me.actor))!.items.map((i) => i.company?.name);
    expect(after).not.toContain("Saffron"); expect(after).toContain("Sable");
    // a company that leaves the directory, and a job taken off the Market, are gone from the scan at once
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", w.p.co.id).execute();
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", w.open.jobId).execute();
    const later = (await scanView(w.me.actor))!.items;
    expect(later.map((i) => i.company?.name)).not.toContain("Pine");
    expect(later.some((i) => i.kind === "opening")).toBe(false);
    for (let k = 0; k < SCANS_KEPT + 2; k++) shows(await scanNetwork({}, { actor: w.me.actor }));
    expect(Number((await db().selectFrom("network_scans").select((eb) => eb.fn.countAll().as("n")).where("company_id", "=", w.me.co.id).executeTakeFirstOrThrow()).n)).toBe(SCANS_KEPT);
  });

  it("say what to add when there is nothing to scan from, and refuse a viewer", async () => {
    // @spec client status 2026-12-07 · Network: scans for suppliers, partners and opportunities
    const w = await world();
    const blank = await company("Blank");
    const o = await scanNetwork({}, { actor: blank.actor });
    expect(o.ok && o.says).toBe("Nothing to scan from yet: tick the fields you work in on Settings, or post a job, and scan again.");
    const empty = (await scanView(blank.actor))!;
    expect(emptyOf("supplier", empty.read, names)).toMatch(/^Post a job, or say on Settings/);
    expect(emptyOf("opening", empty.read, names)).toMatch(/^Tick the fields you work in/);
    expect((await scanFor(blank.actor)).findings).toEqual([]);

    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: w.me.co.id, role: "viewer" }).execute();
    const refused = await scanNetwork({}, { actor: await actorFor(viewer.id, w.me.co.id, "viewer") });
    expect(refused.ok).toBe(false);

  });

  it("are a draft the Studio may run, under a daily budget of their own", () => {
    // @spec client status 2026-12-07 · Network: scans for suppliers, partners and opportunities
    expect(TIERS["network.scan"]).toBe("draft");
    expect(LIMITS["network.scan"]).toEqual([20, "1d"]);
    const one = { kind: "supplier", supplies: ["FE"], buys: [], delivered: 0, posted: 0, lists: true, looking: false, hops: 3, via: { name: "Atlas" }, mutuals: 2, available: true } as unknown as ScanItem;
    expect(reasonsOf(one, names)).toEqual(["Lists Front End on their record", "Two introductions away, through Atlas", "2 companies you have worked with have worked with them too", "Says it is free for work now"]);
  });

  it("name three fields and count the rest, and take at most two open jobs from one poster", async () => {
    // @spec client status 2026-12-07 · Network: scans for suppliers, partners and opportunities (live check 2026-12-12)
    expect(andList(["A", "B", "C", "D", "E", "F"], NAMED)).toBe("A, B, C and 3 more");
    expect(andList(["A", "B", "C", "D"], NAMED)).toBe("A, B, C and D"); // one over is named, never "and 1 more"
    expect(andList(["A", "B"], NAMED)).toBe("A and B");
    const w = await world();
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", w.b.co.id).execute(); // Free allows three open jobs at once
    for (let k = 0; k < 3; k++) await postJob(w.b, "PR");
    const openings = (await scanFor(w.me.actor)).findings.filter((f) => f.kind === "opening");
    expect(openings.length).toBe(PER_POSTER);
    expect(new Set(openings.map((f) => f.company))).toEqual(new Set([w.b.co.id]));
  });
});
