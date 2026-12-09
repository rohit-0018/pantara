import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { search } from "../queries";
import { hitDetails } from "../find-queries";
import { filterPlaces, PLACE_GROUPS } from "../ui/places";
import { NAV } from "@/ui/nav-places";
import { post as postJob } from "@/modules/jobs/acts/post";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("quick find", () => {
  it("lists only real places, and narrows them by every word typed", () => {
    const all = PLACE_GROUPS.flatMap((g) => g.places);
    expect(all.every((p) => !p.path.includes(":") && !p.path.startsWith("/ops"))).toBe(true);
    expect(filterPlaces("payout").flatMap((g) => g.places.map((p) => p.path))).toContain("/money");
    expect(filterPlaces("zzqxv")).toEqual([]);
  });

  it("the places are the navigation's ten, the account's doors and the two coming soon; a page inside a place finds its place", () => {
    // @spec Navigation (Kirill's call 2026-11-26): "the rest go inside those tabs"
    const of = (id: string) => PLACE_GROUPS.find((g) => g.id === id)!.places.map((p) => p.path);
    const places = PLACE_GROUPS.filter((g) => g.id !== "account" && g.id !== "soon").flatMap((g) => g.places.map((p) => p.path));
    expect(new Set(places)).toEqual(new Set(NAV.map((p) => p.href)));
    expect(places).toHaveLength(NAV.length);
    expect(of("soon")).toEqual(["/network", "/race"]);
    expect(PLACE_GROUPS.find((g) => g.id === "soon")!.places.every((p) => p.soon)).toBe(true);
    for (const gone of ["/assistant", "/projects", "/prices", "/seo", "/market/saved", "/directory", "/directory/shortlist", "/jobs/new", "/inbox/requests", "/societies/new", "/record"])
      expect(PLACE_GROUPS.flatMap((g) => g.places.map((p) => p.path)), gone).not.toContain(gone);
    // the Market carries what is inside it, and typing one of them finds the Market
    expect(PLACE_GROUPS.flatMap((g) => g.places).find((p) => p.path === "/market")!.inner.map((x) => x.name)).toEqual(["Saved", "Companies", "Shortlist", "Post a job"]);
    expect(filterPlaces("shortlist").flatMap((g) => g.places.map((p) => p.path))).toEqual(["/market"]);
    // and the other places Kirill named pages inside (call 2026-11-26, 4:38 to 5:00; user 2026-11-27)
    const inside = (path: string) => PLACE_GROUPS.flatMap((g) => g.places).find((p) => p.path === path)!.inner.map((x) => x.name);
    expect([inside("/studio"), inside("/inbox"), inside("/societies"), inside("/settings")]).toEqual([["Projects", "Business analytics", "Insights", "Made by Pantara AI", "Templates"], ["Requests", "From outside"], ["New society"], ["Your record"]]);
    // every place in the navigation opens the pages inside it (the user, 2026-12-03: "dropdown for all the pages inside it in each tab")
    for (const path of ["/", "/work", "/wire", "/market", "/studio", "/inbox", "/societies", "/money", "/capital"]) expect(inside(path).length, path).toBeGreaterThan(0);
    expect(inside("/premium")).toEqual([]); // Plans holds sections of one page, not pages (the user, 2026-12-08)
    expect(inside("/money")).toEqual(["Owed to you", "You owe", "Held", "Settled", "Still to come"]);
    expect(filterPlaces("requests").flatMap((g) => g.places.map((p) => p.path))).toContain("/inbox");
    // every place has a line of its own, never the guide's paragraph
    for (const p of PLACE_GROUPS.flatMap((g) => g.places)) expect(p.what.length, p.path).toBeLessThan(80);
  });

  it("draws a job hit with its field, state and price", async () => {
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Finder" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const word = `qf${Date.now().toString(36)}`;
    shows(await postJob({ title: `Index ${word}`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
    const r = await search(word, actor);
    const d = await hitDetails(r, actor);
    expect(d.jobs.get(r.jobs[0]!.id)).toMatchObject({ state: "open", price: "1000", field: { id: "PR", name: "Protocol Engineering" } });
  });
});
