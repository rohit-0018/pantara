"use client";
// The one line every screen owes a newcomer: what it is for, and, a press away, what can be done here and what its words mean.
// Read from the same guide the assistant answers from (modules/assistant/guide.ts), so the two never disagree.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { guideFor } from "@/modules/assistant/guide";

export function ScreenNote() {
  const path = usePathname();
  const g = path ? guideFor(path) : null;
  if (!g || path === "/") return null; // Home carries its own two cards
  return (
    <details className="group mt-2 mb-1 rounded-[14px] bg-sunk/60 text-[12.5px] text-ink-2 open:bg-sunk">
      <summary className="list-none cursor-pointer px-3 py-2 flex items-baseline gap-2 flex-wrap">
        <span className="font-semibold text-ink">{g.name}</span>
        <span className="text-ink-3 group-open:hidden">What can I do here, and what do the words mean?</span>
        <span className="ml-auto text-ink-3 hidden group-open:inline">Close</span>
      </summary>
      <p className="px-3 pb-2">{g.what}</p>
      <div className="px-3 pb-3 grid md:grid-cols-3 gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-ink-3">You can</div>
          <ul className="mt-1 grid gap-0.5 list-disc pl-4">{g.can.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
        {g.states && (
          <div>
            <div className="text-[11px] uppercase tracking-wide text-ink-3">The words</div>
            <dl className="mt-1 grid gap-0.5">{Object.entries(g.states).map(([k, v]) => <div key={k}><dt className="inline font-semibold text-ink">{k}</dt><dd className="inline"> · {v}</dd></div>)}</dl>
          </div>
        )}
        <div>
          <div className="text-[11px] uppercase tracking-wide text-ink-3">From here</div>
          <div className="mt-1 flex gap-2 flex-wrap">{(g.next ?? []).filter((n) => !n.includes(":")).map((n) => { const to = guideFor(n); return to ? <Link key={n} className="underline" href={n}>{to.name}</Link> : null; })}
            <Link className="underline" href={`/assistant?about=${encodeURIComponent(path)}`}>Ask about this page</Link></div>
        </div>
      </div>
    </details>
  );
}
