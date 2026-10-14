import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { auditLog } from "@/modules/admin/queries";
import { Room, Display, Lead, Mono } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Audit log" };

export default async function Audit() {
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const rows = await auditLog();
  return (
    <Room>
      <Display>Audit log</Display>
      <Lead className="mt-2">Every administrative action, naming who did it and when. Rows are never edited or deleted.</Lead>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="Nothing yet" what="The first operator action writes the first row." /></div> : (
        <table className="mt-5 w-full text-[13px]">
          <thead><tr className="text-left text-ink-3"><th className="py-1 pr-3">When</th><th className="pr-3">Who</th><th className="pr-3">Action</th><th className="pr-3">Subject</th><th>Reason</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-line align-top"><td className="py-1.5 pr-3 whitespace-nowrap">{fmtDateTime(r.at, when)}</td><td className="pr-3">{r.actor_name ?? r.actor_email}</td><td className="pr-3"><Mono>{r.action}</Mono></td><td className="pr-3">{r.subject_type} <Mono>{r.subject_id.slice(-8)}</Mono></td><td>{r.reason ?? <span className="text-ink-3">{JSON.stringify(r.data)}</span>}</td></tr>
          ))}</tbody>
        </table>
      )}
    </Room>
  );
}
