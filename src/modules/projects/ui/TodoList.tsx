// The to-do list (Checklist 46): everything that needs the owner, each with its options, Pantara AI's recommendation, the cost, the
// deadline and one-tap answers; "You" jobs come with their forms and links ready. Server component.
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import type { Todo } from "../todo-queries";

const KIND: Record<Todo["kind"], string> = { decide: "Decision", sign_off: "Sign-off", route: "Nobody took it", yours: "Only you", rule: "Approval", repeat: "Approval", idea: "Approval", suggested: "Suggested job", failed: "Needs a retry", price: "Needs a price" };

export function TodoList({ items, tz, showProject = false }: { items: Todo[]; tz: Fmt; showProject?: boolean }) {
  if (!items.length) return <p className="text-[13px] text-ink-2">Nothing needs you. Pantara tells you here, by email and on Telegram when something does.</p>;
  return (
    <ul className="grid gap-2.5">
      {items.map((t) => (
        <li key={t.key} data-todo={t.kind} className="grid gap-2 rounded-[14px] border border-line bg-surface p-3.5 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="grid gap-0.5 min-w-0">
              <span className="text-[11.5px] font-semibold text-ink-3">{KIND[t.kind]}{showProject && <> · <Link href={`/projects/${t.projectCode}`} className="hover:underline">{t.projectTitle}</Link></>}</span>
              <b className="text-[14.5px] font-semibold text-ink [overflow-wrap:anywhere]">{t.title}</b>
            </div>
            <span className="text-[12px] text-ink-3 text-right">{t.cost && <span className="block font-semibold text-ink-2">{t.cost}</span>}{t.deadline && <span className="block">By {fmtDate(t.deadline, tz)}</span>}</span>
          </div>
          <p className="text-[13px] text-ink-2">{t.about}</p>
          {t.options.length > 1 && <p className="text-[12.5px] text-ink-3">Options: {t.options.join(" · ")}</p>}
          {t.recommendation && <p className="text-[12.5px]"><span className="font-semibold">Pantara AI recommends:</span> {t.recommendation}</p>}
          {(t.readyNotes?.length || t.ready?.length) ? (
            <div className="grid gap-1 rounded-[10px] bg-paper px-3 py-2 text-[12.5px]">
              {t.readyNotes?.length ? <span>Have ready: {t.readyNotes.join("; ")}</span> : null}
              {t.ready?.length ? <span className="flex flex-wrap gap-x-3">{t.ready.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="underline underline-offset-2">{l.label}</a>)}</span> : null}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {t.answers.map((a) => <Link key={a.label} href={a.href} className={`rounded-full px-3 py-1 text-[12.5px] font-semibold border ${a.recommended ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}>{a.label}</Link>)}
          </div>
        </li>
      ))}
    </ul>
  );
}
