// The Google part of a business check (Checklist 25): which listing is the business's, and what its profile and reviews say. Pure; the
// listing comes from core/ports/places. Each finding a member can act on carries the words a "Fix it" puts in the Studio's box.
import type { Listing } from "@/core/ports/places";

export type CheckFinding = { key: string; part: "website" | "google" | "reviews" | "ai"; ok: boolean; says: string; fix: string | null; ask: string | null };
export type GoogleCheck = { listing: Listing | null; findings: CheckFinding[] };

const host = (u: string | null | undefined) => { try { return u ? new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./i, "").toLowerCase() : null; } catch { return null; } };
const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
export const REVIEWS_ENOUGH = 10, RATING_GOOD = 4.0, REVIEW_FRESH_DAYS = 90, PHOTOS_ENOUGH = 3;

/** The words Google is asked: the business's name and its town, as a customer would search for it. */
export const placesQuery = (co: { name: string; location: string | null }) => [co.name, co.location].filter(Boolean).join(", ");

/** Pure: the business's own listing among those found: the one whose website is the business's site, else the one with its name; never a
 *  stranger's listing because it came first. */
export function ownListing(found: Listing[], co: { name: string; site: string }): Listing | null {
  const h = host(co.site);
  const bySite = found.find((l) => h && host(l.website) === h);
  if (bySite) return bySite;
  const n = norm(co.name);
  return found.find((l) => n && (norm(l.name) === n || norm(l.name).startsWith(`${n} `) || n.startsWith(`${norm(l.name)} `))) ?? null;
}

/** Pure: what the listing and its reviews say, each with its fix. No listing is one finding: the business cannot be found on Google Maps. */
export function googleFindings(l: Listing | null, co: { name: string; site: string }, now = new Date()): CheckFinding[] {
  if (!l) return [{ key: "g.listing", part: "google", ok: false, says: `No Google listing found for ${co.name}: people searching on Google Maps cannot find the business.`, fix: "Claim or create the Google Business Profile, with the address, phone, hours and photos.",
    ask: `Draft our Google Business Profile for ${co.name}: the category, the description, the services and the opening hours, ready for me to paste in.` }];
  const out: CheckFinding[] = [{ key: "g.listing", part: "google", ok: true, says: `Listed on Google as ${l.name}${l.category ? `, ${l.category}` : ""}.`, fix: null, ask: null }];
  const add = (key: string, part: CheckFinding["part"], ok: boolean, good: string, bad: string, fix: string, ask: string | null) => out.push({ key, part, ok, says: ok ? good : bad, fix: ok ? null : fix, ask: ok ? null : ask });
  add("g.open", "google", l.status === null || l.status === "OPERATIONAL", "Shown as open.", `Google shows the business as ${l.status === "CLOSED_PERMANENTLY" ? "closed for good" : "closed for now"}.`, "Mark it open again in the Google Business Profile.", null);
  add("g.site", "google", !!l.website && host(l.website) === host(co.site), "The listing links to the website.", l.website ? `The listing links to ${host(l.website)}, not ${host(co.site)}.` : "The listing has no website.", `Set the website on the listing to ${co.site}.`, null);
  add("g.phone", "google", !!l.phone, "The listing has a phone number.", "The listing has no phone number.", "Add the business phone number to the listing.", null);
  add("g.hours", "google", l.hours, "Opening hours are on the listing.", "No opening hours on the listing: Google may show the business as closed.", "Add the opening hours, and holiday hours.", null);
  add("g.photos", "google", l.photos >= PHOTOS_ENOUGH, `${l.photos} photos on the listing.`, l.photos ? `Only ${l.photos} photo${l.photos === 1 ? "" : "s"} on the listing.` : "No photos on the listing.", "Add photos of the place, the team and the work.",
    `Make ${PHOTOS_ENOUGH} pictures for ${co.name}'s Google listing: the place, the work and the team.`);
  const rated = l.rating !== null && l.reviews > 0;
  add("r.count", "reviews", l.reviews >= REVIEWS_ENOUGH, `${l.reviews} Google reviews.`, l.reviews ? `Only ${l.reviews} Google review${l.reviews === 1 ? "" : "s"}: fewer than ${REVIEWS_ENOUGH} looks new or quiet to a customer.` : "No Google reviews yet.",
    "Ask happy customers for a review, with the listing's review link.", `Write a short message I can send to happy customers asking for a Google review of ${co.name}, with a place for the link.`);
  if (rated) add("r.rating", "reviews", l.rating! >= RATING_GOOD, `Rated ${l.rating!.toFixed(1)} out of 5.`, `Rated ${l.rating!.toFixed(1)} out of 5: under ${RATING_GOOD.toFixed(1)} puts many customers off.`, "Answer every review, the poor ones first, and fix what they name.",
    `Help me answer our Google reviews for ${co.name} kindly, the critical ones first, and say what we are changing.`);
  if (l.newestReview) {
    const days = Math.floor((+now - Date.parse(l.newestReview)) / 86_400_000);
    add("r.fresh", "reviews", days <= REVIEW_FRESH_DAYS, "Reviewed in the last three months.", `The newest review is ${Math.round(days / 30)} months old.`, "Ask recent customers for a review.", `Write a short message I can send to recent customers asking for a Google review of ${co.name}.`);
  }
  return out;
}
