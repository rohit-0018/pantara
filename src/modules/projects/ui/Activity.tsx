// The project's Activity: one line for each thing done on it, newest first, twenty at a time (client call 2026-12-07).
import Link from "next/link";
import { fmtDateTime, type Fmt } from "@/core/when";
import type { ActivityRow } from "../activity-queries";

const MORE = "tap-44 inline-flex items-center min-h-11 text-[13.5px] font-semibold text-brand-ink hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ink";

export function Activity({ code, rows, older, paged, tz }: { code: string; rows: ActivityRow[]; older: string | null; /** an older page is showing */ paged: boolean; tz: Fmt }) {
  return (
    <div className="grid gap-2">
      {rows.length === 0 && <p className="text-[14px] text-ink-2">Nothing yet</p>}
      <ol className="grid">
        {rows.map((r) => (
          <li key={r.id} className="grid gap-x-4 gap-y-0.5 py-2.5 border-b border-line last:border-0 text-[14px] md:grid-cols-[150px_minmax(0,1fr)_auto] md:items-baseline">
            <time dateTime={r.at.toISOString()} className="text-[13px] text-ink-3 tabular-nums">{fmtDateTime(r.at, tz)}</time>
            <span className="min-w-0 break-words text-ink"><b className="font-semibold">{r.says}</b>{r.about && <> · {r.href ? <Link href={r.href} className="hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ink">{r.about}</Link> : r.about}</>}</span>
            <span className="text-[13px] text-ink-2">{r.who}</span>
          </li>
        ))}
      </ol>
      {(older || paged) && (
        <div className="flex gap-5">
          {paged && <Link href={`/projects/${code}#activity`} className={MORE}>Newest</Link>}
          {older && <Link href={`/projects/${code}?log=${encodeURIComponent(older)}#activity`} className={MORE}>Older</Link>}
        </div>
      )}
    </div>
  );
}
