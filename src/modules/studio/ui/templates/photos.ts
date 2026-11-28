// Every template's picture is a real photograph of its business (user 2026-11-27: "each and every template here is bad, make it normal, if
// its a mobile just show a mobile but make it look real"): public/templates/<label>.jpg, from Unsplash under its free licence
// (public/templates/CREDITS.txt says where each came from). Each is 1080×1350, the cards' own 4:5, so the card never crops it a second time
// (user 2026-11-27: "a clear hd pic which does not cut off, should match each job perfectly"). A template added later without a photo keeps
// its drawn picture.
const LABELS = [
  "app-surface", "audit-and-ship", "bridge-build", "company-start", "dao-setup", "data-product", "developer-platform", "dex-launch",
  "incident-recovery", "lending-market", "nft-collection", "payments-product", "raise", "research-report", "rwa-tokenisation", "settlement-layer",
  "stablecoin-issue", "starter-airbnb-renovation", "starter-bakery", "starter-cafe", "starter-clothing-brand", "starter-dao", "starter-event",
  "starter-fitness-studio", "starter-launchpad", "starter-local-agency", "starter-meme-coin", "starter-mobile-app", "starter-newsletter-media",
  "starter-nft-collection", "starter-online-shop", "starter-podcast-channel", "starter-restaurant", "starter-saas-product", "starter-shoe-brand",
  "starter-telegram-mini-app", "swimming-pool", "token-launch", "validator-business", "wallet-product",
] as const;
export const TEMPLATE_PHOTOS: ReadonlySet<string> = new Set(LABELS);

/** The photo's address for a template, or null when it has none yet. */
export function photoOf(label: string): string | null {
  return TEMPLATE_PHOTOS.has(label) ? `/templates/${label}.jpg` : null;
}
