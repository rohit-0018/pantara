// The way in (sign in, join, confirm, forgotten, reset, second step): one calm card in the middle of the page, the heading and one
// line centred over it, the fields in a single column, the button full width where the eye ends up, and whatever the act said
// straight under it in a box of its own colour. The foot holds the other doors.
import { clsx } from "clsx";

/** Classes for an ActForm inside the card: the submit row stacks, the button fills it, the act's sentence sits under it. */
export const entryForm = clsx(
  "grid gap-4",
  "[&>div:last-child]:mt-2 [&>div:last-child]:grid [&>div:last-child]:gap-3",
  "[&>div:last-child>button]:w-full [&>div:last-child>button]:py-3 [&>div:last-child>button]:text-[15px]",
  "[&>div:last-child>p:not(:empty)]:rounded-[14px] [&>div:last-child>p:not(:empty)]:px-4 [&>div:last-child>p:not(:empty)]:py-3 [&>div:last-child>p:not(:empty)]:text-center",
  "[&>div:last-child>p.text-disputed-deep:not(:empty)]:bg-disputed-room [&>div:last-child>p.text-verified-deep:not(:empty)]:bg-verified-room",
);

export function EntryCard({ title, lead, children, foot, wide, mark = "door" }: { title: React.ReactNode; lead?: React.ReactNode; children: React.ReactNode; foot?: React.ReactNode; wide?: boolean; mark?: "door" | "code" }) {
  return (
    <div className="grid place-items-center pt-2 md:pt-8 pb-10">
      <section className={clsx("w-full rounded-[40px] bg-surface px-6 py-8 md:px-10 md:py-10 grid gap-7", wide ? "max-w-[560px]" : "max-w-[460px]")}>
        <header className="grid gap-3 justify-items-center text-center">
          <span aria-hidden className="w-11 h-11 rounded-[14px] bg-brand grid place-items-center">
            {mark === "code" ? <span className="font-mono font-bold text-[13px] text-ink">123</span> : <span className="w-4 h-4 rounded-full border-[2.5px] border-ink" />}
          </span>
          <h1 className="font-display font-[800] text-[32px] md:text-[38px] tracking-[-0.035em] leading-[0.95]">{title}</h1>
          {lead && <p className="text-[14.5px] leading-[1.45] text-ink-2 max-w-[38ch]">{lead}</p>}
        </header>
        {children}
        {foot && <div className="pt-5 grid gap-1.5 justify-items-center text-center text-[13.5px] text-ink-2" style={{ boxShadow: "inset 0 1px 0 var(--color-line)" }}>{foot}</div>}
      </section>
    </div>
  );
}
