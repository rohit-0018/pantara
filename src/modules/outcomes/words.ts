// The outcomes library in one plain line (Checklist Part 5 item 72): what work like this really cost, how long it took and what it got,
// with how many finished jobs that rests on. Nothing when the library has too few. Pure.
import { fmt } from "@/core/money";
import type { LibraryKind } from "./queries";

const days = (d: number) => (d < 1 ? "under a day" : `${Math.round(d)} day${Math.round(d) === 1 ? "" : "s"}`);

export function librarySays(lib: LibraryKind): string | null {
  const bits: string[] = [];
  if (!lib.cost.thin && lib.cost.value !== null) bits.push(`typically ${fmt(lib.cost.value, lib.cost.currency)}`);
  if (!lib.days.thin && lib.days.value !== null) bits.push(`${days(lib.days.value)} from taken to confirmed`);
  if (!lib.checks.thin && lib.checks.value !== null) bits.push(`${lib.checks.value}% of checks passed`);
  if (!lib.result.thin && lib.result.value !== null) bits.push(`results ${lib.result.value > 0 ? "up" : lib.result.value < 0 ? "down" : "unchanged"}${lib.result.value !== 0 ? ` by ${Math.abs(lib.result.value)}` : ""}${lib.result.unit ? ` ${lib.result.unit === "out of 100" ? "points on the website check" : lib.result.unit}` : ""} (${lib.result.up} of ${lib.result.measured} measured went up)`);
  if (!bits.length) return null;
  return `Work like this on Pantara: ${bits.join(", ")}. From ${lib.n} finished ${lib.basis === "type" ? "jobs of this type" : "jobs in this field"}, without names.`;
}
