// feed.news (every ten minutes, schedule wire.news): the Wire's breaking news read from public world-news feeds and kept in settings_kv.
// A feed that fails or times out is skipped this round; when every one fails, the last headlines stay rather than an empty card.
import { registerJob } from "@/core/jobs";
import { db } from "@/core/db/client";
import { log } from "@/core/log";
import { NEWS_FEEDS, NEWS_KEY, parseRss, mergeHeadlines, type Headline } from "./news";

const MAX_BYTES = 2_000_000;

async function readFeed(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000), redirect: "follow", headers: { accept: "application/rss+xml, application/xml, text/xml", "user-agent": "PantaraNews/1.0" } });
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, MAX_BYTES);
  } catch { return null; }
}

export async function refreshNews(now = Date.now()): Promise<number> {
  const lists: Headline[][] = await Promise.all(NEWS_FEEDS.map(async (f) => { const xml = await readFeed(f.url); return xml ? parseRss(xml, f.source, now) : []; }));
  const items = mergeHeadlines(lists);
  if (!items.length) { log.warn({ feeds: NEWS_FEEDS.length }, "wire news: no feed could be read; the last headlines stay"); return 0; }
  const value = JSON.stringify({ at: new Date(now).toISOString(), items });
  await db().insertInto("settings_kv").values({ scope: NEWS_KEY.scope, key: NEWS_KEY.key, value })
    .onConflict((oc) => oc.columns(["scope", "key"]).doUpdateSet({ value, updated_at: new Date() })).execute();
  return items.length;
}

registerJob("feed.news", async () => { await refreshNews(); });
