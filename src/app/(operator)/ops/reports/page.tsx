import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { reportsQueue } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Field, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { takeReportAction, decideReportAction } from "@/app/_actions/ops";
import { decideAppealAction } from "@/app/_actions/moderation";
import { stateWord } from "@/ui/labels";
import { shortRef } from "@/core/ids";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Reports" };

export default async function Reports() {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const q = await reportsQueue();
  return (
    <div className="grid gap-5">
      <Room>
        <Display>Reports and appeals</Display>
        <Lead className="mt-2">One queue. Every decision records who made it and why, and the reporter is told.</Lead>
        {q.reports.length === 0 ? <div className="mt-5"><EmptyState title="Nothing reported" what="Reports from the feed, records, conversations and jobs land here." /></div> : (
          <div className="grid gap-2 mt-5">{q.reports.map((r) => (
            <Card key={r.id} tone="sunk" className={`ops-st ops-st-${r.decision ? "ok" : "hot"} py-3 text-[13.5px]`}>
              <div><Pill>{stateWord("report", r.state)}</Pill> <Mono>{shortRef("RP", r.id)}</Mono> · <b>{r.kind}</b> · by {r.by_name} · {fmtDateTime(r.created_at, when)}{r.owner_email && <> · handled by {r.owner_email}</>}</div>
              <p className="mt-1">{r.reason}</p>
              {r.evidence && <p className="mt-1 text-[12.5px] text-ink-3 whitespace-pre-wrap">{typeof r.evidence === "string" ? r.evidence : Object.values(r.evidence as Record<string, unknown>).filter((v) => typeof v === "string").join(" · ")}</p>}
              {r.decision ? <p className="mt-1 text-ink-2">Decided: {stateWord("decision", r.decision)} · {r.decision_reason}</p> : (
                <div className="mt-2 flex gap-2 flex-wrap items-start">
                  {(r.state === "open" || r.state === "appealed") && <ActForm action={takeReportAction} submit="Take it" tone="line" follow={false}><input type="hidden" name="reportId" value={r.id} /></ActForm>}
                  <ActForm action={decideReportAction} submit="Decide" tone="dark" follow={false} className="flex gap-2 items-end flex-wrap"><input type="hidden" name="reportId" value={r.id} /><Field label="Decision"><Select name="decision"><option value="upheld">{r.kind === "post" ? "upheld · the post is removed" : r.kind === "claim" ? "upheld · the line is proven false; whoever confirmed it loses what it gave and can't vouch for a year" : "upheld · the company is restricted"}</option><option value="dismissed">dismissed · nothing changes; the reporter is told</option></Select></Field><Field label="Reason"><Textarea name="reason" rows={1} required /></Field></ActForm>
                </div>
              )}
            </Card>
          ))}</div>
        )}
      </Room>
      {q.appeals.length > 0 && <Room><Meta>Appeals · {q.appeals.length}</Meta><div className="mt-2 grid gap-2">{q.appeals.map((a) => <Card key={a.id} tone="sunk" className="py-3 text-[13.5px]"><div><Pill>{stateWord("appeal", a.state)}{a.decision && ` · ${stateWord("decision", a.decision)}`}</Pill> <b>{a.by_name}</b> · {a.about} · {fmtDateTime(a.created_at, when)}</div><p className="mt-1">{a.body}</p>{a.state !== "decided" && <ActForm action={decideAppealAction} submit="Decide" tone="dark" follow={false} className="mt-2 flex gap-2 items-end flex-wrap"><input type="hidden" name="appealId" value={a.id} /><Field label="Decision"><Select name="decision"><option value="upheld">upheld · the decision is reversed</option><option value="dismissed">dismissed · the decision stands; the appellant is told</option></Select></Field><Field label="Reason"><Textarea name="reason" rows={1} required /></Field></ActForm>}</Card>)}</div></Room>}
    </div>
  );
}
