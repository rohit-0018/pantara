import { reportsQueue } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Field, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { takeReportAction, decideReportAction } from "@/app/_actions/ops";

export const metadata = { title: "Reports" };

export default async function Reports() {
  const q = await reportsQueue();
  return (
    <div className="grid gap-5">
      <Room>
        <Display>Reports and appeals</Display>
        <Lead className="mt-2">One queue. Every decision records who made it and why, and the reporter is told.</Lead>
        {q.reports.length === 0 ? <div className="mt-5"><EmptyState title="Nothing reported" what="Reports from the feed, records, conversations and jobs land here." /></div> : (
          <div className="grid gap-2 mt-5">{q.reports.map((r) => (
            <Card key={r.id} tone="sunk" className="py-3 text-[13.5px]">
              <div><Pill>{r.state}</Pill> <b>{r.kind}</b> <Mono>{r.subject_id.slice(-8)}</Mono> · by {r.by_name} · {new Date(r.created_at).toLocaleString("en-GB")}{r.owner_email && <> · owner {r.owner_email}</>}</div>
              <p className="mt-1">{r.reason}</p>
              {r.evidence && <pre className="mt-1 text-[12px] text-ink-3 whitespace-pre-wrap">{JSON.stringify(r.evidence)}</pre>}
              {r.decision ? <p className="mt-1 text-ink-2">Decided: {r.decision} · {r.decision_reason}</p> : (
                <div className="mt-2 flex gap-2 flex-wrap items-start">
                  {(r.state === "open" || r.state === "appealed") && <ActForm action={takeReportAction} submit="Take it" tone="line" follow={false}><input type="hidden" name="reportId" value={r.id} /></ActForm>}
                  <ActForm action={decideReportAction} submit="Decide" tone="dark" follow={false} className="flex gap-2 items-end flex-wrap"><input type="hidden" name="reportId" value={r.id} /><Field label="Decision"><Select name="decision"><option value="upheld">upheld (a post is removed)</option><option value="dismissed">dismissed</option></Select></Field><Field label="Reason"><Textarea name="reason" rows={1} required /></Field></ActForm>
                </div>
              )}
            </Card>
          ))}</div>
        )}
      </Room>
      {q.appeals.length > 0 && <Room><Meta>Appeals</Meta><ul className="mt-2 grid gap-1 text-[13px]">{q.appeals.map((a) => <li key={a.id}><Pill>{a.state}</Pill> {a.by_name} · {a.about} · {a.body}</li>)}</ul></Room>}
    </div>
  );
}
