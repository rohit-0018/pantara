// A business's Google listing, read through the Places API (New), Text Search (Checklist 25: the business check's Google profile and
// reviews). A plain API key on a Google Cloud project is enough (no OAuth, OPEN-ASKS A13 is the Business Profile write side); with no
// GOOGLE_PLACES_KEY the port is off and the check says Google was not read. Tests use the fake (setPlacesForTests), never the network.
import { env } from "../env";

export type Listing = {
  id: string; name: string; address: string | null; phone: string | null; website: string | null; mapsUrl: string | null;
  rating: number | null; reviews: number; status: string | null; category: string | null; hours: boolean; photos: number;
  /** when the newest of the reviews Google returned was written */ newestReview: string | null;
};
export interface PlacesPort { name: string; find(query: string): Promise<Listing[]> }

export const PLACES_TIMEOUT_MS = 10_000;
const API = "https://places.googleapis.com/v1/places:searchText";
const FIELDS = ["id", "displayName", "formattedAddress", "nationalPhoneNumber", "internationalPhoneNumber", "websiteUri", "googleMapsUri", "rating", "userRatingCount",
  "businessStatus", "primaryTypeDisplayName", "regularOpeningHours", "photos", "reviews"].map((f) => `places.${f}`).join(",");

const str = (v: unknown, max = 300) => (typeof v === "string" && v.trim() ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Pure: one place from the API's answer, every field checked; anything missing is null, never guessed. */
export function listingOf(p: Record<string, unknown>): Listing | null {
  const id = str(p.id, 200); if (!id) return null;
  const name = str((p.displayName as { text?: unknown } | undefined)?.text, 200) ?? "";
  const reviews = Array.isArray(p.reviews) ? (p.reviews as { publishTime?: unknown }[]).map((r) => str(r.publishTime, 40)).filter((t): t is string => !!t && !Number.isNaN(Date.parse(t))) : [];
  return {
    id, name, address: str(p.formattedAddress), phone: str(p.nationalPhoneNumber, 60) ?? str(p.internationalPhoneNumber, 60), website: str(p.websiteUri, 500), mapsUrl: str(p.googleMapsUri, 500),
    rating: num(p.rating), reviews: Math.max(0, Math.round(num(p.userRatingCount) ?? 0)), status: str(p.businessStatus, 40),
    category: str((p.primaryTypeDisplayName as { text?: unknown } | undefined)?.text, 120), hours: !!p.regularOpeningHours,
    photos: Array.isArray(p.photos) ? p.photos.length : 0, newestReview: reviews.sort().at(-1) ?? null,
  };
}

export function placesApi(key: string, get: typeof fetch = fetch): PlacesPort {
  return {
    name: "google-places",
    async find(query) {
      const res = await get(API, { method: "POST", headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
        body: JSON.stringify({ textQuery: query.slice(0, 300), maxResultCount: 5 }), signal: AbortSignal.timeout(PLACES_TIMEOUT_MS) });
      if (!res.ok) throw new Error(`places answered ${res.status}`);
      const body = (await res.json()) as { places?: unknown };
      return (Array.isArray(body.places) ? body.places : []).map((p) => listingOf(p as Record<string, unknown>)).filter((l): l is Listing => !!l);
    },
  };
}

let override: PlacesPort | null | undefined;
export function places(): PlacesPort | null {
  if (override !== undefined) return override;
  const key = env().GOOGLE_PLACES_KEY;
  return key ? placesApi(key) : null;
}
/** null turns it off; undefined puts the environment's back. */
export function setPlacesForTests(p: PlacesPort | null | undefined) { override = p; }
