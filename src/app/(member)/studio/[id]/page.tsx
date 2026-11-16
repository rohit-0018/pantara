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
import { fieldHues, shapeOf } from "@/modules/studio/studio-queries";
import { jobTypes } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { PlanHead } from "@/modules/studio/ui/PlanHead";
import { PlanBoard } from "@/modules/studio/ui/PlanBoard";
import { PlanPost } from "@/modules/studio/ui/PlanPost";
import { TailorPlan } from "@/modules/studio/ui/TailorPlan";
import { KeepTrade } from "@/modules/studio/ui/KeepTrade";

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
  const [plan, fields, types, hues, room] = await Promise.all([planById(id, actor.companyId, actor), allFields(), jobTypes(), fieldHues(), postRoom(actor.companyId)]);
  if (!plan) notFound();
  // asked only while nothing of the plan is posted: after that the plan is the record of what went out
  const asks = plan.state !== "posted" && !plan.rows.some((r) => r.postedJobId) ? await templateQuestions(plan.template_label) : null;
  const cost = Object.entries(plan.estimate.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · ") || "no price yet";
  const shape = shapeOf(plan.rows);
  // the plan's Insights panel, as the Studio canvas draws it: the rail's Insights link lands here (#plan-insights)
  const board = boardOf(plan, hues, Object.fromEntries(types.map((t) => [t.code, t.name])), await boardExtras(plan));
  const capitalWhy = plan.rows.some((r) => r.fieldId === "CP" && !r.postedJobId) ? await capitalWhyFor(actor.companyId) : null;
  return (
    <div className="grid gap-8 pt-2">
      <PlanHead plan={plan} fields={hues} shape={shape} cost={cost} costBy={Object.fromEntries(Object.entries(plan.estimate.cost ?? {}).map(([c, v]) => [c, String(v)]))} />
      <div className="max-w-[900px]"><BoardReasons board={board} links={false} /></div>
      {asks && <TailorPlan planId={plan.id} title={asks.title} questions={asks.questions} answers={plan.answers as Record<string, string>} actor={actor} />}
      <PlanBoard plan={plan} shape={shape} fields={fields} types={types} hues={hues} actor={actor} />
      <PlanInsights bricks={board.bricks} inHouse={new Set(plan.rows.filter((r) => r.couldDoItself).map((r) => r.seq))} premium={board.premium} insights={board.insights} />
      {plan.state !== "posted" && <PlanPost plan={plan} actor={actor} room={room} hasProject={!!plan.project_id} capitalWhy={capitalWhy} />}
      <KeepTrade planId={plan.id} objective={plan.objective} actor={actor} />
    </div>
  );
}
