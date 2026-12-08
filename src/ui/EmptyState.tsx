// Every screen owes a meaningful empty state (SPEC §Every screen · 3): a short title and, where there is one, the one thing to do next. The
// mark sits over it with its green square an empty slot, nothing done here yet (Kirill 2026-12-08). Title only (the owner 2026-12-07: "a
// short title only, no sentence"): `what` is still accepted so no caller breaks, and is not drawn.
import { ButtonLink } from "./prim";
import { BrandMark } from "./brand/BrandMark";

/** `wide`: fill the column like the cards around it, instead of a narrow card centred on its own axis (26 V-47). */
export function EmptyState({ next, title, wide }: { title: string; /** not drawn: empty states are title only */ what?: string; next?: { label: string; href: string; scroll?: boolean }; wide?: boolean }) {
  return (
    <div data-empty="true" className={`rounded-[20px] bg-sunk px-6 py-10 text-center shadow-[inset_0_0_0_1px_var(--color-line)] ${wide ? "" : "max-w-[52ch] mx-auto"}`}>
      <span className="mb-4 flex justify-center"><BrandMark moment="empty" size={44} /></span>
      <h2 className="font-display font-[800] text-[22px] leading-[1.1] tracking-[-0.03em]">{title}</h2>
      {next && <div className="mt-5"><ButtonLink href={next.href} scroll={next.scroll}>{next.label}</ButtonLink></div>}
    </div>
  );
}
