// The four doors of Money: the overview first (what is coming, what you owe, what was paid); payouts, invoices and how it works one tap away.
import Link from "next/link";

export type MoneyTab = "now" | "payouts" | "invoices" | "how";
export const isTab = (v: string | undefined): v is MoneyTab => v === "payouts" || v === "invoices" || v === "how";

export function Tabs({ at, counts }: { at: MoneyTab; counts: { payouts: number; invoices: number } }) {
  const tabs: { id: MoneyTab; name: string; n?: number }[] = [
    { id: "now", name: "Overview" },
    { id: "payouts", name: "Payouts", n: counts.payouts },
    { id: "invoices", name: "Invoices", n: counts.invoices },
    { id: "how", name: "How it works" },
  ];
  return (
    // the platform's segmented tabs (ui/PageTabs): the open one a white pill on the sunk strip
    <nav id="tabs" aria-label="Money sections" className="scroll-mt-4 flex gap-1 overflow-x-auto rounded-full bg-sunk p-1 w-fit max-w-full max-sm:grid max-sm:grid-cols-2 max-sm:w-full max-sm:rounded-[22px]">
      {tabs.map((t) => {
        const on = t.id === at;
        return (
          <Link key={t.id} href={t.id === "now" ? "/money#tabs" : `/money?tab=${t.id}#tabs`} scroll aria-current={on ? "page" : undefined}
            className={`shrink-0 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] ${on ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
            {t.name}{t.n ? <span className={`tabular-nums rounded-full px-1.5 text-[11px] ${on ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{t.n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
