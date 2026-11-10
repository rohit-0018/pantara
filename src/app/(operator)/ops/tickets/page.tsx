import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { ticketsForOps } from "@/modules/support/queries";
import { Room, Display, Lead, Card, Pill, Field, Textarea, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { ticketReplyAction, ticketCloseAction } from "@/app/_actions/ops";
import { stateWord } from "@/ui/labels";
import { readParams } from "@/core/params";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Tickets" };

export default async function Tickets({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await readParams(searchParams);
  const state = sp.state === "answered" || sp.state === "closed" ? sp.state : sp.state === "all" ? undefined : "open";
  const rows = await ticketsForOps(state);
  return (
    <Room>
      <Display>Support tickets</Display>
      <Lead className="mt-2">One queue behind the support address. Every answer is mailed to the person and kept as an event.</Lead>
      <nav className="mt-3 flex gap-2 text-[12.5px]">{["open", "answered", "closed", "all"].map((s) => <Link key={s} href={`/ops/tickets?state=${s}`} scroll={false} className={`rounded-full px-3 py-1 ${(sp.state ?? "open") === s ? "bg-line" : "bg-sunk"}`}>{s}</Link>)}</nav>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="Queue empty" what="Tickets arrive from /help, with the fault code attached when there is one." /></div> : (
        <div className="grid gap-2 mt-5">
          {rows.map((t) => (
            <Card key={t.id} tone="sunk" className={`ops-st ops-st-${t.state === "closed" ? "off" : t.state === "answered" ? "ok" : "hot"} py-3 text-[13px]`}>
              <div><Mono className="font-semibold whitespace-nowrap">{t.reference}</Mono> · <b>{t.subject}</b> · {t.person_name ?? t.email} ({t.email}) · {fmtDateTime(t.created_at, when)} <Pill className="ml-1">{stateWord("ticket", t.state)}</Pill>{t.fault_code && <Link href={`/ops/faults?code=${t.fault_code}`} className="ml-2 underline">{t.fault_code}</Link>}</div>
              <p className="mt-2 whitespace-pre-wrap text-ink-2">{t.body}</p>
              {t.state !== "closed" && (
                <div className="mt-3 flex gap-3 flex-wrap items-start">
                  <ActForm action={ticketReplyAction} submit="Send answer" tone="dark" follow={false} className="grid gap-2 flex-1 basis-[320px]">
                    <input type="hidden" name="ticketId" value={t.id} />
                    <Field label="Answer"><Textarea name="body" rows={3} maxLength={5000} required /></Field>
                    <label className="text-[12.5px] flex gap-2 items-center"><input type="checkbox" name="close" /> close after sending</label>
                  </ActForm>
                  <ActForm action={ticketCloseAction} submit="Close without answer" tone="line" follow={false} className="ops-danger"><input type="hidden" name="ticketId" value={t.id} /></ActForm>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </Room>
  );
}
