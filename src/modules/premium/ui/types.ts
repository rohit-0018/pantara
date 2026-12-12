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
/** The fee is not a plan feature (Take-Rate doc, 2026-10-26): every plan pays the same take rate, 12% of a brick's first 10,000 and 6% above,
 *  paid by the buyer on top, at least 5 a job (TAKE_RATE.minMinor; tester 2026-12-12: a £20 job paid £5 and the page said only 12%). Kept as a function of the plan so the cards still read it in one place. */
export const feePct = (_p: PlanRow) => "12% (6% above 10,000, at least 5 a job)";
