// One brick, ready to work (Kirill 2026-12-08: "a ready piece comes with the context, the AI's draft already done, access already
// granted, a clear done checklist, a fixed price and the money already held, and a deadline"): the head with the price and the one move,
// the ready check as six cells, then a panel for each part. The page reads the data and composes what other modules draw (the project's
// brief) into the Context panel.
import type { CSSProperties } from "react";
import Link from "next/link";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import { Mark } from "@/ui/Mark";
import { Button, DemoMark } from "@/ui/prim";
import { Money, Clock, Deplete } from "@/ui/proto";
import type { Part, Readiness } from "./readiness";
import { CHIP, H2, COUNT, PartIcon, ReadyChip, ReadyGrid, HeldChip } from "./parts";
import { dueWords, isPast } from "./due";
import "./brick.css";

/** A part's state as its panel's chip: ready, who it waits on, or coming soon. */
export function PartChip({ p }: { p: Part }) {
  if (p.state === "ready") return <span className={`${CHIP} bg-verified-room text-verified-deep`}>Ready</span>;
  if (p.state === "soon") return <span className={`${CHIP} bg-sunk text-ink-3`}>Coming soon</span>;
  return <span className={`${CHIP} bg-[color-mix(in_srgb,var(--color-gold)_16%,transparent)] text-gold-ink`}>{p.wait}</span>;
}

/** A part's panel: its sign in a soft square, its name, its state at the right. */
export function Panel({ p, title, id, children, className = "" }: { p: Part; title?: string; id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${p.key}-h`} className={`rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] p-5 grid content-start gap-4 min-w-0 scroll-mt-24 ${className}`}>
      <header className="flex items-center gap-3 min-w-0">
        <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[11px] bg-sunk text-ink-2"><PartIcon k={p.key} size={17} /></span>
        <h2 id={`${p.key}-h`} className="font-display font-[800] text-[17px] tracking-[-0.02em] leading-tight min-w-0">{title ?? p.label}</h2>
        <span className="ml-auto shrink-0"><PartChip p={p} /></span>
      </header>
      {children}
    </section>
  );
}

export type HeadProps = {
  title: string; code: string; field: { name: string; solid: string; deep: string }; poster: string; demo: boolean;
  project: { code: string; step: number; of: number; title: string | null; opens: boolean } | null;
  price: bigint; currency: string; held: boolean; pays: string;
  deadline: Date | null; from: Date | null; ready: Readiness; tz: Fmt;
  /** the one move, drawn by the page (a link to the job's own Take it, or Open the job) */ action: React.ReactNode;
  /** chips beside the move: what it waits on, what it asks of the viewer */ notes?: React.ReactNode;
};

/** The head: the field and the project step, the title, the price large with Money held, the clock, and the move. */
export function BrickHead(h: HeadProps) {
  return (
    <section aria-labelledby="brick-title" className="bk-card grid gap-6 p-5 pt-7 md:p-7 md:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] items-center" data-ready={h.ready.ready ? "" : undefined} style={{ "--bk-hue": h.field.solid } as CSSProperties}>
      <div className="grid gap-3 min-w-0">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="hue-ink text-[13px] font-semibold" style={{ "--hue-ink": h.field.deep } as CSSProperties}>{h.field.name}</span>
          {h.project && (h.project.opens
            ? <Link href={`/projects/${h.project.code}`} className={`${CHIP} bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink`}>Step {h.project.step} of {h.project.of}{h.project.title ? ` · ${h.project.title}` : ""}</Link>
            : <span className={`${CHIP} bg-sunk text-ink-2`}>Step {h.project.step} of {h.project.of}</span>)}
          {h.demo && <DemoMark />}
          <ReadyChip r={h.ready} />
        </div>
        <h1 id="brick-title" className="font-display font-[800] text-[28px] md:text-[38px] leading-[1.05] tracking-[-0.035em] break-words">{h.title}</h1>
        <span className="text-[13.5px] text-ink-3">{h.poster} · <span className="font-mono text-[12.5px]">{h.code}</span></span>
      </div>
      <div className="grid gap-4 min-w-0 rounded-[18px] bg-sunk p-4 md:p-5">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <Money minor={h.price} currency={h.currency} size={44} weight={800} className="font-display leading-none" exact />
          <HeldChip held={h.held} long />
        </div>
        <span className={`${CHIP} w-fit bg-surface text-ink-2`}>{h.pays}</span>
        {h.deadline && (
          <div className="grid gap-1.5">
            <span className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="font-semibold text-ink tabular-nums"><Clock to={h.deadline} fallback={dueWords(h.deadline)} /></span>
              <span className="text-ink-3 tabular-nums">{isPast(h.deadline) ? "Was due" : "Due"} {fmtDate(h.deadline, h.tz)}</span>
            </span>
            <Deplete from={h.from} to={h.deadline} height={5} hue={h.field.solid} />
          </div>
        )}
        <div className="flex items-center gap-2 flex-wrap">{h.action}{h.notes}</div>
      </div>
    </section>
  );
}

/** The ready check: the count, then the six cells with who each missing part waits on. */
export function ReadyCheck({ r }: { r: Readiness }) {
  const soon = r.parts.filter((p) => p.state === "soon").length;
  const missing = r.parts.filter((p) => p.state === "missing").length;
  return (
    <section aria-labelledby="ready-h" className="grid gap-4 min-w-0">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 id="ready-h" className={H2}>Ready check <span className={COUNT}>{r.n} of {r.parts.length}</span></h2>
        <span className="flex gap-1.5 flex-wrap">
          {missing > 0 && <span className={`${CHIP} bg-[color-mix(in_srgb,var(--color-gold)_16%,transparent)] text-gold-ink`}>{missing} missing</span>}
          {soon > 0 && <span className={`${CHIP} bg-sunk text-ink-3`}>{soon} coming soon</span>}
          {/* PLACEHOLDER (backend): the check is worked out on this page from the parts it can read; no stored readiness rule yet */}
          <span className={`${CHIP} bg-sunk text-ink-3`}>Sample rule</span>
        </span>
      </div>
      <ReadyGrid parts={r.parts} big />
    </section>
  );
}

/** The AI draft. PLACEHOLDER (backend): a job does not carry the Pantara AI piece made for its plan row to the person who takes it, so
 *  this is a sample page, never a real draft. */
export function DraftPanel({ p }: { p: Part }) {
  const widths = [92, 100, 84, 96, 60, 0, 88, 100, 72];
  return (
    <Panel p={p} id="draft">
      <div className="grid gap-3">
        <div className="flex items-center gap-2">
          <Mark size={18} />
          <span className="text-[13px] font-semibold text-ink">Pantara AI</span>
          <span className={`${CHIP} ml-auto bg-sunk text-ink-3`}>Sample</span>
        </div>
        <div className="bk-page" aria-label="Sample draft, not real content" role="img">
          {widths.map((w, i) => (w ? <i key={i} style={{ width: `${w}%`, "--i": i } as CSSProperties} /> : <span key={i} className="h-1" />))}
        </div>
      </div>
    </Panel>
  );
}

/** Access: what is connected for the work, as granted chips. `google`: the owner's own Google connection, read only when the owner is the
 *  reader; anyone else sees sample chips. */
export function AccessPanel({ p, google }: { p: Part; google: { state: "live" | "reconnect"; drive: boolean } | null | "none" }) {
  const real = google !== null;
  // PLACEHOLDER (backend): granting a taker access to the owner's connections does not exist yet; these chips are samples
  const items = real
    ? google === "none" ? [{ name: "Google", on: false }] : [{ name: "Google", on: google.state === "live" }, ...(google.drive ? [{ name: "Google Drive", on: google.state === "live" }] : [])]
    : [{ name: "Google Drive", on: true }, { name: "Google Docs", on: true }];
  return (
    <Panel p={p} id="access">
      <ul className="flex gap-2 flex-wrap">
        {items.map((x) => (
          <li key={x.name} className="inline-flex items-center gap-2 h-9 pl-3 pr-1.5 rounded-full bg-sunk text-[13px] font-semibold text-ink">
            {x.name}
            <span className={`${CHIP} ${x.on ? "bg-verified-room text-verified-deep" : "bg-surface text-ink-3"}`}>{x.on ? "Granted" : "Not connected"}</span>
          </li>
        ))}
        {!real && <li><span className={`${CHIP} bg-sunk text-ink-3`}>Sample</span></li>}
      </ul>
      <div className="flex items-center gap-2 flex-wrap">
        <Button tone="line" size="sm" disabled aria-disabled>Grant access</Button>
        <span className={`${CHIP} bg-sunk text-ink-3`}>Coming soon</span>
      </div>
    </Panel>
  );
}

/** The done checklist: each criterion, met once both sides ticked it (or the job closed). */
export function ChecklistPanel({ p, checks }: { p: Part; checks: { text: string; met: boolean }[] }) {
  const met = checks.filter((c) => c.met).length;
  return (
    <Panel p={p} title="Done checklist" id="checklist">
      {checks.length === 0 ? <p className="text-[13.5px] text-ink-3">No checklist</p> : <>
        <div className="flex items-center gap-3">
          <span className="flex gap-1 flex-1" aria-hidden>{checks.map((c, i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: c.met ? "var(--color-verified)" : "var(--color-sunk)" }} />)}</span>
          <span className="text-[12.5px] text-ink-3 tabular-nums whitespace-nowrap">{met} of {checks.length} met</span>
        </div>
        <ol className="grid rounded-[16px] overflow-hidden shadow-[inset_0_0_0_1px_var(--color-line)]">
          {checks.map((c, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-4 py-3 border-b border-line last:border-0">
              <span aria-hidden className="grid place-items-center size-7 rounded-[9px] text-[12px] font-bold tabular-nums" style={c.met ? { background: "var(--color-verified)", color: "#fff" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
                {c.met ? <svg width="13" height="13" viewBox="0 0 12 12"><path d="M2.4 6.2l2.3 2.3L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}
              </span>
              <span className="text-[14.5px] font-semibold leading-[1.45] text-ink break-words pt-[3px]">{c.text}<span className="sr-only">{c.met ? ": met" : ": not met yet"}</span></span>
            </li>
          ))}
        </ol>
      </>}
    </Panel>
  );
}

/** Price and hold: the money road for the two sides (drawn by the page), else the price and whether it is held. */
export function PricePanel({ p, price, currency, held, pays, road }: { p: Part; price: bigint; currency: string; held: boolean; pays: string; road: React.ReactNode }) {
  return (
    <Panel p={p} title="Price and hold" id="price">
      {road ?? (
        <div className="grid gap-3">
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <Money minor={price} currency={currency} size={30} weight={800} className="font-display leading-none" exact />
            <HeldChip held={held} long />
          </div>
          <span className={`${CHIP} w-fit bg-sunk text-ink-2`}>{pays}</span>
        </div>
      )}
    </Panel>
  );
}

/** The deadline: the date and time, the clock, the time used up. */
export function DeadlinePanel({ p, deadline, from, posted, hue, tz }: { p: Part; deadline: Date | null; from: Date | null; posted: Date | null; hue: string; tz: Fmt }) {
  return (
    <Panel p={p} id="deadline">
      {!deadline ? <p className="text-[13.5px] text-ink-3">No deadline</p> : (
        <div className="grid gap-3">
          <b className="font-display font-[800] text-[24px] leading-none tracking-[-0.03em] tabular-nums"><Clock to={deadline} fallback={dueWords(deadline)} /></b>
          <Deplete from={from} to={deadline} height={6} hue={hue} />
          <dl className="grid gap-1.5 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Due</dt><dd className="font-semibold text-ink tabular-nums text-right">{fmtDateTime(deadline, tz)}</dd></div>
            {posted && <div className="flex justify-between gap-3"><dt className="text-ink-3">Posted</dt><dd className="font-semibold text-ink tabular-nums text-right">{fmtDate(posted, tz)}</dd></div>}
          </dl>
        </div>
      )}
    </Panel>
  );
}
