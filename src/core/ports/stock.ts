// Real photographs for Studio websites (owner 2026-12-03): Openverse (api.openverse.org, no key), public domain and CC0 only, never GIPHY.
// Fetched server-side and embedded as data, so a visitor's browser never calls a third party. Tests use the fake (setStockForTests), never the network.
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Readable } from "node:stream";
import { env } from "../env";

export type StockMime = "image/jpeg" | "image/png" | "image/webp";
export type StockPhoto = { bytes: Buffer; mediaType: StockMime; width: number; height: number; title: string; creator: string; license: "cc0" | "pdm"; sourceUrl: string };
export type StockAsk = { /** width / height the slot wants */ aspect?: number; minWidth?: number; count?: number; /** the business subject: a photo must name one of its words too */ topic?: string };
export interface StockPort { name: string; search(query: string, o?: StockAsk): Promise<StockPhoto[]> }

export const STOCK_TIMEOUT_MS = 6_000;
export const STOCK_MAX_BYTES = 350_000;
const OWN_MAX_SIDE = 1_600;
const LICENSES = new Set(["cc0", "pdm"]);
const MIMES = new Set<string>(["image/jpeg", "image/png", "image/webp"]);
const API = "https://api.openverse.org/v1/images/";

const STOP = new Set("a an the and or of for in on at by with to from into over under near its it is are be this that these those their our my your his her as some one two three each very real photo photograph image picture shot view close up closeup website site page landing business company brand local small new best finished one-page single downloadable html css file mobile desktop ready responsive".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Openverse finds nothing for a long sentence: a few content words from the slot's ask, then broader ones with the business subject. */
export function stockQueries(ask: string, subject: string): string[] {
  const a = words(ask); const s = words(subject).filter((w) => !a.includes(w));
  return [...new Set([a.slice(0, 3), a.slice(0, 2), [...a.slice(0, 1), ...s.slice(0, 1)], s.slice(0, 2)].map((q) => q.join(" ")).filter(Boolean))];
}

// only https to a named host, never a private address by redirect (an image URL comes from a third party)
const safeUrl = (u: string): URL | null => {
  try { const url = new URL(u); return url.protocol === "https:" && !/^(localhost|[\d.]+|\[.*\])$/i.test(url.hostname) ? url : null; } catch { return null; }
};
const text = (v: unknown, max = 160) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

type Get = typeof fetch;
type Resolve = (host: string) => Promise<boolean>;

// every range that is not the public internet: private, loopback, link-local, CGNAT, benchmark, documentation, multicast and reserved, and the
// IPv6 forms that carry an IPv4 address inside (mapped, NAT64, 6to4) (PR #47 review 2026-12-03: 198.18/15, 224/4 and 64:ff9b:: had passed)
const BLOCKED_V4 = new BlockList(), BLOCKED_V6 = new BlockList(); // two lists: one list checks an IPv4 address against its IPv6 rules too (::ffff:0:0/96 caught every one)
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]] as const) BLOCKED_V4.addSubnet(a, n, "ipv4");
for (const [a, n] of [["::", 127], ["::ffff:0:0", 96], ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["100::", 64], ["2001:db8::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8]] as const) BLOCKED_V6.addSubnet(a, n, "ipv6");
/** Not an address on the public internet (or not an address at all). */
export const privateAddress = (ip: string): boolean => { const v = isIP(ip); return v === 0 || (v === 4 ? BLOCKED_V4.check(ip, "ipv4") : BLOCKED_V6.check(ip, "ipv6")); };
/** a named host whose every address is public; a name that resolves inside the network is refused (SSRF, security review 2026-12-03) */
export const publicHost: Resolve = async (host) => {
  const all = await lookup(host, { all: true }).catch(() => []);
  return all.length > 0 && all.every((a) => !privateAddress(a.address));
};

// Openverse ranks a photo that matches any one word; a slot needs most of its words and one word of the business subject (roasting corn is not coffee, QA 2026-12-03)
const relevant = (r: Record<string, unknown>, need: string[], about = "") => {
  const tags = Array.isArray(r.tags) ? r.tags.map((t) => String((t as { name?: unknown })?.name ?? "")) : [];
  const said = ` ${[text(r.title), ...tags].join(" ").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  const topic = words(about);
  return need.filter((w) => said.includes(` ${w}`)).length >= Math.min(2, need.length) && (!topic.length || topic.some((w) => said.includes(` ${w}`)));
};

async function image(get: Get, start: string, ok: Resolve): Promise<{ bytes: Buffer; mime: StockMime } | null> {
  let url = safeUrl(start);
  for (let hop = 0; url && hop < 4; hop++) {
    if (!(await ok(url.hostname))) return null;
    const res = await get(url, { redirect: "manual", signal: AbortSignal.timeout(STOCK_TIMEOUT_MS) }).catch(() => null);
    if (!res) return null;
    if (res.status >= 300 && res.status < 400) { await res.body?.cancel().catch(() => {}); const to = res.headers.get("location"); url = to ? safeUrl(new URL(to, url).href) : null; continue; }
    const mime = (res.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!res.ok || !MIMES.has(mime) || Number(res.headers.get("content-length") ?? 0) > STOCK_MAX_BYTES) { await res.body?.cancel().catch(() => {}); return null; }
    const reader = res.body?.getReader(); // counted as it arrives: a missing or false content-length cannot make us hold more (security review 2026-12-03)
    if (!reader) return null;
    const parts: Uint8Array[] = []; let size = 0;
    for (;;) {
      const r = await reader.read().catch(() => null);
      if (!r) return null;
      if (r.done) break;
      size += r.value.length;
      if (size > STOCK_MAX_BYTES) { await reader.cancel().catch(() => {}); return null; }
      parts.push(r.value);
    }
    return size ? { bytes: Buffer.concat(parts), mime: mime as StockMime } : null;
  }
  return null;
}

/** The Openverse adapter; `get` is fetch and `ok` the DNS check, fakes in tests. */
// the socket connects only to an address this lookup passed, so a second DNS answer cannot point inside (rebinding, security review 2026-12-03)
const pinned: LookupFunction = (host, opts, cb) => dnsLookup(host, { ...opts, all: true }, (err, found: LookupAddress[]) => {
  if (err) return cb(err, "", 4);
  if (!found.length || found.some((a) => privateAddress(a.address))) return cb(Object.assign(new Error("private address"), { code: "EPRIVATE" }), "", 4);
  if (opts.all) return (cb as unknown as (e: null, a: LookupAddress[]) => void)(null, found);
  cb(null, found[0]!.address, found[0]!.family);
});
/** An image GET over https whose connection is pinned to a checked public address. */
export const pinnedGet: Get = (input, init) => new Promise((resolve, reject) => {
  const req = request(String(input), { method: "GET", lookup: pinned, signal: init?.signal ?? undefined, headers: { accept: "image/*" } }, (res) => {
    const headers = new Headers();
    for (const [k, v] of Object.entries(res.headers)) if (typeof v === "string") headers.set(k, v);
    const status = res.statusCode ?? 502;
    resolve(new Response(status === 204 || status === 304 ? null : (Readable.toWeb(res) as ReadableStream<Uint8Array>), { status, headers }));
  });
  req.on("error", reject);
  req.end();
});

export function openverse(get: Get = fetch, ok: Resolve = publicHost, getImage: Get = get): StockPort {
  return {
    name: "openverse",
    async search(query, o = {}) {
      const q = query.trim().slice(0, 120);
      if (!q) return [];
      const count = o.count ?? 1;
      const need = q.toLowerCase().split(/\s+/);
      try {
        const res = await get(`${API}?${new URLSearchParams({ q, license: "cc0,pdm", mature: "false", page_size: "20" })}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(STOCK_TIMEOUT_MS) });
        if (!res.ok) return [];
        const j = (await res.json().catch(() => null)) as { results?: unknown } | null;
        const rows = (Array.isArray(j?.results) ? j.results : []) as Record<string, unknown>[];
        const picks = rows
          .filter((r) => LICENSES.has(String(r.license).toLowerCase()) && r.mature !== true && num(r.width) >= (o.minWidth ?? 0) && relevant(r, need, o.topic))
          .map((r) => ({ r, off: o.aspect ? Math.abs(Math.log(num(r.width) / num(r.height) / o.aspect)) : 0 }))
          .filter((p) => Number.isFinite(p.off))
          .sort((x, y) => x.off - y.off)
          .slice(0, count + 2);
        const got = await Promise.all(picks.map(async ({ r }) => {
          const w = num(r.width), h = num(r.height), size = num(r.filesize);
          const own = typeof r.url === "string" && Math.max(w, h) <= OWN_MAX_SIDE && (!size || size <= STOCK_MAX_BYTES) ? await image(getImage, r.url, ok) : null;
          const img = own ?? (typeof r.thumbnail === "string" ? await image(getImage, r.thumbnail, ok) : null);
          const source = safeUrl(String(r.foreign_landing_url ?? ""))?.href ?? "";
          return img && source ? { bytes: img.bytes, mediaType: img.mime, width: w, height: h, title: text(r.title) || "Untitled", creator: text(r.creator, 80) || "Unknown", license: String(r.license).toLowerCase() as "cc0" | "pdm", sourceUrl: source } : null;
        }));
        return got.filter((p): p is StockPhoto => !!p).slice(0, count);
      } catch { return []; }
    },
  };
}

let override: StockPort | null = null;
/** The stock photo source, or null when SITE_STOCK_PHOTOS=off: then every slot is a generated photograph. */
export function stock(): StockPort | null {
  if (override) return override;
  return env().SITE_STOCK_PHOTOS === "openverse" ? openverse(fetch, publicHost, pinnedGet) : null;
}
export function setStockForTests(p: StockPort | null) { override = p; }
