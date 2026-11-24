// Home's list of what needs the member (Kirill's review, 2026-11-22: "surface overdue items"): what is late, the moves that are the member's,
// what falls due this week, then unread messages, notices and money owed, in the order assistant/home.ts gives. One panel cut by hairlines,
// two to a row on a wide screen (user 2026-11-24: the floating rows with a coloured stripe each "looked AI-made"): each row says its kind in a
// small coloured word, its title over its code and the move, and its clock at the right; the arrow leans in on hover.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Money } from "@/ui/proto";
import type { Need } from "../../home";

const KIND: Record<Need["kind"], { label: string; ink: string }> = {
  late: { label: "Late", ink: "var(--color-disputed-deep)" },
  move: { label: "Your move", ink: "var(--color-brand-ink)" },
  soon: { label: "Due soon", ink: "var(--color-held-deep)" },
  messages: { label: "Messages", ink: "var(--color-verified-deep)" },
  notices: { label: "Notices", ink: "var(--color-ink-3)" },
  money: { label: "Money", ink: "var(--color-verified-deep)" },
};

export function NeedsNow({ rows }: { rows: Need[] }) {
  return (
    <div className="grid gap-2.5">
      {/* the hairlines are the panel's own ground showing between the cells */}
      <ol className="arrive grid gap-px rounded-[20px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] lg:grid-cols-2" style={{ "--delay": "80ms" } as React.CSSProperties}>
        {rows.map((r) => {
          const k = KIND[r.kind];
          return (
            <li key={r.key} className="min-w-0 bg-surface">
              <Link href={r.href} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 min-w-0 h-full transition-colors duration-200 hover:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">
                <span className="grid gap-1 min-w-0">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: k.ink }}>{k.label}</span>
                  <span className="text-[14.5px] font-semibold leading-snug text-ink truncate">{r.title}</span>
                  <span className="flex items-center gap-2 min-w-0 text-[12.5px] text-ink-2">
                    {r.code && <span className="font-mono text-[11.5px] text-ink-3 shrink-0">{r.code}</span>}
                    {r.money ? <span className="truncate"><Money minor={r.money.minor} currency={r.money.currency} size={12.5} weight={700} tone="var(--color-ink)" /> {r.what.toLowerCase()}</span> : <span className="truncate">{r.what}</span>}
                    {r.demo && <span className="shrink-0 rounded-full border border-dashed border-ink-3 px-1.5 text-[10.5px] font-semibold text-ink-2">Demo</span>}
                  </span>
                </span>
                <span className="flex items-center gap-3 shrink-0">
                  {r.when && <span className={`text-[12.5px] tabular-nums whitespace-nowrap ${r.kind === "late" ? "font-bold" : "text-ink-3"}`} style={r.kind === "late" ? { color: k.ink } : undefined}>{r.when}</span>}
                  <span aria-hidden className="grid place-items-center size-8 rounded-full bg-sunk text-ink-2 transition-[transform,background-color,color] duration-200 group-hover:translate-x-0.5 group-hover:bg-ink group-hover:text-paper motion-reduce:transition-none"><Icon name="arrow" size={14} /></span>
                </span>
              </Link>
            </li>
          );
        })}
        {rows.length % 2 === 1 && <li aria-hidden className="hidden lg:block bg-surface" />}{/* an odd count keeps the last row whole */}
      </ol>
    </div>
  );
}
