// The head every Contacts page shares (design/42): the page's name, its tabs as links (each its own address, so a tab can be pinned or sent),
// and the page's own buttons at the right.
import Link from "next/link";
import "./crm.css";

const TABS = [
  { id: "today", label: "Today", href: "/contacts" },
  { id: "all", label: "All contacts", href: "/contacts/all" },
  { id: "watches", label: "Watches", href: "/contacts/watches" },
  { id: "channels", label: "Channels", href: "/contacts/channels" },
] as const;

export function Head({ here, title, sub, right }: { here: (typeof TABS)[number]["id"] | null; title: string; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <header className="grid gap-5">
      <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <div className="grid gap-2 min-w-0">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">{title}</h1>
          {sub && <p className="text-[14px] text-ink-2">{sub}</p>}
        </div>
        {right && <div className="flex items-center gap-2 flex-wrap">{right}</div>}
      </div>
      <nav aria-label="Contacts" className="crm-tabs">
        {TABS.map((t) => <Link key={t.id} href={t.href} className="crm-tab" aria-current={here === t.id ? "page" : undefined}>{t.label}</Link>)}
      </nav>
    </header>
  );
}
