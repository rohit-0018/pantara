// One person for an operator: their account, the companies they are on, where they are signed in, and the one thing to do about it.
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { personForOps } from "@/modules/admin/queries";
import { personStateAction } from "@/app/_actions/ops";
import { Room, Display, Lead, Card, Pill, Field, Textarea, Meta } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { actionWords, eventWords, stateWord } from "@/ui/labels";
import { operatorOnly } from "@/app/(operator)/ops/guard";

const UUID = /^[0-9a-f-]{36}$/;
export async function generateMetadata({ params }: { params: Promise<{ person: string }> }) {
  await operatorOnly(); // a name never reaches a non-operator's tab
  const { person } = await params;
  const p = UUID.test(person) ? await personForOps(person) : null;
  return { title: p ? `${p.name ?? p.email} · People` : "People" };
}

const None = ({ children }: { children: React.ReactNode }) => <p className="text-[13px] text-ink-3 mt-2">{children}</p>;

export default async function PersonDetail({ params }: { params: Promise<{ person: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings;
  const { person } = await params;
  const p = UUID.test(person) ? await personForOps(person) : null;
  if (!p) notFound();
  const stop = !p.suspended_at;
  return (
    <div className="grid gap-5">
      <Room>
        {/* a person with no name is headed by their address: on a phone it sets smaller and breaks only where it must */}
        <Display className={p.name ? "[overflow-wrap:anywhere]" : "max-md:text-[19px] max-md:leading-[1.15] [overflow-wrap:anywhere]"}>{p.name ?? p.email}</Display>
        <Lead className="mt-2 break-words">{p.email} · joined {fmtDateTime(p.created_at, when)} · {p.verified_at ? `email confirmed ${fmtDateTime(p.verified_at, when)}` : "email not confirmed"}{p.totp_enabled_at && " · two-step sign-in on"}</Lead>
        {p.suspended_at && <p className="mt-2 text-[13.5px]"><Pill>suspended</Pill> {fmtDateTime(p.suspended_at, when)} · {p.suspended_reason}</p>}
        {p.state !== "active" && <p className="mt-2 text-[13.5px]"><Pill>{p.state === "deleted" ? "closed" : "closing"}</Pill></p>}
        {p.state !== "deleted" && !p.is_operator && (
          <ActForm key={stop ? "stop" : "back"} action={personStateAction} submit={stop ? "Suspend this person" : "Let them sign in again"} tone="dark" className="mt-4 grid gap-3 max-w-[60ch]" confirm={stop ? "Suspend this person? They are signed out everywhere and told why." : undefined}>
            <input type="hidden" name="personId" value={p.id} /><input type="hidden" name="state" value={stop ? "suspended" : "active"} />
            <Field label="Reason (they are told)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field>
          </ActForm>
        )}
      </Room>
      <Room>
        <Meta>Companies</Meta>
        {p.companies.length === 0 ? <None>On no company.</None> : <ul className="grid gap-2 mt-3">{p.companies.map((c) => <li key={c.id}><Card tone="sunk" className="py-2 text-[13px]"><Link href={`/ops/members/${c.id}`} className="underline font-semibold">{c.name}</Link> <span className="text-ink-3">@{c.handle}</span> <Pill className="ml-1">{c.role}</Pill> <Pill className="ml-1">{stateWord("company", c.state)}</Pill>{c.removed_at && <Pill className="ml-1">left</Pill>}</Card></li>)}</ul>}
      </Room>
      <Room>
        <Meta>Signed in on</Meta>
        {p.sessions.length === 0 ? <None>Nowhere now.</None> : <ul className="mt-2 grid gap-1 text-[13px]">{p.sessions.map((s) => <li key={s.id}>{s.device_label} · last seen {fmtDateTime(s.last_seen_at, when)}</li>)}</ul>}
      </Room>
      <Room>
        <Meta>Operator actions on this person</Meta>
        {p.actions.length === 0 ? <None>None.</None> : <ul className="mt-2 grid gap-1 text-[13px]">{p.actions.map((a, i) => <li key={i}>{fmtDateTime(a.at, when)} · {actionWords(a.action, a.data)} · {a.actor_email}{a.reason && <> · {a.reason}</>}</li>)}</ul>}
      </Room>
      <Room>
        <Meta>What they did lately</Meta>
        {p.trail.length === 0 ? <None>Nothing yet.</None> : <ul className="mt-2 grid gap-1 text-[13px]">{p.trail.map((e) => <li key={e.id}>{fmtDateTime(e.at, when)} · {eventWords(e.name)}</li>)}</ul>}
      </Room>
    </div>
  );
}
