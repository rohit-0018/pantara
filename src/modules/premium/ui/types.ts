import type { plans, premiumOf } from "../queries";
import { capsOf as capsOfRow, featuresOf as featuresOfRow } from "@/core/plan-shape";
import type { capHolders } from "../premium-queries";

export type PlanRow = Awaited<ReturnType<typeof plans>>[number];
export type Mine = Awaited<ReturnType<typeof premiumOf>>;
export type Holders = Awaited<ReturnType<typeof capHolders>>;
export type CapKey = "open_jobs" | "projects" | "rooms";
export const capsOf = (p: PlanRow) => capsOfRow(p.caps); // the one parser, defaults filled in (26 Q-11)
export const featuresOf = (p: PlanRow) => featuresOfRow(p.features);
export const CAP_NAMES: Record<CapKey, string> = { open_jobs: "Open jobs at once", projects: "Open projects at once", rooms: "Societies you belong to" }; // bricks and blocks (Plans p1)
/** The fee a plan's holder pays on work it posts; a plan that does not set one takes DEFAULT_FEE_BPS (core/plan-shape). */
export const feePct = (p: PlanRow) => `${(featuresOf(p).fee_bps / 100).toFixed(1).replace(/\.0$/, "")}%`;
