"use client";
// A brick's field, waits, time, phase and scope, each changed where it is shown (client 2026-11-05: every field editable); saves through editRows.
import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { PHASES } from "@/core/engine/cut";
import { editBrickAction } from "@/app/_actions/agent";
import { fixedOrigin, place } from "@/ui/Select";
import { Icon } from "@/ui/icons";
import type { EditCtx } from "./InlineEdit";

type Details = { weeks?: number | null; scope?: string | null; fieldId?: string; phase?: string | null; dependsOn?: number[] };

const eyebrow = "text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3";
const primary = "h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const quiet = "h-8 px-3 rounded-full text-[12.5px] font-semibold text-ink-2 hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink";
const Err = ({ says }: { says: string | null }) => says ? <p role="alert" className="text-[12px] text-disputed-deep">{says}</p> : null;

// the plan's newest `at` from this tab's own saves: a quick second edit must not carry the version the page was drawn with
const latest = new Map<string, string>();

function useSave(ctx: EditCtx, seq: number) {
  const router = useRouter();
  const [says, setSays] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = (d: Details, then?: () => void) => start(async () => {
    const o = await editBrickAction({ planId: ctx.planId, at: [ctx.at, latest.get(ctx.planId) ?? ""].sort().at(-1)!, seq, field: "details", value: JSON.stringify(d), threadId: ctx.threadId }).catch(() => null);
    if (!o) { setSays("Not saved: the connection dropped. Try again."); return; }
    if (!o.ok) { setSays(o.says); if (o.code === "stale") router.refresh(); return; }
    setSays(null);
    if (o.board) { latest.set(ctx.planId, o.board.at); ctx.onSaved?.(o.board); }
    then?.();
    router.refresh();
  });
  return { save, pending, says, clear: () => setSays(null) };
}

// portalled out of the <summary>, so a click inside never folds the brick
function Pop({ label, face, hold, onOpen, children }: { label: string; face: React.ReactNode; /** a save in flight keeps the panel open */ hold?: boolean; onOpen?: () => void; children: (close: () => void) => React.ReactNode }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<{ box: DOMRect; host: Element } | null>(null);
  const box = open?.box ?? null;
  const close = () => setOpen(null);
  const wasOpen = useRef(false);
  useEffect(() => { if (wasOpen.current && !open) btn.current?.focus({ preventScroll: true }); wasOpen.current = !!open; }, [open]);
  const held = useRef(hold);
  useEffect(() => { held.current = hold; }, [hold]);
  useEffect(() => {
    if (!box) return;
    const away = (e: Event) => { const t = e.target as Node; if (!held.current && !btn.current?.contains(t) && !panel.current?.contains(t)) { wasOpen.current = false; setOpen(null); } };
    const moved = (e: Event) => { if (!held.current && !panel.current?.contains(e.target as Node)) { wasOpen.current = false; setOpen(null); } };
    const shut = () => { if (!held.current) { wasOpen.current = false; setOpen(null); } };
    document.addEventListener("pointerdown", away, true);
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", shut);
    panel.current?.querySelector<HTMLElement>("[data-first], button, input")?.focus({ preventScroll: true });
    return () => { document.removeEventListener("pointerdown", away, true); window.removeEventListener("scroll", moved, true); window.removeEventListener("resize", shut); };
  }, [box]);
  // the brick lifts on hover (a transform), which moves the origin of position: fixed
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const cb = fixedOrigin(node), r = cb?.getBoundingClientRect();
    node.style.translate = cb && r ? `${cb.scrollLeft - r.left - cb.clientLeft}px ${cb.scrollTop - r.top - cb.clientTop}px` : "";
  }, [box]);
  return (
    <>
      <button ref={btn} type="button" aria-haspopup="dialog" aria-expanded={!!box} aria-controls={box ? id : undefined} aria-label={label} title={label}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); const b = e.currentTarget; if (!open) onOpen?.(); setOpen((o) => (o ? null : { box: b.getBoundingClientRect(), host: b.closest("dialog, [role=dialog], [aria-modal=true]") ?? document.body })); }}
        onKeyUp={(e) => e.stopPropagation()} /* Space on the chip must not fold the brick */
        className="group/chip relative inline-flex items-center gap-1 h-6 -mx-1 px-1 rounded-md cursor-pointer text-ink-2 transition-colors hover:bg-sunk hover:text-ink aria-expanded:bg-sunk aria-expanded:text-ink focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none after:absolute after:-inset-y-0.5 after:inset-x-0 after:content-['']">
        {face}
        <Icon name="chevron" size={11} className="rotate-90 opacity-40 transition-opacity group-hover/chip:opacity-100 group-aria-expanded/chip:opacity-100" />
      </button>
      {open && createPortal(
        <div ref={panel} id={id} role="dialog" aria-label={label} style={{ ...place(open.box, true), width: place(open.box, true).minWidth }}
          onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} onChange={(e) => e.stopPropagation()}
          onKeyDown={(e) => { if (e.key === "Tab") return; e.stopPropagation(); if (e.key === "Escape") close(); }}
          onBlur={(e) => { const t = e.relatedTarget as Node | null; if (t && !held.current && !panel.current?.contains(t) && !btn.current?.contains(t)) { wasOpen.current = false; setOpen(null); } }}
          className="arrive z-[90] overflow-auto rounded-[14px] border border-line bg-surface p-2 text-[12.5px] text-ink shadow-[0_18px_40px_-16px_rgba(29,19,32,0.35)]">
          {children(close)}
        </div>, open.host)}
    </>
  );
}

const Row = ({ on, onClick, disabled, children, first }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode; first?: boolean }) => (
  <button type="button" aria-pressed={on} onClick={onClick} disabled={disabled} data-first={first || undefined}
    className={`w-full min-h-8 px-2.5 rounded-[10px] flex items-center gap-2 text-left cursor-pointer hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50 ${on ? "font-semibold text-ink" : "text-ink-2"}`}>
    {children}<span aria-hidden className={`ml-auto ${on ? "" : "invisible"}`}><Icon name="check" size={13} /></span>
  </button>
);

export function FieldChip({ ctx, seq, fieldId, name, dot }: { ctx: EditCtx; seq: number; fieldId: string; name: string; dot: string }) {
  const { save, pending, says, clear } = useSave(ctx, seq);
  return (
    <Pop hold={pending} onOpen={clear} label={`Job ${seq}'s field, ${name}: change it`} face={<><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: dot }} />{name}</>}>
      {(close) => (
        <div className="grid gap-1">
          <p className={`${eyebrow} px-2.5 pt-1`}>Field</p>
          {(ctx.fields ?? []).map((f) => (
            <Row key={f.id} on={f.id === fieldId} first={f.id === fieldId} disabled={pending} onClick={() => (f.id === fieldId ? close() : save({ fieldId: f.id }, close))}>
              <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: f.solid ?? "var(--color-mute)" }} />{f.name}
            </Row>
          ))}
          <p className="px-2.5 pt-1 text-[11.5px] text-ink-3">Another field drops the job type; the Studio picks it again.</p>
          <Err says={says} />
        </div>
      )}
    </Pop>
  );
}

type Saver = ReturnType<typeof useSave>;

export function WaitsChip({ ctx, seq, after }: { ctx: EditCtx; seq: number; after: number[] }) {
  const saver = useSave(ctx, seq);
  return (
    <Pop hold={saver.pending} onOpen={saver.clear} label={`Job ${seq} ${after.length ? `starts after ${after.join(", ")}` : "can start now"}: change what it waits on`} face={after.length ? `after ${after.join(", ")}` : "can start now"}>
      {(close) => <Waits ctx={ctx} seq={seq} after={after} close={close} saver={saver} />}
    </Pop>
  );
}

function Waits({ ctx, seq, after, close, saver: { save, pending, says } }: { ctx: EditCtx; seq: number; after: number[]; close: () => void; saver: Saver }) {
  const [pick, setPick] = useState(after);
  const others = (ctx.rows ?? []).filter((x) => x.seq !== seq);
  return (
        <div className="grid gap-1">
          <p className={`${eyebrow} px-2.5 pt-1`}>Starts after</p>
          <Row on={!pick.length} first onClick={() => setPick([])}>Nothing, it can start now</Row>
          {others.map((o) => { const on = pick.includes(o.seq); return (
            <Row key={o.seq} on={on} onClick={() => setPick((a) => (on ? a.filter((x) => x !== o.seq) : [...a, o.seq].sort((x, y) => x - y)))}>
              <b className="font-mono text-[11px] text-ink-3 shrink-0">{o.seq}</b><span className="truncate">{o.title}</span>
            </Row>
          ); })}
          <div className="flex gap-2 px-1 pt-1.5">
            <button type="button" className={primary} disabled={pending} onClick={() => (pick.join() === after.join() ? close() : save({ dependsOn: pick }, close))}>{pending ? "Saving…" : "Save"}</button>
            <button type="button" className={quiet} onClick={close}>Cancel</button>
          </div>
          <Err says={says} />
        </div>
  );
}

const QUICK = [1, 2, 3, 4, 6, 8];

type Time = { ctx: EditCtx; seq: number; weeks: number; from?: "settled" | "default" | "member" };

export function TimeChip({ face, ...t }: Time & { face: React.ReactNode }) {
  const saver = useSave(t.ctx, t.seq);
  return (
    <Pop hold={saver.pending} onOpen={saver.clear} label={`Job ${t.seq}'s time, about ${Math.max(1, Math.round(t.weeks))} week${Math.max(1, Math.round(t.weeks)) === 1 ? "" : "s"}: change it`} face={face}>
      {(close) => <TimePanel {...t} close={close} saver={saver} />}
    </Pop>
  );
}

function TimePanel({ weeks, from, close, saver: { save, pending, says } }: Time & { close: () => void; saver: Saver }) {
  const shown = Math.max(1, Math.round(weeks));
  const [v, setV] = useState(from === "member" ? String(weeks) : "");
  const typed = Number(v);
  const ok = v.trim() !== "" && typed >= 0.5 && typed <= 104;
  return (
        <div className="grid gap-2 p-1">
          <p className={eyebrow}>Time for this job</p>
          <div className="grid grid-cols-6 gap-1" role="group" aria-label="Weeks">
            {QUICK.map((w) => { const on = from === "member" && weeks === w; return (
              <button key={w} type="button" aria-pressed={on} disabled={pending} data-first={on || undefined} onClick={() => (on ? close() : save({ weeks: w }, close))}
                className={`h-9 rounded-[10px] border text-center font-mono text-[12.5px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50 ${on ? "border-ink bg-ink text-paper" : w === shown && from !== "member" ? "border-dashed border-ink-3 text-ink" : "border-line text-ink-2 hover:bg-sunk hover:text-ink"}`}>{w}</button>
            ); })}
          </div>
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (ok) save({ weeks: typed }, close); }}>
            <label className="flex items-center gap-1.5 text-ink-2">Other
              <input type="number" min={0.5} max={104} step={0.5} inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} aria-label="Weeks, 0.5 to 104"
                className="h-9 w-20 rounded-[10px] border border-line bg-paper px-2.5 font-mono text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-ink" />wk
            </label>
            <button type="submit" className={`${primary} ml-auto`} disabled={pending || !ok}>{pending ? "Saving…" : "Set"}</button>
          </form>
          {from === "member"
            ? <button type="button" className="justify-self-start text-[12px] font-semibold text-ink-2 underline decoration-dotted underline-offset-4 hover:text-ink" disabled={pending} onClick={() => save({ weeks: null }, close)}>Use the Studio&apos;s guess again</button>
            : <p className="text-[11.5px] text-ink-3">The dashed one is the Studio&apos;s guess, {from === "settled" ? "from settled work like it" : "rough for this kind of step"}.</p>}
          <Err says={says} />
        </div>
  );
}

/** The phase bar is the picker: a step clicked is the phase. */
export function PhasePick({ ctx, seq, phase, solid, room }: { ctx: EditCtx; seq: number; phase: number; solid: string; room: string }) {
  const { save, pending, says } = useSave(ctx, seq);
  return (
    <dd className="grid gap-1.5">
      <span className="flex gap-1" role="group" aria-label={`Job ${seq}'s phase`}>
        {PHASES.map((ph, i) => (
          <button key={ph} type="button" aria-pressed={i === phase} aria-label={ph} title={`Set the phase to ${ph}`} disabled={pending} onClick={() => i !== phase && save({ phase: ph })}
            className="group/seg flex-1 h-4 grid items-center cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-wait">
            <span className={`h-1.5 rounded-full transition-transform group-hover/seg:scale-y-[1.7] motion-reduce:transition-none ${i <= phase ? "" : "bg-line group-hover/seg:bg-ink-4"}`} style={i <= phase ? { background: i === phase ? solid : room } : undefined} />
          </button>
        ))}
      </span>
      <span className="text-[12.5px] text-ink">{phase >= 0 ? <><b className="capitalize font-semibold">{PHASES[phase]}</b> <span className="text-ink-3">· {phase + 1} of {PHASES.length}</span></> : <span className="text-ink-3">Not set: pick a step</span>}</span>
      <Err says={says} />
    </dd>
  );
}

export function ScopeEdit({ ctx, seq, scope, children }: { ctx: EditCtx; seq: number; scope: string; children: React.ReactNode }) {
  const { save, pending, says } = useSave(ctx, seq);
  const [on, setOn] = useState(false);
  const [v, setV] = useState(scope);
  const go = () => (v.trim() === scope.trim() ? setOn(false) : save({ scope: v.trim() || null }, () => setOn(false)));
  return (
    <section className="grid gap-2" aria-label="Scope">
      <h3 className={`${eyebrow} flex items-center gap-2`}>
        Scope
        {!on && <button type="button" onClick={() => { setV(scope); setOn(true); }} aria-label={`Edit job ${seq}'s scope`} title="Edit the scope"
          className="ml-auto normal-case tracking-normal inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink">✎ Edit</button>}
      </h3>
      {on ? (
        <div className="grid gap-2">
          <textarea autoFocus value={v} onChange={(e) => setV(e.target.value)} maxLength={600} rows={4} aria-label={`Job ${seq}'s scope: what is in and out`} disabled={pending}
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setOn(false); } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } }}
            className="w-full rounded-[10px] border border-ink bg-paper px-2.5 py-2 text-[13px] leading-[1.55] text-ink resize-y focus-visible:outline-none" />
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={go} disabled={pending} className={primary}>{pending ? "Saving…" : "Save"}</button>
            <button type="button" onClick={() => setOn(false)} disabled={pending} className={quiet}>Cancel</button>
            <span className="text-[11.5px] text-ink-3">⌘/Ctrl+Enter saves · Esc cancels</span>
          </div>
          <Err says={says} />
        </div>
      ) : children}
    </section>
  );
}
