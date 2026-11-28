// Breaking news on the Wire (client call 2026-11-26, 35:08): headlines read from public feeds, newest first, breaking when fresh.
import { describe, it, expect } from "vitest";
import { parseRss, mergeHeadlines } from "../news";

const now = Date.parse("2026-11-28T12:00:00Z");
const item = (title: string, link: string, minsAgo: number) => `<item><title><![CDATA[${title}]]></title><link>${link}</link><pubDate>${new Date(now - minsAgo * 60_000).toUTCString()}</pubDate><description>Long story text that is never kept.</description></item>`;

describe("wire news", () => {
  it("reads title, link and time; keeps a day's headlines; a fresh one is breaking; never the story's text", () => {
    // @spec design/calls/2026-11-26-call-transcript 35:08 · breaking news
    const xml = `<rss><channel>${item("Ceasefire talks resume &amp; aid enters", "https://example.org/a", 30)}${item("Markets close higher", "https://example.org/b", 300)}${item("Old news", "https://example.org/c", 60 * 30)}${item("No link", "javascript:alert(1)", 5)}</channel></rss>`;
    const h = parseRss(xml, "BBC News", now);
    expect(h.map((x) => [x.title, x.breaking])).toEqual([["Ceasefire talks resume & aid enters", true], ["Markets close higher", false]]);
    expect(JSON.stringify(h)).not.toContain("Long story text");
    expect(h[0]).toMatchObject({ source: "BBC News", url: "https://example.org/a" });
  });

  it("merges the feeds newest first, a title once, never three in a row from one source", () => {
    const a = parseRss(`<rss>${item("A1", "https://a/1", 1)}${item("A2", "https://a/2", 2)}${item("A3", "https://a/3", 3)}</rss>`, "A", now);
    const b = parseRss(`<rss>${item("B1", "https://b/1", 10)}${item("A1", "https://b/dup", 11)}</rss>`, "B", now);
    expect(mergeHeadlines([a, b]).map((h) => h.title)).toEqual(["A1", "A2", "B1", "A3"]);
  });
});
