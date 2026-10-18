import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy, contentSecurityPolicy } from "@/proxy";

describe("the request gate", () => {
  it("sends a private address with no cookie to sign in, and passes the page's own address along with a cookie (design/22 A19)", () => {
    const out = proxy(new NextRequest("http://localhost/money?tab=payouts"));
    expect(out.headers.get("location")).toBe("http://localhost/enter?to=%2Fmoney%3Ftab%3Dpayouts");
    const on = proxy(new NextRequest("http://localhost/money?tab=payouts&_rsc=1x2", { headers: { cookie: "pantara.session=stale", "x-pantara-path": "/forged" } }));
    expect(on.headers.get("location")).toBeNull();
    expect(on.headers.get("x-middleware-request-x-pantara-path")).toBe("/money?tab=payouts"); // set by the gate, never the caller's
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
});
