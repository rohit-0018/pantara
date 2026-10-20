// The country of an address, from DB-IP's free database in vendor/geo (core/geo.ts; client call 2026-10-19, item 19).
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { countryOfIp, GEO_FILE } from "@/core/geo";

describe("countryOfIp", () => {
  it("names the country of public IPv4 and IPv6 addresses from the bundled file", () => {
    expect(existsSync(GEO_FILE)).toBe(true);
    expect(countryOfIp("8.8.8.8")).toBe("US");
    expect(countryOfIp("81.2.69.142")).toBe("GB");
    expect(countryOfIp("49.43.112.16")).toBe("IN");
    expect(countryOfIp("2a00:1450:4009:81f::200e")).toBe("GB");
  });
  it("names nothing for a private, reserved or malformed address, and never throws", () => {
    for (const ip of ["10.0.0.1", "192.168.1.1", "127.0.0.1", "::1", "not an address", "999.1.1.1", "", null, undefined]) expect(countryOfIp(ip)).toBeNull();
  });
});
