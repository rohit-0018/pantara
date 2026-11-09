// The four doors of Money: what is moving now first; payouts, invoices and how it works one tap away, not one endless page.
import Link from "next/link";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";

export type MoneyTab = "now" | "payouts" | "invoices" | "how";
export const isTab = (v: string | undefined): v is MoneyTab => v === "payouts" || v === "invoices" || v === "how";

export function Tabs({ at, counts }: { at: MoneyTab; counts: { payouts: number; invoices: number } }) {
  const tabs: { id: MoneyTab; name: string; n?: number }[] = [
    { id: "now", name: "What is moving" },
    { id: "payouts", name: "Payouts and bank", n: counts.payouts },
    { id: "invoices", name: "Invoices", n: counts.invoices },
    { id: "how", name: "How money moves" },
  ];
  return (
    <nav id="tabs" aria-label="Money sections" className="scroll-mt-4 flex gap-1.5 flex-wrap border-b border-line pb-3">
      {tabs.map((t) => {
        const on = t.id === at;
        return (
          <Link key={t.id} href={t.id === "now" ? "/money#tabs" : `/money?tab=${t.id}#tabs`} scroll aria-current={on ? "page" : undefined}
            className={`relative isolate inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap ${on ? "text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`}>
            {on && <ActiveSlide id="money-tab" className="bg-ink" />}{t.name}{t.n ? <span className="font-medium text-[12px]">{t.n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
