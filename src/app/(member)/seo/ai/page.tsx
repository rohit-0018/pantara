// AI answers (/seo/ai, GEO spec 2026-09-17, first slice): what AI engines say when asked what the company's customers ask.
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { premiumOf } from "@/modules/premium/queries";
import { aiSetupOf, aiRunOf, trendFor, experimentsOf, runDiff } from "@/modules/seo/ai-queries";
import { trendOf } from "@/modules/seo/ai-trends";
import { AiSetup, AiRuns, AiRun, BrandProjects, Trend, Experiments, SinceLast } from "@/modules/seo/ui/AiAnswers";
import { SetUp } from "@/ui/UpLink";
import { analyticsHome } from "@/modules/studio/analytics-queries";
import { ForProject } from "@/modules/seo/ui/ForProject";

export const metadata = { title: "AI answers" };

export default async function AiAnswersPage({ searchParams }: { searchParams: Promise<{ run?: string; p?: string; cohort?: string; project?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/ai");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { run, p, cohort, project } = await searchParams;
  // opened for a project from Business analytics (?project=; p is a brand project here): that project, named above the page
  const pick = project ? (await analyticsHome(actor)).projects.find((x) => x.id === project || x.code === project) : undefined;
  // a run named in the address opens in its own brand project; else the project named, else the first (owner 2026-11-28: several brands)
  const asked = run && /^[0-9a-f-]{36}$/i.test(run) ? await aiRunOf(run, actor.companyId) : null;
  const want = asked?.run.project_id ?? (p && /^[0-9a-f-]{36}$/i.test(p) ? p : null);
  const [s, me] = await Promise.all([aiSetupOf(actor.companyId, want), premiumOf(actor.companyId)]);
  const v = asked ?? (s.runs[0] ? await aiRunOf(s.runs[0].id, actor.companyId) : null);
  const [trend, experiments] = s.project ? await Promise.all([trendFor(s.project.id, actor.companyId), experimentsOf(s.project.id, actor.companyId)]) : [[], []];
  const diff = v ? await runDiff(v.run.id, actor.companyId).catch(() => null) : null;
  const same = cohort && /^[0-9a-f]{16}$/.test(cohort) ? cohort : null;
  const gate = allowed(actor, "company.edit", null); // a plain value: a function cannot cross to the client form
  return (
    <div className="grid gap-6 pt-2">
      <SetUp label="Business analytics" href={pick ? `/seo?project=${pick.id}` : "/seo"} />
      {pick && <ForProject p={pick} />}
      <header className="grid gap-2 pb-4 border-b border-line">
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">AI answers</h1>
        <p className="text-[15px] text-ink-2 max-w-[60ch]">Ask AI engines what your customers ask, and see where your business is named and which sites they cite.</p>
      </header>
      {s.projects.length > 0 && <BrandProjects projects={s.projects} at={s.project?.id ?? null} gate={gate} />}
      <AiSetup facts={s.project?.facts ?? null} projectId={s.project?.id ?? null} brands={s.brands} prompts={s.prompts} surfaces={s.surfaces} each={s.each} suggest={s.suggest} weekly={s.weekly} gate={gate} included={!!me.plan.features.seo_scan} planName={me.plan.name} />
      {s.project && <Trend points={trendOf(trend, same)} projectId={s.project.id} cohort={same} latestCohort={trend.at(-1)?.cohort ?? null} />}
      <AiRuns runs={s.runs} at={v?.run.id ?? null} />
      <Experiments list={experiments} />
      {diff && <SinceLast d={diff} />}
      {v ? <AiRun v={{ ...v, handle: actor.companyHandle }} /> : <p className="text-[14px] text-ink-2">No run yet. Name your business, add a few prompts, then ask the engines.</p>}
    </div>
  );
}
