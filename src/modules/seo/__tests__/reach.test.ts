// @spec client call 2026-12-07 · the site check says how fast the page answers and whether its certificate is sound. Pure but for the scan.
import { describe, it, expect } from "vitest";
import { extract, checklist, propose, certDays, certProblem, fetchSite, setFetchForTests, tlsFault, untrustedFault, SLOW_ANSWER_MS, type Reach } from "../analyse";
import { areaOf, AREAS } from "../report";

const check = (reach: Reach, key: string) => checklist({ ...extract(200, "<html></html>"), reach }).find((f) => f.key === key)!;
const good: Reach = { ms: 420, https: true, cert: { left: 62, life: 90 } };

describe("how the site answers", () => {
  it("a quick page on a sound certificate passes both, with the figures measured", () => {
    expect(check(good, "speed")).toMatchObject({ ok: true, fix: null, says: "Server response: it started answering in 0.4 seconds (the first byte; the page's full load time is not measured)." });
    expect(check(good, "https")).toMatchObject({ ok: true, fix: null, says: "Secure (https), its certificate valid for 62 days more." });
  });
  it("a slow page, plain http and a certificate about to run out each fail with a fix", () => {
    expect(check({ ...good, ms: SLOW_ANSWER_MS }, "speed").ok).toBe(true);
    expect(check({ ...good, ms: SLOW_ANSWER_MS + 1 }, "speed")).toMatchObject({ ok: false, fix: "Make the server start answering within 1.8 seconds." });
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

// @spec tester 2026-12-12 · an expired certificate (expired.badssl.com) failed the whole scan; the check now reports the certificate and
// checks the rest, and "Speed" says it is the server's response, not the page's load.
describe("a certificate a browser would refuse", () => {
  const tls = (code: string) => new TypeError("fetch failed", { cause: Object.assign(new Error("tls"), { code }) });
  it("names the fault from Node's code or undici's cause, and nothing else counts as one", () => {
    expect(certProblem(Object.assign(new Error("certificate has expired"), { code: "CERT_HAS_EXPIRED" }))).toBe("expired");
    expect(certProblem(tls("DEPTH_ZERO_SELF_SIGNED_CERT"))).toBe("self-signed");
    expect(certProblem(tls("SELF_SIGNED_CERT_IN_CHAIN"))).toBe("untrusted");
    expect(certProblem(new Error("self-signed certificate in certificate chain"))).toBe("untrusted");
    expect(certProblem(Object.assign(new Error("Hostname/IP does not match certificate's altnames"), { code: "ERR_TLS_CERT_ALTNAME_INVALID" }))).toBe("wrong-host");
    expect(certProblem(tls("UNABLE_TO_VERIFY_LEAF_SIGNATURE"))).toBe("untrusted");
    expect(certProblem(Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }))).toBeNull();
    expect(certProblem(new Error("no such host"))).toBeNull();
  });
  it("each fault fails the https check with what a visitor sees and the fix", () => {
    expect(check({ ...good, cert: { left: -3, life: 90 }, bad: "expired" }, "https")).toMatchObject({ ok: false, fix: "Renew the security certificate and have it renew by itself.",
      says: "The site's security certificate has expired (3 days ago): browsers warn visitors away before the page opens." });
    expect(check({ ...good, bad: "self-signed" }, "https")).toMatchObject({ ok: false, says: expect.stringContaining("self-signed"), fix: expect.stringContaining("trusted issuer") });
    expect(check({ ...good, bad: "wrong-host" }, "https")).toMatchObject({ ok: false, says: expect.stringContaining("for a different address") });
    expect(check({ ...good, bad: "untrusted" }, "https").ok).toBe(false);
  });
  it("the website check reads the page anyway and says why; every other reader still refuses it", async () => {
    const calls: boolean[] = [];
    setFetchForTests((async (_u: string | URL | Request, init?: RequestInit & { insecure?: boolean }) => {
      calls.push(!!init?.insecure);
      if (!init?.insecure) throw Object.assign(new Error("certificate has expired"), { code: "CERT_HAS_EXPIRED" });
      return new Response("<html><title>Expired</title></html>");
    }) as typeof fetch);
    try {
      const r = await fetchSite("https://example.com/", { certs: "report" });
      expect(r).toMatchObject({ status: 200, reach: { https: true, bad: "expired" } });
      expect(calls).toEqual([false, true]); // trusted first; untrusted only after the certificate was the fault
      await expect(fetchSite("https://example.com/")).rejects.toMatchObject({ code: "CERT_HAS_EXPIRED" });
    } finally { setFetchForTests(null); }
  });
  it("a connection reset is asked again, up to three times, trusted or not (QA 2026-12-12 #32)", async () => {
    const calls: boolean[] = [];
    setFetchForTests((async (_u: string | URL | Request, init?: RequestInit & { insecure?: boolean }) => {
      calls.push(!!init?.insecure);
      if (!init?.insecure) throw Object.assign(new Error("self-signed certificate"), { code: "DEPTH_ZERO_SELF_SIGNED_CERT" });
      if (calls.length === 2) throw Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
      return new Response("<html><title>Self-signed</title></html>");
    }) as typeof fetch);
    try {
      expect(await fetchSite("https://example.com/", { certs: "report" })).toMatchObject({ status: 200, reach: { bad: "self-signed" } });
      expect(calls).toEqual([false, true, true]);
    } finally { setFetchForTests(null); }
    let n = 0;
    setFetchForTests((async () => { n++; throw Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }); }) as unknown as typeof fetch);
    try {
      await expect(fetchSite("https://example.com/", { certs: "report" })).rejects.toMatchObject({ code: "ECONNRESET" }); expect(n).toBe(6);
      n = 0; await expect(fetchSite("https://example.com/")).rejects.toMatchObject({ code: "ECONNRESET" }); expect(n).toBe(3);
    } finally { setFetchForTests(null); }
    n = 0; // a plain read reset once, then answered: the case badssl.com showed
    setFetchForTests((async () => { if (++n === 1) throw new TypeError("fetch failed", { cause: Object.assign(new Error("read"), { code: "ECONNRESET" }) }); return new Response("ok"); }) as unknown as typeof fetch);
    try { expect((await fetchSite("https://example.com/")).status).toBe(200); expect(n).toBe(2); } finally { setFetchForTests(null); }
    n = 0; // anything else is not asked again
    setFetchForTests((async () => { n++; throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }); }) as unknown as typeof fetch);
    try { await expect(fetchSite("https://example.com/")).rejects.toMatchObject({ code: "ECONNREFUSED" }); expect(n).toBe(1); } finally { setFetchForTests(null); }
  });
  it("a trusted read that only resets still reads the page untrusted for the website check (QA 2026-12-13 #32)", async () => {
    const calls: boolean[] = [];
    setFetchForTests((async (_u: string | URL | Request, init?: RequestInit & { insecure?: boolean }) => {
      calls.push(!!init?.insecure);
      if (!init?.insecure) throw Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
      return new Response("<html><title>Root</title></html>");
    }) as typeof fetch);
    try {
      expect(await fetchSite("https://example.com/", { certs: "report" })).toMatchObject({ status: 200 });
      expect(calls).toEqual([false, false, false, true]);
      calls.length = 0;
      await expect(fetchSite("https://example.com/")).rejects.toMatchObject({ code: "ECONNRESET" });
      expect(calls).toEqual([false, false, false]);
    } finally { setFetchForTests(null); }
  });
  it("the untrusted read names the socket's own fault, and judges no certificate it was not shown (QA 2026-12-13 #32)", () => {
    const cert = { raw: Buffer.from("der"), subject: { CN: "example.com" }, subjectaltname: "DNS:example.com" };
    expect(tlsFault({ authorized: false, authorizationError: "SELF_SIGNED_CERT_IN_CHAIN" }, cert, "example.com")).toBe("SELF_SIGNED_CERT_IN_CHAIN");
    expect(untrustedFault("CA_MD_TOO_WEAK", new Error("read ECONNRESET"))).toBe("untrusted");
    expect(untrustedFault(null, new Error("read ECONNRESET"))).toBeNull();
    expect(untrustedFault(undefined, Object.assign(new Error("x"), { code: "CERT_HAS_EXPIRED" }))).toBe("expired");
    expect(tlsFault({ authorized: true }, cert, "example.com")).toBeNull();
    expect(tlsFault({ authorized: true }, cert, "wrong.example.org")).toBe("ERR_TLS_CERT_ALTNAME_INVALID");
    expect(tlsFault({ authorized: true }, {}, "example.com")).toBeUndefined();
  });
  it("a reset trusted read and the socket's own fault name the certificate, kept across a redirect to a sound page (QA 2026-12-14 review)", async () => {
    setFetchForTests((async (u: string | URL | Request, init?: RequestInit & { insecure?: boolean }) => {
      const at = String(u);
      if (at.startsWith("https://example.com")) {
        if (!init?.insecure) throw Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
        return new Response(null, { status: 301, headers: { location: "https://example.org/", "x-test-tls": "SELF_SIGNED_CERT_IN_CHAIN" } });
      }
      return new Response("<html><title>Sound</title></html>");
    }) as typeof fetch);
    try { expect(await fetchSite("https://example.com/", { certs: "report" })).toMatchObject({ status: 200, reach: { bad: "untrusted" } }); } finally { setFetchForTests(null); }
  });
  it("a fault that is not the certificate still fails the fetch", async () => {
    setFetchForTests((async () => { throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }); }) as unknown as typeof fetch);
    try { await expect(fetchSite("https://example.com/", { certs: "report" })).rejects.toMatchObject({ code: "ECONNREFUSED" }); } finally { setFetchForTests(null); }
  });
  it("the area reads server response, not speed", () => {
    expect(AREAS.find((a) => a.id === "phone")!.label).toBe("Phone and server response");
  });
});
