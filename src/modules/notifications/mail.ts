import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, quoteForMail } from "@/core/text";
import { barChart, mailButton, mailHeading, mailShell, statTiles, MAIL_QUIET } from "@/core/mail-html";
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
  const byCat = [...new Set(items.map((i) => i.category))].sort((a, b) => order(a) - order(b))
    .map((c) => ({ label: CATEGORY_LABEL[c as Category] ?? c, value: items.filter((i) => i.category === c).length }));
  const companies = new Set(items.map((i) => i.company).filter(Boolean)).size;
  const total = items.length + more;
  const html = mailShell({
    title: "What happened on Pantara", preheader: digestSubject(items, total),
    body: statTiles([{ value: String(total), label: total === 1 ? "Update" : "Updates", tone: "brand" }, { value: String(byCat.length), label: byCat.length === 1 ? "Category" : "Categories" }, ...(companies ? [{ value: String(companies), label: companies === 1 ? "Company" : "Companies" }] : [])])
      + (byCat.length > 1 ? barChart(more ? "In this mail, by category" : "Updates by category", byCat) : "")
      + [...groups].map(([head, rows]) => mailHeading(head) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px">${rows.map((i) =>
        `<tr><td style="padding:8px 0;border-top:1px solid #f1edf0;font:14px/1.45 Helvetica,Arial,sans-serif"><a href="${e(env().APP_URL + i.href)}" style="color:#1b1420;font-weight:600;text-decoration:none">${e(i.title)}</a>`
        + (i.body ? `<br><span style="color:#5c5265">${e(quoteForMail(i.body, 160))}</span>` : "") + (i.at ? `<br><span style="font-size:12px;color:${MAIL_QUIET}">${e(i.at)}</span>` : "") + `</td></tr>`).join("")}</table>`).join("")
      + (more ? `<p style="margin:0 0 14px;font:13px Helvetica,Arial,sans-serif;color:${MAIL_QUIET}">and ${more} more on your notifications page.</p>` : "")
      + mailButton("Open your notifications", `${env().APP_URL}/notifications`),
  });
  return {
    subject: digestSubject(items, total),
    text: `${text}${more ? `\n\nand ${more} more at ${env().APP_URL}/notifications` : ""}`,
    html,
  };
});
