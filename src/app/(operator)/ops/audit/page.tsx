import { viewer } from "@/core/session";
import { actionWords, dataWords, stateWord } from "@/ui/labels";
import { shortRef } from "@/core/ids";
import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import Form from "next/form";
import { auditPage } from "@/modules/admin/queries";
import { Room, Display, Lead, Mono, Input } from "@/ui/prim";
import { readParams } from "@/core/params";
import { EmptyState } from "@/ui/EmptyState";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Audit log" };

export default async function Audit({ searchParams }: { searchParams: Promise<{ who?: string; action?: string; subject?: string; before?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await readParams(searchParams);
  // paged and filtered, so an action older than one screen is still reachable (27 S-15)
  const { rows, next } = await auditPage({ who: sp.who, action: sp.action, subject: sp.subject, before: sp.before });
  const filters = { who: sp.who, action: sp.action, subject: sp.subject };
  const filtered = Object.values(filters).some(Boolean);
  const older = next ? `/ops/audit?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) as Record<string, string>), before: next })}` : null;
  return (
    <Room>
      <Display>Audit log</Display>
      <Lead className="mt-2">Every administrative action, naming who did it and when. Rows are never edited or deleted.</Lead>
      <Form action="/ops/audit" scroll={false} role="search" className="mt-4 flex gap-2 flex-wrap items-end">
        <label className="grid gap-1 text-[12.5px] text-ink-2">Who<Input name="who" defaultValue={sp.who ?? ""} placeholder="Operator email or name" className="w-[min(220px,80vw)]" /></label>
        <label className="grid gap-1 text-[12.5px] text-ink-2">Action<Input name="action" defaultValue={sp.action ?? ""} placeholder="e.g. setMemberState" className="w-[min(200px,80vw)]" /></label>
        <label className="grid gap-1 text-[12.5px] text-ink-2">Subject<Input name="subject" defaultValue={sp.subject ?? ""} placeholder="An id, or company, report, hold…" className="w-[min(240px,80vw)]" /></label>
        <button className="h-11 shrink-0 rounded-full bg-ink text-paper px-5 text-[13px] font-semibold" type="submit">Find</button>
        {(filtered || sp.before) && <Link href="/ops/audit" scroll={false} className="text-[13px] underline self-center">Newest, unfiltered</Link>}
      </Form>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title={filtered ? "No action matches" : "Nothing yet"} what={filtered ? "Nothing in the log matches these filters. Loosen one, or clear them." : "The first operator action writes the first row."} /></div> : (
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
                <td className="pr-3 max-md:p-0 font-semibold md:font-normal" title={r.action}>{actionWords(r.action, r.data)}</td>
                <td className="pr-3 max-md:p-0">{stateWord("subject", r.subject_type)} <Mono className="whitespace-nowrap">{shortRef(({ report: "RP", hold: "HD", ticket: "TK", company: "CO", fault: "FT", plan: "PL", invite: "IN", subscription: "SB", society: "RM" } as Record<string, string>)[r.subject_type] ?? r.subject_type.slice(0, 2).toUpperCase(), r.subject_id)}</Mono></td>
                <td className="max-md:p-0 text-ink-2 [overflow-wrap:anywhere]">{extra}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
      {older && <p className="mt-4"><Link href={older} className="text-[13px] font-semibold underline">Older actions →</Link></p>}
    </Room>
  );
}
