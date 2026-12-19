// The kinds of link as tiles to press, each with its icon and how many there are, in place of a row of chips (2026-12-19). A kind with none
// is drawn quiet and opens nothing.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { CountUp } from "@/ui/CountUp";
import { KIND_WORDS, LINK_KINDS, type LinkKind } from "../factors";
import { KIND_ICON } from "./marks";

export function KindTiles({ counts, total, kind }: { counts: Record<string, number>; total: number; kind?: LinkKind }) {
  const tiles = [{ id: undefined as LinkKind | undefined, name: "All", icon: "all" as const, n: total }, ...LINK_KINDS.filter((k) => k !== "money").map((k) => ({ id: k as LinkKind | undefined, name: KIND_WORDS[k].title, icon: KIND_ICON[k], n: counts[k] ?? 0 }))];
  return (
    <nav aria-label="Kinds of link" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {tiles.map((t) => {
        const on = t.id === kind, none = t.n === 0 && !on;
        const cls = `flex items-center gap-2 sm:gap-2.5 h-12 px-3 sm:px-3.5 rounded-[16px] text-[13px] sm:text-[13.5px] font-semibold min-w-0 transition-[background-color,box-shadow] ${t.id ? "" : "col-span-2"} ${on ? "bg-brand text-[#1b1420]" : none ? "text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)]" : "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-[color:var(--tint-brand)]"}`;
        const body = <><Icon name={t.icon} size={17} className="shrink-0" /><span className="min-w-0 truncate">{t.name}</span><span className="ml-auto tabular-nums font-[800]"><CountUp to={t.n} /></span></>;
        return none ? <span key={t.name} className={cls}>{body}</span>
          : <Link key={t.name} href={t.id ? `/network/links?kind=${t.id}#links` : "/network/links#links"} scroll={false} aria-current={on ? "true" : undefined} className={`${cls} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}>{body}</Link>;
      })}
    </nav>
  );
}
