import Link from "next/link";
import { roomsAdrift } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Pill, Field, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { stateWord } from "@/ui/labels";
import { transferRoomAction } from "@/app/_actions/ops-rooms";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Rooms" };

// A room is never left ownerless (SPEC §Societies L331): when the company running it stops acting, an admin takes over on its own; a room
// with no admin to take it lands here, and an operator hands it to one of its members (27 S-6)
export default async function Rooms() {
  await operatorOnly();
  const rooms = await roomsAdrift();
  return (
    <Room>
      <Display>Rooms</Display>
      <Lead className="mt-2">Rooms whose running company is suspended, removed or closed, with no admin to take over. Nobody can admit, refuse or remove anybody in them until you hand the running to a member.</Lead>
      {rooms.length === 0 ? <div className="mt-5"><EmptyState title="Every room has somebody running it" what="When a company that runs a room stops acting, its longest-standing admin takes over. A room with no admin appears here." /></div> : (
        <div className="grid gap-3 mt-5">
          {rooms.map((r) => (
            <Card key={r.id} tone="sunk" className="grid gap-3 text-[13px]">
              <div className="flex gap-x-3 gap-y-1 flex-wrap items-center">
                <Link href={`/societies/${r.slug}`} className="font-semibold text-[14px] underline">{r.name}</Link>
                <span>run by <Link href={`/ops/members/${r.owner_handle}`} className="underline">{r.owner_name}</Link> <Pill>{stateWord("company", r.owner_state)}</Pill></span>
                <span className="text-ink-3">{r.member_count} {r.member_count === 1 ? "member" : "members"}{r.waiting ? ` · ${r.waiting} ${r.waiting === 1 ? "application waits" : "applications wait"} on a runner` : ""}</span>
              </div>
              {r.members.length === 0 ? <p className="text-ink-2">No live member is left to run it.</p> : (
                <ActForm action={transferRoomAction} submit="Hand the room over" tone="dark" className="grid md:grid-cols-[240px_1fr] gap-3">
                  <input type="hidden" name="societyId" value={r.id} />
                  <Field label="To the member"><Select name="companyId" defaultValue={r.members[0]!.company_id}>{r.members.map((m) => <option key={m.company_id} value={m.company_id}>{m.name} (@{m.handle}){m.role !== "member" ? ` · ${m.role}` : ""}</option>)}</Select></Field>
                  <Field label="Reason (kept in the audit log, shown to them)"><Textarea name="reason" rows={2} minLength={3} maxLength={1000} required /></Field>
                </ActForm>
              )}
            </Card>
          ))}
        </div>
      )}
    </Room>
  );
}
