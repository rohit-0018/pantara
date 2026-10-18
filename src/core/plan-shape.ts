// The one reader of a plan's `caps` and `features` JSON (26 Q-10, Q-11): every key gets the platform default when the row lacks it
// or holds something that is not the right shape, so Premium never shows "undefined" while underCap enforces a default.
import { z } from "zod";

export type Caps = { open_jobs: number; projects: number; rooms: number };
export type Features = { fee_bps: number; seo_scan: boolean; reach_depth: number };

/** 250 basis points = 2.5%, the prototype's displayed fee (design/08; client input pending). */
export const DEFAULT_FEE_BPS = 250;
export const DEFAULT_CAPS: Caps = { open_jobs: 10, projects: 3, rooms: 2 };
export const DEFAULT_FEATURES: Features = { fee_bps: DEFAULT_FEE_BPS, seo_scan: false, reach_depth: 2 };

const count = (d: number) => z.coerce.number().int().min(0).catch(d);
const CapsShape = z.object({ open_jobs: count(DEFAULT_CAPS.open_jobs), projects: count(DEFAULT_CAPS.projects), rooms: count(DEFAULT_CAPS.rooms) });
const FeaturesShape = z.object({ fee_bps: z.coerce.number().int().min(0).max(10_000).catch(DEFAULT_FEE_BPS), seo_scan: z.boolean().catch(false), reach_depth: count(DEFAULT_FEATURES.reach_depth) });
const asObject = (v: unknown): Record<string, unknown> => (typeof v === "string" ? (() => { try { return JSON.parse(v); } catch { return {}; } })() : v) ?? {};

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
