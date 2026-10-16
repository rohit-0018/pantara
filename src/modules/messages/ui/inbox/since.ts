// How long ago, in the inbox's short grammar: 12m, 5h, 3d, 1w, 2mo. `now` is passed in so a render reads one clock.
import { fmtDateTime, type Fmt } from "@/core/when";

export function since(at: Date | string | null | undefined, now: number): string {
  if (!at) return "";
  const m = Math.max(0, Math.floor((now - new Date(at).getTime()) / 60_000));
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24); if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7); if (d < 60) return `${w}w`;
  return `${Math.floor(d / 30)}mo`;
}

/** The 24-hour time alone, in the member's zone. */
export function clockOf(at: Date | string, f: Fmt): string {
  return fmtDateTime(at, f).split(", ").pop() ?? "";
}
