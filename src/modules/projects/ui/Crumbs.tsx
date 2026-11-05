import Link from "next/link";
import { Icon } from "@/ui/icons";

export type Crumb = { label: string; href?: string };

/** One trail instead of Back + a breadcrumb (client call 2026-11-04), in a bar of its own with a back button; below sm only the parent shows. */
export function Crumbs({ trail, tone }: { trail: Crumb[]; tone?: "dark" }) {
  const dark = tone === "dark";
  const parent = trail.slice(0, -1).findLast((c) => c.href);
  const bar = dark ? "border-white/15 bg-white/[0.06]" : "border-line bg-surface shadow-[0_8px_20px_-14px_rgba(29,19,32,0.3)]";
  const link = dark ? "text-[color:var(--room-ink-2)] hover:text-[color:var(--room-ink)] hover:bg-white/10 focus-visible:outline-[color:var(--room-ink)]" : "text-ink-2 hover:text-ink hover:bg-sunk focus-visible:outline-ink";
  return (
    <nav aria-label="Breadcrumb" className={`arrive w-fit justify-self-start self-start min-w-0 max-w-full inline-flex items-center gap-1 h-10 pl-1 pr-1 sm:pr-3 rounded-full border text-[12.5px] ${bar}`} style={{ "--rise": "4px" } as React.CSSProperties}>
      {parent?.href && (
        // the same place as the parent's own link, for the pointer; the keyboard has that link
        <Link href={parent.href} tabIndex={-1} aria-hidden title={`Back to ${parent.label}`}
          className={`group shrink-0 size-8 grid place-items-center rounded-full transition-colors ${dark ? "bg-white/10" : "bg-sunk"} ${link}`}>
          <Icon name="chevron" size={15} className="rotate-180 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      )}
      <ol className="flex items-center min-w-0">
        {trail.map((c, i) => {
          const last = i === trail.length - 1, isParent = i === trail.length - 2;
          return (
            <li key={`${i}${c.label}`} className={`arrive items-center min-w-0 ${isParent ? "flex" : last ? "flex max-sm:sr-only" : "hidden sm:flex"} ${last ? "" : "shrink-0"}`} style={{ "--delay": `${60 + i * 50}ms`, "--rise": "4px" } as React.CSSProperties}>
              {i > 0 && <Icon name="chevron" size={13} className={`hidden sm:block shrink-0 mx-0.5 ${dark ? "text-[color:var(--room-ink-2)] opacity-60" : "text-ink-4"}`} />}
              {last || !c.href ? (
                <span aria-current={last ? "page" : undefined} title={c.label} className={`inline-flex items-center gap-1.5 min-w-0 pl-1.5 font-semibold ${dark ? "text-[color:var(--room-ink)]" : "text-ink"}`}>
                  {last && <span aria-hidden className="chip-pop size-1.5 shrink-0 rounded-full bg-brand" style={{ "--delay": "260ms" } as React.CSSProperties} />}
                  <span className="truncate max-w-[56ch]">{c.label}</span>
                </span>
              ) : (
                <Link href={c.href} className={`h-8 px-2.5 rounded-full inline-flex items-center whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 ${link}`}>{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
