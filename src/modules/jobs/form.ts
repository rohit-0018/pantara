// The job form → act input. Price comes in as "1,250.00" and leaves as minor units (a plain module: server actions may only export async functions).
import { toMinor } from "@/core/money";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

/** The job form → act input. Price comes in as "1,250.00" and leaves as minor units. */
export function bodyFrom(d: FormData) {
  const price = str(d, "price");
  const minor = price === undefined ? undefined : toMinor(price);
  return {
    title: str(d, "title"), description: str(d, "description") ?? "", fieldId: str(d, "fieldId"), jobTypeCode: str(d, "jobTypeCode"),
    price: minor === null ? "x" : minor?.toString(), currency: str(d, "currency"),
    deadline: opt(d, "deadline") ?? null,
    criteria: d.getAll("criteria").map(String).map((t) => t.trim()).filter(Boolean).map((text) => ({ text })),
    paymentTerms: { hold: str(d, "hold") ?? "on_accept", kinds: d.getAll("kinds").map(String).filter(Boolean), upfrontPct: str(d, "upfrontPct") ?? "0" },
    visibility: str(d, "visibility") ?? "public", societyId: opt(d, "societyId") ?? null, inviteCompanyId: opt(d, "inviteCompanyId") || undefined,
  };
}

