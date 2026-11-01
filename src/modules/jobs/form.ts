// The job form → act input. Price comes in as "1,250.00" and leaves as minor units (a plain module: server actions may only export async functions).
import { viewer } from "@/core/session";
import { wallToInstant, DEFAULT_FMT } from "@/core/when";
import { toMinor } from "@/core/money";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

/** The payment-terms fields (ui/PaymentTermsFields) → act input, for Post work and a job cut from a conversation alike. */
export function termsFrom(d: FormData) {
  return { hold: str(d, "hold") ?? "on_accept", kinds: d.getAll("kinds").map(String).filter(Boolean), upfrontPct: str(d, "upfrontPct") ?? "0" };
}

/** The job form → act input. Price comes in as "1,250.00" and leaves as minor units. */
export function bodyFrom(d: FormData) {
  const price = str(d, "price");
  const minor = price === undefined ? undefined : toMinor(price);
  return {
    title: str(d, "title"), description: str(d, "description") ?? "", fieldId: str(d, "fieldId"), jobTypeCode: str(d, "jobTypeCode"),
    price: minor === null ? "x" : minor?.toString(), currency: str(d, "currency"),
    deadline: opt(d, "deadline") ?? null,
    criteria: d.getAll("criteria").map(String).map((t) => t.trim()).filter(Boolean).map((text) => ({ text })),
    paymentTerms: termsFrom(d),
    visibility: str(d, "visibility") ?? "public", societyId: opt(d, "societyId") ?? null, inviteCompanyId: opt(d, "inviteCompanyId") || undefined,
    // the picture is only said when the form has the picker; absent, an edit keeps what the job wears
    cardBg: d.has("cardBg") ? opt(d, "cardBg") ?? null : undefined,
  };
}


/** The deadline as typed, read in the member's own zone: a wall-clock string becomes the instant it names there (SPEC §Settings · 5, U3). */
export async function deadlineIn(d: FormData, key = "deadline"): Promise<string | null> {
  const v = opt(d, key);
  if (!v) return null;
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(v)) return v; // already an instant
  const tz = (await viewer())?.settings.timezone ?? DEFAULT_FMT.timezone;
  return wallToInstant(v, tz)?.toISOString() ?? v;
}

/** A stored draft or template body → form values: only the fields the form knows, as strings; anything else is dropped rather than crashing the page. */
export function safeValues(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of ["title", "description", "fieldId", "jobTypeCode", "price", "currency", "deadline", "visibility", "societyId", "hold", "upfrontPct", "cardBg"]) if (typeof b[k] === "string" || typeof b[k] === "number") out[k] = String(b[k]);
  if (Array.isArray(b.criteria)) out.criteria = b.criteria.map((c) => (typeof c === "string" ? { text: c } : c && typeof c === "object" && typeof (c as { text?: unknown }).text === "string" ? { text: (c as { text: string }).text } : null)).filter(Boolean);
  if (Array.isArray(b.kinds)) out.kinds = b.kinds.filter((k) => typeof k === "string");
  if (b.paymentTerms && typeof b.paymentTerms === "object") out.paymentTerms = b.paymentTerms;
  return out;
}
