// GEO (client call 2026-10-19, item 35): the markets a member names are checked, and a market the site does not reach is proposed as its
// distribution template, each job a real type in an open field.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import "../jobs";
import { setFetchForTests, extract, propose } from "../analyse";
import { geoFindings, marketOf } from "../geo";
import { scan, postProposed } from "../acts/scan";
import { scansOf } from "../queries";
import { jobByCode } from "@/modules/jobs/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const EN = `<html lang="en-GB"><head><title>Northwind Protocol Labs · rollup engineering</title><meta name="description" content="Rollup and bridge engineering for protocol teams that ship on a date, from Lisbon."><meta property="og:title" content="Northwind"><link rel="canonical" href="https://x.test/"><link rel="alternate" hreflang="es" href="https://x.test/es/"><link rel="alternate" hreflang="x-default" href="https://x.test/"><meta name="viewport" content="width=device-width"><script type="application/ld+json">{"@type":"Organization","name":"Northwind Protocol Labs"}</script></head><body><h1>Northwind</h1><a href="tel:+351210000000">Call</a></body></html>`;

describe("GEO", () => {
  it("places markets by country or language, and says when it cannot", () => {
    expect(marketOf("brazil")).toEqual({ name: "Brazil", lang: "pt" });
    expect(marketOf(" UK ")).toEqual({ name: "UK", lang: "en" });
    expect(marketOf("Portuguese")).toEqual({ name: "Portuguese", lang: "pt" });
    expect(marketOf("Narnia")).toBeNull();
  });

  it("a market is reached by the site's own language or a version it points to; the rest become distribution templates", () => {
    const facts = extract(200, EN);
    expect(facts.hreflang).toEqual(["es", "x-default"]);
    const f = geoFindings(facts, ["UK", "Spain", "Brazil", "Narnia", "brazil"]);
    expect(f.map((x) => [x.key, x.ok])).toEqual([["geo:UK", true], ["geo:Spain", true], ["geo:Brazil", false], ["geo:?:Narnia", true]]); // Brazil once
    expect(f.find((x) => x.key === "geo:Brazil")!.says).toBe("Brazil: nothing in Portuguese. The site is in English and points to no Portuguese version, so it has nothing for people reading in Portuguese.");
    expect(f.find((x) => x.key === "geo:?:Narnia")).toMatchObject({ note: true, fix: null });
    // a page that does not say its language is not judged for a market, and gets no distribution jobs for it
    const unsaid = geoFindings(extract(200, "<html><head><title>x</title></head><body></body></html>"), ["Brazil"]);
    expect(unsaid).toMatchObject([{ key: "geo:Brazil", note: true, fix: null }]);
    const p = propose(f);
    expect(p.map((x) => [x.seq, x.typeCode, x.field])).toEqual([[1, "DES.DOC", "DS"], [2, "FE.APP.SURFACE", "FE"], [3, "RES.MEASURE", "RS"]]);
    expect(p[0]!.title).toBe("The core pages written in Portuguese, for Brazil");
    const types = new Map<string, string>(JOB_TYPES.map((j) => [j.code, j.field]));
    const open = new Set<string>(FIELDS.filter((x) => x.open).map((x) => x.id));
    for (const x of p) { expect(types.get(x.typeCode!)).toBe(x.field); expect(open.has(x.field!)).toBe(true); } // real types, in open fields
  });

  it("a scan reads the markets it was given, scores without notes, and posts the distribution template with its job types", async () => {
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id); const me = await actorFor(p.id, co.id, "owner");
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", co.id).execute(); // SEO & GEO is House only (Plans p1)
    setFetchForTests((async () => new Response(EN, { status: 200 })) as unknown as typeof fetch);
    try {
      const s = shows(await scan({ site: "https://example.com/", markets: ["Brazil", "Narnia"] }, { actor: me })) as { scanId: string };
      await runOnce(10_000, "t");
      // the scan starts at once (client call 2026-11-24): the queued copy finds it claimed, so wait for the run already going
      for (let i = 0; i < 100 && (await scansOf(co.id))[0]!.state !== "done"; i++) await new Promise((r) => setTimeout(r, 20));
      const done = (await scansOf(co.id))[0]!;
      expect(done.state).toBe("done");
      expect(done.findings!.score).toBe(93); // fourteen checks pass, Brazil fails; the note about Narnia is no check
      expect(done.proposed.map((x) => x.title)).toEqual(["The core pages written in Portuguese, for Brazil", "The Portuguese pages served for Brazil, with hreflang", "Visibility in Brazil, measured before and after"]);
      const out = shows(await postProposed({ scanId: s.scanId, price: "40000" }, { actor: me })) as { jobs: { code: string }[] };
      expect((await jobByCode(out.jobs[0]!.code, me))!.job_type_code).toBe("DES.DOC");
    } finally { setFetchForTests(null); }
  });
});
