// AI answers (/seo/ai, GEO spec 2026-09-17, first slice): what AI engines say when asked what the company's customers ask.
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { premiumOf } from "@/modules/premium/queries";
import { aiSetupOf, aiRunOf, trendFor, experimentsOf, runDiff } from "@/modules/seo/ai-queries";
import { trendOf } from "@/modules/seo/ai-trends";
import { AiSetup, AiRuns, AiRun, BrandProjects, Trend, Experiments, SinceLast } from "@/modules/seo/ui/AiAnswers";
import { PageTabs } from "@/ui/PageTabs";
import { ButtonLink } from "@/ui/prim";
import { SetUp } from "@/ui/UpLink";
import { analyticsHome } from "@/modules/studio/analytics-queries";
import { ForProject } from "@/modules/seo/ui/ForProject";
import { FirstParty } from "@/modules/seo/ui/FirstParty";
import { firstPartyShown, firstPartyLinkOf, firstPartyChoices, googleFirstPartyOf, referralFirstPartyOf } from "@/modules/seo/first-party-queries";
import { googleDataPort } from "@/core/ports/google-data";

export const metadata = { title: "AI answers" };

export default async function AiAnswersPage({ searchParams }: { searchParams: Promise<{ run?: string; p?: string; cohort?: string; project?: string; tab?: string; google?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/ai");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { run, p, cohort, project, tab, google: googleWord } = await searchParams;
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
  const points = trendOf(trend, same);
  // GEO spec §26: the company's own Search Console and GA4, a tab of its own; hidden until "first_party" is on, unless connected before
  const first = await firstPartyShown(actor.companyId);
  const link = first ? await firstPartyLinkOf(actor.companyId) : null;
  // Google is asked for the site and property lists only when that tab is the one opened, so the Report tab never waits on Google
  const [choices, google, referral] = first ? await Promise.all([
    link?.state === "live" && tab === "first-party" ? firstPartyChoices(actor.companyId) : null,
    link ? googleFirstPartyOf(actor.companyId) : null, link ? referralFirstPartyOf(actor.companyId) : null,
  ]) : [null, null, null];
  const tabs = [{ id: "report", label: "Report", count: s.runs.length }, { id: "setup", label: "Setup", count: s.prompts.length },
    ...(first ? [{ id: "first-party", label: "First-party" }] : [])];
  const newRun = `/seo/ai?${s.project ? `p=${s.project.id}&` : ""}tab=setup`;
  const report = v ? (
    <AiRun v={{ ...v, handle: actor.companyHandle }}
      runs={<AiRuns runs={s.runs} at={v.run.id} newHref={newRun} />}
      since={diff ? <SinceLast d={diff} /> : null}
      trend={s.project && points.length > 1 ? <Trend points={points} projectId={s.project.id} cohort={same} latestCohort={trend.at(-1)?.cohort ?? null} /> : null}
      experiments={experiments.length ? <Experiments list={experiments} /> : null} />
  ) : (
    <div className="arrive rounded-[18px] bg-surface px-5 py-4 flex items-center justify-between gap-3 flex-wrap shadow-[inset_0_0_0_1px_var(--color-line)]">
      <span className="text-[14px] font-semibold text-ink-2">No run yet</span>
      <ButtonLink href={newRun} tone="line" size="sm">Set up a run</ButtonLink>
    </div>
  );
  return (
    // 2026-12-08 (the owner: "full restyle"): the name and the brands, then two tabs, the report and its setup, as Money's overview reads
    <div className="grid gap-6 pt-2 min-w-0">
      <SetUp label="Business analytics" href={pick ? `/seo?project=${pick.id}` : "/seo"} />
      {pick && <ForProject p={pick} />}
      {project && !pick && <p role="status" className="text-[13px] text-ink-2">That project is not one of yours to read.</p>}{/* as /seo says it (QA 2026-12-14 #60) */}
      <header className="arrive flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">AI answers</h1>
        {s.projects.length > 0 && <BrandProjects projects={s.projects} at={s.project?.id ?? null} gate={gate} />}
      </header>
      <div className="arrive min-w-0" style={{ "--delay": "40ms" } as React.CSSProperties}>
        <PageTabs label="AI answers" tabs={tabs} initial={v ? "report" : "setup"} panels={{
          report,
          setup: <AiSetup facts={s.project?.facts ?? null} projectId={s.project?.id ?? null} brands={s.brands} prompts={s.prompts} surfaces={s.surfaces} each={s.each} suggest={s.suggest} weekly={s.weekly} gate={gate} included={!!me.plan.features.seo_scan} planName={me.plan.name} />,
          ...(first ? { "first-party": <FirstParty link={link} choices={choices} google={google} referral={referral} gate={gate} word={googleWord} canConnect={!!googleDataPort()} /> } : {}),
        }} />
      </div>
    </div>
  );
}
