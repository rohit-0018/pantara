import { describe, it, expect } from "vitest";
import { capsOf, featuresOf, DEFAULT_CAPS, DEFAULT_FEE_BPS } from "@/core/plan-shape";

describe("a plan's caps and features, read in one place (26 Q-10, Q-11)", () => {
  it("fills every key the row lacks with the platform default, keeps what it sets", () => {
    expect(capsOf({ open_jobs: 50 })).toEqual({ ...DEFAULT_CAPS, open_jobs: 50 }); // a row missing rooms shows 2, as underCap enforces
    expect(capsOf(null)).toEqual(DEFAULT_CAPS);
    expect(capsOf('{"rooms":5}')).toEqual({ ...DEFAULT_CAPS, rooms: 5 }); // a JSON string column reads the same
    expect(featuresOf({})).toEqual({ fee_bps: DEFAULT_FEE_BPS, seo_scan: false, reach_depth: 2 });
    expect(featuresOf({ fee_bps: 100, seo_scan: true, extra: 1 })).toEqual({ fee_bps: 100, seo_scan: true, reach_depth: 2 });
  });
  it("a value of the wrong shape falls back to the default instead of reading as undefined or NaN", () => {
    expect(capsOf({ rooms: "many", projects: -1 })).toEqual(DEFAULT_CAPS);
    expect(featuresOf({ fee_bps: "abc", seo_scan: "yes" })).toMatchObject({ fee_bps: DEFAULT_FEE_BPS, seo_scan: false });
  });
});
