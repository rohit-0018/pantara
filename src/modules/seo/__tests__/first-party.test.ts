// GEO first-party outcome data (GEO spec §9.6, §26): the company's own Search Console and GA4, read-only, kept apart from AI answers.
import { describe, it, expect, afterEach, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/seo/ai", useSearchParams: () => new URLSearchParams() }));
import { db } from "@/core/db/client";
import { setGoogleDataPort, googleDataPort, FakeGoogleData, GOOGLE_DATA_SCOPES, GSC_SCOPE } from "@/core/ports/google-data";
import { assistantOf, ga4Rows, gscRows, syncWindow, changeSays, GSC_AI_FROM, AI_SOURCE_FILTER } from "../first-party";
import { connectGoogleData, chooseGoogleData, syncGoogleData, disconnectGoogleData, sealDataGrant } from "../acts/first-party";
import { syncFirstParty } from "../jobs";
import { firstPartyShown, firstPartyLinkOf, googleFirstPartyOf, referralFirstPartyOf } from "../first-party-queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

afterEach(() => setGoogleDataPort(null));

async function house(fake = new FakeGoogleData()) {
  setGoogleDataPort(fake);
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  return { p, co, fake, actor: await actorFor(p.id, co.id, "owner") };
}
const grant = async (fake: FakeGoogleData) => sealDataGrant(await fake.exchange("fake-code"));
async function connected() {
  const s = await house();
  expect(await connectGoogleData({ grant: await grant(s.fake) }, { actor: s.actor })).toMatchObject({ ok: true });
  return s;
}
const AT = new Date("2026-12-05T12:00:00Z");

describe("shaping Google's rows", () => {
  // @spec GEO §26.2 · ChatGPT referral traffic detected from the referrer / UTM source
  it("names an AI assistant by the source GA4 records, and nothing else", () => {
    expect(assistantOf("chatgpt.com")).toBe("ChatGPT");
    expect(assistantOf("chat.openai.com")).toBe("ChatGPT");
    expect(assistantOf("www.perplexity.ai")).toBe("Perplexity");
    expect(assistantOf("gemini.google.com")).toBe("Gemini");
    expect(assistantOf("copilot.microsoft.com")).toBe("Copilot");
    expect(assistantOf("claude.ai")).toBe("Claude");
    expect(assistantOf("google")).toBeNull();
    expect(assistantOf("notchatgpt.com.evil.example")).toBeNull();
    expect(assistantOf("news.example.org")).toBeNull();
    // the filter GA4 is asked with lets every named assistant through
    for (const s of ["chatgpt.com", "perplexity.ai", "gemini.google.com", "copilot.microsoft.com", "claude.ai", "chat.deepseek.com", "meta.ai", "grok.com", "chat.mistral.ai", "you.com"])
      expect(new RegExp(AI_SOURCE_FILTER, "i").test(s), s).toBe(true);
  });

  it("sums GA4 rows per day, assistant and page, in the currency's minor units, and drops sources no assistant claims", () => {
    const out = ga4Rows([
      { dims: ["20261201", "chatgpt.com", "/pricing"], sessions: 3, keyEvents: 1, revenue: 10.5 },
      { dims: ["20261201", "chat.openai.com", "/pricing"], sessions: 2, keyEvents: 0.5, revenue: 0 },
      { dims: ["20261201", "news.example.org", "/"], sessions: 9, keyEvents: 0, revenue: 0 },
      { dims: ["(other)", "chatgpt.com", "/"], sessions: 1, keyEvents: 0, revenue: 0 },
    ], "GBP");
    expect(out).toEqual([expect.objectContaining({ dataset: "ai_referral", day: "2026-12-01", assistant: "ChatGPT", page: "/pricing", sessions: 5, key_events: 1.5, revenue_minor: 1050, currency: "GBP" })]);
    expect(ga4Rows([{ dims: ["20261201", "claude.ai", "/"], sessions: 1, keyEvents: 0, revenue: 1200 }], "JPY")[0]!.revenue_minor).toBe(1200);
  });

  it("keeps Search Console's AI rows by page, country and device, and the overall totals by day", () => {
    expect(gscRows("google_ai", [{ keys: ["2026-12-01", "https://example.com/a", "GBR", "MOBILE"], clicks: 2, impressions: 50 }])[0])
      .toMatchObject({ dataset: "google_ai", day: "2026-12-01", page: "https://example.com/a", country: "gbr", device: "mobile", impressions: 50, clicks: 2 });
    expect(gscRows("google_all", [{ keys: ["2026-12-01"], clicks: 9, impressions: 900 }, { keys: ["bad"], clicks: 1, impressions: 1 }])).toHaveLength(1);
  });

  it("reads 90 days back to yesterday, and Search Console's AI data no earlier than Google has it", () => {
    expect(syncWindow(AT)).toEqual({ start: "2026-09-06", end: "2026-12-04", aiStart: "2026-09-06" });
    expect(syncWindow(new Date("2026-06-01T00:00:00Z")).aiStart).toBe(GSC_AI_FROM);
  });

  // @spec GEO §46 · do not display proxy scores with fake precision; do not hide sample sizes
  it("says a change only on a base large enough to mean something", () => {
    expect(changeSays(5, 3)).toBeNull();
    expect(changeSays(150, 100)).toBe("up 50% on the 28 days before");
    expect(changeSays(80, 100)).toBe("down 20% on the 28 days before");
    expect(changeSays(40, 0)).toBe("new this period");
  });
});

describe("connecting the company's Google", () => {
  // @spec GEO §26.3 · analytics integrations: GA4, Search Console
  it("stores the grant sealed, for the company, by someone who may edit it", async () => {
    const s = await connected();
    const row = await db().selectFrom("seo_google_links").selectAll().where("company_id", "=", s.co.id).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ email: "owner@example.com", state: "live", person_id: s.p.id, gsc_site: null });
    expect(row.access_enc).not.toContain("fake-data-access");
    expect(row.refresh_enc).not.toContain("fake-data-refresh");
    expect((await firstPartyLinkOf(s.co.id))?.email).toBe("owner@example.com");
  });

  it("is House only, as the rest of SEO & GEO, and refused to a viewer", async () => {
    const fake = new FakeGoogleData(); setGoogleDataPort(fake);
    const p = await makePerson(); const free = await makeCompany(p.id);
    expect(await connectGoogleData({ grant: await grant(fake) }, { actor: await actorFor(p.id, free.id, "owner") })).toMatchObject({ ok: false, code: "plan" });
    const s = await house(fake);
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: s.co.id, person_id: v.id, role: "viewer" }).execute();
    expect(await connectGoogleData({ grant: await grant(fake) }, { actor: await actorFor(v.id, s.co.id, "viewer") })).toMatchObject({ ok: false });
    expect(await db().selectFrom("seo_google_links").select("id").where("company_id", "=", s.co.id).executeTakeFirst()).toBeUndefined();
  });

  it("is refused when Google gave neither Search Console nor Analytics, and a forged grant is refused", async () => {
    const fake = new FakeGoogleData(); fake.scopes = ["openid", "email"];
    const s = await house(fake);
    expect(await connectGoogleData({ grant: await grant(fake) }, { actor: s.actor })).toMatchObject({ ok: false, code: "scopes" });
    expect(await connectGoogleData({ grant: "x".repeat(40) }, { actor: s.actor })).toMatchObject({ ok: false, code: "bad-ticket" });
    fake.scopes = ["openid", "email", GSC_SCOPE];
    expect(await connectGoogleData({ grant: await grant(fake) }, { actor: s.actor })).toMatchObject({ ok: true });
  });

  it("chooses only a site and property this Google account can read, and queues a read", async () => {
    const s = await connected();
    expect(await chooseGoogleData({ site: "sc-domain:someone-else.com", property: null }, { actor: s.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await chooseGoogleData({ site: null, property: "properties/999" }, { actor: s.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await chooseGoogleData({ site: "sc-domain:example.com", property: "properties/123456" }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await firstPartyLinkOf(s.co.id)).toMatchObject({ site: "sc-domain:example.com", property: "properties/123456", propertyName: "example.com" });
    const q = await db().selectFrom("jobs_queue").select("payload").where("kind", "=", "seo.firstPartySync").execute();
    expect(q.some((j) => JSON.stringify(j.payload).includes(s.co.id))).toBe(true);
  });
});

describe("reading Google every day", () => {
  async function chosen() {
    const s = await connected();
    await chooseGoogleData({ site: "sc-domain:example.com", property: "properties/123456" }, { actor: s.actor });
    return s;
  }

  // @spec GEO §9.6 · Google first-party AI visibility as a separate dataset: impressions, page, country, device, date
  it("asks Search Console for generative AI only, apart from the overall totals, and GA4 for AI sources only", async () => {
    const s = await chosen();
    expect(await syncFirstParty(s.co.id, AT)).toBe("synced");
    expect(s.fake.asked.gsc.map((q) => [q.scope, q.dims.join(",")])).toEqual([["generativeAi", "date,page,country,device"], ["overall", "date"]]);
    expect(s.fake.asked.ga4[0]!.sourceRegex).toBe(AI_SOURCE_FILTER);
    const rows = await db().selectFrom("seo_first_party").select(["dataset"]).where("company_id", "=", s.co.id).execute();
    expect(rows.filter((r) => r.dataset === "google_ai")).toHaveLength(2);
    expect(rows.filter((r) => r.dataset === "google_all")).toHaveLength(2);
    expect(rows.filter((r) => r.dataset === "ai_referral")).toHaveLength(2); // news.example.org is not an assistant
    expect((await firstPartyLinkOf(s.co.id))?.syncedAt).not.toBeNull();
  });

  it("replaces its window, so a second read is the same and a revised day is read again", async () => {
    const s = await chosen();
    await syncFirstParty(s.co.id, AT);
    s.fake.gscRows.generativeAi[0]!.impressions = 500;
    await syncFirstParty(s.co.id, AT);
    const ai = await db().selectFrom("seo_first_party").select(["impressions"]).where("company_id", "=", s.co.id).where("dataset", "=", "google_ai").execute();
    expect(ai.map((r) => Number(r.impressions)).sort((a, b) => a - b)).toEqual([80, 500]);
  });

  it("marks the link to reconnect when Google refuses the token, and says Google's refusal in words", async () => {
    const s = await chosen();
    s.fake.refused = 403;
    expect(await syncFirstParty(s.co.id, AT)).toBe("failed");
    expect((await firstPartyLinkOf(s.co.id))?.syncSays).toMatch(/not switched on for Pantara's Google project/);
    s.fake.refused = null;
    await db().updateTable("seo_google_links").set({ expires_at: new Date(0) }).where("company_id", "=", s.co.id).execute();
    s.fake.lost = true;
    expect(await syncFirstParty(s.co.id, AT)).toBe("reconnect");
    expect((await firstPartyLinkOf(s.co.id))?.state).toBe("reconnect");
    expect(await syncGoogleData({}, { actor: s.actor })).toMatchObject({ ok: false, code: "reconnect" });
  });

  it("shows Google's figures and the assistants' visits apart, each with what it is counted from", async () => {
    const s = await chosen();
    await syncFirstParty(s.co.id, AT);
    const g = (await googleFirstPartyOf(s.co.id))!;
    expect(g).toMatchObject({ to: "2026-12-02", days: 2, thin: true, impressions: { now: 200 }, clicks: { now: 4 }, allImpressions: 3800 });
    expect(g.share).toBeCloseTo(200 / 3800);
    expect(g.pages.map((p) => p.key)).toEqual(["https://example.com/pricing", "https://example.com/"]);
    expect(g.devices.map((d) => d.key)).toEqual(["desktop", "mobile"]);
    const r = (await referralFirstPartyOf(s.co.id))!;
    expect(r).toMatchObject({ days: 2, sessions: { now: 17 }, keyEvents: { now: 2 }, revenue: [{ currency: "GBP", minor: 4900, digits: 2 }] });
    expect(r.assistants.map((a) => [a.key, a.now])).toEqual([["ChatGPT", 12], ["Perplexity", 5]]);
    // another company sees none of it
    const other = await house(s.fake);
    expect(await googleFirstPartyOf(other.co.id)).toBeNull();
    expect(await referralFirstPartyOf(other.co.id)).toBeNull();
  });

  it("a read asked again within 15 minutes is refused: Google's figures move once a day", async () => {
    const s = await chosen();
    await syncFirstParty(s.co.id, AT);
    expect(await syncGoogleData({}, { actor: s.actor })).toMatchObject({ ok: false, code: "rate" });
  });

  it("choosing another site deletes what was read for the old one", async () => {
    const s = await chosen();
    await syncFirstParty(s.co.id, AT);
    s.fake.sitesList.push({ url: "https://other.example.com/", level: "siteFullUser" });
    await chooseGoogleData({ site: "https://other.example.com/", property: "properties/123456" }, { actor: s.actor });
    const sets = await db().selectFrom("seo_first_party").select("dataset").distinct().where("company_id", "=", s.co.id).execute();
    expect(sets.map((x) => x.dataset)).toEqual(["ai_referral"]);
  });

  it("disconnecting deletes the link and everything read, and gives the access back to Google", async () => {
    const s = await chosen();
    await syncFirstParty(s.co.id, AT);
    expect(await disconnectGoogleData({}, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await firstPartyLinkOf(s.co.id)).toBeNull();
    expect(await db().selectFrom("seo_first_party").select("id").where("company_id", "=", s.co.id).executeTakeFirst()).toBeUndefined();
    await new Promise((r) => setTimeout(r, 10));
    expect(s.fake.revoked).toEqual(["fake-data-refresh"]);
  });
});

describe("hidden until switched on", () => {
  it("offers nothing while 'first_party' is off, unless the company connected before", async () => {
    setGoogleDataPort(null);
    expect(googleDataPort()).toBeNull();
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    expect(await firstPartyShown(co.id)).toBe(false);
    expect(GOOGLE_DATA_SCOPES.every((s) => !s.includes("gmail"))).toBe(true); // its own grant, never the Gmail connector's
  });
});

describe("the First-party tab", () => {
  // @spec GEO §26.1 · labelled "Google first-party visibility", not merged invisibly into simulated prompt visibility
  it("labels each panel for what it is, gives each figure its base, and says too few days plainly", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { FirstParty } = await import("../ui/FirstParty");
    const s = await connected();
    await chooseGoogleData({ site: "sc-domain:example.com", property: "properties/123456" }, { actor: s.actor });
    await syncFirstParty(s.co.id, AT);
    const html = renderToStaticMarkup(createElement(FirstParty, {
      link: await firstPartyLinkOf(s.co.id), choices: { ok: true, sites: s.fake.sitesList, properties: s.fake.props },
      google: await googleFirstPartyOf(s.co.id), referral: await referralFirstPartyOf(s.co.id), gate: { ok: true }, word: "connected", canConnect: true,
    }));
    expect(html).toContain("Google first-party visibility");
    expect(html).toContain("Visits from AI assistants");
    expect(html).toContain("too few to say"); // two days of data
    expect(html).toContain("ChatGPT");
    expect(html).toContain("/pricing");
    expect(html).toContain("does not prove one caused the other");
    expect(html).toContain("Google connected.");
    expect(html).not.toContain("Connect Google</a>"); // connected and live: no connect button
  });
});
