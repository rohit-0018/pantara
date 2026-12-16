// Official sources first (Checklist 30: "Use official sources first and show them"). A page is official when it is a government's, a
// regulator's or an official statistics body's: GOV.UK and any .gov.uk (HMRC, Companies House, ONS, the FSA, HSE), another country's
// government domain, the EU's, the NHS, and the UK regulators whose own domains are not on .gov.uk. Pure: read from the address alone.
const DOMAINS = [/(^|\.)gov\.uk$/, /(^|\.)gov$/, /(^|\.)gov\.[a-z]{2}$/, /(^|\.)gouv\.fr$/, /(^|\.)gc\.ca$/, /(^|\.)europa\.eu$/, /(^|\.)nhs\.uk$/,
  /(^|\.)police\.uk$/, /(^|\.)parliament\.uk$/, /(^|\.)gov\.wales$/, /(^|\.)gov\.scot$/];
const BODIES = new Set(["fca.org.uk", "ico.org.uk", "ofcom.org.uk", "sra.org.uk", "cqc.org.uk", "asa.org.uk", "acas.org.uk", "bankofengland.co.uk",
  "british-business-bank.co.uk", "financial-ombudsman.org.uk", "ukri.org", "who.int", "oecd.org", "un.org", "worldbank.org", "imf.org"]);

const hostOf = (href: string): string | null => { try { return new URL(href).hostname.toLowerCase().replace(/^www\./, ""); } catch { return null; } };

/** Is the page at this address an official one: a government's, a regulator's or official statistics'. */
export function isOfficial(href: string | null | undefined): boolean {
  const h = href ? hostOf(href) : null;
  if (!h) return false;
  if (DOMAINS.some((d) => d.test(h))) return true;
  return [...BODIES].some((b) => h === b || h.endsWith(`.${b}`));
}

/** The same sources with the official ones first, each group in its own order. */
export function officialFirst<T extends { href: string }>(xs: readonly T[]): T[] {
  return [...xs.filter((x) => isOfficial(x.href)), ...xs.filter((x) => !isOfficial(x.href))];
}
