// A person's links at sign-up (client checklist, items 80.5 and 81): their website, X, GitHub and Instagram, and LinkedIn's address. Pantara
// AI reads the public pages and drafts the work card; LinkedIn's pages are never read or copied, only its address kept. Everything drafted
// arrives marked "Said by them", with who could confirm it. Pure: the reading is the app's (seo's public fetch), the drafting the engine's or
// these rules'.
import { clip, oneLine } from "@/core/text";

export const LINK_KINDS = ["website", "x", "github", "instagram", "linkedin"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];
export const LINK_LABEL: Record<LinkKind, string> = { website: "Website", x: "X", github: "GitHub", instagram: "Instagram", linkedin: "LinkedIn" };
export const LINK_HINT: Record<LinkKind, string> = {
  website: "Your own site, or your company's.", x: "Your X address or @name.", github: "Your GitHub address or name.", instagram: "Your Instagram address or @name.",
  linkedin: "Your LinkedIn address. Only the address is kept; Pantara never copies LinkedIn pages.",
};
/** LinkedIn is never read (its pages are not ours to copy, item 80.5); the rest are public pages read once. */
export const READABLE: readonly LinkKind[] = ["website", "x", "github", "instagram"];
/** Who could confirm a line drafted from each kind of page (item 81: "with suggestions of who could confirm it"). */
export const CONFIRM_HINT: Record<LinkKind, string> = {
  website: "A client or colleague named on the site", x: "Someone you have worked with who follows you there",
  github: "A colleague who worked on these repositories with you", instagram: "A client whose work you posted there", linkedin: "A colleague from a role you list",
};

const HOSTS: Partial<Record<LinkKind, string[]>> = { x: ["x.com", "twitter.com"], github: ["github.com"], instagram: ["instagram.com"], linkedin: ["linkedin.com"] };
const BASE: Partial<Record<LinkKind, string>> = { x: "https://x.com/", github: "https://github.com/", instagram: "https://www.instagram.com/" };

/** A typed link as a full public address, or null when it is not one for that kind: "@ana" on X is https://x.com/ana; a website gets https. */
export function normaliseLink(kind: LinkKind, raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  const handle = /^@?([A-Za-z0-9_.-]{1,60})$/.exec(t);
  if (handle && BASE[kind] && !t.includes(".")) return `${BASE[kind]}${handle[1]}`;
  if (handle && BASE[kind] && t.startsWith("@")) return `${BASE[kind]}${handle[1]}`;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const want = HOSTS[kind];
  if (want && !want.some((h) => host === h || host.endsWith(`.${h}`))) return null;
  if (!want && Object.values(HOSTS).flat().some((h) => host === h || host.endsWith(`.${h}`))) return null; // a website is not a profile elsewhere
  u.hash = "";
  const s = u.toString();
  return s.length <= 300 ? s : null;
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)));
const meta = (html: string, name: string) => {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, "i");
  const tag = re.exec(html)?.[0];
  return tag ? decode(/content=["']([^"']*)["']/i.exec(tag)?.[1] ?? "").trim() : "";
};

/** What a public page says about its owner: its title, its description, and its visible words (scripts and styles left out). */
export function pageFacts(html: string): { title: string; description: string; text: string } {
  const title = oneLine(meta(html, "og:title") || decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ""));
  const description = oneLine(meta(html, "og:description") || meta(html, "description") || meta(html, "twitter:description"));
  const text = oneLine(decode(html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))).slice(0, 4000);
  return { title: clip(title, 200), description: clip(description, 600), text };
}

export type Page = { kind: LinkKind; url: string; title: string; description: string; text: string };
export type DraftLine = { part: "headline" | "bio"; body: string; kind: LinkKind; url: string };

const BOILER = /\b(sign in|log in|cookies?|javascript|instagram photos and videos|on x:|twitter|github is where|create an account|page not found)\b/i;

/** The work card by rule, when no model is on: the headline from the clearest page title, the bio from the longest page description. Only
 *  what the pages say; a login wall's words are left out. */
export function draftByRules(pages: Page[]): DraftLine[] {
  const usable = pages.filter((p) => READABLE.includes(p.kind));
  const out: DraftLine[] = [];
  const titled = usable.map((p) => ({ p, t: p.title.split(/\s[|·–-]\s/)[0]!.replace(/\(@[^)]*\)/g, "").trim() })).filter((x) => x.t.length >= 3 && !BOILER.test(x.t));
  const head = titled.find((x) => x.p.kind === "website") ?? titled[0];
  if (head) out.push({ part: "headline", body: clip(head.t, 120), kind: head.p.kind, url: head.p.url });
  const bio = usable.filter((p) => p.description.length >= 20 && !BOILER.test(p.description)).sort((a, z) => z.description.length - a.description.length)[0];
  if (bio) out.push({ part: "bio", body: clip(bio.description, 400), kind: bio.kind, url: bio.url });
  return out;
}
