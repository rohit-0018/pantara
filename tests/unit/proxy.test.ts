import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { readdirSync } from "node:fs";
import { proxy, contentSecurityPolicy, config } from "@/proxy";
import { isPublic, isPrivate, askedFor } from "@/core/public-routes";

describe("the request gate", () => {
  it("sends a private address with no cookie to sign in, and passes the page's own address along with a cookie (design/22 A19)", () => {
    const out = proxy(new NextRequest("http://localhost/money?tab=payouts"));
    expect(out.headers.get("location")).toBe("http://localhost/enter?to=%2Fmoney%3Ftab%3Dpayouts");
    const on = proxy(new NextRequest("http://localhost/money?tab=payouts&_rsc=1x2", { headers: { cookie: "pantara.session=stale", "x-pantara-path": "/forged" } }));
    expect(on.headers.get("location")).toBeNull();
    expect(on.headers.get("x-middleware-request-x-pantara-path")).toBe("/money?tab=payouts"); // set by the gate, never the caller's
  });
});

describe("an address that is no page (26 V-19)", () => {
  it("passes through to Not found signed out instead of sending a stranger to sign in; a private page still goes to sign in", () => {
    for (const path of ["/nope-nope", "/welcomex", "/jobz/J-PRAAACT"]) expect(proxy(new NextRequest(`http://localhost${path}`)).headers.get("location")).toBeNull();
    expect(proxy(new NextRequest("http://localhost/settings")).headers.get("location")).toBe("http://localhost/enter?to=%2Fsettings");
    expect(proxy(new NextRequest("http://localhost/jobs/new")).headers.get("location")).toBe("http://localhost/enter?to=%2Fjobs%2Fnew");
    expect(proxy(new NextRequest("http://localhost/ops/faults")).headers.get("location")).toBe("http://localhost/enter?to=%2Fops%2Ffaults");
  });

  it("tells Not found what was asked for, from the address the gate stamps on every request (26 V-22)", () => {
    expect(proxy(new NextRequest("http://localhost/jobs/J-ZZZZZZZ", { headers: { "x-pantara-url": "/forged" } })).headers.get("x-middleware-request-x-pantara-url")).toBe("/jobs/J-ZZZZZZZ");
    expect(askedFor("/jobs/J-ZZZZZZZ")).toEqual({ what: "job", key: "J-ZZZZZZZ" });
    expect(askedFor("/record/no-such-handle-zz/history")).toEqual({ what: "record history for", key: "@no-such-handle-zz" });
    expect(askedFor("/money/invoices/INV-9999-99999")).toEqual({ what: "invoice", key: "INV-9999-99999" });
    expect(askedFor("/nope-nope")).toEqual({ what: "page", key: null });
  });

  it("every route folder in src/app is public or private, so no real page is ever treated as unknown", () => {
    const top = readdirSync("src/app", { withFileTypes: true }).filter((d) => d.isDirectory() && !/^[(_]|^fonts$/.test(d.name)).map((d) => d.name);
    // a route group inside a group (Home's own (home), 2026-11-24) is no part of the address: its folders are read in its place
    const under = (path: string): string[] => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => /^\(.*\)$/.test(d.name) ? under(`${path}/${d.name}`) : [d.name]);
    const dirs = ["(member)", "(operator)", "(public)"].flatMap((g) => under(`src/app/${g}`));
    for (const d of [...dirs, ...top]) expect(isPublic(`/${d}`) || isPrivate(`/${d}`) || isPublic(`/${d}/x`), d).toBe(true);
  });
});

describe("the Content-Security-Policy (25 I-2)", () => {
  it("is written per request with a fresh nonce, passed to Next on the request, and lets no inline script run without it", () => {
    const one = proxy(new NextRequest("http://localhost/market"));
    const two = proxy(new NextRequest("http://localhost/money", { headers: { cookie: "pantara.session=x" } }));
    const policy = one.headers.get("content-security-policy")!;
    const script = policy.split("; ").find((d) => d.startsWith("script-src "))!;
    expect(script).toMatch(/'nonce-[A-Za-z0-9+/=]{16,}' 'strict-dynamic'/);
    expect(script.includes("'unsafe-inline'")).toBe(false);
    expect(policy).toMatch(/frame-ancestors 'none'.*object-src 'none'/);
    expect(one.headers.get("x-middleware-request-content-security-policy")).toBe(policy); // Next reads the nonce from the request's header
    expect(two.headers.get("content-security-policy")).not.toBe(policy);
    expect(contentSecurityPolicy("abc")).toContain("'nonce-abc'");
  });

  it("lets GIPHY's media host serve the job cards' GIFs as pictures and video, and nothing else (user 2026-11-28)", () => {
    const of = (name: string) => contentSecurityPolicy("abc").split("; ").find((d) => d.startsWith(`${name} `));
    expect(of("img-src")).toBe("img-src 'self' data: blob: https://media.giphy.com");
    expect(of("media-src")).toBe("media-src 'self' https://media.giphy.com");
    for (const d of ["script-src", "connect-src", "frame-src", "default-src", "style-src", "font-src"]) expect(of(d), d).not.toContain("giphy");
  });
});

describe("the gate's own headers and what it skips (28 K-3)", () => {
  it("drops every x-pantara-* header the caller sent, on the public and unknown branches too", () => {
    for (const path of ["/market", "/nope-nope", "/jobs/J-ZZZZZZZ"]) {
      const out = proxy(new NextRequest(`http://localhost${path}`, { headers: { "x-pantara-path": "/forged", "x-pantara-anything": "x" } }));
      expect(out.headers.get("x-middleware-request-x-pantara-path"), path).toBeNull();
      expect(out.headers.get("x-middleware-request-x-pantara-anything"), path).toBeNull();
      expect(out.headers.get("x-middleware-request-x-pantara-url")).toBe(path);
    }
  });

  it("runs on an app address that ends like a file, so it gets a CSP; only Next's built files and the card pictures are skipped", () => {
    const runs = (p: string) => new RegExp(`^${config.matcher[0]}$`).test(p);
    // "/card-bgx" is an app address that only starts like the folder: the proxy still runs on it
    for (const p of ["/jobs/x.png", "/record/acme/logo.svg", "/f/abc.jpg", "/x.woff2", "/robots.txt", "/opengraph-image", "/card-bgx"]) expect(runs(p), p).toBe(true);
    for (const p of ["/_next/static/chunks/a.js", "/_next/static/media/f.woff2", "/_next/image", "/favicon.ico", "/card-bg/ocean.mp4", "/card-bg/dune-sm.jpg"]) expect(runs(p), p).toBe(false);
    expect(proxy(new NextRequest("http://localhost/jobs/x.png")).headers.get("content-security-policy")).toMatch(/script-src/);
  });
});

describe("pages read before joining, and the addresses people type (status report 2026-12-11, B13 and B19)", () => {
  it("opens Plans signed out, sends /support to Help, and keeps an operator's address behind sign in", async () => {
    // @spec §Signed out · U4
    for (const p of ["/premium", "/support"]) { expect(isPublic(p), p).toBe(true); expect(proxy(new NextRequest(`http://localhost${p}`)).headers.get("location"), p).toBeNull(); }
    expect(proxy(new NextRequest("http://localhost/ops/disputes")).headers.get("location")).toBe("http://localhost/enter?to=%2Fops%2Fdisputes");
    const { default: Support } = await import("@/app/(public)/support/page");
    expect(() => Support()).toThrowError(expect.objectContaining({ digest: expect.stringContaining(";/help;") }));
  });
});
