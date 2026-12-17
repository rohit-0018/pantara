// A work email at the company's own domain (Checklist 69: one of the things "checked officially"). Pure: read from the addresses alone.
// A personal mailbox (Gmail, Outlook, iCloud ...) is nobody's company, so it never counts.

const FREE_MAIL = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|qq|fastmail|hey|tutanota)\./i;

/** The domain of an email when it is a work one; null for a personal mailbox or a test address. */
export function emailDomain(email: string | null | undefined): string | null {
  const d = email?.split("@")[1]?.trim().toLowerCase();
  return d && d.includes(".") && !FREE_MAIL.test(d) && !d.endsWith(".test") && !d.endsWith(".example") ? d : null;
}

/** The domain of a website, without "www.": "https://www.acme.com/about" → "acme.com". */
export function siteDomain(url: string | null | undefined): string | null {
  const raw = url?.trim().toLowerCase();
  if (!raw) return null;
  try {
    const host = new URL(raw.includes("://") ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch { return null; }
}

/** The email is a work address at this domain or one of its subdomains ("sam@uk.acme.com" works at acme.com). */
export function worksAt(email: string | null | undefined, domain: string | null | undefined): boolean {
  const d = emailDomain(email), want = domain?.trim().toLowerCase().replace(/^www\./, "");
  return !!d && !!want && (d === want || d.endsWith(`.${want}`));
}
