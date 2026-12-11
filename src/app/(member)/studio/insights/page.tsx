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
import { projectFindings } from "@/modules/studio/findings-queries";
import { insightSections, headlines, INSIGHT_TITLES, type PlanReading } from "@/modules/studio/ui/insights/shape";
import { pickFigures } from "@/modules/studio/ui/analytics/figures";
import { short } from "@/modules/studio/ui/analytics/format";
import { ventureBriefOf } from "@/modules/projects/venture-queries";
import Link from "next/link";
import { InsightsView, InsightsLocked, InsightsTop } from "@/modules/studio/ui/insights/InsightsView";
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
    Promise.all(ids.map(async (id) => {
      const plan = await planById(id, companyId, actor);
      if (!plan) return null;
      const [extras, readings] = await Promise.all([boardExtras(plan), readingsFor(id, plan)]); // the plan read above, not again (design/38 #20)
      return { plan, planId: id, readings, insights: extras.insights ?? [] };
    })),
  ]);
  const own = read.filter((x) => !!x);
  const plans: PlanReading[] = own;
  const found = await projectFindings(pick.id, actor, { plans: own.map((x) => x.plan), unpriced: own.reduce((t, x) => t + (x.readings?.unpriced ?? 0), 0), toPost: own.reduce((t, x) => t + (x.readings?.cost ?? []).reduce((a, c) => a + c.n, 0), 0) });
  // the card's own figures first, so the page opens on what the card said (user 2026-11-29)
  const f = pickFigures(pick);
  const money = f.worth.map((c) => short(BigInt(c.minor), c.currency)).join(" + ");
  const top = [
    { label: "Jobs", value: String(f.all), sub: f.notPosted ? `${f.notPosted} not posted yet` : undefined },
    { label: "Done", value: String(f.closed), sub: f.all ? `of ${f.all}` : undefined },
    { label: "Held up", value: String(f.blocked), sub: f.blocked ? "waiting on another job" : undefined },
    { label: f.planned ? "Planned" : "Cost", value: money || "Not priced", sub: f.planned ? "for the work, before the fee" : undefined },
  ];
  const facts = [S(interest.posted, "job") + " posted"]; // one figure under the name (the user, 2026-12-03: "too much text")
  // the company's AI answers only where they are this project's brand: its venture brief's brand name or its title (user 2026-11-29: a coffee
  // brand's answers showed under a crypto project)
  const [brief, glance] = await Promise.all([ventureBriefOf(pick.id, actor), aiGlance(companyId)]);
  const names = [brief?.brief.brandName, pick.title].filter((x): x is string => !!x).map((x) => x.toLowerCase());
  const ours = glance.filter((g) => names.some((n) => n.includes(g.name.toLowerCase())));
  return (
    <div className="grid gap-8 pt-2">
      <ProjectHead place="insights" p={{ id: pick.id, code: pick.code, title: pick.title }} facts={facts} hue={pick.hue} projects={home.projects} />
      <InsightsTop figures={top} headlines={headlines({ code: pick.code, interest, plans })} />
      <InsightsView sections={insightSections({ code: pick.code, interest, plans, ...(found && { found }) })} />
      {/* AI answers for this project's own brand (GEO G5: "all logical ecosystem integrations … with insights"); the company's others are one link away */}
      {ours.length > 0 ? <AiGlance title={`${ours.length === 1 ? ours[0]!.name : "This project"} in AI answers`} rows={ours} />
        : glance.length > 0 && <Link href="/seo/ai" className="justify-self-start text-[13px] font-semibold text-ink-2 hover:text-ink underline-offset-2 hover:underline">Your company in AI answers →</Link>}
    </div>
  );
}
