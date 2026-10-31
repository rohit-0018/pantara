// Repricing a project's jobs (design/29 §Projects).
import { MAX_PRICE_MINOR } from "@/core/money";

/** Half up to the minor unit; null when the result is no price. */
export function bump(price: bigint, percent: number): bigint | null {
  const to = (price * BigInt(100 + percent) + 50n) / 100n;
  return to > 0n && to <= MAX_PRICE_MINOR ? to : null;
}

const WORKED = new Set(["accepted", "delivered", "disputed"]);

/** Why a job stays as it is; one picked up is never changed (design/29 §Projects). */
export function stays(j: { state: string; holder_company_id: string | null }, hold: { state: string; rail_ref: string | null } | null): string | null {
  if (j.state !== "open" || j.holder_company_id) return WORKED.has(j.state) || j.holder_company_id ? "picked up" : j.state === "confirmed" || j.state === "paid" ? "finished" : "closed";
  if (hold && (hold.state !== "pending" || hold.rail_ref)) return "its money is already arranged";
  return null;
}
