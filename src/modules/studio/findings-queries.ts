// What a project's findings and money checks are read from (findings.ts): its jobs with the money held for each, the business checks, the
// pieces that failed, brief changes waiting, and the latest finished check of its own site. Only a project this company runs is read; the
// Studio is an aggregator, so it composes the other modules' queries.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { businessChecksOf } from "@/modules/projects/checks-queries";
import { ventureBriefOf } from "@/modules/projects/venture-queries";
import { typicalPrices } from "@/modules/prices/queries";
import { scansOf } from "@/modules/seo/queries";
import { hostOf, sortFindings } from "@/modules/seo/report";
import { budgetOf } from "./board";
import type { planById } from "./queries";
import { findingsOf, moneyChecks, type FJob } from "./findings";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

export async function projectFindings(projectId: string, actor: Actor, o: { plans: Plan[]; /** jobs still to post, and those without a price, as Posting now counts them */ toPost: number; unpriced: number }, now = new Date()) {
  const companyId = actor.companyId;
  if (!companyId) return null;
  const p = await db().selectFrom("projects").select(["id", "code", "reference_links"]).where("id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst();
  if (!p) return null;
  const planIds = o.plans.map((x) => x.id);
  const [rows, works, checks, venture, scans, typical] = await Promise.all([
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id").leftJoin("companies as h", "h.id", "j.holder_company_id")
      .leftJoin("holds as ho", (q) => q.onRef("ho.job_id", "=", "j.id").on("ho.payer_company_id", "=", companyId).on("ho.state", "in", ["pending", "held", "frozen"]))
      .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.deadline", "j.field_id", "f.name as field_name", "f.hue_solid", "f.hue_deep", "j.holder_company_id", "h.name as holder_name", "ho.state as hold_state", "ho.amount as hold_amount", "ho.currency as hold_currency"])
      .where("pj.project_id", "=", p.id).where("j.company_id", "=", companyId).orderBy("pj.position").execute(),
    // the newest try of each piece: one that failed and was made again since is no finding
    planIds.length ? db().selectFrom("studio_ai_works").select(["id", "title", "state"]).distinctOn(["plan_id", "seq"]).where("company_id", "=", companyId).where("plan_id", "in", planIds).orderBy("plan_id").orderBy("seq").orderBy("created_at", "desc").execute() : [],
    businessChecksOf(p.id, actor), ventureBriefOf(p.id, actor), scansOf(companyId), typicalPrices(),
  ]);
  const jobs: FJob[] = rows.map((j) => ({ id: j.id, code: j.code, title: j.title, state: j.state, link: "", step: 0, price: BigInt(j.price), currency: j.currency, deadline: j.deadline, fieldId: j.field_id, fieldName: j.field_name, solid: j.hue_solid, deep: j.hue_deep,
    holderId: j.holder_company_id, holderName: j.holder_name, hold: j.hold_state && j.hold_amount !== null && j.hold_currency ? { state: j.hold_state, minor: BigInt(j.hold_amount), currency: j.hold_currency } : null }));
  const money = moneyChecks({ code: p.code, jobs, budgets: o.plans.map((x) => budgetOf(x) ?? null), unpriced: o.unpriced, toPost: o.toPost, typicalOf: (f, c) => typical.get(`${f}:${c}`) });
  // the project's own site: its first reference link, as the page's scan button reads it
  const site = (Array.isArray(p.reference_links) ? p.reference_links : []).find((l): l is string => typeof l === "string" && /^https?:\/\//i.test(l));
  const scan = site ? scans.find((s) => s.findings && hostOf(s.site) === hostOf(site)) : undefined;
  return { money, all: findingsOf({ code: p.code, now, money, jobs, failed: works.filter((w) => w.state === "failed"), proposals: venture?.proposals.length ?? 0, checks: checks ?? [],
    scan: scan ? { site: site!, host: hostOf(site), failing: sortFindings(scan.findings!.findings).fix.map((f) => f.says) } : null }) };
}
