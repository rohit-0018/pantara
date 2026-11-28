// show_results (design/34 cycle 7; owner 2026-11-28 on a premises search: "no links for these places, no photograph and nothing; how can I
// know which is the best?"): what a search found, drawn as cards, each with its own page, its picture, a few facts and why it fits, the
// best one marked. The picture is the page's own preview (og:image), read from the page itself and shown through Pantara's picture link
// (/api/studio/img, signed), so nothing outside is loaded by the member's browser and nothing is kept.
import { fetchSite } from "@/modules/seo/analyse";
import { signFor } from "@/core/secret";
import type { Source } from "@/core/ports/engine";

export type ResultItem = { name: string; url: string; host: string; image: string | null; facts: { label: string; value: string }[]; note: string | null };
export type ResultsPart = { type: "results"; title: string; items: ResultItem[]; best: number | null };

export const SHOW_RESULTS_SPEC = {
  name: "show_results",
  description: "Show what you found (places, premises, venues, products, suppliers, companies, people, listings) as cards the member can open: each with its own page's address (the listing itself, never a portal's search page), up to four short facts (price, size, where, when) and one line on why it fits. Pantara reads each page for its picture. Use it for any search with 2 to 8 results instead of a list in words; then say in one or two lines which fits best and why. Free.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", maxLength: 80, description: "What these are, e.g. \"Cafe premises in central London\"" },
      items: { type: "array", minItems: 1, maxItems: 8, items: { type: "object", properties: {
        name: { type: "string", maxLength: 90 }, url: { type: "string", description: "The item's own page, http:// or https://" },
        facts: { type: "array", maxItems: 4, items: { type: "object", properties: { label: { type: "string", maxLength: 20 }, value: { type: "string", maxLength: 40 } }, required: ["label", "value"] } },
        note: { type: "string", maxLength: 140, description: "Why it fits, or what to check, in one plain line" },
      }, required: ["name", "url"] } },
      best: { type: "integer", description: "The index of the best fit for this member, or -1" },
    },
    required: ["title", "items"],
  },
};

/** The page's own preview picture: og:image, twitter:image or image_src, as an absolute http(s) address. */
export function previewImage(html: string, base: string): string | null {
  const head = html.slice(0, 200_000);
  const pick = [/<meta[^>]+(?:property|name)=["'](?:og:image:secure_url|og:image|og:image:url|twitter:image|twitter:image:src)["'][^>]*content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image:secure_url|og:image|og:image:url|twitter:image)["']/i,
    /<link[^>]+rel=["']image_src["'][^>]*href=["']([^"']+)["']/i];
  for (const re of pick) {
    const m = re.exec(head)?.[1];
    if (!m) continue;
    try { const u = new URL(m.replace(/&amp;/g, "&"), base); if (/^https?:$/.test(u.protocol)) return u.toString(); } catch { /* not an address */ }
  }
  return null;
}

/** Pantara's own link for a picture found on a page: signed, so the picture route serves only what the Studio showed. */
export const pictureLink = (url: string) => `/api/studio/img?u=${encodeURIComponent(url)}&s=${signFor("img", url)}`;

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const clip = (s: unknown, n: number) => String(s ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, n);

export async function showResults(input: Record<string, unknown>): Promise<{ ok: boolean; text: string; part: ResultsPart | null; sources: Source[] }> {
  const raw = Array.isArray(input.items) ? (input.items as Record<string, unknown>[]).slice(0, 8) : [];
  const items = raw.map((x) => {
    let url = "";
    try { const u = new URL(String(x.url ?? "")); if (/^https?:$/.test(u.protocol)) url = u.toString(); } catch { url = ""; }
    const facts = Array.isArray(x.facts) ? (x.facts as Record<string, unknown>[]).slice(0, 4).map((f) => ({ label: clip(f.label, 20), value: clip(f.value, 40) })).filter((f) => f.label && f.value) : [];
    return { name: clip(x.name, 90), url, host: hostOf(url), image: null as string | null, facts, note: clip(x.note, 140) || null };
  }).filter((x) => x.name && x.url);
  if (!items.length) return { ok: false, text: "Not shown: give each result its own page address (http:// or https://).", part: null, sources: [] };
  // each page read for its picture, four at a time, a page that cannot be read showing no picture rather than holding the rest up
  for (let i = 0; i < items.length; i += 4) {
    await Promise.all(items.slice(i, i + 4).map(async (it) => {
      try {
        const page = await fetchSite(it.url);
        const img = page.status < 400 ? previewImage(page.body, it.url) : null;
        if (img) it.image = pictureLink(img);
      } catch { /* no picture: the card shows its site instead */ }
    }));
  }
  const picked = typeof input.best === "number" && Number.isInteger(input.best) && input.best >= 0 && input.best < items.length ? input.best : null;
  // the best goes first, as a recommended answer is drawn first (Xeeno 2026-11-28: "the best match should be the first choice")
  if (picked !== null && picked > 0) items.unshift(...items.splice(picked, 1));
  const best = picked === null ? null : 0;
  const title = clip(input.title, 80) || "What I found";
  const pictured = items.filter((x) => x.image).length;
  return {
    ok: true,
    part: { type: "results", title, items, best },
    sources: items.map((x, i) => ({ table: "web", id: `r${i}`, label: x.name, href: x.url })),
    text: `Shown to the member as ${items.length} card${items.length === 1 ? "" : "s"} (${pictured} with a picture from its page)${best !== null ? `, "${items[best]!.name}" marked best` : ""}. Do not list them again in words: say in one or two lines which fits best and why, and what to check before acting.`,
  };
}
