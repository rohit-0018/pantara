// The visibility analysis: fetch the company's public footprint (allowlisted, bounded), extract facts, compare to a checklist, propose work.
// Deterministic; a model may later write prose around the same findings (design/09 §analyseVisibility). Nothing here invents a figure.
import { distribution } from "./geo";
import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { checkServerIdentity, type PeerCertificate, type TLSSocket } from "node:tls";
import { env } from "@/core/env";

/** `note`: said, but not a check (a market Pantara cannot place), so it counts in no score. `market`/`lang`: a GEO finding's market (geo.ts). */
export type Finding = { key: string; ok: boolean; says: string; fix: string | null; field: string | null; note?: boolean; market?: string; lang?: string };
export type Facts = { status: number; title: string | null; description: string | null; h1: number; schemaOrg: boolean; og: boolean; canonical: boolean; viewport: boolean; links: number; robotsNoindex: boolean; bytes: number; lang: string | null;
  /** the language versions the page points to (link rel=alternate hreflang), lower case; older stored scans have none */ hreflang: string[];
  /** how the site answered, measured by the fetch and never read from the page (client call 2026-12-07): absent where nothing was measured */ reach?: Reach;
  /** the business information the page gives (call 2026-12-07, completion checks for business information): a way to reach it, and the
   *  businesses its structured data names; absent on scans stored before 2026-12-12, which are then not judged on it */ contact?: { email: boolean; phone: boolean; page?: boolean }; orgs?: Org[] };
/** A business the page's schema.org data names, and whether it gives its address and phone. */
export type Org = { type: string; name: string; address: boolean; phone: boolean };
/** The company whose own website is scanned, as its Pantara profile has it: its page is held to the same name and place. */
export type Owner = { name: string; location: string | null };
/** ms: until the server began to answer (time to first byte, not the page's full load); https: the address the page came from in the end;
 *  cert: whole days left on its certificate, and how many it was issued for; bad: the certificate a browser would refuse, and why (the page
 *  was then read without trusting it, only so the rest of the check could run: tester 2026-12-12, expired.badssl.com failed the whole scan). */
export type Reach = { ms: number; https: boolean; cert?: { left: number; life: number }; bad?: CertProblem };
export type CertProblem = "expired" | "self-signed" | "wrong-host" | "untrusted";
/** Pure: the certificate fault a TLS error names (Node's code on the error, or undici's on its cause), or null when it is not one. */
export function certProblem(e: unknown): CertProblem | null {
  const code = String((e as { code?: string })?.code ?? "") + " " + String((e as { cause?: { code?: string } })?.cause?.code ?? "");
  const m = String((e as { message?: string })?.message ?? "");
  if (/CERT_HAS_EXPIRED/.test(code) || /certificate has expired/i.test(m)) return "expired";
  // a chain ending in a root nobody trusts: the site's own certificate is not self-signed (QA 2026-12-12 #32)
  if (/SELF_SIGNED_CERT_IN_CHAIN/.test(code) || /self[- ]signed certificate in certificate chain/i.test(m)) return "untrusted";
  if (/DEPTH_ZERO_SELF_SIGNED_CERT/.test(code) || /self[- ]signed certificate/i.test(m)) return "self-signed";
  if (/ERR_TLS_CERT_ALTNAME_INVALID/.test(code) || /Hostname\/IP does not match/i.test(m)) return "wrong-host";
  if (/UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT|CERT_UNTRUSTED|CERT_REVOKED|CERT_NOT_YET_VALID|CERT_SIGNATURE_FAILURE|INVALID_CA/.test(code)
    || /unable to verify the first certificate|unable to get (?:local )?issuer certificate/i.test(m)) return "untrusted";
  return null;
}

/** Pure: the fault a browser would refuse on an untrusted read; null when sound, undefined when a resumed session shows no certificate (QA 2026-12-13 #32). */
export function tlsFault(sock: { authorized: boolean; authorizationError?: unknown }, peer: { raw?: unknown }, host: string): string | null | undefined {
  if (!sock.authorized) return String(sock.authorizationError ?? "UNABLE_TO_VERIFY_LEAF_SIGNATURE");
  if (!peer.raw) return undefined;
  return checkServerIdentity(host.replace(/^\[|\]$/g, ""), peer as PeerCertificate) ? "ERR_TLS_CERT_ALTNAME_INVALID" : null;
}

/** Pure: the fault of a page read untrusted, from its socket's word, else from the trusted read's own error (QA 2026-12-14 review). */
export function untrustedFault(tls: string | null | undefined, trusted: unknown): CertProblem | null {
  return tls !== undefined ? (tls ? certProblem({ code: tls }) ?? "untrusted" : null) : certProblem(trusted);
}

const wasReset = (e: unknown) => /ECONNRESET/.test(`${(e as { code?: string })?.code ?? ""} ${(e as { cause?: { code?: string } })?.cause?.code ?? ""}`) || /socket hang up/i.test(String((e as { message?: string })?.message ?? ""));

let fetchImpl: typeof fetch = fetch;
export function setFetchForTests(f: typeof fetch | null) { fetchImpl = f ?? fetch; }


/** SSRF guard (design/07 §risks): http(s) only, public addresses only, five redirects, one megabyte, ten seconds. An address is public only
 *  outside every special-use block (IANA registries): private, loopback, link-local, CGNAT, benchmarking (198.18/15), IETF protocol
 *  (192.0.0/24), documentation, 6to4 relay, multicast (224/4), reserved (240/4) and broadcast; for IPv6 only global unicast (2000::/3)
 *  outside Teredo/ORCHID/benchmarking (2001::/23), documentation and 6to4 (2002::/16, which carries an IPv4 of its own), with a mapped or
 *  compatible IPv4 judged as IPv4 (25 I-6). */
const SPECIAL_V4: [string, number][] = [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]];
const v4int = (a: string) => a.split(".").reduce((n, p) => n * 256 + Number(p), 0);
function privateV4(a: string): boolean {
  const parts = a.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return true; // not a dotted quad: not judged public
  const n = v4int(a);
  return SPECIAL_V4.some(([base, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(v4int(base) / 2 ** (32 - bits)));
}
/** An IPv6 address as eight 16-bit groups, an embedded dotted IPv4 tail included; null when it does not parse. */
function v6groups(a: string): number[] | null {
  let s = a.toLowerCase().replace(/%.*$/, "");
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (tail) { const n = v4int(tail[1]!); s = `${s.slice(0, -tail[1]!.length)}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`; }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [], rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  const all = [...head, ...Array(Math.max(fill, 0)).fill("0"), ...rest];
  if (all.length !== 8 || all.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return all.map((g) => parseInt(g, 16));
}
export function isPrivate(address: string): boolean {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(address)) return privateV4(address);
  const g = v6groups(address);
  if (!g) return true;
  const zeroTo = (i: number) => g.slice(0, i).every((x) => x === 0);
  if (zeroTo(5) && (g[5] === 0xffff || (g[5] === 0 && (g[6]! | g[7]!) !== 0 && g[6]! !== 0))) // ::ffff:a.b.c.d (mapped), ::a.b.c.d (compatible)
    return privateV4(`${g[6]! >> 8}.${g[6]! & 255}.${g[7]! >> 8}.${g[7]! & 255}`);
  if (g[0]! < 0x2000 || g[0]! > 0x3fff) return true; // ::, ::1, 64:ff9b::/96 (NAT64), 100::/64, fc00::/7, fe80::/10, ff00::/8 … all outside global unicast
  if (g[0] === 0x2001 && g[1]! < 0x0200) return true; // 2001::/23: Teredo, benchmarking, ORCHID
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // documentation
  if (g[0] === 0x2002) return true; // 6to4
  if (g[0] === 0x3fff && g[1]! < 0x1000) return true; // 3fff::/20 documentation
  return false;
}

/** Resolve once and judge every address; the fetch then uses that very address, so a second DNS answer cannot point elsewhere. */
async function publicAddress(u: URL): Promise<{ address: string; family: 4 | 6 }> {
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("only http and https");
  const addrs = await lookup(u.hostname, { all: true }).catch(() => null);
  if (!addrs?.length) throw new Error("no such host");
  if (addrs.some((x) => isPrivate(x.address))) throw new Error("that address is not public");
  const pick = addrs[0]!;
  return { address: pick.address, family: pick.family === 6 ? 6 : 4 };
}

type Cert = { left: number; life: number };
type Got = { status: number; location: string | null; body: string; ms?: number; cert?: Cert; tls?: string | null };
type GotBytes = { status: number; location: string | null; body: Buffer; type: string | null; ms?: number; cert?: Cert; tls?: string | null };
const DAY = 86_400_000;
/** Pure: a certificate's days left and length from its two dates; undefined when they do not read (a resumed connection carries no certificate). */
export function certDays(from: string | undefined, to: string | undefined, now: number): Cert | undefined {
  const a = Date.parse(from ?? ""), b = Date.parse(to ?? "");
  return Number.isNaN(a) || Number.isNaN(b) ? undefined : { left: Math.floor((b - now) / DAY), life: Math.round((b - a) / DAY) };
}
function getPinned(u: URL, pin: { address: string; family: 4 | 6 }, signal: AbortSignal, insecure = false): Promise<Got> {
  return getPinnedBytes(u, pin, signal, 1_000_000, "text/html,*/*;q=0.5", insecure).then((r) => ({ ...r, body: r.body.toString("utf8") }));
}
function getPinnedBytes(u: URL, pin: { address: string; family: 4 | 6 }, signal: AbortSignal, max: number, accept: string, insecure = false): Promise<GotBytes> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const t0 = performance.now();
    const req = mod.request(u, {
      method: "GET", signal, ...(insecure && { rejectUnauthorized: false }), headers: { "user-agent": `PantaraScan/1 (+${env().APP_URL})`, accept },
      // the vetted address, whatever DNS says now; Node's happy-eyeballs path asks with { all: true } and wants an array (QA row 25)
      lookup: ((_host: string, opts: { all?: boolean }, cb: (err: null, address: unknown, family?: number) => void) => (opts?.all ? cb(null, [{ address: pin.address, family: pin.family }]) : cb(null, pin.address, pin.family))) as never,
    }, (res) => {
      const chunks: Buffer[] = []; let bytes = 0;
      const ms = Math.round(performance.now() - t0);
      const peer = u.protocol === "https:" ? (res.socket as TLSSocket).getPeerCertificate() : undefined; // read now: the socket is gone once the body ends
      const cert = certDays(peer?.valid_from, peer?.valid_to, Date.now());
      const tls = insecure && peer ? tlsFault(res.socket as TLSSocket, peer, u.hostname) : undefined;
      res.on("data", (c: Buffer) => { if (bytes < max) { chunks.push(c.subarray(0, max - bytes)); bytes += c.length; } else res.destroy(); });
      const done = () => resolve({ status: res.statusCode ?? 0, location: res.headers.location ?? null, body: Buffer.concat(chunks), type: res.headers["content-type"] ?? null, ms, cert, tls });
      res.on("end", done);
      res.on("error", reject);
      res.on("close", done);
    });
    req.on("error", reject);
    req.end();
  });
}

/** `certs: "report"` (the website check only): a certificate a browser would refuse is no failure of the fetch; the page is read without
 *  trusting it and `reach.bad` says why, so the check reports the certificate and still checks the rest. Everything else that reads a page
 *  (the Studio's reader, the AI-answers suggestions) keeps refusing it. */
export async function fetchSite(url: string, o: { certs?: "report" } = {}): Promise<{ status: number; body: string; bytes: number; reach: Reach }> {
  let u = new URL(url);
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 10_000);
  try {
    // redirects are followed by hand so that every hop is judged: a public site must not lead the scan to a private address
    let bad: CertProblem | null = null; // a refused certificate on any hop is the site's, even when it sends the scan on to a sound one
    for (let hop = 0; hop <= 5; hop++) {
      const pin = await publicAddress(u);
      const get = (insecure: boolean) => fetchImpl !== fetch
        ? (async (): Promise<Got> => { const r = await fetchImpl(u.toString(), { redirect: "manual", signal: ac.signal, ...(insecure && { insecure: true }) } as RequestInit); return { status: r.status, location: r.headers.get("location"), body: (await r.text()).slice(0, 1_000_000), ...(insecure && r.headers.has("x-test-tls") && { tls: r.headers.get("x-test-tls") || null }) }; })() // tests stub the transport
        : getPinned(u, pin, ac.signal, insecure);
      // a reset connection is asked again, up to three times: badssl.com and other hosts drop fresh connections often (QA 2026-12-13 #32)
      const tries = (insecure: boolean, n = 3): Promise<Got> => get(insecure).catch((e: unknown) => (n > 1 && wasReset(e) ? tries(insecure, n - 1) : Promise.reject(e)));
      const res = await tries(false).catch(async (e: unknown) => {
        if (o.certs !== "report" || u.protocol !== "https:" || !(certProblem(e) || wasReset(e))) throw e;
        const r = await tries(true);
        bad ??= untrustedFault(r.tls, e);
        return r;
      });
      if (res.status >= 300 && res.status < 400 && res.location && hop < 5) { u = new URL(res.location, u); continue; }
      if (res.status >= 300 && res.status < 400 && res.location) throw new Error("too many redirects");
      return { status: res.status, body: res.body, bytes: res.body.length, reach: { ms: res.ms ?? 0, https: u.protocol === "https:", ...(res.cert ? { cert: res.cert } : {}), ...(bad ? { bad } : {}) } };
    }
    throw new Error("too many redirects");
  } finally { clearTimeout(timer); }
}

/** Bytes from a public address (a picture for the Studio's result cards, design/34 cycle 7): the same pinned, judged fetch as fetchSite,
 *  every redirect judged, `max` bytes at most, 8 s. */
export async function fetchPublic(url: string, o: { max: number; accept: string }): Promise<{ status: number; body: Buffer; type: string | null }> {
  let u = new URL(url);
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 8_000);
  try {
    for (let hop = 0; hop <= 5; hop++) {
      const pin = await publicAddress(u);
      const res: GotBytes = fetchImpl !== fetch
        ? await (async () => { const r = await fetchImpl(u.toString(), { redirect: "manual", signal: ac.signal }); return { status: r.status, location: r.headers.get("location"), body: Buffer.from(await r.arrayBuffer()).subarray(0, o.max), type: r.headers.get("content-type") }; })()
        : await getPinnedBytes(u, pin, ac.signal, o.max, o.accept);
      if (res.status >= 300 && res.status < 400 && res.location && hop < 5) { u = new URL(res.location, u); continue; }
      if (res.status >= 300 && res.status < 400) throw new Error("too many redirects");
      return { status: res.status, body: res.body, type: res.type };
    }
    throw new Error("too many redirects");
  } finally { clearTimeout(timer); }
}

/** The sentence a member reads when a scan fails; the raw error goes to the log and faults only (26 Q-3). */
export function scanFailure(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e); const code = String((e as { code?: string })?.code ?? "");
  if (m === "no such host" || code === "ENOTFOUND") return "No website answers at that address; check its spelling.";
  if (m === "that address is not public") return "That address is not a public website, so it was not scanned.";
  if (m === "only http and https") return "Only http and https addresses can be scanned.";
  if (m === "too many redirects") return "The site sent the scan through more than five redirects.";
  if ((e as { name?: string })?.name === "AbortError" || /abort|timeout|ETIMEDOUT/i.test(m + code)) return "The site did not answer within 10 seconds.";
  const cause = String((e as { cause?: { code?: string } })?.cause?.code ?? ""); // undici's fetch carries the TLS code on its cause (QA 2026-12-11)
  if (/CERT|SSL|TLS|UNABLE_TO_VERIFY|UNABLE_TO_GET_ISSUER/.test(m + code + cause) || /certificate/i.test(m)) return "The site's security certificate could not be trusted.";
  if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|refused|reset|unreachable/i.test(m + code)) return "The site could not be reached.";
  if (m === BLOCKED) return "The site blocked our check: a bot-protection page answered instead of the site, so nothing was scored and the check costs nothing.";
  const down = /^site answered (\d{3})$/.exec(m);
  if (down) return `The site answered ${down[1]} (an error page), so nothing on it could be checked and no finding was made. Scan again when it is up.`;
  return SCAN_UNKNOWN;
}
export const SCAN_UNKNOWN = "Something went wrong while scanning.";

export const BLOCKED = "site blocked the check";
// a bot-protection page is not the site: scored, it read as a site with no title or language (www.bettys.co.uk, monmouthcoffee.co.uk, QA 2026-12-10 #12)
const CHALLENGE = /_Incapsula_Resource|<title>\s*Just a moment|cf-chl|px-captcha|captcha-delivery\.com/i;
const GUARD = /challenge-platform|datadome|perimeterx/i;
/** Pure: the answer is a challenge or block page (Incapsula, Cloudflare, DataDome, PerimeterX), not the site. Cloudflare puts its
 *  challenge-platform script on ordinary pages too, so that and the vendors' names count only on a refusal. */
export function isChallenge(status: number, html: string): boolean {
  const refused = status === 403 || status === 429 || status === 503;
  if (refused) return CHALLENGE.test(html) || GUARD.test(html);
  // a page that answered 200 is the site unless it is plainly the challenge: the Incapsula frame, its title, or a marker with no title of its own
  return html.length < 20_000 && (/_Incapsula_Resource|<title>\s*(?:Just a moment|Attention Required)/i.test(html) || (CHALLENGE.test(html) && !/<title[^>]*>\s*[^<\s]/i.test(html)));
}

/** A tag's attributes, values quoted or not (`<html lang=en>`, `<meta name=viewport …>`: example.com, QA 2026-12-10 #12), names lower case. */
const attrs = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/([^\s"'<>\/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g)].map((m) => [m[1]!.toLowerCase(), m[2] ?? m[3] ?? m[4] ?? ""]));
const tags = (html: string, name: string) => (html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? []).map(attrs);
const meta = (html: string, name: string) => tags(html, "meta").find((a) => (a.name ?? a.property)?.toLowerCase() === name)?.content ?? null;

export function extract(status: number, html: string): Facts {
  return {
    status, title: /<title[^>]*>([^<]{0,300})<\/title>/i.exec(html)?.[1]?.trim() ?? null, description: meta(html, "description"),
    h1: (html.match(/<h1[\s>]/gi) ?? []).length, schemaOrg: /application\/ld\+json/i.test(html), og: !!meta(html, "og:title"), canonical: /<link[^>]+rel=["']canonical["']/i.test(html),
    viewport: !!meta(html, "viewport"), links: (html.match(/<a\s[^>]*href=/gi) ?? []).length, robotsNoindex: /noindex/i.test(meta(html, "robots") ?? ""), bytes: html.length, lang: /^[a-z]{2,3}(?:-[a-z0-9]+)*$/i.test(tags(html, "html")[0]?.lang ?? "") ? tags(html, "html")[0]!.lang! : null,
    hreflang: [...new Set(tags(html, "link").map((a) => a.hreflang?.toLowerCase()).filter((h): h is string => !!h && /^[a-z-]+$/.test(h)))],
    contact: contactOf(html), orgs: orgsOf(html),
  };
}

/* ── Business information (call 2026-12-07: "more thorough completion checks … for business information"). ── */
const EMAIL = /\b[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/i;
/** A phone number as people write one: nine to fifteen digits, spaces, dots, dashes and brackets between them, a leading + allowed. */
const PHONE = /(?<![\w.])\+?\(?\d[\d\s().-]{7,18}\d(?![\w.])/g;
const isPhone = (s: string) => { const d = s.replace(/\D/g, "").length; return d >= 9 && d <= 15 && !/^\d{4}[-./]\d{2}[-./]\d{2}/.test(s.trim()); };
/** The words a visitor reads: no scripts, styles or tags, the common entities decoded. */
export function visibleText(html: string): string {
  return html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;|&#38;/gi, "&").replace(/&#39;|&apos;|&rsquo;/gi, "'").replace(/&quot;/gi, "\"").replace(/&[a-z]+;|&#\d+;/gi, " ")
    .replace(/\s+/g, " ").trim();
}
function contactOf(html: string): { email: boolean; phone: boolean; page: boolean } {
  const links = tags(html, "a").map((a) => a.href ?? "");
  const text = visibleText(html);
  return {
    email: links.some((h) => /^mailto:[^?]*@/i.test(h)) || EMAIL.test(text),
    phone: links.some((h) => /^tel:\+?[\d\s().-]{6,}/i.test(h)) || (text.match(PHONE) ?? []).some(isPhone),
    // a large site keeps its details on a contact page and links to it (gov.uk, ikea.com: QA 2026-12-12)
    page: links.some((h) => !/^(mailto|tel):/i.test(h) && /contact|kontakt|get-in-touch/i.test(h)) || /<a\b[^>]*>\s*(contact( us)?|get in touch)\s*<\/a>/i.test(html),
  };
}
// a page's own description of itself (WebSite, WebPage, BreadcrumbList …) is not the business
const ORG_TYPE = /organi[sz]ation|business|corporation|store|shop|restaurant|cafe|bakery|bar\b|hotel|agency|service|practice|office|clinic|dentist|physician|attorney|lawyer|accounting|contractor|plumber|electrician|salon|gym|school/i;
/** The businesses in the page's schema.org JSON-LD, @graph and arrays walked; a block that does not parse is skipped, never a failure. */
function orgsOf(html: string): Org[] {
  const out: Org[] = [];
  const walk = (n: unknown, depth: number): void => {
    if (depth > 6 || !n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach((x) => walk(x, depth + 1)); return; }
    const o = n as Record<string, unknown>;
    const types = (Array.isArray(o["@type"]) ? o["@type"] : [o["@type"]]).filter((t): t is string => typeof t === "string");
    const t = types.find((x) => ORG_TYPE.test(x));
    if (t && typeof o.name === "string" && o.name.trim()) out.push({ type: t, name: o.name.trim().slice(0, 120), address: !!o.address, phone: typeof o.telephone === "string" && !!o.telephone.trim() });
    for (const [k, v] of Object.entries(o)) if (k === "@graph" || (typeof v === "object" && k !== "address")) walk(v, depth + 1);
  };
  for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1]!), 0); } catch { /* a broken block names no one */ }
  }
  return out.slice(0, 10);
}
/** Lower case, accents and punctuation gone, "&" read as "and", a company's legal suffix dropped: names compared as people read them. */
export const plain = (s: string) => ` ${s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim()} `;
const bareName = (name: string) => plain(name).replace(/ (ltd|limited|llc|llp|inc|plc|gmbh|corp|co)\s*$/, " ");

function businessChecks(f: Facts): Finding[] {
  if (!f.contact || !f.orgs) return [];
  const { email, phone } = f.contact, page = !!f.contact.page, named = f.orgs[0];
  const ways = [email && "an email address", phone && "a phone number"].filter(Boolean).join(" and ");
  return [
    { key: "contact", ok: email || phone || page,
      says: ways ? `The page gives ${ways} to reach the business.` : page ? "The page links to a contact page, though it gives no email address or phone number itself." : "The page gives no email address or phone number to reach the business, and links to no contact page.",
      fix: email || phone || page ? null : "Put the business's email address and phone number on the page, as mailto: and tel: links, or link to a contact page that has them.", field: "DS" },
    { key: "business", ok: !!named,
      says: named ? `The structured data names the business: "${named.name}" (${named.type})${named.address || named.phone ? `, with its ${[named.address && "address", named.phone && "phone"].filter(Boolean).join(" and ")}` : ""}.` : "No structured data says who the business is, so engines and assistants have to guess its name, address and phone.",
      fix: named ? null : "Add Organization or LocalBusiness schema.org JSON-LD with the business's name, address and phone.", field: "FE" },
  ];
}

/** Pure: the company's own site held to its Pantara profile, its name and its town, read from the words on the page, its title and its
 *  structured data. Run only when the site scanned is the website on the profile (jobs.ts ownerOf). */
export function ownerChecks(html: string, f: Facts, owner: Owner): Finding[] {
  const page = plain([visibleText(html), f.title ?? "", meta(html, "og:site_name") ?? "", ...(f.orgs ?? []).map((o) => o.name)].join(" "));
  const name = owner.name.trim(), want = bareName(name);
  const out: Finding[] = [];
  if (want.trim()) {
    const ok = page.includes(want);
    out.push({ key: "name", ok, says: ok ? `The page names the business as its Pantara profile does ("${name}").` : `The page never names the business as its Pantara profile does ("${name}").`,
      fix: ok ? null : `Name the business on the page as "${name}", or change the name on the Pantara profile to the one customers know.`, field: "DS" });
  }
  const town = owner.location?.split(",")[0]?.trim();
  if (town && plain(town).trim()) {
    const ok = page.includes(plain(town));
    out.push({ key: "place", ok, says: ok ? `The page says where the business is (${town}), as its Pantara profile does.` : `The Pantara profile says the business is in ${owner.location!.trim()}, but the page never says where it is.`,
      fix: ok ? null : `Say on the page where the business is (${town}), with its address if customers come to it.`, field: "DS" });
  }
  return out;
}

/** Pure: the site scanned is the company's own when its host is the profile's website's, a leading www. aside. */
export function isOwnSite(site: string, website: string | null): boolean {
  if (!website) return false;
  const host = (u: string) => { try { return new URL(/^[a-z]+:\/\//i.test(u) ? u : `https://${u}`).hostname.toLowerCase().replace(/^www\./, ""); } catch { return null; } };
  const a = host(site), b = host(website);
  return !!a && a === b;
}

/** Past this a server is slow to start answering (Google's own "poor" line for time to first byte). The check measures only that, never the
 *  page's full load (tester 2026-12-12: "Speed" read as page load), so it is said as the server's response. */
export const SLOW_ANSWER_MS = 1800;
/** A certificate this close to its end has missed its renewal: two weeks, or a quarter of its life for the short-lived ones renewed every few days. */
const certLate = (c: Cert) => c.left < Math.min(14, c.life / 4);
const WARNED = "browsers warn visitors away before the page opens";
const BAD_SAYS: Record<CertProblem, (r: Reach) => string> = {
  expired: (r) => `The site's security certificate has expired${r.cert && r.cert.left < 0 ? ` (${-r.cert.left} day${r.cert.left === -1 ? "" : "s"} ago)` : ""}: ${WARNED}.`,
  "self-signed": () => `The site's security certificate is self-signed, not issued by a trusted authority: ${WARNED}.`,
  "wrong-host": () => `The site's security certificate is for a different address: ${WARNED}.`,
  untrusted: () => `The site's security certificate is not from a trusted issuer: ${WARNED}.`,
};
function reachChecks(r: Reach): Finding[] {
  const late = r.cert && certLate(r.cert), secs = (r.ms / 1000).toFixed(r.ms < 100 ? 2 : 1), days = r.cert ? `${r.cert.left} day${r.cert.left === 1 ? "" : "s"}` : "";
  return [
    { key: "https", ok: r.https && !r.bad && !late,
      says: !r.https ? "The site answers over plain http: browsers call it not secure." : r.bad ? BAD_SAYS[r.bad](r) : late ? `The site's security certificate runs out in ${days}.` : r.cert ? `Secure (https), its certificate valid for ${days} more.` : "Secure (https), its certificate valid.",
      fix: !r.https ? "Serve the site over https and send http visitors there." : r.bad === "expired" || late ? "Renew the security certificate and have it renew by itself." : r.bad ? "Install a certificate from a trusted issuer for this exact address, and have it renew by itself." : null, field: "IN" },
    { key: "speed", ok: r.ms <= SLOW_ANSWER_MS, says: `Server response: it started answering in ${secs} seconds (the first byte; the page's full load time is not measured).`, fix: r.ms <= SLOW_ANSWER_MS ? null : `Make the server start answering within ${SLOW_ANSWER_MS / 1000} seconds.`, field: "IN" },
  ];
}

export function checklist(f: Facts): Finding[] {
  return [
    { key: "reachable", ok: f.status >= 200 && f.status < 400, says: f.status >= 200 && f.status < 400 ? `The site answers (${f.status}).` : `The site answered ${f.status}.`, fix: f.status >= 400 ? "Make the site answer 200 at its address." : null, field: "IN" },
    { key: "title", ok: !!f.title && f.title.length >= 10 && f.title.length <= 70, says: f.title ? `Title: "${f.title}" (${f.title.length} characters).` : "No title.", fix: f.title && f.title.length >= 10 && f.title.length <= 70 ? null : "Write a title of 10 to 70 characters that names the company and the trade.", field: "DS" },
    { key: "description", ok: !!f.description && f.description.length >= 50 && f.description.length <= 160, says: f.description ? `Description of ${f.description.length} characters.` : "No meta description.", fix: f.description && f.description.length >= 50 && f.description.length <= 160 ? null : "Write a description of 50 to 160 characters that says what the company does and for whom.", field: "DS" },
    { key: "h1", ok: f.h1 === 1, says: `${f.h1} h1 heading${f.h1 === 1 ? "" : "s"}.`, fix: f.h1 === 1 ? null : "Exactly one h1 that says what the page is.", field: "FE" },
    { key: "schema", ok: f.schemaOrg, says: f.schemaOrg ? "Structured data (schema.org) present." : "No structured data (schema.org) found.", fix: f.schemaOrg ? null : "Add Organization and Service schema.org JSON-LD.", field: "FE" },
    { key: "og", ok: f.og, says: f.og ? "Open Graph tags present." : "No Open Graph tags: links to the site show no preview.", fix: f.og ? null : "Add og:title, og:description and og:image.", field: "FE" },
    { key: "canonical", ok: f.canonical, says: f.canonical ? "Canonical link present." : "No canonical link.", fix: f.canonical ? null : "Add a canonical link on every page.", field: "FE" },
    { key: "viewport", ok: f.viewport, says: f.viewport ? "Works on a phone (viewport set)." : "No viewport meta: the page does not adapt to a phone.", fix: f.viewport ? null : "Add the viewport meta and a phone layout.", field: "FE" },
    { key: "indexable", ok: !f.robotsNoindex, says: f.robotsNoindex ? "The page asks engines not to index it." : "The page is indexable.", fix: f.robotsNoindex ? "Remove noindex from pages that should be found." : null, field: "DS" },
    { key: "lang", ok: !!f.lang, says: f.lang ? `Language declared (${f.lang}).` : "No language declared.", fix: f.lang ? null : "Declare the page language on the html element.", field: "FE" },
    ...(f.reach ? reachChecks(f.reach) : []),
    ...businessChecks(f),
  ];
}

export type Proposed = { seq: number; title: string; field?: string; fieldId?: string; typeCode?: string; criteria: string[]; from?: string[] }; // a stored proposal may predate `from` or spell the field as fieldId

/** The templates the scan proposes from (client call 2026-10-19, item 35: SEO and GEO "need templates, because that's how it offers
 *  solutions", and they are objective): each technical fix that failed, grouped by the field that does it, as one named job; and each
 *  market the site does not reach as its distribution template (geo.ts). Never a job for something that passed. */
const FIX: Record<string, { title: string; typeCode?: string }> = {
  FE: { title: "Make the site readable by engines and assistants" },
  DS: { title: "Say what the company does, in the words engines show" },
  IN: { title: "Make the site answer reliably", typeCode: "INFRA.OBS" },
};

export function propose(findings: Finding[]): Proposed[] {
  const failing = findings.filter((f) => !f.ok && f.fix);
  const byField = new Map<string, Finding[]>();
  for (const f of failing.filter((x) => !x.market)) byField.set(f.field ?? "FE", [...(byField.get(f.field ?? "FE") ?? []), f]);
  const fixes = [...byField.entries()].map(([field, fs]) => ({ field, title: FIX[field]?.title ?? "Fix what the scan found", ...(FIX[field]?.typeCode ? { typeCode: FIX[field]!.typeCode } : {}), criteria: fs.map((f) => f.fix!), from: fs.map((f) => f.key) }));
  const markets = failing.filter((x) => x.market && x.lang).flatMap((f) => distribution(f.market!, f.lang!, f.key));
  return [...fixes, ...markets].map((p, i) => ({ seq: i + 1, ...p }));
}
