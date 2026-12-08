// One brick, ready to work (Kirill 2026-12-08): the head with its price, whether the money is held, the clock and the one move (Take it
// lands on the job's own form, where the accept gate and the act live); the ready check; then the six parts as panels: the context (the
// job's brief, its project, the business brief once held), the AI draft, the done checklist, the price and its hold, the deadline, access.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { DEFAULT_FMT } from "@/core/when";
import { jobByCode, criterionTicksOf, confirmationsOf, jobLocksFor } from "@/modules/jobs/queries";
import { cardFacts, wallProjects } from "@/modules/jobs/market-queries";
import { holdForJob, invoiceForJob } from "@/modules/money/queries";
import { briefForHolder } from "@/modules/projects/venture-queries";
import { googleConnectionOf } from "@/modules/connectors/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { checksOf } from "@/modules/projects/ui/brick/extras";
import { SharedBrief } from "@/modules/projects/ui/VentureBrief";
import { ClampText } from "@/modules/jobs/ui/job/ClampText";
import { MoneyRoad } from "@/modules/jobs/ui/job/parts";
import { paysWords } from "@/modules/jobs/ui/market/words";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { readiness, type PartKey } from "@/modules/jobs/ui/brick/readiness";
import { CHIP } from "@/modules/jobs/ui/brick/parts";
import { BrickHead, ReadyCheck, Panel, DraftPanel, AccessPanel, ChecklistPanel, PricePanel, DeadlinePanel } from "@/modules/jobs/ui/brick/detail";

const CODE = /^J-[A-Z0-9]{2,8}$/i;

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  if (!CODE.test(code)) return { title: "Brick" };
  const job = await jobByCode(code, await viewer());
  return { title: job ? job.title : "Brick" };
}

export default async function Brick({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE.test(code)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(`/bricks/${code}`)}`);
  const job = await jobByCode(code, actor);
  if (!job) notFound();
  const party = job.viewerIsPoster || job.viewerIsHolder;
  const seeMoney = party || !!actor.operator; // the hold is the two sides' business, and the operator's (as the job page)
  const [facts, ticks, confirmations, fields, hold, invoice, shared, google, locks] = await Promise.all([
    cardFacts([job.id], actor), criterionTicksOf(job.id, actor), confirmationsOf(job.id), fieldCatalogue(),
    seeMoney ? holdForJob(job.id) : null, seeMoney && job.state === "paid" ? invoiceForJob(job.id) : null,
    job.viewerIsHolder ? briefForHolder(job.id, actor) : null,
    job.viewerIsPoster ? googleConnectionOf(actor) : null,
    jobLocksFor(actor, [job]),
  ]);
  const step = facts.steps.get(job.id) ?? null;
  const [project] = step ? await wallProjects([step.projectId], actor) : [];
  const w = facts.waits.get(job.id);
  const waits = w ? w.codes.length + w.unseen : 0;
  const held = facts.funded.has(job.id);
  const r = readiness({ description: job.description, objective: project?.objective, criteria: job.criteria.length, held, deadline: job.deadline });
  const part = (k: PartKey) => r.parts.find((p) => p.key === k)!;
  const checks = checksOf(job.criteria, ticks, job);
  const tz = actor.settings ?? DEFAULT_FMT;
  const solid = fields.find((f) => f.id === job.field_id)?.hue_solid ?? job.hue_deep;
  const pays = paysWords(job.paymentTerms, !!step);
  const lock = locks.get(job.id) ?? null;

  // the one move: Take it lands on the job's own form (its gate and act live there); otherwise the job itself
  const canAct = allowed(actor, "company.act", null).ok;
  const takeable = job.state === "open" && !job.viewerIsPoster && waits === 0 && !lock && canAct && job.kind !== "competition";
  const action = takeable
    ? <ButtonLink href={`/jobs/${job.code}#act`} tone="brand" size="lg">{job.approval ? "Ask to take it" : "Take it"}</ButtonLink>
    : <ButtonLink href={`/jobs/${job.code}`} tone={job.viewerIsHolder ? "dark" : "line"} size="lg">Open the job</ButtonLink>;
  const notes = <>
    {waits > 0 && <span className={`${CHIP} bg-sunk text-ink-2`}>Waits on {w!.codes.length === 1 && !w!.unseen && w!.codes[0]!.step ? `step ${w!.codes[0]!.step}` : waits === 1 ? "a step" : `${waits} steps`}</span>}
    {lock && <span className={`${CHIP} bg-sunk text-ink-2`} title={lock.why}><Icon name="lock" size={12} />{lock.label}</span>}
  </>;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <Link href="/bricks" className="justify-self-start inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:underline"><span aria-hidden>←</span> Bricks</Link>
      <BrickHead title={job.title} code={job.code} field={{ name: job.field_name ?? job.field_id, solid, deep: job.hue_deep }} poster={job.viewerIsPoster ? "Yours" : job.poster_name} demo={!!job.demo}
        project={step ? { code: step.code, step: step.step, of: step.of, title: project?.title ?? null, opens: !!step.opens } : null}
        price={job.price} currency={job.currency} held={held} pays={pays} deadline={job.deadline} from={job.accepted_at ?? job.posted_at} ready={r} tz={tz} action={action} notes={notes} />
      <ReadyCheck r={r} />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start min-w-0">
        <div className="grid gap-5 min-w-0">
          <Panel p={part("context")} id="context">
            {job.description ? <ClampText text={job.description} lines={6} className="text-[14.5px] leading-[1.65] text-ink-2" /> : <p className="text-[13.5px] text-ink-3">No brief</p>}
            {project && (
              <div className="grid gap-1.5 rounded-[16px] bg-sunk p-4 min-w-0">
                <span className="text-[12px] font-semibold text-ink-3">Project</span>
                {step?.opens ? <Link href={`/projects/${project.code}`} className="text-[15px] font-semibold text-ink hover:underline underline-offset-2 w-fit">{project.title}</Link> : <b className="text-[15px] font-semibold text-ink">{project.title}</b>}
                {project.objective && <p className="text-[13.5px] leading-[1.55] text-ink-2 break-words">{project.objective}</p>}
              </div>
            )}
            {/* the project's venture brief, the parts its owner shares, read only by the company holding the job (design/39) */}
            {shared ? (
              <div className="grid gap-2.5 pt-4 border-t border-line min-w-0">
                <span className="text-[12px] font-semibold text-ink-3">Business brief</span>
                <SharedBrief brief={shared} />
              </div>
            ) : step && !job.viewerIsPoster ? (
              <div className="flex items-center gap-2 flex-wrap pt-4 border-t border-line">
                <span className="text-[13px] font-semibold text-ink">Business brief</span>
                <span className={`${CHIP} bg-sunk text-ink-2`}><Icon name="lock" size={12} />Opens to the holder</span>
              </div>
            ) : null}
          </Panel>
          <ChecklistPanel p={part("checklist")} checks={checks} />
          <PricePanel p={part("price")} price={job.price} currency={job.currency} held={held} pays={pays}
            road={seeMoney ? <MoneyRoad hold={hold} holds={job.paymentTerms.hold !== "none"} jobState={job.state} poster={job.poster_name} holder={job.holder_name ?? "the holder"} invoice={invoice?.number ?? null}
              ticks={{ poster: confirmations.some((c) => c.by_company_id === job.company_id), holder: confirmations.some((c) => c.by_company_id === job.holder_company_id) }} tz={tz} /> : null} />
        </div>
        <div className="grid gap-5 min-w-0">
          <DeadlinePanel p={part("deadline")} deadline={job.deadline} from={job.accepted_at ?? job.posted_at} posted={job.posted_at} hue={solid} tz={tz} />
          <DraftPanel p={part("draft")} />
          <AccessPanel p={part("access")} google={job.viewerIsPoster ? (google ? { state: google.state, drive: google.drive } : "none") : null} />
        </div>
      </div>
    </div>
  );
}
