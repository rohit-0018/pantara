"use client";
// What Pantara AI has made for the project (Kirill, 2026-11-22: finished work stays reachable inside the project): the plan's finished
// bricks, each opening its result, and anything the previewed run finished, marked as a preview.
import Link from "next/link";
import { useRun } from "../run-context";
import { StateMark, Tag } from "../map/marks";
import { card, cardHead, cardTitle } from "./card";

export function Made({ real }: { real: { id: string; title: string; href: string | null }[] }) {
  const { made } = useRun();
  const rows = [...real.map((r) => ({ ...r, preview: false })), ...made.filter((m) => !real.some((r) => r.id === m.id)).map((m) => ({ ...m, preview: true }))];
  if (!rows.length) return null;
  return (
    <section aria-labelledby="pm-made-h" className={card}>
      <div className={cardHead}><h2 id="pm-made-h" className={cardTitle}>Made by Pantara AI</h2><span className="text-[12px] text-ink-3">{rows.length}</span></div>
      <ul className="grid gap-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2.5 min-w-0 text-[13px]">
            <StateMark state="done" word="" />
            <span className="min-w-0 flex-1 line-clamp-2 break-words font-semibold text-ink" title={r.title}>{r.title}</span>
            {r.preview && <Tag>Preview</Tag>}
            {r.href && <Link href={r.href} className="shrink-0 h-7 px-2.5 rounded-full inline-flex items-center text-[12px] font-semibold text-brand-ink hover:bg-sunk">Open</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
