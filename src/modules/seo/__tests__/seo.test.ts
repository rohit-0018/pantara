import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { setFetchForTests, extract, checklist, propose, fetchSite, scanFailure } from "../analyse";
import { scan, postProposed } from "../acts/scan";
import { scansOf } from "../queries";
import { recentSites } from "../report";
import { jobByCode } from "@/modules/jobs/queries";
import { projectByCode } from "@/modules/projects/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const GOOD = `<html lang="en"><head><title>Northwind Protocol Labs · rollup engineering</title><meta name="description" content="Rollup and bridge engineering for protocol teams that ship on a date, from Lisbon."><meta property="og:title" content="Northwind"><link rel="canonical" href="https://x.test/"><meta name="viewport" content="width=device-width"><script type="application/ld+json">{"@type":"Organization","name":"Northwind Protocol Labs"}</script></head><body><h1>Northwind</h1><a href="mailto:hi@x.test">Write to us</a><a href="/a">a</a></body></html>`;
const POOR = `<html><head><title>Home</title><meta name="robots" content="noindex"></head><body><h1>a</h1><h1>b</h1></body></html>`;

describe("SEO & GEO", () => {
  it("the checklist reads facts, never invents; proposals only for what failed", () => {
    const good = checklist(extract(200, GOOD));
    expect(good.every((f) => f.ok)).toBe(true);
    expect(propose(good)).toEqual([]);
    const poor = checklist(extract(200, POOR));
    expect(poor.filter((f) => !f.ok).map((f) => f.key).sort()).toEqual(["business", "canonical", "contact", "description", "h1", "indexable", "lang", "og", "schema", "title", "viewport"].sort());
    const p = propose(poor);
    expect(p.map((x) => x.field).sort()).toEqual(["DS", "FE"]); // proposals land in fields that are open for posting
    expect(p.find((x) => x.field === "FE")!.criteria.length).toBeGreaterThan(3);
  });

  it("a scan is queued, runs, stores findings and proposed jobs; posting goes through the one job writer into a project; a failed fetch is stored plainly", async () => {
    // SCOPE §08.1; design/06 §21 tests
    await db().insertInto("fields").values([{ id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }, { id: "DS", name: "Design", open: true, hue_solid: "#7bc618", hue_room: "#edf8dd", hue_deep: "#4a760f", position: 9 }, { id: "IN", name: "Infrastructure", hue_solid: "#0fa8a0", hue_room: "#dcf4f3", hue_deep: "#09625e", position: 5 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id); const me = await actorFor(p.id, co.id, "owner");
    setFetchForTests((async (url: string | URL | Request) => new Response(String(url).includes("poor") ? POOR : GOOD, { status: 200 })) as typeof fetch);
    try {
      // SEO & GEO is House only (Plans p1, 0075): Free and Operator are refused with the plan named and sent to House, never charged
      expect(await scan({ site: "https://example.com/poor" }, { actor: me })).toMatchObject({ ok: false, code: "plan", href: "/premium#plan-house" });
      await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", co.id).execute();
      const op = await scan({ site: "https://example.com/poor" }, { actor: me });
      expect(op).toMatchObject({ ok: false, code: "plan" });
      if (!op.ok) expect(op.says).toContain("Business analytics is part of House. Operator does not include scans");
      expect(await scansOf(co.id)).toEqual([]);
      await db().updateTable("companies").set({ plan: "house" }).where("id", "=", co.id).execute();
      expect(await scan({ site: "ftp://x.test" }, { actor: me })).toMatchObject({ ok: false, code: "input" });
      const s = shows(await scan({ site: "https://example.com/poor", markets: ["UK"] }, { actor: me }));
      expect((await scansOf(co.id))[0]).toMatchObject({ credits: 0 }); // included in House
      // it starts at once, not at the next cron tick (client call 2026-11-24), and keeps its step on the row as it goes
      for (let i = 0; i < 300 && (await scansOf(co.id))[0]!.state !== "done"; i++) await new Promise((r) => setTimeout(r, 50)); // up to 15 s: a loaded test run starved the 1 s wait
      await runOnce(10_000, "t"); // the queued copy finds it done and leaves it
      const done = (await scansOf(co.id))[0]!;
      expect(done.state).toBe("done");
      expect(done.step).toBe(4);
      // a scan still running refuses a second one
      await db().updateTable("visibility_scans").set({ state: "running", started_at: new Date() }).where("id", "=", s.scanId).execute();
      expect(await scan({ site: "https://example.com/again" }, { actor: me })).toMatchObject({ ok: false, code: "already-running" });
      await db().updateTable("visibility_scans").set({ state: "done" }).where("id", "=", s.scanId).execute();
      expect(done.findings!.score).toBeLessThan(50);
      // the AI-readiness part (GEO spec §19.2-19.5): a crawler per role, each pass, fail or not tested; JSON-LD types read; not in the score
      const ai = (done.findings as unknown as { ai: { crawlers: { agent: string; role: string; status: string }[]; jsonLd: { types: string[] } } }).ai;
      expect(ai.crawlers.map((c) => c.agent)).toEqual(expect.arrayContaining(["Googlebot", "OAI-SearchBot", "GPTBot"]));
      expect(ai.crawlers.every((c) => ["pass", "fail", "not_tested"].includes(c.status))).toBe(true);
      expect(Array.isArray(ai.jsonLd.types)).toBe(true);
      expect(done.proposed.length).toBe(2);
      expect(await postProposed({ scanId: s.scanId, price: "0" }, { actor: me })).toMatchObject({ ok: false, code: "unpriced" });
      const out = shows(await postProposed({ scanId: s.scanId, price: "50000" }, { actor: me })) as { jobs: { code: string }[]; project: { code: string } };
      expect(out.jobs.length).toBe(2);
      const j = (await jobByCode(out.jobs[0]!.code, me))!;
      expect(j).toMatchObject({ state: "open", price: 50000n });
      expect(j.criteria.length).toBeGreaterThan(0);
      expect((await projectByCode(out.project.code, me))!.jobs.length).toBe(2);
      setFetchForTests((async () => { throw new Error("connection refused"); }) as unknown as typeof fetch);
      await db().updateTable("visibility_scans").set({ state: "done" }).where("company_id", "=", co.id).execute();
      const bad = shows(await scan({ site: "https://example.com/down" }, { actor: me }));
      await enqueue("seo.scan", { scanId: bad.scanId }); await runOnce(10_000, "t").catch(() => undefined);
      await new Promise((r) => setTimeout(r, 100));
      const failed = (await scansOf(co.id)).find((x) => x.id === bad.scanId)!;
      expect(failed.state).toBe("failed");
      expect(failed.error).toBe("The site could not be reached."); // a sentence, never the raw error; a site that is down is no platform fault, so no code (26 Q-3)
      expect(failed.error).not.toContain("connection refused");
      expect(await db().selectFrom("faults").select("message").where("message", "like", `seo scan ${bad.scanId}%`).executeTakeFirst()).toBeUndefined(); // an unreachable site is not the platform's fault
      const refund = await db().selectFrom("credit_ledger").select("delta").where("reason", "=", `refund:visibility:${bad.scanId}`).execute();
      expect(refund).toEqual([]); // a House scan takes no credits, so a failed one has nothing to give back (a scan from before 0075 that took credits still gets them back once)
    } finally { setFetchForTests(null); }
  });
  it("an error page is no finding: a 503 leaves no score, no checks and no proposed jobs (GEO spec §4.3, audit 2026-11-27)", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const me = await actorFor(p.id, co.id, "owner");
    setFetchForTests((async () => new Response("<html><body>Service Unavailable</body></html>", { status: 503 })) as typeof fetch);
    try {
      shows(await scan({ site: "https://example.com/down" }, { actor: me }));
      for (let i = 0; i < 50 && ["queued", "running"].includes((await scansOf(co.id))[0]!.state); i++) await new Promise((r) => setTimeout(r, 20));
      const s = (await scansOf(co.id))[0]!;
      expect(s).toMatchObject({ state: "failed", findings: null, proposed_jobs: null });
      expect(s.error).toMatch(/^The site answered 503 \(an error page\), so nothing on it could be checked/);
    } finally { setFetchForTests(null); }
  });

  // @spec tester 2026-12-12 · expired.badssl.com failed the whole scan: an expired certificate is a finding, and the rest is still checked
  it("an expired certificate finishes the scan with the certificate failing and the page still checked", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const me = await actorFor(p.id, co.id, "owner");
    setFetchForTests((async (_u: string | URL | Request, init?: RequestInit & { insecure?: boolean }) => {
      if (!init?.insecure) throw new TypeError("fetch failed", { cause: Object.assign(new Error("certificate has expired"), { code: "CERT_HAS_EXPIRED" }) });
      return new Response(GOOD, { status: 200 });
    }) as typeof fetch);
    try {
      shows(await scan({ site: "https://example.com/expired" }, { actor: me }));
      for (let i = 0; i < 300 && ["queued", "running"].includes((await scansOf(co.id))[0]!.state); i++) await new Promise((r) => setTimeout(r, 50));
      const s = (await scansOf(co.id))[0]!;
      expect(s.state).toBe("done");
      const fs = s.findings!.findings;
      expect(fs.find((f) => f.key === "https")).toMatchObject({ ok: false, says: expect.stringContaining("has expired") });
      expect(fs.find((f) => f.key === "title")!.ok).toBe(true); // the page itself was still read
      expect(s.proposed.some((x) => x.field === "IN")).toBe(true);
    } finally { setFetchForTests(null); }
  });

  it("a bot-protection page is not the site: the scan says it was blocked, with no score (QA 2026-12-10 #12)", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const me = await actorFor(p.id, co.id, "owner");
    setFetchForTests((async () => new Response(`<html><head><META NAME="ROBOTS" CONTENT="NOINDEX, NOFOLLOW"></head><body><iframe src="/_Incapsula_Resource?x=1"></iframe></body></html>`, { status: 200 })) as typeof fetch);
    try {
      shows(await scan({ site: "https://example.com/guarded" }, { actor: me }));
      for (let i = 0; i < 50 && ["queued", "running"].includes((await scansOf(co.id))[0]!.state); i++) await new Promise((r) => setTimeout(r, 20));
      const s = (await scansOf(co.id))[0]!;
      expect(s).toMatchObject({ state: "failed", findings: null, proposed_jobs: null });
      expect(s.error).toMatch(/^The site blocked our check/);
    } finally { setFetchForTests(null); }
  });

  it("Checked before offers only finished, scored checks, never a blocked or failed one (QA 2026-12-11)", () => {
    const done = { score: 70 };
    expect(recentSites([{ site: "https://g2.com", findings: null }, { site: "https://a.example", findings: done }, { site: "https://expired-rsa-dv.ssl.com", findings: null }, { site: "https://a.example", findings: done }, { site: "https://b.example", findings: done }]))
      .toEqual(["https://a.example", "https://b.example"]);
  });
  it("a failed scan reads as a plain sentence for each known cause (26 Q-3)", () => {
    expect(scanFailure(new Error("no such host"))).toContain("No website answers");
    expect(scanFailure(new Error("that address is not public"))).toContain("not a public website");
    expect(scanFailure(new Error("too many redirects"))).toContain("more than five redirects");
    expect(scanFailure(Object.assign(new Error("This operation was aborted"), { name: "AbortError" }))).toContain("within 10 seconds");
    expect(scanFailure(Object.assign(new Error("connect ECONNREFUSED 1.2.3.4:443"), { code: "ECONNREFUSED" }))).toBe("The site could not be reached.");
    expect(scanFailure(new TypeError("fetch failed"))).toBe("Something went wrong while scanning.");
    for (const code of ["CERT_HAS_EXPIRED", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "DEPTH_ZERO_SELF_SIGNED_CERT", "ERR_TLS_CERT_ALTNAME_INVALID", "SELF_SIGNED_CERT_IN_CHAIN"]) {
      expect(scanFailure(Object.assign(new Error("tls failed"), { code }))).toBe("The site's security certificate could not be trusted.");
      expect(scanFailure(new TypeError("fetch failed", { cause: Object.assign(new Error("x"), { code }) }))).toBe("The site's security certificate could not be trusted.");
    }
    expect(scanFailure(new Error("unable to verify the first certificate"))).toBe("The site's security certificate could not be trusted.");
  });
  it("a public site that redirects to a private address is refused at the hop, and a redirect loop stops", async () => {
    // design/07 §risks (third audit, SHOULD 8)
    setFetchForTests((async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes("to-private")) return new Response("", { status: 302, headers: { location: "http://10.0.0.1/admin" } });
      if (u.includes("loop")) return new Response("", { status: 302, headers: { location: u } });
      if (u.includes("hop")) return new Response("", { status: 302, headers: { location: "https://example.com/landed" } });
      return new Response("<html><title>Landed</title></html>", { status: 200 });
    }) as typeof fetch);
    try {
      await expect(fetchSite("https://example.com/to-private")).rejects.toThrow("that address is not public");
      await expect(fetchSite("https://example.com/loop")).rejects.toThrow("too many redirects");
      expect((await fetchSite("https://example.com/hop")).body).toContain("Landed");
    } finally { setFetchForTests(null); }
  });

});
