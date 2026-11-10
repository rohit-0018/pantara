import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import { inviteLinks } from "@/modules/admin/queries";
import { env } from "@/core/env";
import { Room, Display, Lead, Card, Mono, Field, Input, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { makeInviteAction, revokeInviteAction } from "@/app/_actions/ops";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Invite links" };

export default async function Invites() {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const links = await inviteLinks();
  return (
    <Room>
      <Display>Invite links</Display>
      <Lead className="mt-2">Each link is a row with a cap, a live count and the companies it produced. Invite-only mode is {env().INVITE_ONLY ? "on" : "off"} on this host.</Lead>
      <ActForm action={makeInviteAction} submit="Make a link" tone="dark" className="mt-4 grid md:grid-cols-[140px_1fr_auto] gap-3 items-end">
        <Field label="Uses allowed"><Input name="cap" type="number" min={1} max={1000} defaultValue={10} /></Field>
        <Field label="Note (who it is for)"><Input name="note" maxLength={200} /></Field>
      </ActForm>
      {links.length === 0 ? <div className="mt-5"><EmptyState title="No links yet" what="Make one above and send the address it prints." /></div> : (
        <div className="grid gap-2 mt-5">
          {links.map((l) => (
            <Card key={l.id} tone="sunk" className={`ops-st ops-st-${l.revoked_at ? "off" : "ok"} py-3 text-[13px]`}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div><Mono>/join?invite={l.code}</Mono> · {l.used} of {l.cap} used · by {l.made_by} · {fmtDate(l.created_at, when)}{l.note && <> · {l.note}</>}{l.revoked_at && <Pill className="ml-2">withdrawn</Pill>}</div>
                {!l.revoked_at && <ActForm action={revokeInviteAction} submit="Withdraw" tone="line" follow={false} className="ops-danger" confirm="Withdraw this invite link? Anyone holding it can no longer join with it."><input type="hidden" name="linkId" value={l.id} /></ActForm>}
              </div>
              {l.uses.length > 0 && (
                <ul className="mt-2 grid gap-1 text-[12.5px] text-ink-2">
                  {l.uses.map((u, i) => <li key={u.company_id ?? `${u.email}-${i}`}>{u.company_id ? <><Link className="underline" href={`/ops/members/${u.company_id}`}>{u.name}</Link> (@{u.handle}, {u.email}) · {u.state}</> : <>{u.email} · joined with no company yet</>} · {u.acts} act{u.acts === 1 ? "" : "s"} since {fmtDate(u.at, when)}</li>)}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </Room>
  );
}
