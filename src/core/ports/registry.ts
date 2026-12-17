// The company register a company is filed in, read for its activity codes (client checklist, item 74.2): Companies House for a UK company,
// whose profile lists its SIC 2007 codes. Only the codes are read, nothing else. Off without COMPANIES_HOUSE_API_KEY, and off for a company
// registered outside the UK, where the company types its own codes instead. Tests put a fake here; never the network.
import { env } from "../env";
import type { Scheme } from "../industries";

export type RegisteredCodes = { scheme: Scheme; codes: string[]; register: string };
export interface RegistryReader {
  /** The company's registered activity codes, or null when the register has no such company. Throws when the register cannot be reached. */
  activityCodes(country: string, number: string): Promise<RegisteredCodes | null>;
}

/** "Registered in" is the company's own words: GB, UK, England and Wales, Scotland, United Kingdom… all mean Companies House. */
export const isUkRegister = (registeredIn: string | null | undefined) => !!registeredIn && /\b(uk|gb|united kingdom|great britain|england|wales|scotland|northern ireland)\b/i.test(registeredIn);
/** A Companies House company number: eight characters, digits or two letters then six digits (SC123456, NI012345). */
export const ukCompanyNumber = (n: string) => { const t = n.trim().toUpperCase().replace(/\s+/g, ""); return /^([0-9]{8}|[A-Z]{2}[0-9]{6}|[0-9]{6,7})$/.test(t) ? t.padStart(8, "0") : null; };

export const companiesHouse = (key: string): RegistryReader => ({
  async activityCodes(country, number) {
    if (!isUkRegister(country)) return null;
    const n = ukCompanyNumber(number);
    if (!n) return null;
    const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 8_000);
    try {
      const res = await fetch(`https://api.company-information.service.gov.uk/company/${encodeURIComponent(n)}`, {
        headers: { authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`, accept: "application/json" }, signal: ac.signal,
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`companies house answered ${res.status}`);
      const body = (await res.json()) as { sic_codes?: unknown };
      const codes = Array.isArray(body.sic_codes) ? body.sic_codes.filter((c): c is string => typeof c === "string" && /^[0-9]{4,5}$/.test(c)).slice(0, 4) : [];
      return { scheme: "sic", codes, register: "Companies House" };
    } finally { clearTimeout(timer); }
  },
});

let override: RegistryReader | null | undefined;
export function setRegistryForTests(r: RegistryReader | null | undefined) { override = r; }

/** The reader, or null when no register can be read here (no key): the company then types its codes. */
export function registry(): RegistryReader | null {
  if (override !== undefined) return override;
  const key = env().COMPANIES_HOUSE_API_KEY;
  return key ? companiesHouse(key) : null;
}
