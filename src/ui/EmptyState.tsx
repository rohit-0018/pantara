// Every screen owes a meaningful empty state: what this is for, and the one thing to do next (SPEC §Every screen · 3).
import { ButtonLink, Lead } from "./prim";

export function EmptyState({ what, next, title }: { title: string; what: string; next?: { label: string; href: string } }) {
  return (
    <div data-empty="true" className="rounded-[20px] bg-sunk px-6 py-10 text-center max-w-[52ch] mx-auto">
      <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em] mb-2">{title}</h2>
      <Lead className="mx-auto">{what}</Lead>
      {next && <div className="mt-5"><ButtonLink href={next.href}>{next.label}</ButtonLink></div>}
    </div>
  );
}
