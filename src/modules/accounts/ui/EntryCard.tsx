// The way in (sign in, join, confirm, forgotten, reset, second step), as pantara1's door (legacy /enter, .en): one column on the paper,
// the heading in the display face and one line under it, small uppercase labels over tall pill fields, the button where the eye ends up,
// whatever the act said straight under it in a box of its own colour, and the other doors at the foot.
import Link from "next/link";
import { clsx } from "clsx";
import "./entry.css";

/** Classes for an ActForm inside the column: the submit row stacks, the button is a tall pill, the act's sentence sits under it. */
export const entryForm = clsx(
  "grid gap-4",
  "[&>div:last-child]:mt-2 [&>div:last-child]:grid [&>div:last-child]:gap-3 [&>div:last-child]:justify-items-start",
  "[&>div:last-child>button]:h-[52px] [&>div:last-child>button]:px-8 [&>div:last-child>button]:text-[15px]",
  "[&>div:last-child>p:not(:empty)]:rounded-[14px] [&>div:last-child>p:not(:empty)]:px-4 [&>div:last-child>p:not(:empty)]:py-3 [&>div:last-child>p:not(:empty)]:justify-self-stretch",
  "[&>div:last-child>p.text-disputed-deep:not(:empty)]:bg-disputed-room [&>div:last-child>p.text-verified-deep:not(:empty)]:bg-verified-room",
);

export function EntryCard({ title, lead, children, foot, wide, back }: { title: React.ReactNode; lead?: React.ReactNode; children: React.ReactNode; foot?: React.ReactNode; wide?: boolean; /** the step before this one (legacy /forgot "← Signing in") */ back?: { href: string; label: string } }) {
  return (
    <div className="entry-stage grid justify-items-center pt-4 md:pt-12 pb-16">
      <span aria-hidden className="entry-glow entry-glow-a" /><span aria-hidden className="entry-glow entry-glow-b" />
      <section className={clsx("entry entry-card w-full grid gap-7", wide ? "max-w-[580px]" : "max-w-[500px]")}>
        <header className="grid gap-3">
          {back && <Link href={back.href} className="justify-self-start text-[13px] font-semibold text-ink-2 hover:text-ink">← {back.label}</Link>}
          <h1 className="font-display font-[800] text-[40px] md:text-[52px] tracking-[-0.04em] leading-[0.95]">{title}</h1>
          {lead && <p className="lead text-ink-2 max-w-[44ch]">{lead}</p>}
        </header>
        {children}
        {foot && <div className="pt-5 grid gap-1.5 justify-items-start text-[13.5px] text-ink-2 border-t border-line">{foot}</div>}
      </section>
    </div>
  );
}
