// What a job's worker needs to log in to, suggested from the job's words (Checklist 52.3, design/53). Pure and free of server code, so the
// confirm sheet and the board show the same lines the readiness check reads (core/readiness).
export type Connector = "google" | "x";
export type AccessLine = { what: string; connector: Connector | null; given: boolean };

const ACCESS: { re: RegExp; what: string; connector: Connector | null }[] = [
  { re: /\b(google (business )?profile|google maps|google reviews?|reviews? on google)\b/i, what: "Your Google Business Profile", connector: "google" },
  { re: /\b(website|web ?site|landing page|web ?page|seo|site speed|homepage|domain|hosting|wordpress|shopify|squarespace|wix)\b/i, what: "Your website's admin or hosting login", connector: null },
  { re: /\b(x|twitter|tweets?)\b/i, what: "Your X account", connector: "x" },
  { re: /\b(instagram|tiktok|facebook|linkedin|social media|social posts?|socials)\b/i, what: "Your social media accounts", connector: null },
  { re: /\b(bookkeeping|book-keeping|xero|quickbooks|vat return|tax return|accounts?|payroll)\b/i, what: "Your bookkeeping (Xero or QuickBooks)", connector: null },
  { re: /\b(newsletter|mailchimp|email list|mailing list|email campaign)\b/i, what: "Your email list tool", connector: null },
  { re: /\b(google ads|meta ads|facebook ads|ad campaign|paid ads|ads account)\b/i, what: "Your ads account", connector: null },
];
/** What a job's worker would need access to, suggested from its words; none when it needs nothing logged in to. */
export function accessNeeds(text: string): AccessLine[] {
  const out: AccessLine[] = [];
  for (const a of ACCESS) if (a.re.test(text) && !out.some((o) => o.what === a.what)) out.push({ what: a.what, connector: a.connector, given: false });
  return out.slice(0, 5);
}
