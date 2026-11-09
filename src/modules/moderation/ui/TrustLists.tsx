// Trust & Safety's two lists for the viewer's company (pantara1 /trust): the disputes it is a side of, and the reports it filed.
import Link from "next/link";
import { Band, Code, Money } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { stateWord } from "@/ui/labels";
import { fmtDate } from "@/core/when";
import { shortRef } from "@/core/ids";
import { Faced } from "@/ui/FaceName";
import type { Fmt } from "@/core/when";
import type { DisputeRow } from "@/modules/jobs/dispute-queries";

const DECIDED: Record<string, string> = { release: "Paid to the side that did the work", refund: "Refunded to the poster", split: "Split between the two sides" };

export function Disputes({ rows, f }: { rows: DisputeRow[]; f: Fmt }) {
  const open = rows.filter((r) => !r.decidedAt).length;
  return (
    <Band title="Your disputes" count={rows.length} sub={open ? `${open} waiting on a person` : undefined} hue="var(--color-disputed)" id="disputes">
      {rows.length === 0 ? <EmptyState wide title="No disputes" what="A delivered job either side disagrees about lands here, with the money it holds frozen until a person decides." /> : (
        <ul className="grid gap-2">
          {rows.map((r) => (
            <li key={r.code} className="rounded-[20px] bg-sunk px-4 py-3.5 grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-5" style={{ boxShadow: `inset 5px 0 0 ${r.decidedAt ? "var(--color-verified)" : "var(--color-disputed)"}`, background: r.decidedAt ? undefined : "var(--color-disputed-room)" }}>
              <div className="grid gap-1 min-w-0">
                <Link href={`/jobs/${r.code}`} className="flex items-baseline gap-2 min-w-0 hover:underline"><Code>{r.code}</Code><span className="font-semibold text-[14.5px] truncate">{r.title}</span></Link>
                <p className="text-[13px] text-ink-2">
                  {r.raisedByUs ? "You raised it" : "Raised against you"} on {fmtDate(r.raisedAt, f)}
                  {r.other && <> · {r.raisedByUs ? "against" : "by"} <Link href={`/record/${r.other.handle}`} className="underline"><Faced face={r.other.face}>{r.other.name}</Faced></Link></>}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-x-5 gap-y-0.5 text-[12.5px] md:text-right">
                <dt className="text-ink-2">Money held</dt>
                <dd className="font-semibold">{r.heldMinor !== null ? <Money minor={r.heldMinor} currency={r.currency} size={13.5} exact /> : "None through Pantara"}</dd>
                <dt className="text-ink-2">Decided by</dt>
                <dd className="font-semibold">{r.decidedAt ? `A person, ${fmtDate(r.decidedAt, f)}` : "Nobody yet"}</dd>
                {r.decidedAt && r.decision && <dd className="col-span-2 text-ink-2">{DECIDED[r.decision] ?? r.decision}</dd>}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </Band>
  );
}

type Report = { id: string; kind: string; reason: string; state: string; decision: string | null; created_at: Date; decided_at: Date | null; subjectName: string | null; subjectHandle: string | null; subjectFace?: string | null; appeal_decision: string | null };
const ABOUT: Record<string, string> = { post: "A post", conversation: "A conversation", job: "A job", company: "A company" };

export function Reports({ rows, f, companyId }: { rows: Report[]; f: Fmt; companyId: string }) {
  return (
    <Band title="Reports you filed" count={rows.length} id="reports">
      {rows.length === 0 ? <EmptyState wide title="No reports" what="A report you file from a record, a post, a conversation or the form on this page is followed here." /> : (
        <ul className="grid gap-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-[20px] bg-sunk px-4 py-3.5 pl-5 grid gap-1" style={{ boxShadow: `inset 5px 0 0 ${r.decision ? "var(--color-verified)" : "var(--color-open)"}` }}>
              <div className="flex items-baseline gap-2 flex-wrap text-[14px]">
                <span className="font-semibold">{r.subjectHandle && r.kind === "company" ? <Link href={`/record/${r.subjectHandle}`} className="hover:underline"><Faced face={r.subjectFace}>{r.subjectName}</Faced></Link> : `${ABOUT[r.kind] ?? r.kind}${r.subjectName ? ` by ${r.subjectName}` : ""}`}</span>
                <Link href={`/help?for=${companyId}#${shortRef("RP", r.id)}`} className="font-mono text-[12px] text-ink-3 hover:underline">{shortRef("RP", r.id)}</Link>
                <span className="ml-auto text-[12.5px] font-semibold">{r.decision ? stateWord("decision", r.appeal_decision === "upheld" ? "overturned" : r.decision) : stateWord("report", r.state)}</span>
              </div>
              <p className="text-[13px] text-ink-2 line-clamp-2">{r.reason}</p>
              <p className="text-[12px] text-ink-3">Filed {fmtDate(r.created_at, f)}{r.decided_at ? ` · decided ${fmtDate(r.decided_at, f)}` : " · a person reads it"}</p>
            </li>
          ))}
        </ul>
      )}
    </Band>
  );
}
