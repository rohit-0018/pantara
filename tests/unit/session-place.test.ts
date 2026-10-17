import { describe, it, expect } from "vitest";
import { coarseNetwork, countryCode, countryName, deviceFromHeaders, deviceLabel } from "@/core/session";

const bag = (h: Record<string, string>) => ({ get: (k: string) => h[k.toLowerCase()] ?? null });
const CHROME_LINUX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

describe("where a session began (SPEC §Settings · 3, design/22 A5)", () => {
  it("keeps only the coarse network, never the address", () => {
    expect(coarseNetwork("82.13.44.201")).toBe("82.13.x.x");
    expect(coarseNetwork("::ffff:82.13.44.201")).toBe("82.13.x.x");
    expect(coarseNetwork("2a00:23c5:1234:5678::1")).toBe("2a00:23c5::/32");
    expect(coarseNetwork("[2a00:023c5::1]:443")).toBeNull(); // five hex digits is no address
    expect(coarseNetwork("2001:db8::")).toBe("2001:db8::/32");
    expect(coarseNetwork("not an address")).toBeNull();
    expect(coarseNetwork("999.1.1.1")).toBeNull();
    expect(coarseNetwork(null)).toBeNull();
  });

  it("names the device coarsely and the country in words", () => {
    expect(deviceLabel(CHROME_LINUX)).toBe("Chrome on Linux");
    expect(deviceLabel("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0")).toBe("Edge on Windows");
    expect(deviceLabel("Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0")).toBe("Firefox on Android");
    expect(countryCode("gb")).toBe("GB");
    expect(countryCode("XX")).toBeNull();
    expect(countryCode("T1")).toBeNull();
    expect(countryName("GB")).toBe("United Kingdom");
  });

  it("reads the forwarded address and a CDN country only from the proxy TRUST_PROXY names", () => {
    const h = bag({ "user-agent": CHROME_LINUX, "x-forwarded-for": "10.0.0.1, 82.13.44.201", "cf-ipcountry": "GB", "x-vercel-ip-country": "FR" });
    expect(deviceFromHeaders(h, "forwarded", "cf-ipcountry")).toEqual({ ua: CHROME_LINUX, ip: "82.13.44.201", country: "GB" }); // the hop our proxy appended; the rest was typed
    expect(deviceFromHeaders(h, "forwarded", undefined)).toEqual({ ua: CHROME_LINUX, ip: "82.13.44.201", country: null }); // no edge named: no country
    expect(deviceFromHeaders(h, "off")).toEqual({ ua: CHROME_LINUX, ip: null, country: null });
    expect(deviceFromHeaders(h, "vercel")).toEqual({ ua: CHROME_LINUX, ip: null, country: null }); // no x-vercel-id: not Vercel's proxy
    expect(deviceFromHeaders(bag({ "x-vercel-id": "x", "x-real-ip": "1.2.3.4", "x-vercel-ip-country": "FR" }), "vercel")).toEqual({ ua: "", ip: "1.2.3.4", country: "FR" });
  });
});
