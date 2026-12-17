// What is checked every week for one project (client call 2026-12-07, always-on monitoring): the website its brief names, and the brand
// whose own website that is. Both are the company's own schedules (seo.watchSite, seo.setWeekly); a project only shows the ones that fit it.
import { db } from "@/core/db/client";
import { planFor } from "@/core/plans";
import { hostOf } from "./report";
import { aiSetupOf } from "./ai-queries";
import { creditsLineOf, type CreditsLineData } from "@/core/switch-credits";

export type ProjectWatch = {
  /** scans and answers are the plan's (House) */ included: boolean;
  site: { /** the address the company checked, as the act takes it; the brief's own until then */ url: string; host: string; /** checked once, so it can be switched on */ checked: boolean; next: Date | null } | null;
  brand: { id: string; name: string; /** questions to ask; with none there is nothing to run */ prompts: number; next: Date | null; repeats: number; /** at most, each week */ credits: number } | null;
  /** each switch's credits line (Checklist 43.1): its rough monthly credits before it was ever on, or the pause */
  lines?: { site: CreditsLineData | null; ai: CreditsLineData | null };
};

const bare = (v: string) => v.toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[/?#:]/)[0]!;

export async function projectWatchOf(companyId: string, link: string | null): Promise<ProjectWatch> {
  const included = !!(await planFor(db(), companyId)).features.seo_scan;
  if (!link) return { included, site: null, brand: null };
  const host = hostOf(link);
  const [on, scans, brands] = await Promise.all([
    db().selectFrom("site_watches").select(["site", "next_at"]).where("company_id", "=", companyId).orderBy("created_at").execute(),
    db().selectFrom("visibility_scans").select("site").where("company_id", "=", companyId).where("state", "=", "done").where("site", "is not", null).orderBy("created_at", "desc").limit(200).execute(),
    db().selectFrom("ai_vis_brands as b").innerJoin("ai_vis_projects as p", "p.id", "b.project_id").select(["p.id", "b.domains"]).where("p.company_id", "=", companyId).where("p.active", "=", true).where("b.active", "=", true).where("b.is_target", "=", true).orderBy("p.created_at").execute(),
  ]);
  const watched = on.find((w) => hostOf(w.site) === host), seen = scans.find((s) => hostOf(s.site) === host);
  const fit = brands.find((b) => (Array.isArray(b.domains) ? (b.domains as string[]) : []).some((d) => bare(d) === host.toLowerCase()));
  const set = fit ? await aiSetupOf(companyId, fit.id) : null;
  const [siteLine, aiLine] = included ? await Promise.all([
    creditsLineOf(companyId, "site_watch"),
    set?.project ? creditsLineOf(companyId, "ai_answers", { prompts: set.prompts.length, surfaces: set.surfaces.length, repeats: set.weekly?.repeats ?? 1, assess: true }) : null,
  ]) : [null, null];
  return {
    lines: { site: siteLine, ai: aiLine },
    included,
    site: { url: watched?.site ?? seen?.site ?? link, host, checked: !!(watched ?? seen), next: watched?.next_at ?? null },
    brand: set?.project ? { id: set.project.id, name: set.project.name, prompts: set.prompts.length, next: set.weekly?.next ?? null, repeats: set.weekly?.repeats ?? 1, credits: set.prompts.length * set.surfaces.length * (set.weekly?.repeats ?? 1) * set.each } : null,
  };
}

/** The fold's one line: what is on now. */
export function watchLine(w: ProjectWatch, when: { site: string | null; brand: string | null }): string {
  const on = [when.site && `${w.site!.host} next ${when.site}`, when.brand && `AI answers next ${when.brand}`].filter(Boolean);
  return on.join(" · ") || (w.included ? "Off" : "Part of House");
}
