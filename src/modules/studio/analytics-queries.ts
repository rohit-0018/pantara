// Business Analytics' reads (Kirill, 2026-11-22). Only a project the viewer's company runs is read: its jobs through the projects module
// (each step's own visibility applied there), its plans as the Studio's board draws them, typical prices, and who has delivered in its
// fields through the directory's redacted query. The Studio is an aggregator, so it composes them; another company's project reads as none.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { planFor } from "@/core/plans";
import { isHouse } from "@/core/plan-shape";
import { projectView, projectBoard } from "@/modules/projects/project-queries";
import { typicalPrices } from "@/modules/prices/queries";
import { suppliersInField } from "@/modules/directory/queries";
import { projectPlanIds } from "@/modules/agent/queries";
import { boardFor } from "@/modules/agent/cards";
import { planById } from "./queries";
import { spendByField, timelineOf, priceVsTypical, splitOf, workIn, raiseOf, fieldsToCover, unpricedOf, LEGAL_FIELDS, CAPITAL_FIELD, type AJob, type ABrick } from "./analytics";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** companies named per field; at this many the card says "24+" */
export const WHO_MAX = 24;

/** The page's frame: whether the company is on House (Insights and analytics are House's, 2026-11-07) and the projects it runs, for the
 *  picker and the switcher, each with its chain of steps as the projects list draws it. */
export async function analyticsHome(actor: Actor) {
  if (!actor.companyId) return { house: false, projects: [] };
  const [plan, board] = await Promise.all([planFor(db(), actor.companyId), projectBoard(actor.companyId, actor)]);
  return {
    house: isHouse(plan.code),
    projects: board.yours.map((b) => ({ id: b.id, code: b.code, title: b.title, hue: b.hue, total: b.total, done: b.done, blocked: b.blocked, links: b.segments.map((s) => s.link), cost: Object.entries(b.cost).map(([currency, minor]) => ({ currency, minor })) , plan: b.plan ? { toPost: b.plan.toPost, yoursDone: b.plan.yoursDone, yours: b.plan.yours, capital: b.plan.capital, ai: b.plan.ai, planned: Object.entries(b.plan.planned).map(([currency, minor]) => ({ currency, minor: BigInt(minor) })) } : null})),
  };
}
export type AnalyticsPick = Awaited<ReturnType<typeof analyticsHome>>["projects"][number];

/** Everything the analytics cards draw for one project, or null when the id is not a project this company runs. */
export async function projectAnalytics(projectId: string, actor: Actor, now = new Date()) {
  if (!actor.companyId || !(UUID.test(projectId) || /^P-[A-Z0-9]{3,16}$/i.test(projectId))) return null;
  // by its id or its code, as Insights takes it (design/38 #24)
  const own = await db().selectFrom("projects").select("code").where(UUID.test(projectId) ? "id" : "code", "=", UUID.test(projectId) ? projectId : projectId.toUpperCase()).where("company_id", "=", actor.companyId).executeTakeFirst();
  const p = own ? await projectView(own.code, actor) : null;
  if (!p?.isOwner) return null;
  const companyId = actor.companyId;
  const jobs: AJob[] = p.jobs.map((j) => ({ id: j.id, code: j.code, title: j.title, state: j.state, link: j.link, step: j.step, price: j.price, currency: j.currency, deadline: j.deadline, fieldId: j.field_id, fieldName: j.field_name, solid: j.hue_solid, deep: j.hue_deep }));

  const plans = (await Promise.all((await projectPlanIds(p.id, actor)).map((id) => planById(id, companyId, actor)))).filter((x): x is NonNullable<typeof x> => !!x);
  const boards = await Promise.all(plans.map((x) => boardFor(x)));
  const posted = boards.flatMap((b) => b.bricks.map((x) => x.postedJobId).filter((x): x is string => !!x));
  const states = new Map(posted.length ? (await db().selectFrom("jobs").select(["id", "state"]).where("id", "in", posted).where("company_id", "=", companyId).execute()).map((j) => [j.id, j.state]) : []);
  const bricks: ABrick[] = boards.flatMap((b, i) => {
    const inHouse = new Set(plans[i]!.rows.filter((r) => r.couldDoItself).map((r) => r.seq));
    return b.bricks.map((x) => ({ planId: x.planId, seq: x.seq, title: x.title, fieldId: x.fieldId, fieldName: x.fieldName, solid: x.hue.solid, deep: x.hue.deep, price: x.price, currency: x.currency,
      postedJobId: x.postedJobId, jobState: x.postedJobId ? states.get(x.postedJobId) ?? null : null, byAi: x.ai?.by === "ai", inHouse: inHouse.has(x.seq),
      capital: x.capital ? { locked: x.capital.locked, why: x.capital.why } : null, raise: x.raise ?? null }));
  });
  const split = splitOf(bricks);

  const typical = await typicalPrices();
  const cover = fieldsToCover(jobs, split);
  const who = await Promise.all(cover.map(async (f) => ({ ...f, companies: (await suppliersInField(f.fieldId, { exclude: companyId, limit: WHO_MAX }, actor)).map((c) => ({ name: c.name, handle: c.handle, n: c.n })) })));
  // legal work whoever makes it: terms and a privacy policy Pantara AI drafts are legal work too (design/38 #13)
  const legal = workIn(jobs, [...split.legal, ...split.ai.filter((b) => LEGAL_FIELDS.has(b.fieldId))], LEGAL_FIELDS);
  const capital = workIn(jobs, split.capital, new Set([CAPITAL_FIELD]));
  return {
    project: { id: p.id, code: p.code, title: p.title, state: p.state },
    jobs, figures: p.figures, unseen: p.unseen,
    spend: spendByField(jobs), timeline: timelineOf(jobs, now),
    price: priceVsTypical(jobs, (f, c) => typical.get(`${f}:${c}`)), unpriced: unpricedOf(split),
    plans: plans.map((x) => ({ id: x.id, objective: x.objective, state: x.state })), split, who,
    legal, capital: { ...capital, raise: raiseOf(capital.bricks), locked: split.capital.find((b) => b.capital?.locked)?.capital?.why ?? null },
  };
}
export type ProjectAnalytics = NonNullable<Awaited<ReturnType<typeof projectAnalytics>>>;
