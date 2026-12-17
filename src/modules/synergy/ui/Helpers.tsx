// On each plan and brick of a project (Checklist 93.3): the people the owner already knows who could do or supply it, with why, and one
// tap to add them to the plan's row or invite them to the open job. Links found from the plan itself and still private come first, for
// the owner to show or keep.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { inviteAction } from "@/app/_actions/jobs";
import { addToPlanAction } from "@/app/_actions/synergy";
import { LinkCard } from "./LinkCard";
import type { BrickHelpers, LinkView } from "../queries";

type Gate = { ok: true } | { ok: false; why: string };

/** The fold's one line: how many pieces have someone you know for them. */
export function helpersLine(rows: BrickHelpers[], hidden: number): string {
  const n = rows.length;
  if (!n && !hidden) return "Nobody you know fits a piece yet";
  return [n ? `${n} ${n === 1 ? "piece has" : "pieces have"} someone you know` : "", hidden ? `${hidden} private ${hidden === 1 ? "link" : "links"} to look at` : ""].filter(Boolean).join(" · ");
}

export function Helpers({ rows, hidden = [], gate }: { rows: BrickHelpers[]; hidden?: LinkView[]; gate: Gate }) {
  if (!rows.length && !hidden.length) return <p className="text-[13.5px] text-ink-2">Nobody you know fits a piece of this project yet. <Link className="underline" href="/network/links#add">Add the people you know</Link> and it is checked again.</p>;
  return (
    <div className="grid gap-4">
      {hidden.length > 0 && (
        <div className="grid gap-2">
          <p className="text-[13px] text-ink-2">Found from this project&apos;s private plans. Nobody else sees them until you show one.</p>
          <div className="grid gap-3 md:grid-cols-2 items-start">{hidden.slice(0, 4).map((l) => <LinkCard key={l.id} link={l} gate={gate} />)}</div>
        </div>
      )}
      <ul className="grid gap-3">
        {rows.map((b) => (
          <li key={`${b.planId ?? b.jobCode}:${b.seq ?? ""}:${b.title}`} className="rounded-[16px] bg-sunk px-4 py-3 grid gap-2">
            <div className="flex gap-2 flex-wrap items-baseline justify-between">
              <span className="font-semibold text-[14px]">{b.title}</span>
              <span className="text-[12px] text-ink-3">{b.fieldName}{b.jobCode ? ` · ${b.jobCode}` : " · not posted yet"}</span>
            </div>
            <ul className="grid gap-1.5">
              {b.helpers.map((h) => (
                <li key={h.companyId} className="flex gap-x-3 gap-y-1 flex-wrap items-center text-[13px]">
                  <Link className="underline font-semibold" href={`/record/${h.handle}`}>{h.name}</Link>
                  <span className="text-ink-2">{h.says}{h.added && h.metAt ? ` · you met at ${h.metAt}` : ""}</span>
                  {b.planId && b.seq !== null && (
                    <ActForm gate={gate} action={addToPlanAction} submit="Offer it to them first" tone="quiet" className="ml-auto">
                      <input type="hidden" name="row" value={`${b.planId}:${b.seq}`} /><input type="hidden" name="companyId" value={h.companyId} />
                    </ActForm>
                  )}
                  {b.jobId && (
                    <ActForm gate={gate} action={inviteAction} submit="Invite them" tone="quiet" className="ml-auto">
                      <input type="hidden" name="jobId" value={b.jobId} /><input type="hidden" name="companyId" value={h.companyId} />
                    </ActForm>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
