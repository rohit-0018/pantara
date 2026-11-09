// Insights from stored rows only; Premium means a paid plan, as no plan carries an Insights flag (client call 2026-11-07).
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import { planFor } from "@/core/plans";
import { isHouse } from "@/core/plan-shape";
import { market, FEW, type Viewer } from "@/modules/jobs/queries";
import type { BoardData } from "@/core/agent/turns";
import { capitalLock } from "./acts/plan";
import { rowMarks, type BoardExtras } from "./board";
import { aiWorksOf, aiWorkPrice } from "./ai-queries";
import type { planById } from "./queries";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;
type Insight = NonNullable<BoardData["insights"]>[number];
export type MarketSeen = { code: string; title: string; field_id: string; price: bigint; currency: string };
export type WireSeen = { id: string; body: string; field_id: string | null; company_name: string };

/** Pure: the insights from the plan and what was read beside it, at most a few of each kind, in the order a reader wants them. */
export function insightsOf(p: Plan, fieldName: Record<string, string>, jobs: MarketSeen[], posts: WireSeen[]): Insight[] {
  const out: Insight[] = [];
  for (const r of p.rows) {
    const s = rowMarks(p, r).suggested;
    if (s && s.n >= FEW) out.push({ kind: "price", label: `${r.title}: typically ${fmt(s.price, s.currency)}`, detail: `The middle price of ${s.n} settled jobs ${p.estimate.priced?.[r.seq]?.basis === "field" ? `in ${fieldName[r.fieldId] ?? r.fieldId}` : "of this kind"}.`, href: `/prices?field=${r.fieldId}` });
  }
  for (const j of jobs.slice(0, 3)) out.push({ kind: "market", label: j.title, detail: `Open on the Market in ${fieldName[j.field_id] ?? j.field_id}, ${fmt(j.price, j.currency)}.`, href: `/jobs/${j.code}` });
  for (const w of posts.slice(0, 3)) out.push({ kind: "wire", label: w.body.replace(/\s+/g, " ").slice(0, 90), detail: `${w.company_name} on the Wire${w.field_id ? `, in ${fieldName[w.field_id] ?? w.field_id}` : ""}.`, href: `/wire/${w.id}` });
  for (const r of p.rows) {
    const ai = rowMarks(p, r).ai;
    if (ai?.aiHours && ai.marketWeeks) out.push({ kind: "time", label: `${r.title}: about ${ai.aiHours} hour${ai.aiHours === 1 ? "" : "s"} with Pantara AI`, detail: `Against about ${ai.marketWeeks} week${ai.marketWeeks === 1 ? "" : "s"} on the Market (estimate).`, href: null });
  }
  if (p.why) out.push({ kind: "order", label: "Why these jobs", detail: p.why, href: null });
  const title = new Map(p.rows.map((r) => [r.seq, r.title]));
  for (const r of p.rows.filter((x) => x.dependsOn.length).slice(0, 3)) out.push({ kind: "order", label: `${r.title} comes after ${r.dependsOn.map((d) => title.get(d) ?? `#${d}`).join(" and ")}`, detail: `It cannot start before ${r.dependsOn.length === 1 ? "that is" : "those are"} handed over.`, href: null });
  return out;
}

/** What the board reads beside a plan: raiser, premium, and (for Premium) the insights, with visibility applied in SQL. */
export async function boardExtras(p: Plan): Promise<BoardExtras> {
  const viewer: Viewer = { personId: p.person_id, companyId: p.company_id, operator: false };
  const fieldIds = [...new Set(p.rows.map((r) => r.fieldId))];
  const [plan, lock, made, aiCredits] = await Promise.all([planFor(db(), p.company_id), capitalLock(db(), p.company_id), aiWorksOf(p.id, p.company_id), aiWorkPrice()]);
  const premium = isHouse(plan.code); const works = Object.fromEntries(made);
  if (!premium || !fieldIds.length) return { raiser: !lock, premium, works, aiCredits };
  const [names, jobs, posts] = await Promise.all([
    db().selectFrom("fields").select(["id", "name"]).where("id", "in", fieldIds).execute(),
    market({ fields: fieldIds, limit: 8 }, viewer),
    // a Wire post is read by anyone while its company is active (feed/queries readable); demonstration rows are left out
    db().selectFrom("posts as p").innerJoin("companies as c", "c.id", "p.company_id").select(["p.id", "p.body", "p.field_id", "c.name as company_name"])
      .where("p.field_id", "in", fieldIds).where("p.parent_id", "is", null).where("p.deleted_at", "is", null).where("p.demo", "=", false).where("c.demo", "=", false)
      .where("c.state", "=", "active").where("p.company_id", "<>", p.company_id).orderBy("p.created_at", "desc").limit(3).execute(),
  ]);
  const seen = jobs.rows.filter((j) => !j.demo && j.company_id !== p.company_id);
  return { raiser: !lock, premium, works, aiCredits, insights: insightsOf(p, Object.fromEntries(names.map((f) => [f.id, f.name])), seen, posts) };
}
