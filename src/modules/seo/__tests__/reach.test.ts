// @spec client call 2026-12-07 · the site check says how fast the page answers and whether its certificate is sound. Pure but for the scan.
import { describe, it, expect } from "vitest";
import { extract, checklist, propose, certDays, fetchSite, setFetchForTests, SLOW_ANSWER_MS, type Reach } from "../analyse";
import { areaOf } from "../report";

const check = (reach: Reach, key: string) => checklist({ ...extract(200, "<html></html>"), reach }).find((f) => f.key === key)!;
const good: Reach = { ms: 420, https: true, cert: { left: 62, life: 90 } };

describe("how the site answers", () => {
  it("a quick page on a sound certificate passes both, with the figures measured", () => {
    expect(check(good, "speed")).toMatchObject({ ok: true, fix: null, says: "The page started answering in 0.4 seconds." });
    expect(check(good, "https")).toMatchObject({ ok: true, fix: null, says: "Secure (https), its certificate good for 62 days more." });
  });
  it("a slow page, plain http and a certificate about to run out each fail with a fix", () => {
    expect(check({ ...good, ms: SLOW_ANSWER_MS }, "speed").ok).toBe(true);
    expect(check({ ...good, ms: SLOW_ANSWER_MS + 1 }, "speed")).toMatchObject({ ok: false, fix: "Make the page start answering within 1.8 seconds." });
    expect(check({ ms: 300, https: false }, "https")).toMatchObject({ ok: false, fix: "Serve the site over https and send http visitors there." });
    expect(check({ ...good, cert: { left: 1, life: 90 } }, "https")).toMatchObject({ ok: false, says: "The site's security certificate runs out in 1 day." });
  });
  it("a certificate issued for six days is not late at four", () => {
    expect(check({ ...good, cert: { left: 4, life: 6 } }, "https").ok).toBe(true);
    expect(check({ ...good, cert: { left: 1, life: 6 } }, "https").ok).toBe(false);
  });
  it("the failures become one infrastructure job; each check has its area; nothing is said when nothing was measured", () => {
    const bad = checklist({ ...extract(200, "<html></html>"), reach: { ms: 4000, https: false } }).filter((f) => f.field === "IN");
    expect(propose(bad)).toMatchObject([{ field: "IN", typeCode: "INFRA.OBS", from: ["https", "speed"] }]);
    expect([areaOf({ key: "https" }), areaOf({ key: "speed" })]).toEqual(["search", "phone"]);
    expect(checklist(extract(200, "<html></html>")).map((f) => f.key)).not.toContain("speed");
  });
  it("reads a certificate's dates, and leaves out what does not read", () => {
    expect(certDays("Oct  1 00:00:00 2026 GMT", "Dec 30 00:00:00 2026 GMT", Date.parse("2026-12-10T12:00:00Z"))).toEqual({ left: 19, life: 90 });
    expect(certDays(undefined, undefined, 0)).toBeUndefined();
  });
  it("https is judged on the address the site ends at, after its redirects", async () => {
    setFetchForTests((async (u: string | URL | Request) => String(u).startsWith("http:") ? new Response(null, { status: 301, headers: { location: "https://example.com/" } }) : new Response("ok")) as typeof fetch);
    try { expect((await fetchSite("http://example.com/")).reach.https).toBe(true); } finally { setFetchForTests(null); }
  });
});
