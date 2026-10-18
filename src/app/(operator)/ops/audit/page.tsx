import { viewer } from "@/core/session";
import { actionWords } from "@/ui/labels";
import { shortRef } from "@/core/ids";
import { fmtDateTime } from "@/core/when";
import { auditLog } from "@/modules/admin/queries";
import { Room, Display, Lead, Mono } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Audit log" };

export default async function Audit() {
  await operatorOnly();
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
            <tr key={r.id} className="border-t border-line align-top"><td className="py-1.5 pr-3 whitespace-nowrap">{fmtDateTime(r.at, when)}</td><td className="pr-3">{r.actor_name ?? r.actor_email}</td><td className="pr-3">{actionWords(r.action)}<div className="text-[11px] text-ink-3"><Mono>{r.action}</Mono></div></td><td className="pr-3">{r.subject_type} <Mono>{shortRef(({ report: "RP", hold: "HD", ticket: "TK", company: "CO", fault: "FT", plan: "PL", invite: "IN", subscription: "SB" } as Record<string, string>)[r.subject_type] ?? r.subject_type.slice(0, 2).toUpperCase(), r.subject_id)}</Mono></td><td>{r.reason ?? (r.data && Object.keys(r.data as object).length ? <span className="text-ink-3">{Object.entries(r.data as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}</span> : "")}</td></tr>
          ))}</tbody>
        </table>
      )}
    </Room>
  );
}
