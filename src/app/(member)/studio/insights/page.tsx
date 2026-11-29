// Insights (Kirill, call 2026-11-26: "Please build the Insights page for a project... We only have the business analytics page at the
// moment"): one project read from stored work, as sections that open and close. Like Business Analytics it needs a project (the company's
// projects to pick from without one, or with one it does not run) and it is House's (Insights are House's, client call 2026-11-07); without
// House it says what it reads, with no figure. The data is the backend's own: the interest in the project's jobs, and per Studio plan of
// the project the readings and the board's insights. A static segment, so it wins over /studio/[id].
import { aiGlance } from "@/modules/seo/ai-queries";
import { AiGlance } from "@/modules/seo/ui/AiGlance";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { analyticsHome } from "@/modules/studio/analytics-queries";
import { planById } from "@/modules/studio/queries";
import { boardExtras, readingsFor } from "@/modules/studio/insights";
import { projectInsightsOf } from "@/modules/projects/workspace-queries";
import { projectPlanIds } from "@/modules/agent/queries";
import { insightSections, INSIGHT_TITLES, type PlanReading } from "@/modules/studio/ui/insights/shape";
import { InsightsView, InsightsLocked } from "@/modules/studio/ui/insights/InsightsView";
import { PickHead, ProjectHead } from "@/modules/studio/ui/analytics/Head";
import { Picker } from "@/modules/studio/ui/analytics/Picker";
import { S } from "@/modules/studio/ui/analytics/format";

export const metadata = { title: "Insights" };

export default async function Insights({ searchParams }: { searchParams: Promise<{ project?: string | string[] }> }) {
  const sp = await searchParams;
  const project = typeof sp.project === "string" ? sp.project.slice(0, 64) : undefined;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(`/studio/insights${project ? `?project=${project}` : ""}`)}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Insights" />;
  const companyId = actor.companyId;
  const home = await analyticsHome(actor);
  if (!home.house) return <div className="grid gap-8 pt-2"><PickHead place="insights" line="Your projects, read from stored work." /><InsightsLocked titles={INSIGHT_TITLES} /></div>;
  // only a project this company runs is read: the projects list is the company's own (analyticsHome), so another company's id is not in it
  const pick = project ? home.projects.find((p) => p.id === project || p.code === project) : undefined; // its code works too, as every other link uses it
  if (!pick) return <div className="grid gap-8 pt-2"><PickHead place="insights" line={home.projects.length ? "Pick a project to read." : "It reads one project at a time."} /><Picker projects={home.projects} missing={!!project} base="/studio/insights" what="Insights" /></div>;
  const ids = await projectPlanIds(pick.id, actor);
  const [interest, read] = await Promise.all([
    projectInsightsOf(pick.id),
    Promise.all(ids.map(async (id): Promise<PlanReading | null> => {
      const plan = await planById(id, companyId, actor);
      if (!plan) return null;
      const [extras, readings] = await Promise.all([boardExtras(plan), readingsFor(id, plan)]); // the plan read above, not again (design/38 #20)
      return { planId: id, readings, insights: extras.insights ?? [] };
    })),
  ]);
  const plans = read.filter((x): x is PlanReading => !!x);
  const facts = [S(interest.posted, "job") + " posted", plans.length ? (plans.length === 1 ? "Plan linked" : `${plans.length} plans linked`) : "No plan yet"];
  return (
    <div className="grid gap-8 pt-2">
      <ProjectHead place="insights" p={{ id: pick.id, code: pick.code, title: pick.title }} facts={facts} hue={pick.hue} projects={home.projects} />
      <InsightsView sections={insightSections({ code: pick.code, interest, plans })} />
      {/* the company's AI answers beside the project's figures (GEO G5: "all logical ecosystem integrations … with insights") */}
      <AiGlance title="Your company in AI answers" rows={await aiGlance(companyId)} />
    </div>
  );
}
