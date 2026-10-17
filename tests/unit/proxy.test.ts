import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("the request gate", () => {
  it("sends a private address with no cookie to sign in, and passes the page's own address along with a cookie (design/22 A19)", () => {
    const out = proxy(new NextRequest("http://localhost/money?tab=payouts"));
    expect(out.headers.get("location")).toBe("http://localhost/enter?to=%2Fmoney%3Ftab%3Dpayouts");
    const on = proxy(new NextRequest("http://localhost/money?tab=payouts&_rsc=1x2", { headers: { cookie: "pantara.session=stale", "x-pantara-path": "/forged" } }));
    expect(on.headers.get("location")).toBeNull();
    expect(on.headers.get("x-middleware-request-x-pantara-path")).toBe("/money?tab=payouts"); // set by the gate, never the caller's
  });
});
