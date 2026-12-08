// The brick market's pieces (Kirill 2026-12-08: "imagine an operator who can do 10 bricks in a day ... amazing if and only if the task is
// clear and the context is given"): a brick as the board draws it, its readiness as six cells (the Pantara mark grown to six), the chips
// it wears, and the board's segmented filters. Server components; the page reads the data and hands in a BrickView.
import type { CSSProperties } from "react";
import Link from "next/link";
import { fmtDate, type Fmt } from "@/core/when";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { Money, Clock, Deplete } from "@/ui/proto";
import type { Part, PartKey, Readiness } from "./readiness";
import { dueWords } from "./due";
import "./brick.css";

export type BrickView = {
  id: string; code: string; title: string; state: string;
  field: { id: string; name: string; solid: string; deep: string };
  price: bigint; currency: string;
  deadline: Date | null; /** when its clock started: taken, else posted */ from: Date | null;
  /** the whole price is paid in and held */ held: boolean;
  project: { code: string; step: number; of: number } | null;
  /** earlier steps it waits on, not confirmed yet */ waits: number;
  poster: string; /** the viewer's company holds it */ mine: boolean;
  /** what it asks of the viewer that they do not have, as its chip says it ("Needs an investor check") */ lock: string | null;
  demo: boolean; ready: Readiness;
};

export const CHIP = "inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";

const CLOCK = <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>;
/** Each part's sign, drawn on the 24 grid the house icons use. */
export function PartIcon({ k, size = 14 }: { k: PartKey; size?: number }) {
  if (k === "draft") return <Mark size={size + 2} />; // Pantara AI's part wears the mark
  if (k === "deadline") return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{CLOCK}</svg>;
  const name = ({ context: "doc", access: "unlock", checklist: "checklist", price: "lock" } as const)[k];
  return <Icon name={name} size={size} />;
}

const TICK = <svg aria-hidden width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const SAY: Record<Part["state"], string> = { ready: "ready", missing: "missing", soon: "coming soon" };

/** The six cells: green when the part is there, an empty ring when it is missing, dashed when Pantara cannot tell yet. `big`: the brick
 *  page's, with who a missing part waits on under its name. */
export function ReadyGrid({ parts, big = false, className = "" }: { parts: Part[]; big?: boolean; className?: string }) {
  return (
    <ul className={`bk-grid ${big ? "bk-big md:grid-cols-6" : ""} ${className}`} aria-label="Ready check">
      {parts.map((p, i) => (
        <li key={p.key} className="bk-cell" data-s={p.state} style={{ "--i": i } as CSSProperties}>
          <span className="bk-cell-top">
            <PartIcon k={p.key} size={big ? 16 : 13} />
            {p.state === "soon" ? <span className="text-[10px] font-semibold uppercase tracking-[0.06em]">Soon</span> : <span className="bk-tick">{p.state === "ready" && TICK}</span>}
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{p.label}<span className="sr-only">: {SAY[p.state]}</span></span>
          {big && p.wait && <span className={`${CHIP} w-fit max-w-full bg-[color-mix(in_srgb,var(--color-gold)_16%,transparent)] text-gold-ink`}>{p.wait}</span>}
          {big && p.state === "soon" && <span className={`${CHIP} w-fit bg-sunk text-ink-3`}>Coming soon</span>}
        </li>
      ))}
    </ul>
  );
}

/** Ready, with the mark; or Not ready. */
export function ReadyChip({ r, size = "sm" }: { r: Readiness; size?: "sm" | "md" }) {
  const cls = size === "md" ? "inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap" : CHIP;
  return r.ready
    ? <span className={`${cls} bg-verified-room text-verified-deep`}><Mark size={size === "md" ? 16 : 13} />Ready</span>
    : <span className={`${cls} bg-sunk text-ink-2`}>Not ready</span>;
}

/** The money's chip: held, or not yet. */
export function HeldChip({ held, long = false }: { held: boolean; long?: boolean }) {
  return held
    ? <span className={`${CHIP} bg-verified-room text-verified-deep`}><Icon name="lock" size={12} />{long ? "Money held" : "Held"}</span>
    : <span className={`${CHIP} bg-sunk text-ink-2`}>Not held yet</span>;
}

/** One brick on the board: its field's band, title, the price large with Held, the clock, the six cells, and the way in. */
export function BoardCard({ b, tz }: { b: BrickView; tz: Fmt }) {
  const href = `/bricks/${b.code}`;
  return (
    <article className="bk-card grid content-start gap-4 p-5 pt-6 h-full" data-ready={b.ready.ready ? "" : undefined} style={{ "--bk-hue": b.field.solid } as CSSProperties} aria-labelledby={`bk-${b.id}`}>
      <div className="flex items-center gap-2 min-w-0">
        <span className="hue-ink text-[12.5px] font-semibold truncate min-w-0" style={{ "--hue-ink": b.field.deep } as CSSProperties}>{b.field.name}</span>
        {b.project && <span className="text-[12px] text-ink-3 whitespace-nowrap tabular-nums">· Step {b.project.step} of {b.project.of}</span>}
        <span className="ml-auto shrink-0 inline-flex gap-1.5">{b.demo && <DemoMark />}<ReadyChip r={b.ready} /></span>
      </div>
      <h3 id={`bk-${b.id}`} className="font-display font-[800] text-[18px] leading-[1.22] tracking-[-0.02em] min-w-0">
        <Link href={href} className="line-clamp-2 break-words hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-[4px]">{b.title}</Link>
      </h3>
      <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap min-w-0">
        <div className="grid gap-2 min-w-0">
          <Money minor={b.price} currency={b.currency} size={32} weight={800} className="font-display leading-none" />
          <span className="flex gap-1.5 flex-wrap">
            <HeldChip held={b.held} />
            {b.waits > 0 && <span className={`${CHIP} bg-sunk text-ink-2`}>Waits on {b.waits === 1 ? "a step" : `${b.waits} steps`}</span>}
            {b.lock && <span className={`${CHIP} bg-sunk text-ink-2`}><Icon name="lock" size={12} />{b.lock}</span>}
          </span>
        </div>
        <div className="grid gap-1.5 justify-items-end text-right w-[118px] shrink-0 ml-auto">
          {b.deadline ? <>
            <span className="text-[13.5px] font-semibold text-ink tabular-nums"><Clock to={b.deadline} fallback={dueWords(b.deadline)} /></span>
            <span className="block w-full"><Deplete from={b.from} to={b.deadline} height={4} hue={b.field.solid} /></span>
            <span className="text-[11.5px] text-ink-3 tabular-nums">{fmtDate(b.deadline, tz)}</span>
          </> : <span className="text-[12.5px] text-ink-3">No deadline</span>}
        </div>
      </div>
      <ReadyGrid parts={b.ready.parts} />
      <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-line min-w-0">
        <span className="text-[12.5px] text-ink-3 truncate min-w-0">{b.mine ? "Yours" : b.poster}</span>
        <ButtonLink href={href} tone={b.mine ? "dark" : "line"} size="sm">{b.mine ? "Work on it" : "Open"}</ButtonLink>
      </div>
    </article>
  );
}

/** A segmented control of links (PageTabs' look, as real URLs so it works with no script): the picked one lifts onto the surface. */
export function Segments({ label, items }: { label: string; items: { href: string; on: boolean; text: string; count?: number }[] }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto rounded-full bg-sunk p-1 w-fit max-w-full">
      {items.map((x) => (
        <Link key={x.text} href={x.href} scroll={false} aria-current={x.on ? "true" : undefined}
          className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13px] font-semibold motion-safe:transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink ${x.on ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
          {x.text}
          {x.count !== undefined && <span className={`tabular-nums rounded-full px-1.5 text-[11px] ${x.on ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{x.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** A side card's rows: a name, a bar as long as its share, the figure. */
export function BarRows({ rows }: { rows: { key: string; label: React.ReactNode; n: number; of: number; hue?: string; href?: string; note?: React.ReactNode }[] }) {
  return (
    <ul className="grid gap-3">
      {rows.map((r, i) => {
        const body = (
          <span className="grid gap-1.5 min-w-0">
            <span className="flex items-baseline justify-between gap-3 text-[13.5px] min-w-0">
              <span className="text-ink-2 truncate min-w-0">{r.label}</span>
              {r.note ?? <b className="font-semibold text-ink tabular-nums">{r.n}</b>}
            </span>
            {!r.note && <span className="bk-bar" aria-hidden><i style={{ width: `${r.of ? Math.round((r.n / r.of) * 100) : 0}%`, "--i": i, "--bk-bar": r.hue } as CSSProperties} /></span>}
          </span>
        );
        return <li key={r.key} className="min-w-0">{r.href ? <Link href={r.href} scroll={false} className="block rounded-[10px] -mx-2 px-2 py-1 hover:bg-[color:var(--tint-brand)]">{body}</Link> : body}</li>;
      })}
    </ul>
  );
}
