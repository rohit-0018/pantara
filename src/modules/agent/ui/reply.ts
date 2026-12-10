// Reply to one message, as ChatGPT and Claude do (user 2026-12-08): the quoted words ride at the top of the message as a Markdown quote.
export type ReplyTo = { who: "you" | "Studio"; text: string };

export const REPLY_EVENT = "studio:reply";
const MAX = 400;
const HEAD = /^> Replying to (you|Studio):\n((?:> .*(?:\n|$))+)\n?/;

/** The words without Markdown marks: a quote showed "**A chain built…** - **Timeline:**" raw (QA 2026-12-08). */
const plain = (t: string) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/(\*\*|__|`)/g, "").replace(/^\s*(?:#{1,6}|[-*+]|\d+\.)\s+/gm, "");

/** Pure: the words being replied to, one line, cut at a word to at most 400 characters. */
export function excerpt(text: string): string {
  const one = plain(text).replace(/\s+/g, " ").trim();
  if (one.length <= MAX) return one;
  const cut = one.slice(0, MAX);
  return `${cut.slice(0, cut.lastIndexOf(" ") > MAX * 0.6 ? cut.lastIndexOf(" ") : MAX).trimEnd()}…`;
}

/** Pure: the message as sent, the quote first; no reply, the message as typed. */
export const withReply = (message: string, r: ReplyTo | null) => (r && excerpt(r.text) ? `> Replying to ${r.who}:\n> ${excerpt(r.text)}\n\n${message}` : message);

/** Pure: a sent message split back into its quote and the member's own words. */
export function splitReply(body: string): { reply: ReplyTo | null; rest: string } {
  const m = HEAD.exec(body);
  if (!m) return { reply: null, rest: body };
  const text = (m[2] ?? "").split("\n").filter(Boolean).map((l) => l.replace(/^> /, "")).join(" ").trim();
  return { reply: text ? { who: m[1] as ReplyTo["who"], text } : null, rest: body.slice(m[0].length).trimStart() };
}
