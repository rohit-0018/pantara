import { describe, it, expect } from "vitest";
import { clean, readParams, fieldCode, num, date, uuid } from "@/core/params";

describe("reading a page's address", () => {
  it("drops NUL and control characters, takes the first of a repeated key and treats empty as absent", async () => {
    // regression G.md D2: /prices?field=%00, /market?q=%00 and /directory?q=%00 threw "invalid byte sequence for encoding UTF8: 0x00"
    expect(clean("a\u0000b")).toBe("ab");
    expect(clean("\u0000")).toBeUndefined();
    expect(clean("line\nbreak\t\u007f")).toBe("linebreak");
    expect(clean(["first", "second"])).toBe("first");
    expect(clean(undefined)).toBeUndefined();
    expect(clean("")).toBeUndefined();
    expect(await readParams(Promise.resolve({ q: "\u0000", field: "DS\u0000", sort: "newest" }))).toEqual({ field: "DS", sort: "newest" });
    expect(await readParams(Promise.resolve({ q: ["web", "design"] } as unknown as { q?: string }))).toEqual({ q: "web" });
  });

  it("ignores a field code, number, date or id that is not one instead of sending it to a query", () => {
    expect(fieldCode("DS")).toBe("DS");
    expect(fieldCode("'; drop")).toBeUndefined();
    expect(fieldCode("TOOLONGCODE")).toBeUndefined();
    expect(num("30")).toBe(30);
    expect(num("abc")).toBeUndefined();
    expect(num("Infinity")).toBeUndefined();
    expect(date("2026-10-17")?.toISOString()).toBe("2026-10-17T00:00:00.000Z");
    expect(date("junk")).toBeUndefined();
    expect(uuid("0192f1a2-0000-7000-8000-000000000000")).toBe("0192f1a2-0000-7000-8000-000000000000");
    expect(uuid("junk")).toBeUndefined();
  });
});
