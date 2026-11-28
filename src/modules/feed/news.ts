// Breaking news on the Wire (client call 2026-11-26, 35:08: "an animated section that shows important news are coming in. Breaking news,
// war, Gaza, Israel"). Headlines from public world-news RSS feeds, read on the server every ten minutes (feed.news) and kept as one row of
// settings_kv; the Wire reads that row and never fetches anything itself. Only a headline, its source, its time and a link out are kept:
// the story stays on the publisher's own page.
import { db } from "@/core/db/client";

export type Headline = { id: string; title: string; source: string; url: string; at: string; breaking: boolean };
export type NewsRow = { at: string; items: Headline[] };

/** The feeds read, in this order: a fixed list of public world-news feeds, never an address a member gives. */
export const NEWS_FEEDS = [
  { source: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { source: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { source: "The Guardian", url: "https://www.theguardian.com/world/rss" },
] as const;
export const NEWS_KEY = { scope: "wire", key: "news" } as const;
/** Headlines older than this are dropped; a headline this new is breaking. */
export const NEWS_MAX_AGE_H = 24;
export const BREAKING_H = 1;
export const NEWS_KEPT = 12;

const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();
const tag = (item: string, name: string) => new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i").exec(item)?.[1] ?? "";

/** The items of one RSS feed: title, link and time; an item with no title, no http(s) link or no readable time is left out. */
export function parseRss(xml: string, source: string, now: number): Headline[] {
  const out: Headline[] = [];
  for (const m of xml.slice(0, 2_000_000).matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const item = m[0];
    const title = decode(tag(item, "title")).slice(0, 200);
    const link = decode(tag(item, "link")) || decode(tag(item, "guid"));
    const when = Date.parse(decode(tag(item, "pubDate")) || decode(tag(item, "dc:date")));
    if (!title || !/^https?:\/\//i.test(link) || Number.isNaN(when)) continue;
    const age = (now - when) / 3_600_000;
    if (age > NEWS_MAX_AGE_H || age < -1) continue;
    out.push({ id: `${source}:${link}`.slice(0, 300), title, source, url: link.slice(0, 500), at: new Date(when).toISOString(), breaking: age <= BREAKING_H || /\b(breaking|live)\b/i.test(title) });
  }
  return out;
}

/** The newest headlines across the feeds, newest first, at most two in a row from one source, duplicates (same title) once. */
export function mergeHeadlines(lists: Headline[][]): Headline[] {
  const seen = new Set<string>();
  const all = lists.flat().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).filter((h) => { const k = h.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const out: Headline[] = [];
  const left = [...all];
  while (out.length < NEWS_KEPT && left.length) {
    const lastTwo = out.slice(-2).map((h) => h.source);
    const i = left.findIndex((h) => !(lastTwo.length === 2 && lastTwo.every((s) => s === h.source)));
    out.push(...left.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/** What the Wire shows: the kept headlines, or none when no feed has been read yet (the card then says so). */
export async function wireNews(): Promise<NewsRow | null> {
  const row = await db().selectFrom("settings_kv").select("value").where("scope", "=", NEWS_KEY.scope).where("key", "=", NEWS_KEY.key).executeTakeFirst();
  const v = row?.value as NewsRow | undefined;
  return v && Array.isArray(v.items) ? v : null;
}
