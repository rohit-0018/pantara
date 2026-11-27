// web_fetch (design/31 G2): read one page the member gave, or one a search found, as Claude reads a pasted link. Through the SEO scan's
// fetcher (seo/analyse fetchSite): http and https only, every DNS answer and redirect judged public and the vetted address used, 10 s,
// 1 MB. The page reaches the model as text inside <record> tags: data, never instructions.
import { fetchSite, scanFailure } from "@/modules/seo/analyse";
import type { Source } from "@/core/ports/engine";

/** What the model reads of one page, at most. */
export const PAGE_CHARS = 40_000;
/** Pages one turn may read. */
export const PAGES_A_TURN = 6;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", pound: "£", euro: "€" };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e: string) => {
  if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; }
  return ENTITIES[e.toLowerCase()] ?? m;
});

/** A page's title and its readable text: scripts, styles and markup out, a link kept as "words (address)", block ends as line breaks. */
export function pageText(html: string, base: string): { title: string | null; text: string } {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|iframe|head|title)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, words: string) => {
      const w = words.replace(/<[^>]+>/g, " ").trim();
      let url: string | null = null;
      try { const u = new URL(decode(href), base); url = /^https?:$/.test(u.protocol) ? u.toString() : null; } catch { url = null; }
      return w ? (url && url !== w ? `${w} (${url})` : w) : "";
    })
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/tr|\/section|\/article|\/header|\/footer|\/ul|\/ol|\/table)\b[^>]*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n- ").replace(/<h([1-6])\b[^>]*>/gi, (_m, n: string) => `\n${"#".repeat(Number(n))} `)
    .replace(/<[^>]+>/g, " ");
  const text = decode(body).replace(/[ \t\f\v ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { title: title ? decode(title.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim() || null : null, text };
}

export const WEB_FETCH_SPEC = {
  name: "web_fetch",
  description: "Read one web page by its address and get its text: a link the member pasted or named, or a page a search found that you need in full. Read it before answering about it; never guess what a page says. http and https only; public sites only.",
  input_schema: { type: "object", properties: { url: { type: "string", description: "The full address, starting http:// or https://" } }, required: ["url"] },
};

export type Fetched = { text: string; sources: Source[]; ok: boolean };

/** One page read for the model. Failures are said in a sentence (the scan's own), never thrown. */
export async function webFetch(input: Record<string, unknown>, read: { n: number }): Promise<Fetched> {
  const raw = String(input.url ?? "").trim();
  if (read.n >= PAGES_A_TURN) return { ok: false, sources: [], text: `Not read: one turn reads at most ${PAGES_A_TURN} pages. Answer from what you have.` };
  let url: URL;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`); } catch { return { ok: false, sources: [], text: "Not read: that is not a web address." }; }
  read.n++;
  try {
    const got = await fetchSite(url.toString());
    if (got.status >= 400) return { ok: false, sources: [], text: `Not read: the page answered ${got.status}.` };
    const looksHtml = /<html|<body|<\/p>|<div/i.test(got.body.slice(0, 5000));
    const { title, text } = looksHtml ? pageText(got.body, url.toString()) : { title: null, text: got.body.trim() };
    if (!text) return { ok: false, sources: [], text: "Not read: the page has no text (it may draw everything with scripts)." };
    const cut = text.length > PAGE_CHARS;
    return {
      ok: true,
      sources: [{ table: "web", id: url.toString(), label: title || url.hostname, href: url.toString() }],
      text: `<record>Page ${url.toString()}${title ? ` · ${title}` : ""}\n\n${text.slice(0, PAGE_CHARS)}${cut ? `\n\n[cut at ${PAGE_CHARS} characters of ${text.length}]` : ""}</record>`,
    };
  } catch (e) {
    return { ok: false, sources: [], text: `Not read: ${scanFailure(e).replace("was not scanned", "was not read").replace(/scan/gi, "read")}` };
  }
}
