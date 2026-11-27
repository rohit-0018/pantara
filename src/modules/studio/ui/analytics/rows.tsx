// The rows behind a figure, one list cut by hairlines (2026-11-25): a colour key (a small rounded square), the name over its detail, the
// figure; a row that goes somewhere carries a chevron. Shared by the analytics sheet and the Insights page. Server-safe.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import type { Row } from "./types";

export function RowLine({ r }: { r: Row }) {
  const body = (
    <>
      <span aria-hidden className="mt-1.5 size-2.5 rounded-[3px]" style={{ background: r.color ?? "var(--color-ink-4)" }} />
      <span className="min-w-0 grid gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-ink">{r.label}</span>
        {r.sub && <span className="truncate text-[12px] text-ink-3">{r.sub}</span>}
      </span>
      <span className="grid justify-items-end gap-0.5 text-right">
        {r.value && <span className="text-[13px] font-semibold text-ink tabular-nums whitespace-nowrap">{r.value}</span>}
        {r.tag && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{r.tag}</span>}
      </span>
    </>
  );
  return (
    <li>
      {r.href
        ? <Link href={r.href} className="group grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start gap-3 bg-surface px-4 py-3 transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">{body}<Icon name="chevron" size={13} className="mt-1 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" /></Link>
        : <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 bg-surface px-4 py-3">{body}</div>}
    </li>
  );
}

/** The house's hairline list. */
export const LIST = "grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]";

export function Rows({ rows, empty }: { rows: Row[]; empty?: string }) {
  return rows.length
    ? <ul className={LIST}>{rows.map((r, i) => <RowLine key={`${r.label}-${i}`} r={r} />)}</ul>
    : <p className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-3">{empty ?? "Nothing here."}</p>;
}
