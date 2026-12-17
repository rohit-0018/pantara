// Who's on it (Checklist 49): the owner as CEO, Pantara AI, the team with their roles, and every company working on the project now,
// each with their record. Server component.
import Link from "next/link";
import type { WhoRow } from "../who-queries";

export const whoLine = (rows: WhoRow[]) => { const working = rows.filter((r) => r.role === "Working now").length; return `${rows.length} on it${working ? ` · ${working} ${working === 1 ? "company" : "companies"} working now` : ""}`; };

export function WhoOnIt({ rows }: { rows: WhoRow[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {rows.map((r) => (
        <li key={r.key} className="grid gap-0.5 rounded-[12px] bg-paper px-3.5 py-2.5 min-w-0">
          <span className="flex items-center gap-2 min-w-0">
            {r.href ? <Link href={r.href} className="font-semibold text-[14px] text-ink hover:underline truncate">{r.name}</Link> : <b className="font-semibold text-[14px] text-ink truncate">{r.name}</b>}
            {r.score !== null && <span className="shrink-0 rounded-[6px] px-1.5 py-[1px] text-[10.5px] font-bold" style={{ background: "var(--color-gold-lit)", color: "var(--color-gold-deep)" }} title="Their Trust Score">{r.score}</span>}
          </span>
          <span className="text-[12px] font-semibold text-ink-2">{r.role}</span>
          <span className="text-[12px] text-ink-3">{r.does}</span>
        </li>
      ))}
    </ul>
  );
}
