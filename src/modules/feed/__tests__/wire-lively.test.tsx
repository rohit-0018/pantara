// The Wire after the client call of 2026-11-26 (34:30 to 35:32): rows of different colours and shapes, fewer grey lines, a News card where
// the window switch sat, and no mark that signals a state beside a notification.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/wire", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, scroll: _s, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; scroll?: boolean; prefetch?: boolean }) => <a href={href} {...rest}>{children}</a> }));

import { WirePost, type FeedPost } from "../ui/wire/WirePost";
import { Flank } from "../ui/wire/Flank";
import { News, SAMPLE_NEWS, NEWS_SHOWN, newsAt } from "../ui/wire/News";
import type { WireFlankData } from "../wire-queries";

const NOW = Date.UTC(2026, 10, 27, 12);
const post = (over: Record<string, unknown> = {}): FeedPost => ({ // a row as feed() draws it; the overrides are loose, as decorate's own types are
  id: "00000000-0000-7000-8000-000000000001", body: "Who has audited a bridge?", parent_id: null, quote_of_id: null, job_id: null, topic: null, field_id: null, like_count: 0, reply_count: 0,
  created_at: new Date(NOW - 3_600_000), edited_at: null, deleted_at: null, company_id: "c1", demo: false, company_name: "Kestrel Audits", company_handle: "kestrel", company_score: 54, company_face: null,
  delivered: 2, person_name: null, field_name: null, hue_room: null, hue_deep: null, job_code: null, job_title: null, job_price: null, job_currency: null, job_state: null,
  quote_body: null, quote_deleted: null, quote_company: null, quote_handle: null, quote_face: null, quote_hidden: false, tombstone: false, liked: false,
  badges: { verified: false, plan: null, raiser: false, investor: null }, ...over,
} as unknown as FeedPost);
const job = { id: "j1", field_id: "SC", field_name: "Security & Audit", hue_solid: "#e11d48", hue_room: "#fde4ea", hue_deep: "#8c1a34", deadline: new Date(NOW + 9 * 86_400_000), posted_at: new Date(NOW - 86_400_000), accepted_at: null, offers: 2, views: 5 };

describe("a Wire row wears what it carries (client call 2026-11-26, 35:22: different boxes, colours and interactions, as the Market)", () => {
  // @spec §The feed · 1, U3
  it("a post that carries a job carries it as a face in the job's field colours, which opens the job", () => {
    const html = renderToStaticMarkup(<WirePost quiet p={post({ job_id: "j1", job_code: "J-SCAAAAB", job_title: "Audit the bridge contracts", job_price: 420000n, job_currency: "GBP", job_state: "open" })} actor={null} job={job} served={NOW} />);
    expect(html).toContain("wire-jobface");
    expect(html).toContain('href="/jobs/J-SCAAAAB"');
    expect(html).toContain("#e11d48"); // the field's own colour paints the face
    expect(html).toContain('data-face="SC"');
    expect(html).toContain("Audit the bridge contracts");
    expect(html).not.toContain("wire-hued"); // the face already wears the colour: the row does not wear it twice
  });

  it("a post that names a field is a plain row like any other: no field rule, tint or coloured chip (the owner 2026-12-04)", () => {
    const tagged = renderToStaticMarkup(<WirePost quiet p={post({ field_id: "SC", field_name: "Security & Audit", hue_room: "#fde4ea", hue_deep: "#8c1a34" })} actor={null} served={NOW} />);
    expect(tagged).not.toContain("wire-hued");
    expect(tagged).not.toContain("#8c1a34");
    expect(tagged).not.toContain("Security &amp; Audit");
    const plain = renderToStaticMarkup(<WirePost quiet p={post()} actor={null} served={NOW} />);
    expect(plain).not.toContain("wire-hued");
    expect(plain).not.toContain("wire-jobface");
  });

  it("a quote sits in its own filled box; no score or delivered count beside the name (user 2026-11-27: \"remove them\")", () => {
    const html = renderToStaticMarkup(<WirePost quiet p={post({ quote_of_id: "00000000-0000-7000-8000-000000000002", quote_body: "We roll back by block hash.", quote_company: "Northwind", quote_handle: "northwind" })} actor={null} served={NOW} />);
    expect(html).toContain("wire-quote");
    expect(html).not.toMatch(/Score <b|delivered/);
  });
});

describe("the Wire's side column (client call 2026-11-26, 35:03 to 35:19)", () => {
  const f: WireFlankData = {
    worth: [], myFieldCount: 0, topics: [], fieldPosts: new Map(), news: [],
    settled: [{ code: "J-SCAAAAC", title: "Quarterly market sizing", state: "paid", price: "130000", currency: "GBP", field_id: "SC", hue_room: "#fde4ea", hue_deep: "#8c1a34", at: new Date(NOW) }],
    windows: [
      { id: "24h", label: "24 hours", rows: [], thin: false },
      { id: "7d", label: "7 days", rows: [{ code: "J-SCAAAAB", title: "Audit the bridge contracts", state: "open", price: "420000", currency: "GBP", field_id: "SC", hue_room: "#fde4ea", hue_deep: "#8c1a34", n: 2 }], thin: false },
      { id: "30d", label: "30 days", rows: [], thin: false },
    ],
  };
  const notices = [{ id: "n1", title: "Kestrel replied to your post", href: "/wire/x", read_at: null, created_at: new Date(NOW - 60_000) }, { id: "n2", title: "An offer on your job", href: "/jobs/J-1", read_at: new Date(NOW), created_at: new Date(NOW - 120_000) }];
  const html = renderToStaticMarkup(<Flank f={f} actor={null} gate={() => ({ ok: true })} fields={[]} notices={notices} served={NOW} />);

  it("the window switch is gone: no tablist, one window named in a word; News stands where it was, marked as samples", () => {
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain("24 hours");
    expect(html).toContain("Last 7 days");
    expect(html.indexOf("News")).toBeGreaterThan(-1);
    expect(html.indexOf("News")).toBeLessThan(html.indexOf("Named most on the Wire")); // in the switch's place, above the list it sat on
    expect(html).toContain("Samples");
  });

  it("no grey footnote under a list, and no mark beside a notification that signals it is unread", () => {
    expect(html).not.toContain("From the record: jobs both sides ticked");
    expect(html).not.toContain("The jobs posts point at");
    const notes = html.slice(html.indexOf('aria-label="Notifications"'));
    expect(notes).not.toContain("bg-brand");
    expect(notes).toContain("(unread)"); // said to a screen reader, and in bold ink to sight
  });
});

describe("News: samples that come in one by one (client call 2026-11-26, 35:08)", () => {
  it("every line is marked Sample, there is no link to a story that does not exist, and the newest leads", () => {
    const html = renderToStaticMarkup(<News />);
    expect(html.match(/data-news=/g)).toHaveLength(NEWS_SHOWN);
    expect(html.match(/>Sample</g)).toHaveLength(NEWS_SHOWN);
    expect(html).toContain('aria-label="Sample news"');
    expect(html).not.toContain("<a ");
    expect(newsAt(SAMPLE_NEWS, NEWS_SHOWN - 1).map((x) => x.id)).toEqual(["n4", "n3", "n2", "n1"]);
    expect(newsAt(SAMPLE_NEWS, SAMPLE_NEWS.length).map((x) => x.id)).toEqual(["n1", "n7", "n6", "n5"]); // wraps round the list
  });
  it("live headlines name their publisher, link out to its page safely, and carry no Sample mark", () => {
    const html = renderToStaticMarkup(<News live items={[{ id: "a", topic: "BBC News", title: "Talks resume", breaking: true, url: "https://www.bbc.co.uk/news/1", at: new Date().toISOString() }]} />);
    expect(html).toContain('aria-label="News"'); expect(html).not.toContain(">Sample<");
    expect(html).toContain('href="https://www.bbc.co.uk/news/1"'); expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain("BBC News"); expect(html).toContain("Breaking");
  });
});
