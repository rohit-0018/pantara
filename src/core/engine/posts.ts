// Social posts Pantara AI writes, checked before they are published (client call 2026-12-07: "more thorough completion checks … for
// websites, posts, business information"). Pure: the prompt asks for each post under its own heading, and the same rules read it back,
// so what the model is told and what the member is shown never drift apart. No database, no network.

/** Each platform's published limits: characters in a post, and hashtags where the platform caps them. */
export const PLATFORMS: { id: string; name: string; chars: number; hashtags?: number; words: RegExp }[] = [
  { id: "x", name: "X", chars: 280, words: /^(x|twitter|x \(twitter\)|twitter \/ x|x\/twitter)$/i },
  { id: "linkedin", name: "LinkedIn", chars: 3000, words: /^linked ?in$/i },
  { id: "instagram", name: "Instagram", chars: 2200, hashtags: 5, words: /^(instagram|insta|ig)( (post|reel|caption|story|carousel))?$/i },
  { id: "facebook", name: "Facebook", chars: 63206, words: /^(facebook|fb)( (post|page))?$/i },
  { id: "threads", name: "Threads", chars: 500, words: /^threads$/i },
  { id: "tiktok", name: "TikTok", chars: 4000, words: /^tik ?tok( caption)?$/i },
  { id: "bluesky", name: "Bluesky", chars: 300, words: /^bluesky$/i },
  { id: "google", name: "Google Business Profile", chars: 1500, words: /^google( business( profile)?| my business| post)?$/i },
  { id: "pinterest", name: "Pinterest", chars: 500, words: /^pinterest( pin)?$/i },
];

/** What the model is told when the piece is social posts (work.ts workSystem): the shape the check reads, and the limits it holds them to. */
export const POSTS_PARTS = [
  "This piece is social posts. Write each post under its own heading, exactly '### Post N · Platform' (N counting from 1; add ' · when' for the day it goes out), with the platform one of: "
    + PLATFORMS.map((p) => `${p.name} (at most ${p.chars.toLocaleString("en-GB")} characters${p.hashtags ? `, ${p.hashtags} hashtags` : ""})`).join(", ") + ".",
  "Under each heading put only the post, exactly as it is published: its words, emoji, link and hashtags, with no markdown formatting, no notes and no square-bracket or brace placeholders (write a real call to action; where a link belongs and none was given, point to the business's website as the business named it, or leave the link out). Keep within the platform's limits. Anything else (the plan, why each post, when to post) goes in '## ' sections before or after the posts.",
].join("\n");

export type PostCheck = { n: number; platform: string | null; when: string | null; text: string; chars: number; limit: number | null; hashtags: number; problems: string[] };

const HEAD = /^###\s+Post\s+(\d{1,3})\s*[·•|:–—-]\s*([^·•|\n]+?)\s*(?:[·•|]\s*(.+?))?\s*$/i;
const URL_RE = /\bhttps?:\/\/\S+/gi;
// a placeholder left in: [Link], [your name], {{date}}, <INSERT LINK>, TBC, "insert link here"; a markdown link [words](url) is no placeholder
const PLACEHOLDER = /\[(?![^\]\n]*\]\()[^\]\n]{1,40}\]|\{\{[^}\n]*\}\}|\{[A-Za-z _-]{2,30}\}|<[A-Z][A-Z _-]{2,30}>|\b(TBD|TBC|XXX+|lorem ipsum)\b|\binsert (?:a |the |your )?(?:link|url|name|date|handle|address|phone|email)\b/i;

/** The platform a heading names, or null when Pantara does not know it. */
export const platformOf = (said: string) => PLATFORMS.find((p) => p.words.test(said.trim())) ?? null;

/** Characters as the platform counts them: X counts every link as 23 (its shortener), whatever its length; emoji count as one. */
function charsOn(text: string, platform: string | null): number {
  const t = platform === "x" ? text.replace(URL_RE, "x".repeat(23)) : text;
  return [...t].length;
}

/** Pure: each post a piece lays out under '### Post N · Platform', checked against its platform. A piece with no such heading has no posts. */
export function postsOf(body: string | null): PostCheck[] {
  if (!body) return [];
  const lines = body.split(/\r?\n/);
  const out: PostCheck[] = [];
  for (let i = 0; i < lines.length; i++) {
    const h = HEAD.exec(lines[i]!);
    if (!h) continue;
    let j = i + 1;
    while (j < lines.length && !/^#{1,3}\s/.test(lines[j]!)) j++;
    const text = lines.slice(i + 1, j).join("\n").replace(/\n\s*(?:-{3,}|\*{3,}|_{3,})\s*$/, "").trim();
    const p = platformOf(h[2]!);
    const chars = charsOn(text, p?.id ?? null);
    const hashtags = (text.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length;
    const problems: string[] = [];
    if (!text) problems.push("The post is empty.");
    if (!p) problems.push(`"${h[2]!.trim()}" is not a platform Pantara checks, so its limits were not read.`);
    if (p && chars > p.chars) problems.push(`${chars.toLocaleString("en-GB")} characters: ${p.name} takes ${p.chars.toLocaleString("en-GB")} at most.`);
    if (p?.hashtags && hashtags > p.hashtags) problems.push(`${hashtags} hashtags: ${p.name} takes ${p.hashtags} at most.`);
    const left = PLACEHOLDER.exec(text);
    if (left) problems.push(`A placeholder is left in: "${left[0]}".`);
    out.push({ n: Number(h[1]), platform: p?.name ?? h[2]!.trim(), when: h[3]?.trim() || null, text, chars, limit: p?.chars ?? null, hashtags, problems });
    i = j - 1;
  }
  return out;
}

/** The line over the list: how many are ready, or that none were found. */
export function postsLine(posts: PostCheck[]): string {
  const ready = posts.filter((p) => !p.problems.length).length;
  return ready === posts.length ? `All ${posts.length} post${posts.length === 1 ? " is" : "s are"} ready to publish.` : `${ready} of ${posts.length} posts ready to publish; ${posts.length - ready} need${posts.length - ready === 1 ? "s" : ""} a fix first.`;
}
