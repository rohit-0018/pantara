import type { Metadata } from "next";
import { fmtDate, fmtDateTime } from "@/core/when";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt } from "@/core/money";
import { projectByCode } from "@/modules/projects/queries";
import { postedBy } from "@/modules/jobs/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Meta, Mono, Pill, Figure, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { addJobAction, removeJobAction, reorderAction, setDependencyAction, removeDependencyAction, inviteCompanyAction, respondProjectAction } from "@/app/_actions/projects";
import { stateWord } from "@/ui/labels";
import { OrderList } from "@/ui/OrderList";

const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ") || "—";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const actor = await viewer();
  const p = actor ? await projectByCode(code, actor) : null;
  return { title: p ? p.title : "Project" };
}
export default async function Project({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}`);
  const p = await projectByCode(code, actor);
  if (!p) notFound();
  const tz = actor.settings;
  const candidates = p.isOwner && actor.companyId ? (await postedBy(actor.companyId)).filter((j) => !p.jobs.some((x) => x.id === j.id) && ["open", "accepted", "delivered"].includes(j.state)) : [];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Meta><Mono>{p.code}</Mono> · by <Link className="underline" href={`/record/${p.company_handle}`}>{p.company_name}</Link> · <Pill>{stateWord("project", p.state)}</Pill></Meta>
        <Display className="mt-1">{p.title}</Display>
        {p.objective && <Lead className="mt-2">{p.objective}</Lead>}
        <div className="grid md:grid-cols-3 gap-4 mt-5">
          <Figure value={sums(p.totals.cost)} label="Total cost" n={p.jobs.length} source="jobs" />
          <Figure value={sums(p.totals.committed)} label="Committed (accepted or further)" />
          <Figure value={sums(p.totals.remaining)} label="Remaining (not yet confirmed)" />
        </div>
      </Room>
      <Room>
        <Meta>Jobs in order</Meta>
        {p.jobs.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">No jobs yet.</p> : (
          <div className="grid gap-2 mt-3">{p.jobs.map((j, i) => (
            <Card key={j.id} tone="sunk" className="py-3 text-[13.5px] grid md:grid-cols-[auto_1fr_auto] gap-3 items-start">
              <div className="font-mono text-ink-3">{i + 1}</div>
              <div className="min-w-0">
                <div><Mono>{j.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${j.code}`}>{j.title}</Link> · <Pill hue={{ room: j.hue_room, deep: j.hue_deep }}>{j.field_name}</Pill> <Pill>{STATE_LABEL[j.state]}</Pill> {j.derived === "blocked" && <Pill className={j.derived === "blocked" ? "bg-line" : ""}>Blocked · waits on an earlier job</Pill>}</div>
                <div className="text-[12.5px] text-ink-3 mt-0.5">{fmt(j.price, j.currency)}{j.holder_name && <> · held by <Link className="underline" href={`/record/${j.holder_handle}`}>{j.holder_name}</Link></>}{j.deadline && <> · due {fmtDate(j.deadline, tz)}</>}{j.waitsOn.length > 0 && <> · waits on {j.waitsOn.join(", ")}{j.blockedBy.length > 0 && <> (blocked by {j.blockedBy.join(", ")})</>}</>}</div>
                {p.isOwner && j.waitsOn.length > 0 && <div className="flex gap-2 mt-1 flex-wrap">{p.deps.filter((d) => d.job_id === j.id).map((d) => <ActForm gate={gate()} key={d.depends_on_job_id} action={removeDependencyAction} submit={`Unlink ${p.jobs.find((x) => x.id === d.depends_on_job_id)?.code}`} tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><input type="hidden" name="dependsOnJobId" value={d.depends_on_job_id} /></ActForm>)}</div>}
              </div>
              {p.isOwner && (
                <div className="flex gap-2 flex-wrap items-end">
                  <ActForm gate={gate()} action={setDependencyAction} submit="Waits on" tone="line" className="flex gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /><Select name="dependsOnJobId" aria-label="Waits on" className="py-1.5">{p.jobs.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}</Select></ActForm>
                  <ActForm gate={gate()} action={removeJobAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="jobId" value={j.id} /></ActForm>
                </div>
              )}
            </Card>
          ))}</div>
        )}
        {p.isOwner && p.jobs.length > 1 && <ActForm gate={gate()} action={reorderAction} submit="Save order" tone="line" className="mt-3 grid gap-2 max-w-[560px]" follow={false}><input type="hidden" name="projectId" value={p.id} /><div className="min-w-[320px]"><div className="text-[12.5px] text-ink-2 mb-1">Order, first to last</div><OrderList name="order" items={p.jobs.map((j) => ({ id: j.id, label: `${j.code} · ${j.title}` }))} /></div></ActForm>}
        {p.isOwner && candidates.length > 0 && <ActForm gate={gate()} action={addJobAction} submit="Add" tone="line" className="mt-3 flex gap-2 items-end" follow={false}><input type="hidden" name="projectId" value={p.id} /><Field label="Add one of your jobs"><Select name="jobId" className="py-1.5">{candidates.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}</Select></Field></ActForm>}
      </Room>
      <div className="grid md:grid-cols-2 gap-4">
        <Room>
          <Meta>Companies in the project</Meta>
          {p.invitation && (
            <Card tone="soft" className="mt-2 text-[13.5px]">
              <b>{p.company_name}</b> invites you into this project as <b>{p.invitation.part}</b>.
              <div className="flex gap-2 mt-2 flex-wrap">
                <ActForm gate={gate()} action={respondProjectAction} submit="Join" tone="brand" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="join" /></ActForm>
                <ActForm gate={gate()} action={respondProjectAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
              </div>
            </Card>
          )}
          <ul className="mt-2 grid gap-1 text-[13.5px]"><li><b>{p.company_name}</b> · owner</li>{p.members.map((m) => <li key={m.company_id}><Link className="underline" href={`/record/${m.handle}`}>{m.name}</Link> · {m.part} <Pill>{stateWord("project_member", m.state)}</Pill></li>)}</ul>
          {p.isOwner && <ActForm gate={gate()} action={inviteCompanyAction} submit="Invite" tone="line" className="mt-3 grid gap-2" follow={false}><input type="hidden" name="projectId" value={p.id} /><Field label="Their handle (as on their record)"><Input name="companyId" required /></Field><Field label="Their part"><Input name="part" required maxLength={200} /></Field></ActForm>}
        </Room>
        <Room>
          <Meta>Timeline</Meta>
          {p.timeline.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nothing has happened yet.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{p.timeline.map((t, i) => <li key={i}><span className="text-ink-3">{fmtDateTime(t.at, tz)}</span> · <Mono>{t.code}</Mono> {t.what}</li>)}</ul>}
        </Room>
      </div>
    </div>
  );
}
