import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { quoteForMail } from "@/core/text";
import { CATEGORIES, CATEGORY_LABEL, type Category } from "@/core/notify";

export type DigestItem = { title: string; body: string; href: string; category: string; company?: string | null; at?: string };
/** At most this many lines in one digest; the rest are counted and left on the notifications page (26 N-16). */
export const DIGEST_MAX = 50;

const NOUN: Record<string, [string, string]> = {
  jobs: ["job update", "job updates"], messages: ["message", "messages"], vouches: ["vouch", "vouches"], societies: ["society update", "society updates"],
  projects: ["project update", "project updates"], money: ["money update", "money updates"], prices: ["price alert", "price alerts"], records: ["record update", "record updates"],
  security: ["security notice", "security notices"], system: ["platform notice", "platform notices"], ops: ["operator alert", "operator alerts"],
};
const order = (c: string) => { const i = (CATEGORIES as readonly string[]).indexOf(c); return i < 0 ? 99 : i; };

/** "Pantara: 3 job updates, 2 messages" — what is in it, not "5 things" (26 N-16). */
export function digestSubject(items: DigestItem[], total = items.length): string {
  const by = new Map<string, number>();
  for (const i of items) by.set(i.category, (by.get(i.category) ?? 0) + 1);
  const parts = [...by].sort((a, b) => order(a[0]) - order(b[0])).map(([c, n]) => `${n} ${(NOUN[c] ?? ["update", "updates"])[n === 1 ? 0 : 1]}`);
  const more = total - items.length;
  return `Pantara: ${parts.slice(0, 3).join(", ")}${parts.length > 3 || more > 0 ? " and more" : ""}`;
}

// grouped under category headings, then company; each line with its time in the person's zone; capped at DIGEST_MAX (26 N-16)
registerTemplate("digest", (d) => {
  const all = (d.items as DigestItem[]) ?? [];
  const items = all.slice(0, DIGEST_MAX);
  const more = Math.max(0, Number(d.total ?? all.length) - items.length);
  const groups = new Map<string, DigestItem[]>();
  for (const i of [...items].sort((a, b) => order(a.category) - order(b.category))) {
    const key = `${CATEGORY_LABEL[i.category as Category] ?? i.category}${i.company ? ` · for ${quoteForMail(i.company, 50)}` : ""}`;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  const text = [...groups].map(([head, rows]) => `${head}\n${rows.map((i) => `• ${i.at ? `${i.at} · ` : ""}${i.title}${i.body ? ` — ${quoteForMail(i.body, 160)}` : ""}\n  ${env().APP_URL}${i.href}`).join("\n")}`).join("\n\n");
  return {
    subject: digestSubject(items, items.length + more),
    text: `${text}${more ? `\n\nand ${more} more at ${env().APP_URL}/notifications` : ""}`,
  };
});
