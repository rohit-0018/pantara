// @spec client call 2026-12-07 · completion checks for business information: the site gives a way to reach the business, its structured
// data names it, and the company's own site says the name and town its Pantara profile has. Pure but for the scan.
import { describe, it, expect } from "vitest";
import { extract, checklist, ownerChecks, isOwnSite, propose, visibleText } from "../analyse";
import { areaOf, areasOf, GOALS } from "../report";
import { LIMITS } from "@/core/rate";

const page = (body: string, head = "") => `<html lang="en"><head><title>Harbor Mint Labs · bookkeeping</title>${head}</head><body>${body}</body></html>`;
const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const find = (html: string, key: string) => checklist(extract(200, html)).find((f) => f.key === key);

describe("a way to reach the business", () => {
  it("a mailto or tel link, or an address or number in the words, passes and says which", () => {
    expect(find(page(`<a href="mailto:hello@harbor.example">Write</a>`), "contact")).toMatchObject({ ok: true, says: "The page gives an email address to reach the business." });
    expect(find(page(`<a href="tel:+442079460000">Call</a>`), "contact")).toMatchObject({ ok: true, says: "The page gives a phone number to reach the business." });
    expect(find(page(`<p>hello@harbor.example · 020 7946 0000</p>`), "contact")).toMatchObject({ ok: true, says: "The page gives an email address and a phone number to reach the business." });
  });
  it("a page with neither fails with a fix; a date, a price or a number in a script is not a phone", () => {
    const f = find(page(`<p>Opened 2024-05-01. From £1,250.00 a month.</p><script>var t = "+44 20 7946 0000"; var e = "x@y.example";</script>`), "contact")!;
    expect(f).toMatchObject({ ok: false, says: "The page gives no email address or phone number to reach the business, and links to no contact page.", field: "DS" });
    expect(f.fix).toMatch(/mailto: and tel:/);
  });
  it("a link to a contact page passes too, said as only that", () => {
    for (const body of [`<a href="/contact-us">Help</a>`, `<a href="/help"> Contact us </a>`]) {
      expect(find(page(body), "contact")).toMatchObject({ ok: true, says: "The page links to a contact page, though it gives no email address or phone number itself." });
    }
  });
});

describe("the structured data names the business", () => {
  it("an Organization or LocalBusiness with a name passes, with what it gives; @graph and arrays are walked", () => {
    expect(find(page("", ld({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Harbor Mint Labs", address: { "@type": "PostalAddress", addressLocality: "Leeds" }, telephone: "+44 113 496 0000" })), "business"))
      .toMatchObject({ ok: true, says: "The structured data names the business: \"Harbor Mint Labs\" (LocalBusiness), with its address and phone." });
    expect(find(page("", ld({ "@graph": [{ "@type": "WebSite", name: "Harbor" }, { "@type": ["Thing", "AccountingService"], name: "Harbor Mint Labs" }] })), "business"))
      .toMatchObject({ ok: true, says: "The structured data names the business: \"Harbor Mint Labs\" (AccountingService)." });
  });
  it("only a WebSite or WebPage, a nameless business, or a block that does not parse fails, and the fix goes to a job", () => {
    for (const head of [ld({ "@type": "WebSite", name: "Harbor" }), ld({ "@type": "Organization" }), `<script type="application/ld+json">{ not json</script>`, ""]) {
      expect(find(page("", head), "business")).toMatchObject({ ok: false, field: "FE" });
    }
    const fs = checklist(extract(200, page("")));
    expect(propose(fs.filter((f) => f.key === "business" || f.key === "contact")).map((p) => [p.field, p.from])).toEqual([["DS", ["contact"]], ["FE", ["business"]]]);
  });
  it("a scan stored before these checks is not judged on them", () => {
    const { contact: _c, orgs: _o, ...old } = extract(200, page(""));
    expect(checklist(old).map((f) => f.key)).not.toContain("contact");
    expect(checklist(old).map((f) => f.key)).not.toContain("business");
  });
});

describe("the company's own site against its Pantara profile", () => {
  const owner = { name: "Harbor Mint Labs Ltd", location: "Leeds, United Kingdom" };
  const own = (html: string, o: { name: string; location: string | null } = owner) => Object.fromEntries(ownerChecks(html, extract(200, html), o).map((f) => [f.key, f]));
  it("the name (its legal suffix aside, case and punctuation aside) and the town found on the page pass", () => {
    const r = own(page(`<h1>HARBOR-MINT LABS</h1><p>Bookkeeping for small firms in Leeds.</p>`));
    expect(r.name).toMatchObject({ ok: true, says: "The page names the business as its Pantara profile does (\"Harbor Mint Labs Ltd\")." });
    expect(r.place).toMatchObject({ ok: true, says: "The page says where the business is (Leeds), as its Pantara profile does." });
  });
  it("a name only in the structured data or the site name counts; a town only inside a script does not", () => {
    const r = own(page("<p>We do the books.</p><script>var city = 'Leeds'</script>", ld({ "@type": "Organization", name: "Harbor Mint Labs" })).replace("Harbor Mint Labs · bookkeeping", "Bookkeeping"));
    expect(r.name!.ok).toBe(true);
    expect(r.place).toMatchObject({ ok: false, says: "The Pantara profile says the business is in Leeds, United Kingdom, but the page never says where it is.", field: "DS" });
  });
  it("another name fails with both ways to fix it; a profile with no place gets no place check", () => {
    const r = own(page("<h1>Kestrel Audits</h1>").replace("Harbor Mint Labs · bookkeeping", "Kestrel"), { name: "Harbor Mint Labs", location: null });
    expect(r.name).toMatchObject({ ok: false, fix: "Name the business on the page as \"Harbor Mint Labs\", or change the name on the Pantara profile to the one customers know." });
    expect(r.place).toBeUndefined();
  });
  it("a part of a word is not the name", () => {
    expect(own(page("<p>Acmeville</p>").replace("Harbor Mint Labs · bookkeeping", "x"), { name: "Acme", location: null }).name!.ok).toBe(false);
  });
  it("the site is the company's own when its host is the profile's, www. and the scheme aside", () => {
    expect(isOwnSite("https://www.harbor.example/about", "harbor.example")).toBe(true);
    expect(isOwnSite("https://harbor.example/", "http://www.harbor.example")).toBe(true);
    expect(isOwnSite("https://shop.harbor.example/", "harbor.example")).toBe(false);
    expect(isOwnSite("https://harbor.example/", null)).toBe(false);
  });
});

describe("where the checks sit", () => {
  it("all four are Business information, an area of their own that Local customers leads with", () => {
    expect(["contact", "business", "name", "place"].map((key) => areaOf({ key }))).toEqual(["business", "business", "business", "business"]);
    expect(areasOf(checklist(extract(200, page("")))).map((a) => a.id)).toContain("business");
    expect(GOALS.find((g) => g.id === "local")!.reads[0]).toBe("business");
  });
  it("the words a visitor reads leave out scripts, styles and comments", () => {
    expect(visibleText("<style>a{}</style><p>Hi&nbsp;there &amp; you</p><!-- secret --><script>x</script>")).toBe("Hi there & you");
  });
});

describe("a scan of the company's own site", () => {
  it("adds the name and place checks when the site is the profile's website, and leaves them out for any other site", async () => {
    const { db } = await import("@/core/db/client");
    await import("../jobs");
    const { setFetchForTests } = await import("../analyse");
    const { scan } = await import("../acts/scan");
    const { scansOf } = await import("../queries");
    const { actorFor, makeCompany, makePerson, shows } = await import("../../../../tests/setup/helpers");
    const p = await makePerson(); const co = await makeCompany(p.id); const me = await actorFor(p.id, co.id, "owner");
    await db().updateTable("companies").set({ plan: "house", name: "Harbor Mint Labs", location: "Leeds, United Kingdom", website: "https://www.example.com" }).where("id", "=", co.id).execute();
    setFetchForTests((async () => new Response(page(`<h1>Harbor Mint Labs</h1><a href="mailto:hi@example.com">Write</a>`), { status: 200 })) as unknown as typeof fetch);
    const keysOf = async (site: string) => {
      shows(await scan({ site, markets: [] }, { actor: me }));
      for (let i = 0; i < 200 && (await scansOf(co.id))[0]!.state !== "done"; i++) await new Promise((r) => setTimeout(r, 20));
      const done = (await scansOf(co.id))[0]!;
      expect(done.state).toBe("done");
      return Object.fromEntries(done.findings!.findings.filter((f) => areaOf(f) === "business").map((f) => [f.key, f.ok]));
    };
    try {
      expect(await keysOf("https://example.com/")).toEqual({ contact: true, business: false, name: true, place: false });
      expect(await keysOf("https://example.org/")).toEqual({ contact: true, business: false });
    } finally { setFetchForTests(null); }
  });
});

describe("how many checks a day", () => {
  it("a company may run twenty website checks a day (owner 2026-12-12)", () => {
    expect(LIMITS["seo.scan"]).toEqual([20, "1d"]);
  });
});
