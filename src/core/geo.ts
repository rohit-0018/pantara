// The country of a client address, looked up here from DB-IP's free country database (vendor/geo, CC BY 4.0: pages that show a result link
// to db-ip.com). No outside service is asked and nothing but the two-letter country is kept: the address itself is never stored (ip_hash).
// Used only when the edge in front sends no country of its own (Render sends none; client call 2026-10-19, item 19).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { isIP } from "node:net";
import { Reader, type CountryResponse } from "mmdb-lib";
import { log } from "./log";

export const GEO_FILE = join(process.cwd(), "vendor/geo/dbip-country-lite.mmdb.gz");
let reader: Reader<CountryResponse> | null | undefined;

function open() {
  if (reader !== undefined) return reader;
  try { reader = new Reader(gunzipSync(readFileSync(GEO_FILE))); }
  catch (e) { reader = null; log.warn({ file: GEO_FILE, err: (e as Error).message }, "geo: no country database; sessions show no country"); }
  return reader;
}

/** Two letters, or null for a private, reserved or unknown address. Never throws. */
export function countryOfIp(ip: string | null | undefined): string | null {
  if (!ip || !isIP(ip)) return null;
  try {
    const hit = open()?.get(ip);
    // DB-IP's own file is MaxMind-shaped (country.iso_code); some repackagings flatten it to country_code
    const c = (hit?.country?.iso_code ?? (hit as { country_code?: string } | null)?.country_code ?? "").toUpperCase();
    return /^[A-Z]{2}$/.test(c) && c !== "ZZ" ? c : null;
  } catch { return null; }
}
