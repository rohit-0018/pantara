// Every template's picture is a real photograph of its business (user 2026-11-27: "each and every template here is bad, make it normal, if
// its a mobile just show a mobile but make it look real"): public/templates/<label>.jpg, from Unsplash under its free licence
// (public/templates/CREDITS.txt says where each came from). Each is 1080×1350, the cards' own 4:5, so the card never crops it a second time
// (user 2026-11-27: "a clear hd pic which does not cut off, should match each job perfectly"). A template added later without a photo keeps
// its drawn picture. A photo replaced later takes a new name (<label>-2.jpg and on, REVISED): the image optimiser and the browsers keep a
// picture by its address for a day (next.config minimumCacheTTL), so the same name would go on showing the old one (user 2026-12-01: "I
// don't see the new photos in studio").
const LABELS = [
  "app-surface", "audit-and-ship", "bridge-build", "company-start", "dao-setup", "data-product", "developer-platform", "dex-launch",
  "incident-recovery", "lending-market", "nft-collection", "payments-product", "raise", "research-report", "rwa-tokenisation", "settlement-layer",
  "stablecoin-issue", "starter-airbnb-renovation", "starter-bakery", "starter-cafe", "starter-clothing-brand", "starter-dao", "starter-event",
  "starter-fitness-studio", "starter-launchpad", "starter-local-agency", "starter-meme-coin", "starter-mobile-app", "starter-newsletter-media",
  "starter-nft-collection", "starter-online-shop", "starter-podcast-channel", "starter-restaurant", "starter-saas-product", "starter-shoe-brand",
  "starter-telegram-mini-app", "swimming-pool", "token-launch", "validator-business", "wallet-product",
] as const;
export const TEMPLATE_PHOTOS: ReadonlySet<string> = new Set(LABELS);

/** The templates whose photo was replaced, and how many times: the nine the team sent on 2026-12-01 ("add them to their respective
 *  templates"). */
const REVISED: Readonly<Record<string, number>> = Object.fromEntries(([
  "nft-collection", "payments-product", "starter-mobile-app", "starter-online-shop", "starter-restaurant", "starter-saas-product",
  "starter-shoe-brand", "starter-telegram-mini-app", "swimming-pool",
] as const).map((l) => [l, 2]));

/** The file a template's photo is in, public/templates/<this>. */
export const photoFile = (label: string) => `${label}${REVISED[label] ? `-${REVISED[label]}` : ""}.jpg`;

/** The photo's address for a template, or null when it has none yet. */
export function photoOf(label: string): string | null {
  return TEMPLATE_PHOTOS.has(label) ? `/templates/${photoFile(label)}` : null;
}
