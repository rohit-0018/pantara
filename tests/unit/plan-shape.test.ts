import { describe, it, expect } from "vitest";
import { capsOf, featuresOf, DEFAULT_CAPS, DEFAULT_FEE_BPS } from "@/core/plan-shape";

describe("a plan's caps and features, read in one place (26 Q-10, Q-11)", () => {
  it("fills every key the row lacks with the platform default, keeps what it sets", () => {
    expect(capsOf({ open_jobs: 50 })).toEqual({ ...DEFAULT_CAPS, open_jobs: 50 }); // a row missing rooms shows the default, as underCap enforces
    expect(capsOf(null)).toEqual(DEFAULT_CAPS);
    expect(capsOf('{"rooms":5}')).toEqual({ ...DEFAULT_CAPS, rooms: 5 }); // a JSON string column reads the same
    expect(featuresOf({})).toEqual({ fee_bps: DEFAULT_FEE_BPS, seo_scan: false, reach_depth: 1, intro_monthly: 0, export_network: false, views_days: 0, browse_private: false, views_while_private: false, instant_alerts: false, look_counts: false, more_filters: false, history_days: 90, accounting_export: false, bulk_post: false, code_workspace: false });
    expect(featuresOf({ fee_bps: 100, seo_scan: true, extra: 1 })).toEqual({ fee_bps: 100, seo_scan: true, reach_depth: 1, intro_monthly: 0, export_network: false, views_days: 0, browse_private: false, views_while_private: false, instant_alerts: false, look_counts: false, more_filters: false, history_days: 90, accounting_export: false, bulk_post: false, code_workspace: false });
  });
  it("the plan table's own keys default to Free's row: 3 searches, 9 jobs a brief, 3 templates, daily alerts, no look counts (Plans p2)", () => {
    expect(capsOf({})).toMatchObject({ open_jobs: 3, projects: 1, searches: 3, studio_jobs: 9, templates: 3 });
    expect(capsOf({ templates: null, searches: 20 })).toMatchObject({ templates: Infinity, searches: 20 });
    expect(featuresOf({ instant_alerts: true, look_counts: "yes" })).toMatchObject({ instant_alerts: true, look_counts: false, more_filters: false });
  });
  it("a cap stored as null has no limit, and writes back as null (Plans p3 \"No limit\")", () => {
    expect(capsOf({ rooms: null }).rooms).toBe(Infinity);
    expect(JSON.parse(JSON.stringify(capsOf({ rooms: null })))).toMatchObject({ rooms: null });
  });
  it("a value of the wrong shape falls back to the default instead of reading as undefined or NaN", () => {
    expect(capsOf({ rooms: "many", projects: -1 })).toEqual(DEFAULT_CAPS);
    expect(featuresOf({ fee_bps: "abc", seo_scan: "yes" })).toMatchObject({ fee_bps: DEFAULT_FEE_BPS, seo_scan: false });
    expect(featuresOf({ intro_monthly: null, export_network: true })).toMatchObject({ intro_monthly: null, export_network: true }); // House: no limit
    expect(featuresOf({ intro_monthly: "ten", export_network: "yes" })).toMatchObject({ intro_monthly: 0, export_network: false });
  });
});
