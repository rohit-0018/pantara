import { boardOf } from "@/modules/studio/board";
import { boardExtras } from "@/modules/studio/insights";
import { PlanInsights } from "@/modules/agent/ui/board/PlanInsights";
import { BoardReasons } from "@/modules/agent/ui/board/BoardSummary";
import type { Metadata } from "next";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { planById, templateQuestions, postRoom, capitalWhyFor } from "@/modules/studio/queries";
import { threadOfPlan } from "@/modules/studio/ai-queries";
import { allowed } from "@/core/authz";
import { PageTabs } from "@/ui/PageTabs";
import { workspaceOf, type Workspace } from "@/modules/projects/workspace-queries";
import { fieldHues, shapeOf, cutShapes } from "@/modules/studio/studio-queries";
import { jobTypes } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { PlanHead } from "@/modules/studio/ui/PlanHead";
import { StartMoney } from "@/modules/studio/ui/StartMoney";
import { paybackDate } from "@/modules/studio/startup";
import { PlanBoard } from "@/modules/studio/ui/PlanBoard";
import { PlanMap } from "@/modules/studio/ui/PlanMap";
import { PlanRail, PlanGo } from "@/modules/studio/ui/PlanRail";
import { HowCut } from "@/modules/studio/ui/HowCut";
import { OpenHashTab } from "@/modules/studio/ui/PlanClient";
import { PlanPost } from "@/modules/studio/ui/PlanPost";
import { TailorPlan } from "@/modules/studio/ui/TailorPlan";
import { TemplateChanges, fittedLine } from "@/modules/studio/ui/TemplateChanges";
import { templateChanges } from "@/modules/studio/template-queries";
import { Fold } from "@/ui/PageTabs";
import { KeepTrade } from "@/modules/studio/ui/KeepTrade";
import { projectHomeOf } from "@/modules/projects/ui/map-model";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const actor = await viewer();
  const plan = actor?.companyId && /^[0-9a-f-]{36}$/.test(id) ? await planById(id, actor.companyId) : null;
  return { title: plan ? `Studio · ${plan.objective.slice(0, 60)}` : "Studio" };
}
export default async function Plan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/studio/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const [plan, fields, types, hues, room, thread] = await Promise.all([planById(id, actor.companyId, actor), allFields(), jobTypes(), fieldHues(), postRoom(actor.companyId), threadOfPlan(id, actor.companyId, actor.personId)]);
  if (!plan) notFound();
  const home = projectHomeOf({ state: plan.state, project: plan.project ?? null });
  if (home) redirect(home);
  // asked only while nothing of the plan is posted: after that the plan is the record of what went out
  const asks = plan.state !== "posted" && !plan.rows.some((r) => r.postedJobId) ? await templateQuestions(plan.template_label) : null;
  const fitted = await templateChanges(plan.id, actor.companyId); // what the founder's answers changed (Checklist 32)
  const shape = shapeOf(plan.rows);
  // the plan's Insights panel, as the Studio canvas draws it: the rail's Insights link lands here (#plan-insights)
  const board = boardOf(plan, hues, Object.fromEntries(types.map((t) => [t.code, t.name])), await boardExtras(plan));
  // the board's own money (studio/money): what the jobs are paid with Pantara's fee, posted ones at their price now, the same on the project page (Checklist 28)
  const paid = board.money?.all ?? [];
  const cost = [board.cost, board.credits ? `${board.credits} credits` : board.aiRows ? `${board.aiRows} with Pantara AI` : ""].filter(Boolean).join(" + ") || "No price yet";
  const capitalWhy = plan.rows.some((r) => r.fieldId === "CP" && !r.postedJobId) ? await capitalWhyFor(actor.companyId) : null;
  const bud = board.budget;
  const budget = bud && !bud.apart ? { over: bud.over, text: bud.over ? `over your ${fmt(BigInt(bud.minor), bud.currency)} budget` : `of your ${fmt(BigInt(bud.minor), bud.currency)} budget` } : null;
  const aiSeqs = board.bricks.filter((b) => b.ai?.can && b.ai.mode !== "preview").map((b) => b.seq);
  const canAct = allowed(actor, "company.act", null).ok;
  const bricks = board.bricks.map((b) => ({ ...b, jobState: null, jobCode: null }));
  const drawn: Workspace = { planId: plan.id, at: board.at, done: bricks.filter((b) => b.ai?.by === "ai"), market: bricks.filter((b) => b.ai?.by !== "ai"), bricks, planState: board.state, fields: board.fields, insights: board.insights };
  const w = plan.project_id ? (await workspaceOf(plan.project_id, actor)).find((x) => x.planId === plan.id) ?? drawn : drawn;
  const fieldsUsed = new Map<string, number>(); for (const r of plan.rows) fieldsUsed.set(r.fieldId, (fieldsUsed.get(r.fieldId) ?? 0) + 1);
  const mainField = [...fieldsUsed].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  // the Map's total is the head's (design/38 #22, Checklist 28)
  const total = paid.length === 1 ? { minor: paid[0]!.pay, currency: paid[0]!.currency } : null;
  const posted = plan.state === "posted";
  return (
    // 2026-12-08 in the language of Money and Societies of 2026-12-07: the head with its one next step and its figures, then two columns,
    // the tabs wide and the plan's side cards (ready to post, why these jobs, Pantara AI, fields) at 360px, one column under 1280
    <div className="grid gap-8 pt-2 min-w-0">
      <PlanHead plan={plan} shape={shape} cost={cost} costBy={Object.fromEntries(paid.map((c) => [c.currency, c.pay]))} costSplit={board.costSplit} budget={budget} action={<PlanGo board={board} project={plan.project ?? null} />} />
      {/* what it costs to start and when it pays for itself, as the project page shows it once the plan is a project (Checklist 28) */}
      {board.start && <StartMoney s={board.start} planId={plan.id} paysBack={paybackDate(board.start, board.weeks, new Date())} canEdit={canAct} />}
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0">
        <div id="plan-tabs" className="arrive min-w-0 scroll-mt-14" style={{ "--delay": "60ms" } as React.CSSProperties}>
          <PageTabs key={plan.id} label="The plan" tabs={[{ id: "jobs", label: "Jobs", count: plan.rows.length }, { id: "map", label: "Map" }, { id: "insights", label: "Insights" }, { id: "post", label: "Post" }]} panels={{
            jobs: <>
              {fitted && <section aria-label="From a template" className="arrive"><Fold title="From a template" meta={fittedLine([fitted])}><TemplateChanges items={[fitted]} /></Fold></section>}
              {asks && <TailorPlan planId={plan.id} title={asks.title} questions={asks.questions} answers={plan.answers as Record<string, string | string[]>} actor={actor} />}
              <PlanBoard plan={plan} fields={fields} types={types} hues={hues} actor={actor} aiSeqs={aiSeqs} doers={Object.fromEntries(board.bricks.map((b) => [b.seq, b.doer]))} />
            </>,
            map: <PlanMap shapes={cutShapes(plan.rows, plan.estimate.priced ?? {})} total={total} field={mainField} editable={!posted} hue={hues[mainField]?.hue.solid ?? "var(--color-ink-3)"} w={w} canEdit={canAct} />,
            insights: <>
              <PlanInsights bricks={board.bricks} inHouse={new Set(plan.rows.filter((r) => r.couldDoItself).map((r) => r.seq))} premium={board.premium} insights={board.insights} />
              <HowCut plan={plan} shape={shape} />
            </>,
            post: <>
              {posted
                ? <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-line)]">Everything from this plan is posted</p>
                : <PlanPost plan={plan} actor={actor} room={room} hasProject={!!plan.project_id} capitalWhy={capitalWhy} />}
              <KeepTrade planId={plan.id} objective={plan.objective} actor={actor} />
            </>,
          }} />
        </div>
        <PlanRail board={board} studioHref={thread ? `/studio?c=${thread.id}&plan=${plan.id}` : "/studio?new=1"} why={<BoardReasons board={board} links={false} changeHref={thread ? `/studio?c=${thread.id}&plan=${plan.id}` : undefined} />} />
      </div>
      {/* one chat on every page (Checklist 33): "Ask Pantara AI" opens this plan's own conversation, so the chat goes on where the plan was cut */}
      {thread && <span hidden data-dock-thread={thread.id} data-dock-name="this plan" />}
      <OpenHashTab />
    </div>
  );
}
