import type { Metadata } from "next";
import { fmtDate, fmtDateTime, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { societyBySlug } from "@/modules/societies/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Figure, Field, Input, Select, Textarea, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/societies";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/i.test(slug)) return { title: "Society" };
  const s = await societyBySlug(slug.toLowerCase(), await viewer());
  return s ? { title: s.name, description: s.door_description, openGraph: { title: s.name, description: s.door_description } } : { title: "Society" };
}
export default async function Society({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/i.test(slug)) notFound();
  const actor = await viewer();
  const s = await societyBySlug(slug.toLowerCase(), actor);
  if (!s) notFound();
  const fields = await fieldCatalogue();
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Meta>Society · door: {({ open: "open to all", score_min: "score bar", field: "a field on the record", invite: "invitation", vote: "members vote" } as Record<string, string>)[s.door_kind] ?? s.door_kind} · {s.door_description}</Meta>
        <Display className="mt-1">{s.name}</Display>
        <Lead className="mt-2">{s.purpose}</Lead>
        <div className="grid md:grid-cols-4 gap-4 mt-5">
          <Figure value={s.member_count} label="in the room" />
          <Figure value={s.produced.jobs} label="jobs its members completed" source="confirmed work, not what they say" />
          <Figure value={s.produced.fields} label="fields covered" />
          <Figure value={s.produced.gbp ? fmt(s.produced.gbp, "GBP") : "—"} label="confirmed volume (GBP)" thin={!s.produced.gbp} />
        </div>
        {actor?.companyId && !s.me && (
          <div className="mt-4 flex items-center gap-3 flex-wrap text-[13px]">
            {s.myApplication?.state === "waiting" ? <Pill>your application is in the queue</Pill> : s.myApplication?.state === "refused" ? <span>Refused: {s.myApplication.reason ?? "no reason written"}.</span> : null}
            {s.verdict && s.myApplication?.state !== "waiting" && (s.verdict.clears ? <ActForm gate={canAct} action={A.applyAction} submit={s.verdict.auto ? "Join" : "Apply"} tone="brand" follow={false}><input type="hidden" name="societyId" value={s.id} /></ActForm> : <span className="text-ink-2">{s.verdict.says} {s.verdict.wouldPass}</span>)}
            {s.verdict?.gauge && <span className="text-ink-3">gauge {s.verdict.gauge.value} / needs {s.verdict.gauge.needs}</span>}
          </div>
        )}
        {s.me && <div className="mt-4 flex gap-2 flex-wrap"><Pill>you are {s.me}</Pill><ActForm gate={canAct} action={A.leaveAction} submit="Leave" tone="line"><input type="hidden" name="societyId" value={s.id} /></ActForm>{<ButtonLink href={`/jobs/new?society=${s.id}`} tone="quiet">Post a job to this room</ButtonLink>}</div>}
      </Room>
      {s.runner && (
        <Room tone="soft">
          <Meta>Running the room</Meta>
          <ActForm gate={canAct} action={A.setDoorAction} submit="Set door" tone="line" follow={false} className="mt-2 grid md:grid-cols-5 gap-2 items-end">
            <input type="hidden" name="societyId" value={s.id} />
            <Field label="Door"><Select name="kind" defaultValue={s.door_kind}><option value="open">open</option><option value="score_min">score bar</option><option value="field">field</option><option value="invite">invitation</option><option value="vote">vote</option></Select></Field>
            <Field label="Score bar"><Input name="min" type="number" defaultValue={String((s.door_params as { min?: number }).min ?? 50)} /></Field>
            <Field label="Field"><Select name="fieldId" defaultValue={(s.door_params as { fieldId?: string }).fieldId ?? "PR"}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
            <Field label="Votes"><Input name="threshold" type="number" defaultValue={String(s.threshold)} /></Field>
          </ActForm>
          <ActForm gate={canAct} action={A.inviteToSocietyAction} submit="Invite" tone="line" follow={false} className="mt-3 flex gap-2 items-end"><input type="hidden" name="societyId" value={s.id} /><Field label="Their handle (as on their record)"><Input name="companyId" required /></Field></ActForm>
          {s.queue.length > 0 && <div className="mt-4"><Meta>Queue · {s.queue.length}</Meta><div className="grid gap-2 mt-2">{s.queue.map((q) => (
            <Card key={q.id} tone="paper" className="py-2 text-[13px] flex items-center justify-between gap-2 flex-wrap"><span><Link className="underline" href={`/record/${q.handle}`}>{q.name}</Link>{q.score !== null && <> · score {q.score}</>} · {fmtDate(q.created_at, tz)}{s.door_kind === "vote" && <> · {q.yes} of {s.threshold} votes</>}</span>
              <div className="flex gap-1"><ActForm gate={canAct} action={A.decideApplicationAction} submit="Admit" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="admit" /></ActForm><ActForm gate={canAct} action={A.decideApplicationAction} submit="Refuse" tone="line" follow={false} className="flex gap-1 items-end"><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" aria-label="Reason" placeholder="why" className="py-1 w-40" /></ActForm></div></Card>
          ))}</div></div>}
        </Room>
      )}
      {s.me && s.door_kind === "vote" && !s.runner && s.queue.length > 0 && (
        <Room><Meta>Vote</Meta><div className="grid gap-2 mt-2">{s.queue.map((q) => <Card key={q.id} tone="sunk" className="py-2 text-[13px] flex items-center justify-between gap-2"><span>{q.name} · {q.yes} of {s.threshold}</span><div className="flex gap-1"><ActForm gate={canAct} action={A.voteAction} submit="For" tone="dark" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="yes" /></ActForm><ActForm gate={canAct} action={A.voteAction} submit="Against" tone="line" follow={false}><input type="hidden" name="applicationId" value={q.id} /><input type="hidden" name="vote" value="no" /></ActForm></div></Card>)}</div></Room>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        <Room>
          <Meta>Members · {s.members.length}</Meta>
          <ul className="mt-2 grid gap-1 text-[13px]">{s.members.map((m) => <li key={m.company_id} className="flex items-center gap-2 flex-wrap"><Link className="underline" href={`/record/${m.handle}`}>{m.name}</Link> <Pill>{m.role}</Pill>{m.score !== null && <> · score {m.score}</>}
            {s.runner && m.company_id !== actor?.companyId && <><ActForm gate={canAct} action={A.removeSocietyMemberAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>{s.me === "owner" && <ActForm gate={canAct} action={A.transferRunningAction} submit="Hand running over" tone="line" follow={false}><input type="hidden" name="societyId" value={s.id} /><input type="hidden" name="companyId" value={m.company_id} /></ActForm>}</>}
          </li>)}</ul>
        </Room>
        <Room id="room">
          <Meta>Inside the room</Meta>
          {!s.me ? <p className="text-[13px] text-ink-3 mt-2">Posts inside the room are readable by its members only.</p> : (
            <>
              {s.room.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nothing posted yet.</p> : <div className="grid gap-2 mt-2">{s.room.map((m) => <Card key={m.id} tone="sunk" className="py-2 text-[13px]"><div className="text-ink-3 text-[12px]">{m.company_name}{m.person_name && <> · {m.person_name}</>} · {fmtDateTime(m.created_at, tz)}</div><p className="mt-0.5 whitespace-pre-wrap">{m.body}</p></Card>)}</div>}
              <ActForm gate={canAct} action={A.roomPostAction} submit="Post" tone="dark" follow={false} className="mt-3 grid gap-2"><input type="hidden" name="societyId" value={s.id} /><Textarea name="body" aria-label="Body" rows={2} required maxLength={4000} /></ActForm>
              {s.jobs.length > 0 && <div className="mt-4"><Meta>Work scoped to this room</Meta><ul className="mt-2 grid gap-1 text-[13px]">{s.jobs.map((j) => <li key={j.id}><Mono>{j.code}</Mono> · <Link className="underline" href={`/jobs/${j.code}`}>{j.title}</Link> · {fmt(j.price, j.currency)} · <Pill>{STATE_LABEL[j.state]}</Pill></li>)}</ul></div>}
            </>
          )}
        </Room>
      </div>
    </div>
  );
}
