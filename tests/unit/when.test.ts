import { wallToInstant, instantToWall } from "@/core/when";
import { describe, it, expect } from "vitest";
import { fmtDate, fmtDateTime, fmtMonth, fmtLong } from "@/core/when";

describe("dates in the member's format", () => {
  // @spec §Settings · 5, U3
  const d = new Date("2026-10-14T23:30:00Z");
  it("obeys the four formats and the timezone", () => {
    expect(fmtDate(d, { timezone: "Europe/London", dateFormat: "dd MMM yyyy" })).toBe("15 Oct 2026"); // BST: 00:30 next day
    expect(fmtDate(d, { timezone: "UTC", dateFormat: "yyyy-MM-dd" })).toBe("2026-10-14");
    expect(fmtDate(d, { timezone: "Asia/Kolkata", dateFormat: "dd/MM/yyyy" })).toBe("15/10/2026");
    expect(fmtDate(d, { timezone: "America/New_York", dateFormat: "MM/dd/yyyy" })).toBe("10/14/2026");
    expect(fmtDateTime(d, { timezone: "Asia/Kolkata", dateFormat: "yyyy-MM-dd" })).toBe("2026-10-15, 05:00");
    expect(fmtMonth(d, "UTC")).toBe("Oct 2026");
    expect(fmtLong(d, "UTC")).toBe("14 October 2026");
    expect(fmtLong(d, { timezone: "Asia/Kolkata", dateFormat: "yyyy-MM-dd" })).toBe("2026-10-15"); // the invoice obeys a numeric choice (26 C-15)
    expect(fmtDate(null)).toBe("—");
    expect(fmtDate("not a date")).toBe("—");
  });
});

describe("deadlines typed in the member's zone (SPEC §Settings · 5, U3; third audit MUST 1)", () => {
  it("a wall-clock string names the instant in the member's zone, not the server's, and round-trips through the input", () => {
    expect(wallToInstant("2026-11-01T10:00", "Asia/Kolkata")!.toISOString()).toBe("2026-11-01T04:30:00.000Z");
    expect(wallToInstant("2026-11-01T10:00", "Europe/London")!.toISOString()).toBe("2026-11-01T10:00:00.000Z"); // GMT after the October change
    expect(wallToInstant("2026-07-01T10:00", "Europe/London")!.toISOString()).toBe("2026-07-01T09:00:00.000Z"); // BST
    expect(wallToInstant("2026-07-01T10:00", "America/New_York")!.toISOString()).toBe("2026-07-01T14:00:00.000Z");
    expect(wallToInstant("2026-03-29T01:30", "Europe/London")).not.toBeNull(); // inside the clock change: still an instant, never a crash
    expect(wallToInstant("not a date", "Europe/London")).toBeNull();
    expect(wallToInstant("2026-11-01T10:00:00.000Z", "Asia/Kolkata")).toBeNull(); // an instant is not a wall clock
    expect(instantToWall(new Date("2026-11-01T04:30:00.000Z"), "Asia/Kolkata")).toBe("2026-11-01T10:00");
    expect(instantToWall(new Date("2026-07-01T09:00:00.000Z"), "Europe/London")).toBe("2026-07-01T10:00");
    expect(instantToWall(null, "Europe/London")).toBe("");
  });
});
