// Business Analytics (Kirill, 2026-11-22): one project read as square cards, from the Studio's sidebar and the project's page. It needs
// a project: without one, or with one this company does not run, the company's projects to pick from. House only, as Insights are.
// A static segment, so it wins over /studio/[id].
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { analyticsHome, projectAnalytics } from "@/modules/studio/analytics-queries";
import { analyticsCards, asPreview, headOf, SOON } from "@/modules/studio/ui/analytics/specs";
import { sampleAnalytics, SAMPLE_PROJECT } from "@/modules/studio/analytics-sample";
import { PickHead, ProjectHead } from "@/modules/studio/ui/analytics/Head";
import { Picker } from "@/modules/studio/ui/analytics/Picker";
import { Locked } from "@/modules/studio/ui/analytics/Locked";
import { AnalyticsGrid } from "@/modules/studio/ui/analytics/AnalyticsGrid";

export const metadata = { title: "Business Analytics" };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ project?: string | string[] }> }) {
  const sp = await searchParams;
  const project = typeof sp.project === "string" ? sp.project.slice(0, 64) : undefined;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(`/studio/analytics${project ? `?project=${project}` : ""}`)}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business Analytics" />;
  const home = await analyticsHome(actor);
  // without House, the same screen drawn from a sample project, every card saying so and none of it leading anywhere (2026-11-23)
  if (!home.house) return (
    <div className="grid gap-8 pt-2">
      <PickHead line="Your projects read as figures. Part of House." />
      <Locked sample={SAMPLE_PROJECT.title} />
      <AnalyticsGrid cards={asPreview(analyticsCards(sampleAnalytics(), actor.settings))} soon={SOON} projectId={SAMPLE_PROJECT.id} />
    </div>
  );
  const a = project ? await projectAnalytics(project, actor) : null;
  if (!a) return <div className="grid gap-8 pt-2"><PickHead line={home.projects.length ? "Pick a project to read." : "It reads one project at a time."} /><Picker projects={home.projects} missing={!!project} /></div>;
  const head = headOf(a);
  return (
    <div className="grid gap-8 pt-2">
      <ProjectHead p={a.project} facts={head.facts} hue={head.hue} projects={home.projects} />
      <AnalyticsGrid cards={analyticsCards(a, actor.settings)} soon={SOON} projectId={a.project.id} />
    </div>
  );
}
