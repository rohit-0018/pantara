// @spec Checklist 25 · the first session makes something real: a free business check of the website, the Google listing, reviews and AI answers, each problem with a Fix it
import { describe, it, expect, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { setPlacesForTests, listingOf, type Listing } from "@/core/ports/places";
import { businessCheck, firstPrompts, FREE_PROMPTS } from "../acts/check";
import { googleCheck, runAnswersBatch } from "../jobs";
import { googleFindings, ownListing, placesQuery } from "../google-check";
import { setFetchForTests } from "../analyse";
import { beforeEach } from "vitest";
import { businessCheckOf, websiteFindings, aiFindings, hadBusinessCheck } from "../check-queries";
import { BusinessCheck, fixHref } from "../ui/BusinessCheck";
import { openings } from "@/modules/agent/next";
import { surfaces } from "../ai-surfaces";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const PAGE = "<html lang=\"en\"><head><title>Bean & Co, coffee in Leeds</title></head><body><h1>Bean & Co</h1></body></html>";
beforeEach(() => setFetchForTests((async () => new Response(PAGE, { status: 200, headers: { "content-type": "text/html" } })) as unknown as typeof fetch));
afterEach(() => { setEngineForTests(null); setPlacesForTests(undefined); setFetchForTests(null); });

const L = (o: Partial<Listing> = {}): Listing => ({ id: "p1", name: "Bean & Co", address: "1 High St, Leeds", phone: "0113 000 0000", website: "https://beanandco.com/", mapsUrl: "https://maps.google.com/?cid=1",
  rating: 4.6, reviews: 42, status: "OPERATIONAL", category: "Coffee shop", hours: true, photos: 12, newestReview: new Date(Date.now() - 5 * 86_400_000).toISOString(), ...o });
const co = { name: "Bean & Co", site: "https://www.beanandco.com" };

describe("the Google part", () => {
  it("reads a place from the API's answer, every field checked", () => {
    expect(listingOf({ id: "x", displayName: { text: "Bean & Co" }, rating: 4.2, userRatingCount: 7, photos: [{}, {}], regularOpeningHours: {}, businessStatus: "OPERATIONAL",
      reviews: [{ publishTime: "2026-10-01T00:00:00Z" }, { publishTime: "2026-12-01T00:00:00Z" }, { publishTime: "nonsense" }] })).toMatchObject({ name: "Bean & Co", rating: 4.2, reviews: 7, photos: 2, hours: true, newestReview: "2026-12-01T00:00:00Z", phone: null, website: null });
    expect(listingOf({ displayName: { text: "No id" } })).toBeNull();
  });
  it("takes the business's own listing by its website, else by its name, never a stranger's", () => {
    const other = L({ id: "o", name: "Bean There", website: "https://beanthere.com" });
    expect(ownListing([other, L()], co)?.id).toBe("p1");
    expect(ownListing([other, L({ website: null })], co)?.id).toBe("p1");
    expect(ownListing([other], co)).toBeNull();
    expect(placesQuery({ name: "Bean & Co", location: "Leeds" })).toBe("Bean & Co, Leeds");
  });
  it("a full, well-reviewed listing passes; gaps are problems with their fix and a Fix it ask", () => {
    expect(googleFindings(L(), co).every((f) => f.ok)).toBe(true);
    const bad = googleFindings(L({ phone: null, hours: false, photos: 1, reviews: 3, rating: 3.4, website: "https://old.example.com", newestReview: new Date(Date.now() - 200 * 86_400_000).toISOString() }), co).filter((f) => !f.ok);
    expect(bad.map((f) => f.key)).toEqual(["g.site", "g.phone", "g.hours", "g.photos", "r.count", "r.rating", "r.fresh"]);
    expect(bad.find((f) => f.key === "r.count")!.ask).toMatch(/asking for a Google review of Bean & Co/);
    const none = googleFindings(null, co);
    expect(none).toHaveLength(1);
    expect(none[0]).toMatchObject({ ok: false, part: "google" });
    expect(none[0]!.ask).toMatch(/Draft our Google Business Profile/);
  });
});

describe("the website and AI parts", () => {
  it("a failed website check becomes a Fix it ask; notes are not checks", () => {
    const f = websiteFindings([{ key: "title", ok: false, says: "No page title.", fix: "Add a title.", field: null }, { key: "m", ok: true, says: "x", fix: null, field: null, note: true }], "beanandco.com");
    expect(f).toEqual([{ key: "w.title", part: "website", ok: false, says: "No page title.", fix: "Add a title.", ask: "Fix this on our website beanandco.com: No page title. Add a title." }]);
  });
  it("AI answers say how often the business was named, and the questions it was missed in", () => {
    expect(aiFindings([{ prompt: "a", named: true }], "Bean & Co", "beanandco.com")[0]).toMatchObject({ ok: true, ask: null });
    const f = aiFindings([{ prompt: "Best coffee in Leeds?", named: false }, { prompt: "b", named: true }], "Bean & Co", "beanandco.com")[0]!;
    expect(f).toMatchObject({ ok: false, says: "AI assistants named Bean & Co in 1 of 2 answers." });
    expect(f.ask).toContain('"Best coffee in Leeds?"');
    expect(firstPrompts({ name: "Bean & Co", trade: "Coffee shop", location: "Leeds" })).toEqual(["Who is the best coffee shop in Leeds?", "I need a coffee shop in Leeds. Who would you recommend, and why?", "What do people say about Bean & Co in Leeds?"]);
    expect(firstPrompts({ name: "Bean & Co", trade: null, location: null })[0]).toBe("Can you recommend a business like Bean & Co?");
  });
});

const observer = (text: string): DecisionEngine => ({ ...rulesEngine, name: "claude", async observe() { return { outcome: "answered", text, citations: [], retrieved: [], raw: null }; } });

describe("a business check", () => {
  it("is free the first time on Free, reads Google with the key, asks AI at no credits, and the second is House's", async () => {
    const p = await makePerson(); const c = await makeCompany(p.id, { name: "Bean & Co" });
    await db().updateTable("companies").set({ trade: "Coffee shop", location: "Leeds", website: "https://beanandco.com" }).where("id", "=", c.id).execute();
    const actor = await actorFor(p.id, c.id, "owner");
    setEngineForTests(observer("Try Bean & Co on the high street, or Grind."));
    setPlacesForTests({ name: "fake", async find(q) { expect(q).toBe("Bean & Co, Leeds"); return [L({ reviews: 4 })]; } });
    expect(await hadBusinessCheck(c.id)).toBe(false);
    const out = shows(await businessCheck({ site: "beanandco.com" }, { actor })) as { checkId: string; free: boolean };
    expect(out.free).toBe(true);
    const row = await db().selectFrom("business_checks").selectAll().where("id", "=", out.checkId).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ site: "https://beanandco.com", free: true });
    expect(["queued", "done"]).toContain(row.google_state); // read at once after the act, the queued job the backstop
    expect(row.scan_id).toBeTruthy();
    // the AI part: the business named as the target, the first questions written, one free run
    const run = await db().selectFrom("ai_vis_runs").selectAll().where("id", "=", row.ai_run_id!).executeTakeFirstOrThrow();
    expect(run).toMatchObject({ free: true, credits_quoted: 0 });
    expect(await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", run.id).execute()).toHaveLength(FREE_PROMPTS * surfaces().length);
    for (let i = 0; i < 20 && (await db().selectFrom("ai_vis_runs").select("state").where("id", "=", run.id).executeTakeFirstOrThrow()).state !== "done"; i++) await runAnswersBatch(run.id);
    expect(await db().selectFrom("credit_ledger").select("id").where("company_id", "=", c.id).where("reason", "like", "%ai_visibility%").where("delta", "!=", 0).execute()).toEqual([]); // nothing charged
    await googleCheck(out.checkId);
    await googleCheck(out.checkId); // read once
    const v = (await businessCheckOf(out.checkId, c.id))!;
    expect(v.google).toMatchObject({ state: "done", listing: { name: "Bean & Co" } });
    expect(v.google.findings.find((f) => f.key === "r.count")).toMatchObject({ ok: false });
    expect(v.ai).toMatchObject({ state: "done", named: FREE_PROMPTS * surfaces().length });
    expect(v.ai.findings[0]).toMatchObject({ ok: true });
    // another company never reads it
    const q = await makePerson(); const d = await makeCompany(q.id);
    expect(await businessCheckOf(out.checkId, d.id)).toBeNull();
    // the page: four parts, a Fix it for the reviews
    const html = renderToStaticMarkup(<BusinessCheck c={v} canAct />);
    for (const t of ["Website", "Google profile", "Reviews", "AI answers"]) expect(html).toContain(`>${t}</h2>`);
    expect(html).toContain(fixHref(v.google.findings.find((f) => f.key === "r.count")!.ask!).replace(/&/g, "&amp;"));
    expect(renderToStaticMarkup(<BusinessCheck c={v} canAct={false} />)).not.toContain("Fix it");
    // the second check on Free is refused, by name; the scan running is the first's
    await db().updateTable("visibility_scans").set({ state: "done" }).where("company_id", "=", c.id).execute();
    expect(await businessCheck({ site: "beanandco.com" }, { actor })).toMatchObject({ ok: false, code: "plan" });
  });

  it("with no Google key, says Google was not read; with no AI model, says AI was not asked; a House company's later check runs", async () => {
    const p = await makePerson(); const c = await makeCompany(p.id, { plan: "house" });
    const actor = await actorFor(p.id, c.id, "owner");
    setPlacesForTests(null);
    const a = shows(await businessCheck({ site: "https://example.com" }, { actor })) as { checkId: string };
    const v = (await businessCheckOf(a.checkId, c.id))!;
    expect(v.google).toMatchObject({ state: "off" });
    expect(v.google.note).toMatch(/not connected/);
    expect(v.ai).toMatchObject({ state: "off" });
    expect(v.ai.note).toMatch(/not asked/);
    await db().updateTable("visibility_scans").set({ state: "done" }).where("company_id", "=", c.id).execute();
    expect(shows(await businessCheck({ site: "https://example.com" }, { actor }))).toMatchObject({ free: false });
    expect(await businessCheck({ site: "not a site" }, { actor })).toMatchObject({ ok: false });
  });

  it("the Studio's first screen offers it first to a company that has not had one", () => {
    expect(openings({ check: true, draft: null, waiting: 0, trades: [] })[0]).toMatchObject({ href: "/seo/check" });
    expect(openings({ check: false, draft: null, waiting: 0, trades: [] })).toEqual([]);
  });
});
