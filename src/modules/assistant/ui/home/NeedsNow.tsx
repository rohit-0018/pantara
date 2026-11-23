// Home's first list (Kirill's review, 2026-11-22: "surface overdue items"): what is late, the moves that are the member's, what falls
// due this week, then unread messages, notices and money owed, in the order assistant/home.ts gives. Each row is the house's hover
// row in its kind's colour; a late row's dot rings out, so the one thing going wrong is alive on the page.
import Link from "next/link";
import { Icon, type IconName } from "@/ui/icons";
import { Money } from "@/ui/proto";
import type { Need } from "../../home";

const KIND: Record<Need["kind"], { hue: string; label: string; icon?: IconName }> = {
  late: { hue: "var(--color-disputed)", label: "Late" },
  move: { hue: "var(--color-brand)", label: "Your move" },
  soon: { hue: "var(--color-gold)", label: "Due soon" },
  messages: { hue: "var(--color-verified)", label: "Messages", icon: "inbox" },
  notices: { hue: "var(--color-ink-3)", label: "Notices", icon: "bell" },
  money: { hue: "var(--color-verified)", label: "Money", icon: "money" },
};

export function NeedsNow({ rows, more }: { rows: Need[]; more: number }) {
  return (
    <ol className="grid gap-2">
      {rows.map((r, i) => {
        const k = KIND[r.kind];
        return (
          <li key={r.key} className="arrive mk-rowwrap min-w-0" style={{ "--delay": `${100 + Math.min(i, 8) * 40}ms` } as React.CSSProperties}>
            <Link href={r.href} className="mk-row grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] bg-surface pl-4 pr-3 py-3 min-w-0"
              style={{ "--row-hue": k.hue } as React.CSSProperties}>
              <span aria-hidden className="grid place-items-center size-7 rounded-full" style={{ color: k.hue, background: `color-mix(in srgb, ${k.hue} 16%, transparent)` }}>
                {k.icon ? <Icon name={k.icon} size={15} /> : <span className={`size-2.5 rounded-full bg-current ${r.kind === "late" ? "live-ring" : ""}`} />}
              </span>
              <span className="grid gap-0.5 min-w-0">
                <span className="text-[14px] font-semibold text-ink truncate">{r.title}</span>
                <span className="flex items-center gap-1.5 min-w-0 text-[12.5px] text-ink-2">
                  {r.code && <span className="font-mono text-[11.5px] text-ink-3 shrink-0">{r.code}</span>}
                  {r.money ? <span className="truncate"><Money minor={r.money.minor} currency={r.money.currency} size={12.5} weight={700} tone="var(--color-ink)" /> {r.what.toLowerCase()}</span> : <span className="truncate">{r.what}</span>}
                  {r.demo && <span className="shrink-0 rounded-full border border-dashed border-ink-3 px-1.5 text-[10.5px] font-semibold text-ink-2">Demo</span>}
                </span>
              </span>
              <span className={`${r.when ? "flex" : "hidden sm:flex"} items-center gap-2 shrink-0`}>{/* on a phone the row stacks (globals .mk-row): the clock stays, a lone arrow does not */}
                <span className={`text-[12px] tabular-nums ${r.kind === "late" ? "font-bold text-[var(--color-disputed-deep)]" : "text-ink-3"}`}>{r.when ?? <span className="sr-only">{k.label}</span>}</span>
                <Icon name="arrow" size={14} className="hidden sm:block text-ink-3" />
              </span>
            </Link>
          </li>
        );
      })}
      {more > 0 && <li><Link href="/work" className="text-[13px] font-semibold text-ink-2 underline">and {more} more on My Work</Link></li>}
    </ol>
  );
}
