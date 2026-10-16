// The visibility analysis: fetch the company's public footprint (allowlisted, bounded), extract facts, compare to a checklist, propose work.
// Deterministic; a model may later write prose around the same findings (design/09 §analyseVisibility). Nothing here invents a figure.
import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";

export type Finding = { key: string; ok: boolean; says: string; fix: string | null; field: string | null };
export type Facts = { status: number; title: string | null; description: string | null; h1: number; schemaOrg: boolean; og: boolean; canonical: boolean; viewport: boolean; links: number; robotsNoindex: boolean; bytes: number; lang: string | null };

let fetchImpl: typeof fetch = fetch;
export function setFetchForTests(f: typeof fetch | null) { fetchImpl = f ?? fetch; }


/** SSRF guard (design/07 §risks): http(s) only, public addresses only, five redirects, one megabyte, ten seconds. */
const PRIVATE_V4 = [/^10\./, /^127\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^0\./, /^169\.254\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^224\./, /^255\./];
const PRIVATE_V6 = [/^::1$/, /^::$/, /^f[cd]/i, /^fe[89ab]/i, /^64:ff9b:/i];
function isPrivate(address: string): boolean {
  const v4 = address.toLowerCase().replace(/^::ffff:/, ""); // a mapped IPv4 is judged as IPv4
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) return PRIVATE_V4.some((p) => p.test(v4));
  return PRIVATE_V6.some((p) => p.test(address));
}

/** Resolve once and judge every address; the fetch then uses that very address, so a second DNS answer cannot point elsewhere. */
async function publicAddress(u: URL): Promise<{ address: string; family: 4 | 6 }> {
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("only http and https");
  const addrs = await lookup(u.hostname, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((x) => isPrivate(x.address))) throw new Error("that address is not public");
  const pick = addrs[0]!;
  return { address: pick.address, family: pick.family === 6 ? 6 : 4 };
}

type Got = { status: number; location: string | null; body: string };
function getPinned(u: URL, pin: { address: string; family: 4 | 6 }, signal: AbortSignal): Promise<Got> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.request(u, {
      method: "GET", signal, headers: { "user-agent": "PantaraScan/1 (+https://pantara1.vercel.app)", accept: "text/html,*/*;q=0.5" },
      // the vetted address, whatever DNS says now; Node's happy-eyeballs path asks with { all: true } and wants an array (QA row 25)
      lookup: ((_host: string, opts: { all?: boolean }, cb: (err: null, address: unknown, family?: number) => void) => (opts?.all ? cb(null, [{ address: pin.address, family: pin.family }]) : cb(null, pin.address, pin.family))) as never,
    }, (res) => {
      const chunks: Buffer[] = []; let bytes = 0;
      res.on("data", (c: Buffer) => { if (bytes < 1_000_000) { chunks.push(c.subarray(0, 1_000_000 - bytes)); bytes += c.length; } else res.destroy(); });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, location: res.headers.location ?? null, body: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
      res.on("close", () => resolve({ status: res.statusCode ?? 0, location: res.headers.location ?? null, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject);
    req.end();
  });
}

export async function fetchSite(url: string): Promise<{ status: number; body: string; bytes: number }> {
  let u = new URL(url);
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 10_000);
  try {
    // redirects are followed by hand so that every hop is judged: a public site must not lead the scan to a private address
    for (let hop = 0; hop <= 5; hop++) {
      const pin = await publicAddress(u);
      const res = fetchImpl !== fetch
        ? await (async () => { const r = await fetchImpl(u.toString(), { redirect: "manual", signal: ac.signal }); return { status: r.status, location: r.headers.get("location"), body: (await r.text()).slice(0, 1_000_000) } as Got; })() // tests stub the transport
        : await getPinned(u, pin, ac.signal);
      if (res.status >= 300 && res.status < 400 && res.location && hop < 5) { u = new URL(res.location, u); continue; }
      if (res.status >= 300 && res.status < 400 && res.location) throw new Error("too many redirects");
      return { status: res.status, body: res.body, bytes: res.body.length };
    }
    throw new Error("too many redirects");
  } finally { clearTimeout(timer); }
}

const meta = (html: string, name: string) => new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i").exec(html)?.[1] ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, "i").exec(html)?.[1] ?? null;

export function extract(status: number, html: string): Facts {
  return {
    status, title: /<title[^>]*>([^<]{0,300})<\/title>/i.exec(html)?.[1]?.trim() ?? null, description: meta(html, "description"),
    h1: (html.match(/<h1[\s>]/gi) ?? []).length, schemaOrg: /application\/ld\+json/i.test(html), og: !!meta(html, "og:title"), canonical: /<link[^>]+rel=["']canonical["']/i.test(html),
    viewport: !!meta(html, "viewport"), links: (html.match(/<a\s[^>]*href=/gi) ?? []).length, robotsNoindex: /noindex/i.test(meta(html, "robots") ?? ""), bytes: html.length, lang: /<html[^>]+lang=["']([a-z-]+)["']/i.exec(html)?.[1] ?? null,
  };
}

export function checklist(f: Facts): Finding[] {
  return [
    { key: "reachable", ok: f.status >= 200 && f.status < 400, says: f.status >= 200 && f.status < 400 ? `The site answers (${f.status}).` : `The site answered ${f.status}.`, fix: f.status >= 400 ? "Make the site answer 200 at its address." : null, field: "IN" },
    { key: "title", ok: !!f.title && f.title.length >= 10 && f.title.length <= 70, says: f.title ? `Title: "${f.title}" (${f.title.length} characters).` : "No title.", fix: f.title && f.title.length >= 10 && f.title.length <= 70 ? null : "Write a 10–70 character title that names the company and the trade.", field: "DS" },
    { key: "description", ok: !!f.description && f.description.length >= 50 && f.description.length <= 160, says: f.description ? `Description of ${f.description.length} characters.` : "No meta description.", fix: f.description && f.description.length >= 50 && f.description.length <= 160 ? null : "Write a 50–160 character description that says what the company does and for whom.", field: "DS" },
    { key: "h1", ok: f.h1 === 1, says: `${f.h1} h1 heading${f.h1 === 1 ? "" : "s"}.`, fix: f.h1 === 1 ? null : "Exactly one h1 that says what the page is.", field: "FE" },
    { key: "schema", ok: f.schemaOrg, says: f.schemaOrg ? "Structured data (schema.org) present." : "No structured data: assistants and engines cannot read the company as an entity.", fix: f.schemaOrg ? null : "Add Organization and Service schema.org JSON-LD.", field: "FE" },
    { key: "og", ok: f.og, says: f.og ? "Open Graph tags present." : "No Open Graph tags: links to the site show no preview.", fix: f.og ? null : "Add og:title, og:description and og:image.", field: "FE" },
    { key: "canonical", ok: f.canonical, says: f.canonical ? "Canonical link present." : "No canonical link.", fix: f.canonical ? null : "Add a canonical link on every page.", field: "FE" },
    { key: "viewport", ok: f.viewport, says: f.viewport ? "Works on a phone (viewport set)." : "No viewport meta: the page does not adapt to a phone.", fix: f.viewport ? null : "Add the viewport meta and a phone layout.", field: "FE" },
    { key: "indexable", ok: !f.robotsNoindex, says: f.robotsNoindex ? "The page asks engines not to index it." : "The page is indexable.", fix: f.robotsNoindex ? "Remove noindex from pages that should be found." : null, field: "DS" },
    { key: "lang", ok: !!f.lang, says: f.lang ? `Language declared (${f.lang}).` : "No language declared.", fix: f.lang ? null : "Declare the page language on the html element.", field: "FE" },
  ];
}

export type Proposed = { seq: number; title: string; field?: string; fieldId?: string; criteria: string[]; from?: string[] }; // a stored proposal may predate `from` or spell the field as fieldId

/** Findings that fail become jobs, grouped by the field that fixes them; never a job for something that passed. */
export function propose(findings: Finding[]): Proposed[] {
  const failing = findings.filter((f) => !f.ok && f.fix);
  const byField = new Map<string, Finding[]>();
  for (const f of failing) byField.set(f.field ?? "FE", [...(byField.get(f.field ?? "FE") ?? []), f]);
  const titles: Record<string, string> = { FE: "Make the site readable by engines and assistants", GR: "Say what the company does, in the words engines show", IN: "Make the site answer reliably" };
  return [...byField.entries()].map(([field, fs], i) => ({ seq: i + 1, field, title: titles[field] ?? "Fix what the scan found", criteria: fs.map((f) => f.fix!), from: fs.map((f) => f.key) }));
}
