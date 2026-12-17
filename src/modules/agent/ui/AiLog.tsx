// Pantara AI's log on the project page (Checklist Part 5 item 62): each thing it did, newest first, with what allowed it (a Rule, someone's
// yes, or its own draft) and an Undo where one exists. And its daily watch (items 54-56): what it read from each source, what it made of
// it and how sure it is, a site it could not read said as "Couldn't read". Server component; Undo is an ActForm.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import { undoAiActionAction } from "@/app/_actions/agent";
import type { AiLogRow } from "../ai-log-queries";
import { SOURCE_LABEL, STATE_LABEL, SURE_WORDS, type Watched } from "../watch";

type Gate = { ok: true } | { ok: false; why: string };

export function AiLog({ rows, canUndo, gate, tz }: { rows: AiLogRow[]; canUndo: boolean; gate: Gate; tz: Fmt }) {
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-ink-2">Everything Pantara AI did for this project, and what allowed it. It never signs for you, never spends beyond your limits, never files legal or tax documents you did not approve, never takes on or lets go of staff, and never does what cannot be undone without your yes.</p>
      {rows.length === 0 && <p className="text-[14px] text-ink-2">Nothing yet</p>}
      {!gate.ok && rows.some((r) => r.canUndo) && <WhyNot why={gate.why} />}
      <ol className="grid gap-2">
        {rows.map((r) => (
          <li key={r.id} className="grid gap-0.5 rounded-[14px] border border-line bg-paper p-3 text-[13px]">
            <span className="text-ink font-semibold [overflow-wrap:anywhere]">{r.href ? <Link href={r.href} className="hover:underline underline-offset-2">{r.says}</Link> : r.says}</span>
            <span className="text-ink-3">{r.allowed} · {fmtDateTime(r.at, tz)}</span>
            {r.undone ? <span className="text-ink-3">Undone{r.undone.by ? ` by ${r.undone.by}` : ""} · {fmtDate(r.undone.at, tz)}</span>
              : r.canUndo && canUndo && <ActForm gate={gate} action={undoAiActionAction} submit="Undo" tone="quiet" follow={false} className="[&>div]:mt-0 justify-self-start"><input type="hidden" name="actionId" value={r.id} /></ActForm>}
          </li>
        ))}
      </ol>
    </div>
  );
}

const STATE_TONE: Record<string, string> = { read: "text-ink", old: "text-ink-2", couldnt_read: "text-ink-2", not_connected: "text-ink-3", no_numbers: "text-ink-3" };

export function AiWatch({ w, tz }: { w: (Watched & { at: Date }) | null; tz: Fmt }) {
  if (!w) return <p className="text-[14px] text-ink-2">Pantara AI looks at your connected accounts and its own checks once a day. The first look lands here tomorrow morning.</p>;
  return (
    <div className="grid gap-3 text-[13px]">
      <p className="text-ink-3">Looked on {fmtDate(w.at, tz)}. It only tells you what it saw; it never acts on a note it is not sure of.</p>
      <ul className="grid gap-1.5">
        {w.readings.map((r) => (
          <li key={r.source} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-x-3">
            <span className="font-semibold text-ink">{SOURCE_LABEL[r.source]}<span className="block text-[11.5px] font-semibold text-ink-3">{STATE_LABEL[r.state]}</span></span>
            <span className={STATE_TONE[r.state] ?? "text-ink-2"}>{r.href ? <Link href={r.href} className="hover:underline underline-offset-2">{r.says}</Link> : r.says}</span>
          </li>
        ))}
      </ul>
      {w.thoughts.length > 0 && <div className="grid gap-1.5"><span className="text-[12px] font-semibold text-ink-3">What it makes of them</span>
        <ul className="grid gap-1.5">{w.thoughts.map((t) => (
          <li key={t.key} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="rounded-full border border-line px-2 py-[1px] text-[11.5px] font-semibold">{SURE_WORDS[t.sure]}</span>
            <span className="text-ink">{t.says}</span><span className="text-ink-3">{t.evidence}</span>
          </li>))}</ul></div>}
    </div>
  );
}
