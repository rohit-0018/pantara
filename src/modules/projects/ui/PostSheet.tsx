"use client";
// The confirm-before-post sheet (design/35, 2026-12-09): "Review and run" opens it, and nothing posts or starts without its one button. A side sheet
// on a desktop, a bottom sheet under 768px; the native <dialog> carries the focus trap, Esc and the backdrop, as the Edit details drawer does.
// Each Market brick folds open to what the company hands over, what done means, its due date and its price, all editable; only changed lines are sent.
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { fmt, toInputString, toMinor, withFee } from "@/core/money";
import { TICK_WORDS } from "@/core/tick-words";

export type SheetRow = { seq: number; title: string; field: string; /** only a company with this licence may take it */ licence?: string | null; hue: string; price: string; currency: string; scope: string | null; criteria: string[]; /** how success is measured, as Pantara AI suggested it (Checklist 54) */ measures?: string[]; /** what the worker will need access to (Checklist 52.3) */ access?: string[]; due: string; /** the row has its own due date; unset, `due` is the sheet's estimate and is saved as shown */ dueSet?: boolean; waits: boolean; /** waits on a Pantara AI piece nobody has started, so it cannot post by itself */ stalled?: boolean };
/** When the buyer pays the price into the hold: the job form's own three choices (jobs/schema.ts). */
export type HeldWhen = "on_accept" | "on_post" | "none";
const HELD_WHEN: { v: HeldWhen; label: string; says: string }[] = [
  { v: "on_accept", label: "When a company takes the job", says: "You pay each price into a hold when somebody takes the job." },
  { v: "on_post", label: "As soon as it is posted", says: "You pay each price into a hold now; each job shows whether its money is in." },
  { v: "none", label: "Not held, paid outside Pantara", says: "You pay the company yourself. Pantara holds nothing." },
];
/** Who gets a job (client call 2026-12-07, brick routes): the Market, one company by its handle, or one of the poster's societies. */
export type Route = { seq: number; kind: "company" | "society"; to: string };
export type Room = { id: string; name: string };
export type SheetEdit = { seq: number; title?: string; scope?: string | null; price?: string; due?: string; criteria?: string[]; measures?: string[]; /** due only repeats the estimate shown: not a change of the member's */ estimate?: true };
export type Line = { title: string; scope: string; price: string; due: string; criteria: string[]; measures: string[] };
/** What the owner ticks before anything is posted (Checklist 54). */
export const TICK = TICK_WORDS;

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
const day = (iso: string) => (iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`)) : "No date");
export const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);
// the unlayered base input height outranks a utility (QA 2026-12-12 #40)
const field = "w-full min-h-11! px-3 rounded-[10px] border border-line bg-sunk text-[14px] font-medium tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

const licenceName = (kind: string) => (kind.length <= 4 ? kind.toUpperCase() : kind.replace(/-/g, " ")); // as authz.jobNeeds says it
export function lineOf(r: SheetRow): Line { return { title: r.title, scope: r.scope ?? "", price: toInputString(BigInt(r.price)), due: r.due, criteria: r.criteria, measures: r.measures ?? [] }; }
function problem(l: Line): string | null {
  if (l.title.trim().length < 3) return "Give the job a title of at least 3 letters.";
  const m = toMinor(l.price.replace(/[£$€,\s]/g, ""));
  if (m === null || m <= 0n) return "Write the price as a number, like 1200 or 1,200.50.";
  if (l.due && l.due < tomorrow()) return "The due date must be in the future.";
  return null;
}

/** Pure: the lines the member changed, as sent; a row with no due date of its own sends the date the sheet showed (#59 review). */
export function sheetEdits(rows: SheetRow[], line: (r: SheetRow) => Line): SheetEdit[] {
  return rows.flatMap((r) => {
    const l = line(r), o = lineOf(r), kept = l.criteria.map((c) => c.trim()).filter(Boolean);
    const e: SheetEdit = { seq: r.seq };
    if (l.title.trim() !== o.title.trim()) e.title = l.title.trim();
    if (l.scope.trim() !== o.scope.trim()) e.scope = l.scope.trim() || null;
    if (l.price !== o.price) e.price = l.price.replace(/[£$€,\s]/g, "");
    if (l.due !== o.due) e.due = l.due;
    else if (r.dueSet === false && l.due) { e.due = l.due; e.estimate = true; } // the date shown is the date posted, estimate or not
    if (kept.length && kept.join("\n") !== o.criteria.join("\n")) e.criteria = kept;
    const measured = l.measures.map((m) => m.trim()).filter(Boolean);
    if (measured.join("\n") !== o.measures.join("\n")) e.measures = measured; // an unchanged suggestion is posted as Pantara AI wrote it
    return Object.keys(e).length > 1 ? [e] : [];
  });
}

/** Pure: who a job goes to, beside its field in the folded line; null for the Market, which the heading says unless some jobs go elsewhere. */
export function goesTo(r: Route | undefined, rooms: Room[], mixed = false): string | null {
  if (!r) return mixed ? "Anyone on the Market" : null; // a folded row must not post to the open Market unseen (QA 2026-12-14 C)
  if (r.kind === "society") return `Only ${rooms.find((x) => x.id === r.to)?.name ?? "a society"}`;
  const h = r.to.trim().replace(/^@/, "");
  return h ? `Only @${h}` : "One company";
}

export function PostSheet({ open, onClose, market, unpriced, ai, rooms = [], busy, says, onConfirm }: {
  open: boolean; onClose: () => void; market: SheetRow[]; unpriced: { seq: number; title: string; field: string; hue: string }[];
  ai: { titles: string[]; credits: number; /** the model line of the first quote, said once so the price is explained */ model?: string }; /** the societies this company is in */ rooms?: Room[]; busy: boolean; says: string | null; onConfirm: (edits: SheetEdit[], heldWhen: HeldWhen, routes: Route[], /** the owner ticked TICK (Checklist 54) */ confirmed: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [lines, setLines] = useState<Record<number, Line>>({});
  const [held, setHeld] = useState<HeldWhen>("on_accept");
  const [routes, setRoutes] = useState<Record<number, Route>>({}); // a job with none goes to the Market
  const [ticked, setTicked] = useState(false); // nothing posts until the owner has said the terms are checked (Checklist 54)
  const line = (r: SheetRow) => lines[r.seq] ?? lineOf(r);
  const set = (r: SheetRow, patch: Partial<Line>) => setLines((m) => ({ ...m, [r.seq]: { ...line(r), ...patch } }));
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setLines({}); setRoutes({}); setTicked(false); d.showModal(); } else if (!open && d.open) d.close();
  }, [open]);
  const live = market;
  const why = (r: SheetRow) => problem(line(r)) ?? (routes[r.seq]?.kind === "company" && !routes[r.seq]!.to.trim() ? "Write the company's handle, or send the job to the Market." : null);
  const bad = live.filter((r) => why(r));
  const onMarket = live.filter((r) => !routes[r.seq]), goes = (r: SheetRow) => goesTo(routes[r.seq], rooms, onMarket.length < live.length);
  const priced = (r: SheetRow) => withFee(toMinor(line(r).price.replace(/[£$€,\s]/g, "")) ?? 0n, r.currency, held); // the fee on top, as Money & profit says it (QA 18 Dec H8)
  // one figure per currency, as the Run lane says it (QA 18 Dec F2)
  const sumOf = (rows: SheetRow[]) => Object.entries(rows.reduce<Record<string, bigint>>((a, r) => ({ ...a, [r.currency]: (a[r.currency] ?? 0n) + priced(r) }), {})).map(([c, v]) => fmt(v, c)).join(" + ");
  const total = sumOf(live);
  const route = (r: SheetRow, v: string) => setRoutes((m) => { const { [r.seq]: was, ...rest } = m; return !v ? rest : { ...rest, [r.seq]: v === "company" ? { seq: r.seq, kind: "company", to: was?.kind === "company" ? was.to : "" } : { seq: r.seq, kind: "society", to: v } }; });
  const edits = (): SheetEdit[] => sheetEdits(live, line);
  // a held row posts later, when its Pantara AI piece is done, so it is never counted as posting now (QA 2026-12-10 #6)
  const later = live.filter((r) => r.waits), now = live.filter((r) => !r.waits);
  const posting = now.length, making = ai.titles.length, saving = !posting && !making && later.length > 0;
  const label = [posting ? `Post ${n(posting, "job")} · ${sumOf(now)} with Pantara's fee` : "", making ? `${posting ? "and start" : "Start"} ${n(making, "piece")} with Pantara AI (${n(ai.credits, "credit")})` : "", saving ? `Save ${n(later.length, "job")} for after Pantara AI` : ""].filter(Boolean).join(" ") || "Nothing to run";
  const after = [posting ? now.every((r) => routes[r.seq]) ? "Each job goes only to who you chose." : now.some((r) => routes[r.seq]) ? "Jobs for the Market show there as soon as they post. The others go only to who you chose." : "Each job shows on the Market as soon as it posts." : "Nothing goes to the Market now.", later.some((r) => !r.stalled) ? "A job after Pantara AI posts when its piece is done, even if you leave this page." : "", later.some((r) => r.stalled) ? "A job whose Pantara AI piece is not started cannot post until that piece is started." : ""].filter(Boolean).join(" ");
  return (
    <dialog ref={ref} aria-labelledby="ps-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="fixed m-0 p-0 outline-none bg-surface text-ink border-line max-w-none overscroll-contain backdrop:bg-[color-mix(in_srgb,var(--color-brand-deep)_60%,transparent)] open:flex flex-col
        inset-y-0 right-0 left-auto h-dvh max-h-dvh w-[min(620px,100vw)] border-l shadow-[var(--lift-pop)]
        max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:h-[90dvh] max-md:max-h-[90dvh] max-md:w-full max-md:border-l-0 max-md:border-t max-md:rounded-t-[24px]
        transition-[translate,opacity,overlay,display] duration-300 ease-[cubic-bezier(.16,1,.3,1)] transition-discrete starting:open:translate-x-8 max-md:starting:open:translate-x-0 max-md:starting:open:translate-y-8 starting:open:opacity-0 motion-reduce:transition-none">
      <div className="flex items-start gap-4 px-4 md:px-7 pt-4 md:pt-6 pb-4 border-b border-line">
        <div className="grid gap-1.5 min-w-0">
          <h2 id="ps-title" className="font-display font-[800] text-[20px] md:text-[24px] tracking-[-0.02em] leading-tight">{[posting ? `Post ${n(posting, "job")}` : "", making ? `${posting ? "start" : "Start"} ${n(making, "piece")}` : "", saving ? `Save ${n(later.length, "job")} for after Pantara AI` : ""].filter(Boolean).join(" and ")}</h2>
          <p className="text-[14px] text-ink-2 max-w-[46ch]">Check what each company hands over and when. Change any line before it goes out.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="tap-44 ml-auto grid place-items-center size-11 shrink-0 rounded-full text-ink-2 hover:text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><Icon name="x" size={16} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 md:px-7 pb-6">
        {(live.length > 0 || unpriced.length > 0) && <div className="flex items-baseline gap-2.5 pt-5 pb-2"><b className="text-[15px]">{onMarket.length < live.length ? "For companies" : "On the Market"}</b><span className="text-[12.5px] text-ink-3">{n(live.length, "job")}</span><span className="ml-auto font-semibold tabular-nums">{total} with Pantara&apos;s fee</span></div>}
        {live.map((r, i) => {
          const l = line(r), wrong = why(r);
          return (
            <details key={r.seq} open={i === 0 || !!wrong} className="group mt-2 rounded-[12px] border border-line open:border-ink-4 bg-surface">
              <summary className="tap-44 list-none [&::-webkit-details-marker]:hidden cursor-pointer grid grid-cols-[1fr_auto_20px] md:grid-cols-[1fr_auto_auto_20px] items-center gap-3 md:gap-3.5 min-h-[60px] py-3 pl-4 pr-3.5 rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                <span className="grid gap-1 min-w-0">
                  <span className="font-semibold text-[15px] leading-snug">{l.title || r.title}</span>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: r.hue }} /><span className="truncate">{r.field}</span>{goes(r) && <span className="shrink-0 max-w-[55%] truncate font-semibold text-ink-2">· {goes(r)}</span>}{r.waits && <span className="text-brand-ink font-semibold">{r.stalled ? "· needs its Pantara AI piece started" : "· after Pantara AI"}</span>}{wrong && <span className="text-disputed-deep font-semibold">· check this line</span>}</span>
                </span>
                <span className="max-md:hidden text-[12px] text-ink-3 tabular-nums text-right">Due {day(l.due)}</span>
                <span className="font-bold text-[15px] tabular-nums text-right min-w-16">{fmt(toMinor(l.price.replace(/[£$€,\s]/g, "")) ?? 0n, r.currency)}</span>
                <Icon name="chevron" size={16} className="rotate-90 text-ink-3 transition-transform motion-reduce:transition-none group-open:-rotate-90" />
              </summary>
              <div className="grid gap-4 px-4 pb-4">
                <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">Title<input value={l.title} maxLength={160} onChange={(e) => set(r, { title: e.target.value })} className={field} /></label>
                <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">What they hand over<textarea value={l.scope} maxLength={600} rows={3} onChange={(e) => set(r, { scope: e.target.value })} className={`${field} py-2.5 font-normal normal-nums resize-y`} /></label>
                <div>
                  <h3 className="text-[12px] font-semibold text-ink-3 mb-1.5">Done means</h3>
                  <ul className="grid gap-1.5">
                    {l.criteria.map((c, k) => (
                      <li key={k} className="flex items-center gap-2.5">
                        <span aria-hidden className="grid place-items-center size-[18px] shrink-0 rounded-[6px] bg-brand text-[#1b1420]"><Icon name="check" size={11} /></span>
                        <input value={c} aria-label={`Check ${k + 1} for ${r.title}`} maxLength={300} onChange={(e) => set(r, { criteria: l.criteria.map((x, j) => (j === k ? e.target.value : x)) })} className="flex-1 min-w-0 min-h-11! px-2 rounded-[8px] bg-transparent border border-transparent hover:border-line text-[14px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink" />
                        {l.criteria.length > 1 && <button type="button" aria-label={`Remove check ${k + 1}`} onClick={() => set(r, { criteria: l.criteria.filter((_, j) => j !== k) })} className="tap-44 grid place-items-center size-11 shrink-0 rounded-full text-ink-3 hover:text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={13} /></button>}
                      </li>
                    ))}
                  </ul>
                  {l.criteria.length < 20 && <button type="button" onClick={() => set(r, { criteria: [...l.criteria, ""] })} className="tap-44 mt-1 inline-flex items-center gap-1.5 min-h-11 text-[13.5px] font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><Icon name="plus" size={13} />Add a check</button>}
                </div>
                <div>
                  <h3 className="text-[12px] font-semibold text-ink-3 mb-1.5">How success is measured</h3>
                  {l.measures.length > 0 && <ul className="grid gap-1.5">
                    {l.measures.map((m, k) => (
                      <li key={k} className="flex items-center gap-2.5">
                        <span aria-hidden className="grid place-items-center size-[18px] shrink-0 rounded-[6px] bg-sunk text-ink-2"><Icon name="chart" size={11} /></span>
                        <input value={m} aria-label={`Measure ${k + 1} for ${r.title}`} maxLength={200} onChange={(e) => set(r, { measures: l.measures.map((x, j) => (j === k ? e.target.value : x)) })} className="flex-1 min-w-0 min-h-11! px-2 rounded-[8px] bg-transparent border border-transparent hover:border-line text-[14px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink" />
                        <button type="button" aria-label={`Remove measure ${k + 1}`} onClick={() => set(r, { measures: l.measures.filter((_, j) => j !== k) })} className="tap-44 grid place-items-center size-11 shrink-0 rounded-full text-ink-3 hover:text-ink hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={13} /></button>
                      </li>
                    ))}
                  </ul>}
                  {l.measures.length < 8 && <button type="button" onClick={() => set(r, { measures: [...l.measures, ""] })} className="tap-44 mt-1 inline-flex items-center gap-1.5 min-h-11 text-[13.5px] font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><Icon name="plus" size={13} />Add a measure</button>}
                </div>
                {(r.access ?? []).length > 0 && <p className="text-[13.5px] text-ink-2"><b className="text-ink">Before they start, they&rsquo;ll need:</b> {r.access!.join(", ")}. You give it on the job page once a company is chosen.</p>}
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">Due<input type="date" min={tomorrow()} value={l.due} onChange={(e) => set(r, { due: e.target.value })} className={field} /></label>
                  <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">Price ({r.currency})<input inputMode="decimal" value={l.price} onChange={(e) => set(r, { price: e.target.value })} aria-invalid={!!problem(l)} className={field} /></label>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">Who gets it
                    <select value={routes[r.seq] ? (routes[r.seq]!.kind === "company" ? "company" : routes[r.seq]!.to) : ""} onChange={(e) => route(r, e.target.value)} className={field}>
                      <option value="">Anyone on the Market</option><option value="company">One company</option>
                      {rooms.length > 0 && <optgroup label="Only a society">{rooms.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>}
                    </select>
                  </label>
                  {routes[r.seq]?.kind === "company" && <label className="grid gap-1.5 text-[12px] font-semibold text-ink-3">Their handle<input value={routes[r.seq]!.to} placeholder="@handle" autoComplete="off" autoCapitalize="none" maxLength={80} onChange={(e) => setRoutes((m) => ({ ...m, [r.seq]: { seq: r.seq, kind: "company", to: e.target.value } }))} className={field} /></label>}
                </div>
                {wrong && <p role="alert" className="text-[13px] text-disputed-deep">{wrong}</p>}
                {r.licence && <p className="text-[13.5px] text-delivered-deep">Only a company with a confirmed {licenceName(r.licence)} licence can take this.</p>}
                <p className="text-[13.5px] text-ink-2 pt-3 border-t border-dashed border-line"><b className="text-ink">If you dispute:</b> the {fmt(toMinor(l.price.replace(/[£$€,\s]/g, "")) ?? 0n, r.currency)} {held === "none" ? "was never held by Pantara, so it is between you and the company; a Pantara operator still decides" : "stays held and a Pantara operator decides"} against {l.criteria.filter((c) => c.trim()).length === 1 ? "this check" : `these ${l.criteria.filter((c) => c.trim()).length} checks`}.</p>
              </div>
            </details>
          );
        })}
        {live.length > 0 && <div className="mt-3 rounded-[12px] border border-line px-4 py-3.5 grid gap-2">
          <label htmlFor="ps-held" className="text-[12px] font-semibold text-ink-3">When your money is held</label>
          <select id="ps-held" value={held} onChange={(e) => setHeld(e.target.value as HeldWhen)} aria-describedby="ps-held-s" className={field}>{HELD_WHEN.map((h) => <option key={h.v} value={h.v}>{h.label}</option>)}</select>
          <p id="ps-held-s" className="text-[13.5px] text-ink-2">{HELD_WHEN.find((h) => h.v === held)!.says}</p>
        </div>}
        {unpriced.map((u) => (
          <div key={u.seq} className="mt-2 rounded-[12px] border border-dashed border-line px-4 py-3 min-h-[60px] grid gap-1">
            <span className="font-semibold text-[15px] leading-snug">{u.title}</span>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-3"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: u.hue }} />{u.field}<span className="text-delivered-deep font-semibold">· Needs a price, so it stays out of this post</span></span>
          </div>
        ))}
        {making > 0 && <>
          <div className="flex items-baseline gap-2.5 pt-6 pb-2"><b className="text-[15px]">Pantara AI</b><span className="text-[12.5px] text-ink-3">{n(making, "job")}</span><span className="ml-auto font-semibold tabular-nums">{n(ai.credits, "credit")}</span></div>
          <div className="rounded-[12px] bg-sunk px-4 py-3.5 grid gap-1">
            <span className="flex items-center gap-2 font-semibold text-[15px]"><Mark size={20} />Starts as soon as you post</span>
            <p className="text-[14px] text-ink-2">{ai.titles.join(", ")}.</p>
            {ai.model && <p className="text-[12.5px] text-ink-3">{ai.model}</p>}
          </div>
        </>}
      </div>
      <div className="border-t border-line px-4 md:px-7 pt-4 pb-5 grid gap-2.5">
        {says && <p role="alert" className="text-[13px] text-disputed-deep">{says}</p>}
        {posting + later.length > 0 && <label className="flex items-start gap-2.5 text-[13.5px] text-ink-2 cursor-pointer"><input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand-deep)]" /><span>{TICK}</span></label>}
        <button type="button" disabled={busy || bad.length > 0 || (!posting && !making && !saving) || (posting + later.length > 0 && !ticked)} onClick={() => onConfirm(edits(), held, live.flatMap((r) => routes[r.seq] ?? []), ticked)} className="btn-depth btn-dark w-full min-h-[52px] px-5 py-2 rounded-full bg-brand text-[#1b1420] font-bold text-[15px] leading-tight text-center whitespace-normal disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{busy ? "Starting…" : label}</button>
        <div className="flex items-center justify-between gap-3 text-[12px] text-ink-3"><span>{after}</span><button type="button" onClick={onClose} className="tap-44 shrink-0 min-h-11 px-2 font-semibold underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">Cancel</button></div>
      </div>
    </dialog>
  );
}
