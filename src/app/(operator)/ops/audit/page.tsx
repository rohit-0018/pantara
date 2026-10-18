import { viewer } from "@/core/session";
import { actionWords, dataWords, stateWord } from "@/ui/labels";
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
        // on a phone each row stacks into a card, so the page never scrolls sideways; codes never break (26 V-1); the act's key is
        // a tooltip and its fields are words, not a dump (26 V-21)
        <table className="mt-5 w-full text-[13px] max-md:block">
          <thead className="max-md:hidden"><tr className="text-left text-ink-3"><th className="py-1 pr-3">When</th><th className="pr-3">Who</th><th className="pr-3">Action</th><th className="pr-3">Subject</th><th>Reason</th></tr></thead>
          <tbody className="max-md:grid max-md:gap-2">{rows.map((r) => {
            const extra = r.reason ?? dataWords(r.data);
            return (
              <tr key={r.id} className="border-t border-line align-top max-md:grid max-md:gap-0.5 max-md:py-2">
                <td className="py-1.5 pr-3 whitespace-nowrap max-md:p-0 max-md:text-ink-3 max-md:text-[12px]">{fmtDateTime(r.at, when)}</td>
                <td className="pr-3 max-md:p-0 [overflow-wrap:anywhere]">{r.actor_name ?? r.actor_email}</td>
                <td className="pr-3 max-md:p-0 font-semibold md:font-normal" title={r.action}>{actionWords(r.action)}</td>
                <td className="pr-3 max-md:p-0">{stateWord("subject", r.subject_type)} <Mono className="whitespace-nowrap">{shortRef(({ report: "RP", hold: "HD", ticket: "TK", company: "CO", fault: "FT", plan: "PL", invite: "IN", subscription: "SB" } as Record<string, string>)[r.subject_type] ?? r.subject_type.slice(0, 2).toUpperCase(), r.subject_id)}</Mono></td>
                <td className="max-md:p-0 text-ink-2 [overflow-wrap:anywhere]">{extra}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
    </Room>
  );
}
