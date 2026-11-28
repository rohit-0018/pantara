// What a search found, as cards (design/34 cycle 7): each its own page and its page's own picture through Pantara's signed link; the
// picture route serves only what the Studio signed, to a signed-in member, and only real pictures.
import { describe, it, expect, afterEach, vi } from "vitest";
import { setFetchForTests } from "@/modules/seo/analyse";
import { previewImage, showResults, pictureLink } from "../general/results";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => who.actor }));
afterEach(() => setFetchForTests(null));
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);

describe("a page's own picture", () => {
  it("is read from og:image, twitter:image or image_src, made absolute, http(s) only", () => {
    expect(previewImage('<meta property="og:image" content="/img/unit.jpg">', "https://example.com/l/1")).toBe("https://example.com/img/unit.jpg");
    expect(previewImage('<meta content="https://cdn.x.com/a.png" name="twitter:image">', "https://example.com")).toBe("https://cdn.x.com/a.png");
    expect(previewImage('<link rel="image_src" href="https://example.com/b.webp">', "https://example.com")).toBe("https://example.com/b.webp");
    expect(previewImage('<meta property="og:image" content="javascript:alert(1)">', "https://example.com")).toBeNull();
    expect(previewImage("<html><title>No picture</title></html>", "https://example.com")).toBeNull();
  });
});

describe("show_results", () => {
  it("draws each result with its own page, its picture through a signed link, its facts, the best marked; a result with no address is dropped", async () => {
    setFetchForTests((async (u: string) => u.includes("gone") ? new Response("no", { status: 404 }) : new Response(`<html><head><meta property="og:image" content="https://example.com/p/${u.endsWith("1") ? "one" : "two"}.jpg"></head></html>`, { status: 200 })) as typeof fetch);
    // @spec design/34 cycle 7
    const r = await showResults({ title: "Cafe premises", best: 1, items: [
      { name: "Fitted unit, Farringdon", url: "https://example.com/listing/1", facts: [{ label: "Rent", value: "£48,000 a year" }, { label: "Size", value: "900 sq ft" }], note: "Fitted, late licence." },
      { name: "Deli, Mark Lane", url: "https://example.com/listing/2", note: "Ready to trade." },
      { name: "Gone unit", url: "https://example.com/gone" },
      { name: "No address", url: "not a link" },
    ] });
    expect(r.ok).toBe(true);
    const items = r.part!.items;
    expect(items.map((x) => x.name)).toEqual(["Deli, Mark Lane", "Fitted unit, Farringdon", "Gone unit"]); // the best goes first (Xeeno 2026-11-28)
    expect(r.part!.best).toBe(0);
    expect(items[1]!.image).toBe(pictureLink("https://example.com/p/one.jpg"));
    expect(items[1]!.image).toMatch(/^\/api\/studio\/img\?u=https%3A%2F%2Fexample\.com%2Fp%2Fone\.jpg&s=[\w-]{32}$/);
    expect(items[2]!.image).toBeNull(); // its page did not answer: no picture, the card shows its site
    expect(items[1]!.facts).toEqual([{ label: "Rent", value: "£48,000 a year" }, { label: "Size", value: "900 sq ft" }]);
    expect(r.sources.map((s) => s.href)).toEqual(["https://example.com/listing/2", "https://example.com/listing/1", "https://example.com/gone"]);
    expect(r.text).toMatch(/Do not list them again in words/);
    expect((await showResults({ title: "x", items: [{ name: "a", url: "ftp://x" }] })).ok).toBe(false);
  });
});

describe("the picture route", () => {
  it("serves only a signed address, to a signed-in member, and only real pictures", async () => {
    const { GET } = await import("@/app/api/studio/img/route");
    const p = await makePerson(); const co = await makeCompany(p.id);
    const link = (u: string) => `http://x${pictureLink(u)}`;
    who.actor = await actorFor(p.id, co.id, "owner");
    setFetchForTests((async (u: string) => u.endsWith(".svg") ? new Response("<svg onload=alert(1)></svg>", { status: 200, headers: { "content-type": "image/svg+xml" } }) : new Response(PNG, { status: 200, headers: { "content-type": "image/png" } })) as typeof fetch);
    const ok = await GET(new Request(link("https://example.com/p/one.png")));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/png");
    expect(ok.headers.get("x-content-type-options")).toBe("nosniff");
    expect((await GET(new Request("http://x/api/studio/img?u=https%3A%2F%2Fexample.com%2Fp%2Fone.png&s=forged"))).status).toBe(403);
    expect((await GET(new Request(link("https://example.com/p/evil.svg")))).status).toBe(415); // never an SVG, whatever it claims
    expect((await GET(new Request(link("http://127.0.0.1/secret.png")))).status).toBe(404); // a private address is never fetched
    who.actor = null;
    expect((await GET(new Request(link("https://example.com/p/one.png")))).status).toBe(401);
  });
});
