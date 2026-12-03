import { describe, expect, it } from "vitest";
import { openverse, pinnedGet, privateAddress, publicHost, stockQueries, STOCK_MAX_BYTES } from "../ports/stock";

const pub = async () => true;

const row = (o: Record<string, unknown> = {}) => ({ id: "x", title: "Espresso cup", creator: "Ana", license: "cc0", url: "https://img.example/a.jpg", thumbnail: "https://api.openverse.org/v1/images/x/thumb/", foreign_landing_url: "https://commons.example/a", width: 1200, height: 800, filesize: 120_000, mature: false, ...o });
type Reply = { status?: number; type?: string; body?: Buffer | object; headers?: Record<string, string> };

/** A fake fetch: the search answers `results`, each image URL answers from `images`. */
function fake(results: object[], images: Record<string, Reply> = {}, delay?: number) {
  const calls: string[] = [];
  const get = (async (input: string | URL, init?: RequestInit) => {
    const u = String(input); calls.push(u);
    if (delay) await new Promise((r, j) => { const t = setTimeout(r, delay); init?.signal?.addEventListener("abort", () => { clearTimeout(t); j(init.signal!.reason); }); });
    if (u.startsWith("https://api.openverse.org/v1/images/?")) return new Response(JSON.stringify({ results }), { headers: { "content-type": "application/json" } });
    const r = images[u] ?? { type: "image/jpeg", body: Buffer.alloc(50_000, 1) };
    return new Response(r.body instanceof Buffer ? new Uint8Array(r.body) : JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { "content-type": r.type ?? "image/jpeg", ...r.headers } });
  }) as typeof fetch;
  return { get, calls };
}

describe("stock photos (Openverse port)", () => {
  // @spec owner 2026-12-03: public domain / CC0 only
  it("asks for cc0,pdm and drops any other licence the API returns anyway", async () => {
    const f = fake([row({ license: "by", url: "https://img.example/by.jpg" }), row({ license: "by-sa" }), row({ license: "pdm", url: "https://img.example/pd.jpg" })]);
    const got = await openverse(f.get, pub).search("espresso cup", { count: 3 });
    expect(new URL(f.calls[0]!).searchParams.get("license")).toBe("cc0,pdm");
    expect(new URL(f.calls[0]!).searchParams.get("mature")).toBe("false");
    expect(got.map((p) => p.license)).toEqual(["pdm"]);
    expect(f.calls).not.toContain("https://img.example/by.jpg");
    expect(got[0]).toMatchObject({ title: "Espresso cup", creator: "Ana", sourceUrl: "https://commons.example/a", mediaType: "image/jpeg" });
  });

  it("keeps only JPEG, PNG or WebP under the size cap, and takes the thumbnail for a big original", async () => {
    const f = fake([row({ url: "https://img.example/svg" }), row({ url: "https://img.example/huge.jpg" }), row({ url: "https://img.example/big.jpg", width: 4000, height: 3000, thumbnail: "https://api.openverse.org/v1/images/b/thumb/" })], {
      "https://img.example/svg": { type: "image/svg+xml", body: Buffer.from("<svg/>") },
      "https://img.example/huge.jpg": { body: Buffer.alloc(STOCK_MAX_BYTES + 1, 1) },
      "https://api.openverse.org/v1/images/x/thumb/": { type: "text/html", body: Buffer.from("<html>") },
    });
    const got = await openverse(f.get, pub).search("espresso", { count: 3 });
    expect(got).toHaveLength(1);
    expect(f.calls).not.toContain("https://img.example/big.jpg");
    expect(f.calls).toContain("https://api.openverse.org/v1/images/b/thumb/");
  });

  it("drops a photo whose title and tags match too few of the query's words", async () => {
    const f = fake([row({ title: "Venice canal", tags: [{ name: "white" }] }), row({ title: "A flat white", url: "https://img.example/fw.jpg" })]);
    expect((await openverse(f.get, pub).search("flat white walnut", { count: 2 })).map((p) => p.title)).toEqual(["A flat white"]);
  });

  it("drops a photo that matches the slot's words but nothing of the business (corn roasting over embers for a coffee roastery)", async () => {
    const f = fake([row({ title: "Corn roasting over embers" }), row({ title: "Coffee beans roasting over embers", url: "https://img.example/c.jpg" })]);
    expect((await openverse(f.get, pub).search("roasting embers", { count: 2, topic: "A specialty coffee roastery in Bengaluru" })).map((p) => p.title)).toEqual(["Coffee beans roasting over embers"]);
  });

  it("never fetches or follows to a non-https or private address", async () => {
    const f = fake([row({ url: "http://img.example/a.jpg", thumbnail: "https://img.example/redir" })], { "https://img.example/redir": { status: 302, headers: { location: "http://169.254.169.254/latest" } } });
    expect(await openverse(f.get, pub).search("espresso")).toEqual([]);
    expect(f.calls.some((u) => u.startsWith("http:"))).toBe(false);
  });

  it("refuses an image host whose name resolves to a private address", async () => {
    const f = fake([row()]);
    expect(await openverse(f.get, async () => false).search("espresso cup", { count: 1, topic: "espresso" })).toEqual([]);
    expect(f.calls.filter((u) => !u.startsWith("https://api.openverse.org/v1/images/?"))).toEqual([]);
    expect(await publicHost("localhost")).toBe(false);
  });

  it("counts every non-public range as private, the IPv6 forms that carry an IPv4 address too", () => {
    for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.31.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "198.18.0.1", "224.0.0.1", "255.255.255.255",
      "::", "::1", "::ffff:127.0.0.1", "64:ff9b::a9fe:a9fe", "2002:a00:1::", "fd00::1", "fe80::1", "ff02::1", "not-an-ip"]) expect(privateAddress(ip), ip).toBe(true);
    for (const ip of ["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::1111"]) expect(privateAddress(ip), ip).toBe(false);
  });

  it("connects an image request only to a public address, whatever the name resolves to at connect time", async () => {
    await expect(pinnedGet("https://localhost:9/a.jpg")).rejects.toMatchObject({ code: "EPRIVATE" });
  });

  it("stops reading an image the moment it passes the cap, with no content-length to go on", async () => {
    const big = new ReadableStream<Uint8Array>({ pull(c) { c.enqueue(new Uint8Array(100_000)); } }); // endless
    const f = fake([row({ thumbnail: null })]);
    const get = (async (u: string | URL, i?: RequestInit) => (String(u).startsWith("https://img.example/") ? new Response(big, { headers: { "content-type": "image/jpeg" } }) : f.get(u, i))) as typeof fetch;
    expect(await openverse(get, pub).search("espresso cup", { count: 1 })).toEqual([]);
  });

  it("gives nothing, not an error, when Openverse times out", async () => {
    const f = fake([row()], {}, 7_000);
    const t = Date.now();
    expect(await openverse(f.get, pub).search("espresso")).toEqual([]);
    expect(Date.now() - t).toBeLessThan(6_900);
  }, 10_000);

  it("builds short queries from the slot's ask, then the business subject", () => {
    expect(stockQueries("A flat white on a walnut counter by the window", "A website for my specialty coffee shop")).toEqual(["flat white walnut", "flat white", "flat specialty", "specialty coffee"]);
    expect(stockQueries("", "coffee shop")).toEqual(["coffee", "coffee shop"]);
  });
});
