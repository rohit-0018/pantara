// The one reader of a plan's `caps` and `features` JSON (26 Q-10, Q-11): every key gets the platform default when the row lacks it
// or holds something that is not the right shape, so Premium never shows "undefined" while underCap enforces a default.
import { z } from "zod";

export type Caps = { open_jobs: number; projects: number; rooms: number; searches: number; studio_jobs: number; templates: number };
export type Features = { fee_bps: number; seo_scan: boolean; reach_depth: number; intro_monthly: number | null; export_network: boolean; views_days: number; browse_private: boolean; views_while_private: boolean;
  instant_alerts: boolean; look_counts: boolean; more_filters: boolean;
  /** days of statement history shown (Plans "Data"); null: everything */ history_days: number | null; /** the bookkeeping CSV of Money (House) */ accounting_export: boolean; /** posting many jobs from a spreadsheet (House) */ bulk_post: boolean;
  /** the Studio writes and runs code in a workspace kept with the conversation (Operator, House; 0121) */ code_workspace: boolean };

/** 250 basis points = 2.5%: now only the USDC escrow's share, which the contract takes from what it releases. Every other hold pays the take
 *  rate (core/money takeRate, Take-Rate doc 2026-10-26), which is not a plan feature (DEVIATIONS 2026-11-09). */
export const DEFAULT_FEE_BPS = 250;
export const DEFAULT_CAPS: Caps = { open_jobs: 3, projects: 1, rooms: 1, searches: 3, studio_jobs: 9, templates: 3 };
// a row without a key gets the Free plan's value; intro_monthly null is "no limit" (Plans p3)
export const DEFAULT_FEATURES: Features = { fee_bps: DEFAULT_FEE_BPS, seo_scan: false, reach_depth: 1, intro_monthly: 0, export_network: false, views_days: 0, browse_private: false, views_while_private: false, instant_alerts: false, look_counts: false, more_filters: false, history_days: 90, accounting_export: false, bulk_post: false , code_workspace: false };

const count = (d: number) => z.coerce.number().int().min(0).catch(d);
// a cap stored as null has no limit; JSON.stringify writes Infinity back as null (Plans p3 "No limit")
const cap = (d: number) => z.union([z.null().transform(() => Infinity), count(d)]);
const CapsShape = z.object({ open_jobs: cap(DEFAULT_CAPS.open_jobs), projects: cap(DEFAULT_CAPS.projects), rooms: cap(DEFAULT_CAPS.rooms),
  searches: cap(DEFAULT_CAPS.searches), studio_jobs: cap(DEFAULT_CAPS.studio_jobs), templates: cap(DEFAULT_CAPS.templates) });
const FeaturesShape = z.object({ fee_bps: z.coerce.number().int().min(0).max(10_000).catch(DEFAULT_FEE_BPS), seo_scan: z.boolean().catch(false), reach_depth: count(DEFAULT_FEATURES.reach_depth),
  intro_monthly: z.number().int().min(0).nullable().catch(DEFAULT_FEATURES.intro_monthly), export_network: z.boolean().catch(false),
  views_days: count(DEFAULT_FEATURES.views_days), browse_private: z.boolean().catch(false), views_while_private: z.boolean().catch(false),
  instant_alerts: z.boolean().catch(false), look_counts: z.boolean().catch(false), more_filters: z.boolean().catch(false),
  history_days: z.number().int().min(1).nullable().catch(DEFAULT_FEATURES.history_days), accounting_export: z.boolean().catch(false), bulk_post: z.boolean().catch(false), code_workspace: z.boolean().catch(false) });
const asObject = (v: unknown): Record<string, unknown> => (typeof v === "string" ? (() => { try { return JSON.parse(v); } catch { return {}; } })() : v) ?? {};

/** SEO & GEO and analytics on your own data belong to House (Plans doc, client call 2026-11-07). */
export const isHouse = (code: string) => code === "house";
export const capWord = (v: number) => (Number.isFinite(v) ? v.toLocaleString("en-GB") : "no limit");
/** A plan row's caps, defaults filled in. Keys not given default; keys given keep their value. */
export function capsOf(raw: unknown): Caps {
  const o = asObject(raw);
  return CapsShape.parse({ ...DEFAULT_CAPS, ...(typeof o === "object" ? o : {}) });
}
/** A plan row's features, defaults filled in. Unknown extra keys are kept out. */
export function featuresOf(raw: unknown): Features {
  const o = asObject(raw);
  return FeaturesShape.parse({ ...DEFAULT_FEATURES, ...(typeof o === "object" ? o : {}) });
}

const REACH = ["People you have worked with", "One introduction out", "Two introductions out"];
/** A plan's reach as the plan table says it (Plans p3 "How far your network reaches"). */
export const reachWords = (depth: number) => REACH[Math.min(3, Math.max(1, depth)) - 1]!;
