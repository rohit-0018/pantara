import type { plans, premiumOf } from "../queries";
import type { capHolders } from "../premium-queries";

export type PlanRow = Awaited<ReturnType<typeof plans>>[number];
export type Mine = Awaited<ReturnType<typeof premiumOf>>;
export type Holders = Awaited<ReturnType<typeof capHolders>>;
export type CapKey = "open_jobs" | "projects" | "rooms";
export const capsOf = (p: PlanRow) => p.caps as { open_jobs: number; projects: number; rooms: number };
export const featuresOf = (p: PlanRow) => p.features as { seo_scan?: boolean; reach_depth?: number; fee_bps?: number };
export const CAP_NAMES: Record<CapKey, string> = { open_jobs: "Jobs open at once", projects: "Projects", rooms: "Rooms you run" };
/** The fee a plan takes on settled work; a plan that does not set one takes the platform default in src/core/plans.ts (250 basis points). */
export const feePct = (p: PlanRow) => `${((featuresOf(p).fee_bps ?? 250) / 100).toFixed(1).replace(/\.0$/, "")}%`;
