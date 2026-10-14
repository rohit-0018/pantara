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
    expect(fmtDate(null)).toBe("—");
    expect(fmtDate("not a date")).toBe("—");
  });
});
