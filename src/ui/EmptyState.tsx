// Every screen owes a meaningful empty state: what this is for, and the one thing to do next (SPEC §Every screen · 3).
import { ButtonLink, Lead } from "./prim";

/** `wide`: fill the column like the cards around it, instead of a narrow card centred on its own axis (26 V-47). */
export function EmptyState({ what, next, title, wide }: { title: string; what: string; next?: { label: string; href: string; scroll?: boolean }; wide?: boolean }) {
  return (
    <div data-empty="true" className={wide ? "rounded-[20px] bg-sunk px-6 py-12 text-center shadow-[var(--lift-1)]" : "rounded-[20px] bg-sunk px-6 py-12 text-center shadow-[var(--lift-1)] max-w-[52ch] mx-auto"}>
      <span aria-hidden className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-brand-soft shadow-[var(--lift-1)]">
        <svg viewBox="0 0 24 24" className="size-7 text-brand-deep" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="5" width="16" height="14" rx="4" /><path d="M8 10h8M8 14h5" /></svg>
      </span>
      <h2 className="font-display font-[800] text-[24px] tracking-[-0.03em] mb-2">{title}</h2>
      <div className="flex justify-center"><Lead className="max-w-[52ch] text-center">{what}</Lead></div>
      {next && <div className="mt-5"><ButtonLink href={next.href} scroll={next.scroll}>{next.label}</ButtonLink></div>}
    </div>
  );
}
