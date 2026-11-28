// A notification as a social feed draws it (user 2026-11-28: "pls do normal notification", "just do it like normal social media"):
// who did it in bold, the rest of the sentence, the message on one line under it, how long ago; unread a faint tint, never a dot or a bar.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { NoticeRow, sentenceOf, agoOf } from "../ui/NoticeRow";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../ui", f), "utf8");
const words = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

describe("a notice's sentence", () => {
  it("a message names its sender and its thread, without the job's code", () => {
    expect(sentenceOf("Tessellate Design: J-DSAAACN · Brand illustrations for the launch", "message.received")).toEqual({ who: "Tessellate Design", rest: "sent a message in Brand illustrations for the launch" });
    expect(sentenceOf("Northwind Protocol Labs: new message", "message.received")).toEqual({ who: "Northwind Protocol Labs", rest: "sent you a message" });
  });
  it("a sentence that opens with who did it bolds them; one that does not stays whole", () => {
    expect(sentenceOf("Tessellate Design replied to your post", "post.replied")).toEqual({ who: "Tessellate Design", rest: "replied to your post" });
    expect(sentenceOf("Ferro Capital offers to vouch for you", "vouch.offered")).toEqual({ who: "Ferro Capital", rest: "offers to vouch for you" });
    expect(sentenceOf("A new sign-in to Pantara", "security.new_device")).toEqual({ who: null, rest: "A new sign-in to Pantara" });
    expect(sentenceOf("£800 is held for J-DSAAAAY", "hold.held")).toEqual({ who: null, rest: "£800 is held for J-DSAAAAY" }); // a code with no title after it stays
    expect(sentenceOf("A question on J-FEAAAAS · Explorer front end", "job.question")).toEqual({ who: null, rest: "A question on Explorer front end" });
  });
  it("how long ago, as a feed says it; past a week the caller says the date", () => {
    const now = Date.UTC(2026, 10, 28, 12);
    expect([30e3, 5 * 60e3, 3 * 3600e3, 2 * 86400e3].map((ms) => agoOf(new Date(now - ms), now))).toEqual(["now", "5m", "3h", "2d"]);
    expect(agoOf(new Date(now - 8 * 86400e3), now)).toBeNull();
  });
});

describe("the row", () => {
  const n = { id: "n1", category: "messages", kind: "message.received", title: "Tessellate Design: J-DSAAACN · Brand illustrations for the launch", body: "Yes, we'll deliver both sizes as SVG and PNG.", when: "1d" };
  it("opens through /n/<id>, the sender in bold, the message under it, the time; unread a tint and the time in the brand's ink", () => {
    const html = renderToStaticMarkup(<NoticeRow n={{ ...n, unread: true }} />);
    expect(html).toContain('href="/n/n1"');
    expect(html).toMatch(/<b class="font-bold text-ink">Tessellate Design <\/b>/);
    expect(words(html)).toBe("Tessellate Design sent a message in Brand illustrations for the launch Yes, we'll deliver both sizes as SVG and PNG. 1d");
    expect(html).toContain("notice-new");
    expect(html).toContain("text-brand-ink");
    expect(renderToStaticMarkup(<NoticeRow n={{ ...n, unread: false }} />)).not.toContain("notice-new");
  });
  it("no unread dot or bar, no coloured edge, no card per row: the lists draw a hairline between rows", () => {
    for (const f of ["NoticeRow.tsx", "NotificationsPeek.tsx", "NoticeList.tsx"]) {
      expect(read(f), f).not.toMatch(/dot-pulse|inset \d+px 0 0|w-\[3px\] h-\[12px\]/);
    }
    expect(read("NotificationsPeek.tsx")).toContain("divide-y divide-line-2");
    expect(read("NoticeList.tsx")).toContain("divide-y divide-line-2");
    expect(read("NotificationsPeek.tsx")).toMatch(/name: "New".*name: "Earlier"/);
  });
});
