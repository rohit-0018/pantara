import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("the request gate", () => {
  it("sends a private address with no cookie to sign in, and passes the page's own address along with a cookie (design/22 A19)", () => {
    const out = proxy(new NextRequest("http://localhost/jobs/J-ABC123?tab=money"));
    expect(out.headers.get("location")).toBe("http://localhost/enter?to=%2Fjobs%2FJ-ABC123%3Ftab%3Dmoney");
    const on = proxy(new NextRequest("http://localhost/jobs/J-ABC123?tab=money&_rsc=1x2", { headers: { cookie: "pantara.session=stale", "x-pantara-path": "/forged" } }));
    expect(on.headers.get("location")).toBeNull();
    expect(on.headers.get("x-middleware-request-x-pantara-path")).toBe("/jobs/J-ABC123?tab=money"); // set by the gate, never the caller's
  });
});
