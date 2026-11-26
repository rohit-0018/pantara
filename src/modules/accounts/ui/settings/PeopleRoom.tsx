// People on this account: who is on it and in what role, the moves an owner has over each, and the invitations out.
import type { Actor } from "@/core/session";
import { fmtDate } from "@/core/when";
import { Field, Input, Select, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { stateWord } from "@/ui/labels";
import { SettingsRoom, Well, LIST } from "./SettingsRoom";

const row = "bg-surface px-4 py-3.5 md:px-5"; // a row of one list cut by hairlines (LIST), flat (2026-11-27)
/** A role as a choice reads it: the word, then what it may do ("owner · anything" read as a code, 2026-10-23). */
const ROLES = [{ value: "owner", label: "Owner: can do anything" }, { value: "manager", label: "Manager: can post, accept and message" }, { value: "viewer", label: "Viewer: can only read" }];
type Member = { id: string; person_id: string; name: string | null; email: string; role: string };
type Invite = { id: string; email: string; role: string; expires_at: Date | string };

export function PeopleRoom({ actor, members, invites, canManage }: { actor: Actor; members: Member[]; invites: Invite[]; canManage: { ok: true } | { ok: false; why: string } }) {
  return (
    <SettingsRoom id="people" title="People on this account" sub={`${members.length} ${members.length === 1 ? "person" : "people"}${invites.length ? `, ${invites.length} invitation${invites.length === 1 ? "" : "s"} open` : ""}. An owner can do anything, a manager can post, accept and message, a viewer reads.`}>
      <div className={LIST}>
        {members.map((m) => (
          <div key={m.id} className={`${row} flex items-center justify-between gap-3 flex-wrap`}>
            <div className="grid gap-0.5 min-w-0"><span className="flex items-center gap-2 flex-wrap text-[14.5px] font-[650]">{m.name ?? m.email}<Pill>{stateWord("role", m.role)}</Pill></span>{m.name && <span className="text-[13px] text-ink-2 break-all">{m.email}</span>}</div>
            {m.person_id === actor.personId && !canManage.ok && <Leave actor={actor} members={members} />}
            {canManage.ok && (
              <div className="flex gap-2 flex-wrap">
                {!(m.person_id === actor.personId && m.role === "owner" && members.filter((x) => x.role === "owner").length === 1) && <ActForm action={A.roleAction} submit={m.person_id === actor.personId ? "Change my role" : "Set role"} tone="line" follow={false} className="flex items-center gap-2 [&>div]:mt-0"
                  confirm={m.person_id === actor.personId ? "Change your own role? You may lose the right to change it back." : `Change ${m.name ?? m.email}'s role? It applies on their next request.`} /* asks first (25 T-27) */>
                  <input type="hidden" name="personId" value={m.person_id} />
                  <Select name="role" aria-label="Role" defaultValue={m.role} className="w-auto max-w-full py-1.5 bg-surface">{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select>
                </ActForm>}
                {m.person_id !== actor.personId && m.role !== "owner" && <ActForm action={A.transferAction} submit="Hand ownership over" tone="line" className="[&>div]:mt-0" confirm={`Hand ownership to ${m.name ?? m.email}? You stay on as a manager.`}><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
                {m.person_id === actor.personId && <Leave actor={actor} members={members} />}
                {m.person_id !== actor.personId && <ActForm action={A.removeMemberAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0" confirm={`Remove ${m.name ?? m.email} from this company? Their access ends at once; their other companies are untouched.`}><input type="hidden" name="personId" value={m.person_id} /></ActForm>}
              </div>
            )}
          </div>
        ))}
      </div>
      {canManage.ok ? (
        <Well label="Invitations">
          <ActForm action={A.inviteAction} submit="Invite" className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-3 [&>div:last-child]:col-span-full [&>div:last-child]:mt-0">
            <Field label="Colleague's email"><Input name="email" type="email" required /></Field>
            <Field label="Role"><Select name="role" defaultValue="manager">{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
          </ActForm>
          {invites.length > 0 && <div className={LIST}>{invites.map((i) => (
            <div key={i.id} className={`${row} flex items-center justify-between gap-3 flex-wrap text-[13px]`}><span className="min-w-0 break-all">{i.email} · {stateWord("role", i.role)} · until {fmtDate(i.expires_at, actor.settings)}</span><ActForm action={A.withdrawInviteAction} submit="Withdraw" tone="line" className="[&>div]:mt-0" confirm="Withdraw this invitation? The link in their email stops working."><input type="hidden" name="inviteId" value={i.id} /></ActForm></div>
          ))}</div>}
        </Well>
      ) : <p className="text-[13px] text-ink-2">{canManage.why}</p>}
    </SettingsRoom>
  );
}

/** Your own way off the account (27 P-3): any role may leave; the last owner is told to hand over first rather than shown a button that
 *  cannot work. An individual's own account has nobody to leave it to, so it is closed from Privacy and data instead. */
function Leave({ actor, members }: { actor: Actor; members: Member[] }) {
  if (actor.companyKind === "individual") return null;
  const co = actor.companyName ?? "this company";
  if (actor.role === "owner" && members.filter((x) => x.role === "owner").length === 1) return <span className="text-[12.5px] text-ink-3">To leave, make somebody else an owner first.</span>;
  return <ActForm action={A.leaveCompanyAction} submit="Leave this company" tone="line" className="[&>div]:mt-0" confirm={`Leave ${co}? You can no longer act as it or read its pages; your account and other companies stay. Only an invitation brings you back.`}><span /></ActForm>;
}
