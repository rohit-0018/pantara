// One request as a card, the same on the Inbox's Requests view, the Requests page and Outside (2026-12-08, the owner: "a request reads at a
// glance"), drawn as Money's cards are: what it is as chips with the amount at the line's end, the ask itself in the title with who and
// when under it beside their face, the words they wrote, and the buttons under a hairline with the one that answers it brightest.
import { Money } from "@/ui/proto";
import { Face } from "./Face";
import "./requests.css";

/** The shared type of Requests and Outside, as Money's and Societies' (2026-12-07). */
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
export const CHIP_QUIET = `${CHIP} bg-sunk text-ink-2`;
export const SIDE = "rq-side-card";
export const SIDE_H = "rq-side-h";
/** A link inside a card's title or meta line. */
export const IN_LINK = "font-semibold text-ink hover:underline underline-offset-2";
/** Look first: a quiet door at the start of the buttons' row, as a society card's View. */
export const LOOK = "mr-auto self-center text-[13px] font-semibold text-ink-2 hover:text-ink underline-offset-4 hover:underline";
/** A card's turn in the page's walk-in: the first few, 40ms apart; the rest arrive with the last. */
export const delay = (i: number) => ({ "--delay": `${80 + Math.min(i, 8) * 40}ms` }) as React.CSSProperties;

/** An empty list, as Money says "Nothing to pay.": a ringed line with its title alone. */
export function Nothing({ title, level = 3 }: { title: string; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return <div data-empty="true" className="arrive rounded-[18px] bg-surface px-5 py-4 shadow-[inset_0_0_0_1px_var(--color-line)]" style={delay(0)}><H className="text-[14px] font-normal text-ink-2">{title}</H></div>;
}

const letters =(name: string) => name.split(/\s+/).filter((w) => /[a-z0-9@]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)?.[0]?.toUpperCase() ?? "").join("") || "?";

/** Who asks, as a square: a company's own mark, else their letters on the quiet well. */
function Who({ name, handle }: { name: string; handle?: string | null }) {
  if (handle) return <Face kind="direct" name={name} other={{ handle }} size={40} />;
  return <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-sunk text-ink text-[12.5px] font-bold">{letters(name)}</span>;
}

export function RequestCard({ id, i = 0, chips, amount, title, name, handle, meta, quote, acts }: {
  id?: string; /** its place in the list, for the walk-in */ i?: number;
  /** what it is, in words */ chips: React.ReactNode;
  amount?: { minor: bigint | number | string; currency: string; note?: string } | null;
  /** the ask itself */ title: React.ReactNode;
  /** who asks, for their square */ name: string; handle?: string | null;
  /** who and when */ meta: React.ReactNode;
  /** what they wrote */ quote?: React.ReactNode;
  /** the buttons, the one that answers it first */ acts?: React.ReactNode;
}) {
  return (
    <article id={id} className="rq-card arrive grid gap-3 rounded-[18px] bg-surface p-4 min-w-0 scroll-mt-20" style={delay(i)}>
      <div className="flex items-start justify-between gap-3 min-w-0">
        <span className="flex items-center gap-1.5 flex-wrap min-w-0">{chips}</span>
        {amount && (
          <span className="grid justify-items-end gap-0.5 shrink-0">
            <Money minor={amount.minor} currency={amount.currency} size={20} weight={800} exact className="text-ink" />
            {amount.note && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{amount.note}</span>}
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 min-w-0">
        <Who name={name} handle={handle} />
        <div className="grid gap-0.5 min-w-0">
          <div className="font-semibold text-[15.5px] leading-snug tracking-[-0.01em] text-ink [overflow-wrap:anywhere]">{title}</div>
          <div className="text-[12.5px] text-ink-2 min-w-0 [overflow-wrap:anywhere]">{meta}</div>
        </div>
      </div>
      {quote && <p className="rounded-[14px] bg-sunk px-3.5 py-2.5 text-[13.5px] leading-[1.5] text-ink-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{quote}</p>}
      {/* the step that answers it is the bright button at the row's end, as on Money's cards */}
      {acts && <div className="mt-auto pt-3 border-t border-line flex flex-row-reverse flex-wrap items-end justify-start gap-2 [&_form>div]:mt-0">{acts}</div>}
    </article>
  );
}
