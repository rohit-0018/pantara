// The client address behind Render's Cloudflare edge (audit 2026-11-10, bug 8): the sessions list showed 172.68.x and 162.158.x, the edges.
import { describe, it, expect } from "vitest";
import { deviceFromHeaders, cloudflareEdge } from "../session";

const bag = (xff: string) => ({ get: (n: string) => (n === "x-forwarded-for" ? xff : n === "user-agent" ? "test" : null) });

describe("the client address", () => {
  it("skips Cloudflare's edges from the right and keeps the hop before them", () => {
    expect(deviceFromHeaders(bag("81.2.69.160, 172.68.10.4"), "forwarded", "").ip).toBe("81.2.69.160");
    expect(deviceFromHeaders(bag("81.2.69.160, 162.158.1.1, 172.71.255.9"), "forwarded", "").ip).toBe("81.2.69.160");
    expect(deviceFromHeaders(bag("2a00:23c6::1, 2400:cb00:2049::1"), "forwarded", "").ip).toBe("2a00:23c6::1");
  });
  it("never lets a caller pick its address: a typed hop left of a real one is ignored, and a lone edge stays", () => {
    expect(deviceFromHeaders(bag("6.6.6.6, 81.2.69.160, 172.68.10.4"), "forwarded", "").ip).toBe("81.2.69.160");
    expect(deviceFromHeaders(bag("172.68.10.4"), "forwarded", "").ip).toBe("172.68.10.4");
  });
  it("knows the edges", () => {
    expect([cloudflareEdge("104.16.0.1"), cloudflareEdge("172.64.0.0"), cloudflareEdge("172.80.0.1"), cloudflareEdge("8.8.8.8"), cloudflareEdge("2a06:98c7::1"), cloudflareEdge("2a06:98c8::1")]).toEqual([true, true, false, false, true, false]);
  });
});
