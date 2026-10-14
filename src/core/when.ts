// Dates and times the way the member asked for them (SPEC §Settings · 5, U3): one timezone, one date format, read from
// their settings and applied at render. A bare timezone string is accepted where a component only knows that much.
export type Fmt = { timezone: string; dateFormat: string };
export const DEFAULT_FMT: Fmt = { timezone: "Europe/London", dateFormat: "dd MMM yyyy" };
export const DATE_FORMATS = ["dd MMM yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"] as const;

const norm = (f: Fmt | string | null | undefined): Fmt => (typeof f === "string" ? { ...DEFAULT_FMT, timezone: f } : f ?? DEFAULT_FMT);
const toDate = (d: Date | string | number | null | undefined): Date | null => { if (d === null || d === undefined) return null; const x = new Date(d); return Number.isNaN(x.getTime()) ? null : x; };

function parts(x: Date, timeZone: string) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(x);
  const get = (t: string) => p.find((q) => q.type === t)?.value ?? "";
  const monthShort = new Intl.DateTimeFormat("en-GB", { timeZone, month: "short" }).format(x);
  const monthLong = new Intl.DateTimeFormat("en-GB", { timeZone, month: "long" }).format(x);
  return { yyyy: get("year"), MM: get("month"), dd: get("day"), HH: get("hour") === "24" ? "00" : get("hour"), mm: get("minute"), MMM: monthShort, MMMM: monthLong };
}

/** The date in the member's format: 14 Oct 2026, 2026-10-14, 14/10/2026 or 10/14/2026. */
export function fmtDate(d: Date | string | number | null | undefined, f?: Fmt | string | null): string {
  const x = toDate(d); if (!x) return "—";
  const { timezone, dateFormat } = norm(f);
  const t = parts(x, timezone);
  switch (dateFormat) {
    case "yyyy-MM-dd": return `${t.yyyy}-${t.MM}-${t.dd}`;
    case "dd/MM/yyyy": return `${t.dd}/${t.MM}/${t.yyyy}`;
    case "MM/dd/yyyy": return `${t.MM}/${t.dd}/${t.yyyy}`;
    default: return `${t.dd} ${t.MMM} ${t.yyyy}`;
  }
}

/** Date and a 24-hour time, in the member's zone and format. */
export function fmtDateTime(d: Date | string | number | null | undefined, f?: Fmt | string | null): string {
  const x = toDate(d); if (!x) return "—";
  const t = parts(x, norm(f).timezone);
  return `${fmtDate(x, f)}, ${t.HH}:${t.mm}`;
}

/** Month and year only, for ranges and histories. */
export function fmtMonth(d: Date | string | number | null | undefined, f?: Fmt | string | null, long = false): string {
  const x = toDate(d); if (!x) return "—";
  const t = parts(x, norm(f).timezone);
  return `${long ? t.MMMM : t.MMM} ${t.yyyy}`;
}

/** A long written date (14 October 2026) for invoices and the like, in the member's zone. */
export function fmtLong(d: Date | string | number | null | undefined, f?: Fmt | string | null): string {
  const x = toDate(d); if (!x) return "—";
  const t = parts(x, norm(f).timezone);
  return `${Number(t.dd)} ${t.MMMM} ${t.yyyy}`;
}
