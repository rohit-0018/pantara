// "Make it a project" (Checklist 31): one click creates the project with its plans, suggested budget pots, suggested switches and the
// business memory; nothing is posted or spent until the owner confirms. projects.fromPlan makes the project; the Studio's listener
// (studio/events) adds what the plan suggests, read from here. Pure.
import { fmt } from "@/core/money";
import { headline } from "@/core/text";
import { planMoney, type MoneyRow } from "./money";

import type { IdeaKind } from "@/modules/projects/switch-ideas";

export type SwitchIdea = { kind: IdeaKind; why: string };

type IdeaRow = MoneyRow & { seq: number; title: string; ai?: { kind?: string } | null };
const WEB = /\b(web ?site|online shop|web ?shop|landing page|booking site)\b/i;
const isSite = (r: IdeaRow) => r.ai?.kind === "website" || WEB.test(r.title) || WEB.test(r.workTitle ?? "");
/** A row about the site's words or pictures, not the site itself ("Menu and website wording"). */
const ABOUT_SITE = /\b(web ?site|online shop|web ?shop|landing page|booking site)\s+(wording|words|copy|content|text|photos?|images?|pictures?)\b/i;

/** The switches a plan suggests: a website in the plan suggests a weekly check of it and a Rule on that check; a business that sells, or
 *  one with a website, suggests the weekly AI answers. Each says why, naming the job it rests on. */
export function switchIdeas(rows: IdeaRow[], sells: boolean): SwitchIdea[] {
  const site = rows.find((r) => r.ai?.kind === "website") ?? rows.find((r) => isSite(r) && !ABOUT_SITE.test(`${r.title} ${r.workTitle ?? ""}`)) ?? rows.find(isSite); // the site itself, not a job about its words (QA 17 Dec)
  const out: SwitchIdea[] = [];
  if (site) {
    out.push({ kind: "site_watch", why: `The plan makes a website (job ${site.seq}, ${site.title}). Once it is live, a weekly check finds broken pages, slow loading and missing details before customers do.` });
    out.push({ kind: "site_rule", why: `With the weekly check on, a Rule tells you when it finds problems, or puts the fix on your to-do list.` });
  }
  if (site || sells) out.push({ kind: "ai_answers", why: "People ask AI assistants where to go. A weekly check shows whether they name this business, and how that changes." });
  return out;
}

/** The pot a plan suggests: the plan's money jobs with Pantara's fee, in its main currency, once for the whole plan; none when nothing is
 *  paid in money. Pantara holds no money in it: it is the most the plan spends. */
export function suggestedPot(rows: MoneyRow[], objective: string): { name: string; sizeMinor: bigint; currency: string; says: string } | null {
  const all = planMoney({ rows }).all.filter((c) => BigInt(c.pay) > 0n && c.currency !== "USDC").sort((a, b) => (BigInt(b.pay) > BigInt(a.pay) ? 1 : -1));
  const top = all[0];
  if (!top) return null;
  const name = headline(objective, 60).replace(/[.!?,;:\s]+$/, "") || "The plan";
  return { name, sizeMinor: BigInt(top.pay), currency: top.currency, says: `${fmt(BigInt(top.pay), top.currency)}: the plan's jobs with Pantara's fee, once.` };
}
