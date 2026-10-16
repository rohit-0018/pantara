import type { Metadata } from "next";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { planById } from "@/modules/studio/queries";
import { fieldHues, shapeOf } from "@/modules/studio/studio-queries";
import { jobTypes } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { PlanHead } from "@/modules/studio/ui/PlanHead";
import { Comes } from "@/modules/studio/ui/Comes";
import { PlanDrawn } from "@/modules/studio/ui/PlanDrawn";
import { PlanRows } from "@/modules/studio/ui/PlanRows";
import { PlanPost } from "@/modules/studio/ui/PlanPost";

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
  const [plan, fields, types, hues] = await Promise.all([planById(id, actor.companyId), allFields(), jobTypes(), fieldHues()]);
  if (!plan) notFound();
  const est = plan.estimate;
  const cost = Object.entries(est.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · ") || "no price yet";
  const shape = shapeOf(plan.rows);
  return (
    <div className="grid gap-8 pt-2">
      <PlanHead plan={plan} fields={hues} shape={shape} />
      <Comes cost={cost} weeks={est.weeks} rows={plan.rows.length} depth={shape.depth} atOnce={shape.atOnce} yourselves={plan.rows.filter((r) => r.couldDoItself).length} unpriced={shape.unpriced} />
      <PlanDrawn rows={plan.rows} fields={hues} shape={shape} weeks={est.weeks} />
      <PlanRows plan={plan} fields={fields} types={types} hues={hues} actor={actor} />
      {plan.state !== "posted" && <PlanPost plan={plan} actor={actor} />}
    </div>
  );
}
