import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { clean, readParams, fieldCode, num, date, uuid, dayEdge, postCurrency } from "@/core/params";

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

  it("a typed day is its first or last moment in the member's zone, so a \"to\" day takes in all of it", () => {
    // regression C.md C14: /work?from=2026-10-17&to=2026-10-17 found nothing posted that day
    expect(dayEdge("2026-10-17", "Europe/London", "start")!.toISOString()).toBe("2026-10-16T23:00:00.000Z");
    expect(dayEdge("2026-10-17", "Europe/London", "end")!.toISOString()).toBe("2026-10-17T22:59:59.999Z");
    expect(dayEdge("2026-10-31", "Europe/London", "end")!.toISOString()).toBe("2026-10-31T23:59:59.999Z"); // the clocks went back on the 25th
    expect(dayEdge("2026-02-28", "UTC", "end")!.toISOString()).toBe("2026-02-28T23:59:59.999Z");
    expect(dayEdge("2026-10-17", "Asia/Kolkata", "start")!.toISOString()).toBe("2026-10-16T18:30:00.000Z");
    expect(dayEdge(undefined, "UTC", "end")).toBeUndefined();
    expect(dayEdge("junk", "UTC", "end")).toBeUndefined();
  });

  it("an impossible day is no filter (QA row 48)", () => {
    expect(dayEdge("2026-02-31", "UTC", "start")).toBeUndefined();
    expect(dayEdge("2026-02-31", "Asia/Kolkata", "end")).toBeUndefined();
    expect(dayEdge("2026-02-28", "UTC", "start")!.toISOString()).toBe("2026-02-28T00:00:00.000Z");
  });

  it("no page ends a typed day at its own UTC midnight: /network's dates go through dayEdge too (QA row 48)", () => {
    const pages = ["src/app/(member)/network/page.tsx", "src/app/(member)/work/page.tsx"].map((p) => readFileSync(join(process.cwd(), p), "utf8"));
    for (const src of pages) { expect(src).not.toMatch(/setUTCHours\(23/); expect(src).toMatch(/dayEdge\(sp\.to, actor\.settings\.timezone, "end"\)/); }
  });

  it("a carried price's currency is read only when the post form takes it (27 S-12)", () => {
    expect(postCurrency("USD")).toBe("USD");
    expect(postCurrency("usdc")).toBe("USDC");
    expect(postCurrency("CHF")).toBeUndefined();
    expect(postCurrency(undefined)).toBeUndefined();
  });
});
