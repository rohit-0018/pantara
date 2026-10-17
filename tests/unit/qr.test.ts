import { describe, it, expect } from "vitest";
import { qrModules, qrSvg } from "@/core/qr";

// checked module for module against the `qrcode` package (versions 1, 2, 8 and 15, all eight masks) when this was written; these keep
// the shape honest without that package in the tree
describe("QR codes for the second-factor setup (design/22 A14)", () => {
  it("picks the smallest version at level M and draws the finder and timing patterns", () => {
    expect(qrModules("hello").length).toBe(21);
    const uri = "otpauth://totp/Pantara:ta-1@pantara.test?issuer=Pantara&secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30";
    const m = qrModules(uri);
    expect(m.length).toBe(49); // version 8
    for (const [x, y] of [[0, 0], [m.length - 7, 0], [0, m.length - 7]] as const) {
      expect([0, 1, 2, 3, 4, 5, 6].every((i) => m[y]![x + i] && m[y + 6]![x + i] && m[y + i]![x] && m[y + i]![x + 6])).toBe(true); // the ring
      expect(m[y + 1]![x + 1]).toBe(false); expect(m[y + 3]![x + 3]).toBe(true); // the gap, the eye
    }
    expect(m[6]!.slice(8, m.length - 8).every((d, i) => d === (i % 2 === 0))).toBe(true);
    expect(m[m.length - 8]![8]).toBe(true); // the dark module
  });
  it("renders an SVG with a quiet zone and nothing of the text in it", () => {
    const svg = qrSvg("otpauth://totp/x?secret=ABCDEF");
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 37 37"/); // 30 bytes: version 3, 29 modules and the quiet zone
    expect(svg).not.toContain("ABCDEF");
  });
});
