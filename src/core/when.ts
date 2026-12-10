// Dates and times the way the member asked for them (SPEC §Settings · 5, U3): one timezone, one date format, read from
// their settings and applied at render. A bare timezone string is accepted where a component only knows that much.
export type Fmt = { timezone: string; dateFormat: string };
export const DEFAULT_FMT: Fmt = { timezone: "Europe/London", dateFormat: "dd MMM yyyy" };
export const DATE_FORMATS = ["dd MMM yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"] as const;
/** What a member reads when they pick one: the date itself, never the pattern ("dd MMM yyyy" read as code, 2026-10-23). The two
 *  numeric ones that look alike say which number comes first. */
export function dateFormatLabel(format: string, d: Date = new Date(), timezone = DEFAULT_FMT.timezone): string {
  const shown = fmtDate(d, { timezone, dateFormat: format });
  return format === "dd/MM/yyyy" ? `${shown} (day first)` : format === "MM/dd/yyyy" ? `${shown} (month first)` : shown;
}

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

/** A long written date (14 October 2026) for invoices and the like, in the member's zone. A member who chose a numeric format reads that
 *  one here too: the invoice said "18 October 2026" to a member set to yyyy-MM-dd (26 C-15; SPEC L596 "every screen obeys them"). */
export function fmtLong(d: Date | string | number | null | undefined, f?: Fmt | string | null): string {
  const x = toDate(d); if (!x) return "—";
  if (["yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"].includes(norm(f).dateFormat)) return fmtDate(x, f);
  const t = parts(x, norm(f).timezone);
  return `${Number(t.dd)} ${t.MMMM} ${t.yyyy}`;
}

/** The zone's offset from UTC at an instant, in ms (positive east of Greenwich). */
function offsetAt(x: Date, timeZone: string): number {
  const t = parts(x, timeZone);
  const wall = Date.UTC(Number(t.yyyy), Number(t.MM) - 1, Number(t.dd), Number(t.HH), Number(t.mm));
  return wall - Math.floor(x.getTime() / 60_000) * 60_000;
}

/** A wall-clock "2026-11-01T10:00" typed by a member → the instant it names in their zone; null when it is not a wall-clock string. */
export function wallToInstant(wall: string, timeZone: string): Date | null {
  const m = wall.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map((v) => Number(v ?? 0));
  const asUtc = Date.UTC(y!, mo! - 1, d!, h!, mi!, s ?? 0);
  let guess = asUtc;
  for (let i = 0; i < 2; i++) guess = asUtc - offsetAt(new Date(guess), timeZone); // a second pass settles a clock change
  const out = new Date(guess);
  return Number.isNaN(out.getTime()) ? null : out;
}

/** An instant → the wall-clock string a datetime-local input shows for it in the member's zone. */
export function instantToWall(d: Date | string | number | null | undefined, timeZone: string): string {
  const x = toDate(d); if (!x) return "";
  const t = parts(x, timeZone);
  return `${t.yyyy}-${t.MM}-${t.dd}T${t.HH}:${t.mm}`;
}

// Timezones in words (fix 2026-10-23): a person picks "London · GMT+1", never the stored id "Europe/London", from every zone the runtime
// knows, grouped by region. The id is still what is kept and what every date is worked out in.
/** ICU still lists some places by their old names; the names people use now, so a saved "Asia/Kolkata" is on the list and not twice. */
const RENAMED: Record<string, string> = { "Asia/Calcutta": "Asia/Kolkata", "Africa/Asmera": "Africa/Asmara", "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Katmandu": "Asia/Kathmandu", "Asia/Rangoon": "Asia/Yangon", "Europe/Kiev": "Europe/Kyiv", "America/Godthab": "America/Nuuk", "Atlantic/Faeroe": "Atlantic/Faroe", "Pacific/Truk": "Pacific/Chuuk", "Pacific/Ponape": "Pacific/Pohnpei", "Pacific/Enderbury": "Pacific/Kanton" };
const REGION: Record<string, string> = { Africa: "Africa", America: "Americas", Antarctica: "Antarctica", Arctic: "Arctic", Asia: "Asia", Atlantic: "Atlantic", Australia: "Australia", Europe: "Europe", Indian: "Indian Ocean", Pacific: "Pacific" };

/** The offset from GMT at that moment: "GMT+1", "GMT-4", "GMT+5:30"; "GMT" itself for none. */
export function zoneOffset(zone: string, d: Date = new Date()): string {
  try { return (new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? zone).replace(/^GMT\+0$/, "GMT"); } catch { return zone; }
}
/** A zone as a person says it: the place, then its offset now ("New York · GMT-4", "Buenos Aires, Argentina · GMT-3", "UTC"). */
export function zoneLabel(zone: string, d: Date = new Date()): string {
  if (zone === "UTC" || zone === "Etc/UTC") return "UTC · no daylight saving";
  const [, ...rest] = (RENAMED[zone] ?? zone).split("/");
  if (!rest.length) return `${zone} · ${zoneOffset(zone, d)}`;
  const place = rest.reverse().map((s) => s.replaceAll("_", " ")).join(", ");
  return `${place} · ${zoneOffset(zone, d)}`;
}
/** Every zone, a group a region, each group by place name; `keep` (the saved one) is always on it even if the runtime lists it otherwise. */
export function zoneGroups(keep?: string | null, d: Date = new Date()): { region: string; zones: { id: string; label: string }[] }[] {
  const all = new Set<string>([...Intl.supportedValuesOf("timeZone").map((z) => RENAMED[z] ?? z), "UTC", ...(keep ? [keep] : [])]);
  const by = new Map<string, { id: string; label: string }[]>();
  for (const id of all) {
    const region = id === "UTC" ? "Universal" : REGION[id.split("/")[0]!] ?? "Other";
    by.set(region, [...(by.get(region) ?? []), { id, label: zoneLabel(id, d) }]);
  }
  const order = ["Universal", ...Object.values(REGION), "Other"];
  return order.filter((r) => by.has(r)).map((region) => ({ region, zones: by.get(region)!.sort((a, z) => a.label.localeCompare(z.label)) }));
}

/** Weeks shown to the nearest half, never below half a week; 0 and null are left as they are (UX walk 2026-12-08: "2.5714285714285716 wk"). */
export const halfWeeks = <T extends number | null>(w: T): T => (w ? Math.max(0.5, Math.round(w * 2) / 2) : w) as T;
