import { viewer } from "@/core/session";
import { companyIdFromHandleOrId } from "@/modules/companies/queries";
import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { notFound } from "next/navigation";
import { companyForOps } from "@/modules/admin/queries";
import { whoDid } from "@/modules/companies/queries";
import { Room, Display, Lead, Card, Pill, Field, Select, Textarea, Meta } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { memberStateAction } from "@/app/_actions/ops";
import { stateWord, eventWords, actionWords } from "@/ui/labels";
import { operatorOnly } from "@/app/(operator)/ops/guard";

// its own tab title, like every other page (26 V-40)
export async function generateMetadata({ params }: { params: Promise<{ company: string }> }) {
  await operatorOnly(); // a company's name never reaches a non-operator's tab
  const { company: given } = await params;
  const id = (await companyIdFromHandleOrId(given)) ?? given;
  const c = /^[0-9a-f-]{36}$/.test(id) ? await companyForOps(id) : null;
  return { title: c ? `${c.name} · Members` : "Members" };
}

export default async function MemberDetail({ params }: { params: Promise<{ company: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const { company: given } = await params;
  const company = (await companyIdFromHandleOrId(given)) ?? given; // a handle works as well as an id
  if (!/^[0-9a-f-]{36}$/.test(company)) notFound();
  const c = await companyForOps(company);
  if (!c) notFound();
  const trail = await whoDid(c.id, 100);
  return (
    <div className="grid gap-5">
      <Room>
        <Display>{c.name} <span className="text-ink-3 font-mono text-[16px]">@{c.handle}</span></Display>
        <Lead className="mt-2">State: <Pill>{stateWord("company", c.state)}</Pill>{c.state_reason && <> · {c.state_reason}</>}</Lead>
        <ActForm action={memberStateAction} submit="Change state" tone="dark" className="mt-4 grid md:grid-cols-[180px_1fr] gap-3">
          <input type="hidden" name="companyId" value={c.id} />
          <Field label="New state"><Select name="state" defaultValue={c.state}>{[["active", "active · full use"], ["restricted", "restricted · cannot post or accept; can read and message"], ["suspended", "suspended · cannot act; people still sign in to read why and appeal"], ["removed", "removed · account closed by an operator"]].map(([s, label]) => <option key={s} value={s}>{label}</option>)}</Select></Field>
          <Field label="Reason (shown to the owners)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field>
        </ActForm>
      </Room>
      <Room>
        <Meta>People</Meta>
        <div className="grid gap-2 mt-3">
          {c.members.map((m) => <Card key={m.person_id} tone="sunk" className="py-2 text-[13px]"><Link href={`/ops/people/${m.person_id}`} className="underline">{m.name ?? m.email}</Link> <span className="text-ink-3">{m.email}</span> <Pill className="ml-1">{m.role}</Pill> {m.removed_at && <Pill className="ml-1">removed</Pill>} {!m.verified_at && <Pill className="ml-1">unconfirmed email</Pill>}</Card>)}
        </div>
      </Room>
      <Room>
        <Meta>Operator actions on this company</Meta>
        {c.actions.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{c.actions.map((a, i) => <li key={i}>{fmtDateTime(a.at, when)} · {actionWords(a.action)} · {a.actor_email}{a.reason && <> · {a.reason}</>}</li>)}</ul>}
      </Room>
      <Room>
        <Meta>Who did what on this account</Meta>
        {trail.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">No acts yet.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{trail.map((e) => <li key={e.id}>{fmtDateTime(e.at, when)} · {e.actor_name ?? e.actor_email ?? "system"} · {eventWords(e.name)}</li>)}</ul>}
      </Room>
    </div>
  );
}
