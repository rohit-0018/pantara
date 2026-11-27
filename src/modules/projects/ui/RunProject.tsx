"use client";
// "Run project" (client calls 2026-11-07 and 2026-11-13): everything, Pantara AI's bricks first, or only the bricks picked; the AI bricks start together
// after one confirm that names the credits, and nothing is posted that the member did not choose. Results land in the list at the foot of the page.
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { quoteRunAction, runProjectAction, postReadyAction, type RunQuote } from "@/app/_actions/project-map";
import { setByAction } from "@/app/_actions/studio";
import type { Brick } from "../workspace-queries";
import { runPlan, runPick, type RunMode } from "./map-model";

const POLL_MS = 4000;
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
const MODES: { id: RunMode; label: string }[] = [{ id: "all", label: "Both" }, { id: "ai", label: "Pantara AI only" }, { id: "pick", label: "Choose jobs" }];
/** What one press does, in a sentence (user 2026-11-27: "0 bricks for Pantara AI · 17 to post" made no sense). */
const MODE_SAYS: Record<RunMode, string> = { all: "Pantara AI starts its jobs and the others are posted to the market.", ai: "Only Pantara AI's jobs start; nothing is posted.", pick: "Only the jobs you tick run; the others wait." };

export function RunProject({ planId, bricks, canEdit }: { planId: string; bricks: Brick[]; canEdit: boolean }) {
  const router = useRouter();
  const run = runPlan(bricks);
  const [busy, start] = useTransition();
  const [mode, setMode] = useState<RunMode>("all");
  const [picked, setPicked] = useState<number[]>([]);
  const [quotes, setQuotes] = useState<{ list: RunQuote[]; total: number; skipped: { seq: number; says: string }[]; later: number; post: number[]; hold: number[] } | null>(null);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const [queue, setQueue] = useState<number[]>([]); // human bricks held for AI work, posted when it lands
  const sending = useRef(false);
  const making = run.running.length;
  useEffect(() => {
    if (!making) return;
    const t = setTimeout(() => router.refresh(), POLL_MS); // the next read waits for this one to land: a slow page never cancels its own refresh
    return () => clearTimeout(t);
  }, [making, router, bricks]);
  const due = queue.filter((s) => run.post.some((b) => b.seq === s));
  const dueKey = due.join(",");
  useEffect(() => {
    if (!dueKey || sending.current) return;
    sending.current = true;
    const seqs = dueKey.split(",").map(Number);
    void postReadyAction({ planId, seqs }).then((o) => {
      setQueue((q) => q.filter((s) => !seqs.includes(s)));
      setSays({ ok: o.ok, text: o.says });
      router.refresh();
    }).catch(() => { setQueue((q) => q.filter((s) => !seqs.includes(s))); setSays({ ok: false, text: "Those jobs were not posted; post them from here." }); }).finally(() => { sending.current = false; });
  }, [dueKey, planId, router]);
  const plan = runPick(run, mode, picked);
  const anything = plan.start.length + plan.post.length + plan.hold.length > 0;
  const ask = () => start(async () => {
    setSays(null);
    const q = plan.start.length ? await quoteRunAction({ planId, seqs: plan.start }) : { ok: true as const, quotes: [], total: 0, skipped: [], later: 0 };
    if (!q.ok) { setSays({ ok: false, text: q.says }); return; }
    setQuotes({ list: q.quotes, total: q.total, skipped: q.skipped, later: q.later, post: plan.post, hold: plan.hold });
  });
  const go = () => start(async () => {
    const o = await runProjectAction({ planId, quoteIds: quotes!.list.map((q) => q.quoteId), post: quotes!.post });
    setSays({ ok: o.ok, text: o.says });
    if (o.ok) { setQueue(quotes!.hold); setPicked([]); }
    setQuotes(null);
    router.refresh();
  });
  const title = (seq: number) => bricks.find((b) => b.seq === seq)?.title ?? `Brick ${seq}`;
  const choices = [...run.start, ...run.post, ...run.held];
  // jobs Pantara AI can make whole but left on the market (plans cut before 2026-11-27 defaulted there): handed over in one tap
  const canTake = bricks.filter((b) => b.ai?.can && b.ai.mode === "full" && b.ai.by !== "ai" && !b.postedJobId && !b.ai.work);
  const giveAi = () => start(async () => {
    setSays(null);
    for (const b of canTake) { const o = await setByAction({ planId, seq: b.seq, by: "ai" }); if (!o.ok) { setSays({ ok: false, text: o.says }); break; } }
    router.refresh();
  });
  return (
    <div className="@container rounded-[20px] border border-line bg-surface p-4 md:p-5" aria-label="Run the project">
      {/* the button ends the card on a phone, and sits beside the counts where there is room (user 2026-11-26) */}
      <div className="grid gap-3 @lg:grid-cols-[minmax(0,1fr)_auto] @lg:items-center [&>*]:min-w-0 @lg:[&>:not(:first-child):not(button)]:col-span-2">
      <div className="flex items-center gap-x-5 gap-y-2 flex-wrap min-h-10">
        {(run.start.length + making) > 0 && <span className="inline-flex items-center gap-1.5 text-[13px]"><Mark size={16} className={making ? "mark-think" : ""} />Pantara AI makes <b>{n(run.start.length + making, "job")}</b>{making ? `, ${making} now` : ""}</span>}
        {(run.post.length + run.held.length) > 0 && <span className="text-[13px]"><b>{n(run.post.length + run.held.length, "job")}</b> {run.post.length + run.held.length === 1 ? "goes" : "go"} to the market{run.held.length ? `, ${run.held.length} after Pantara AI's` : ""}</span>}
        {!(run.start.length + making) && !canTake.length && <span className="text-[12.5px] text-ink-3">None of these is work Pantara AI makes whole.</span>}
        {canEdit && canTake.length > 0 && !quotes && <button type="button" disabled={busy} onClick={giveAi} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[color-mix(in_srgb,var(--color-brand)_45%,var(--color-line))] bg-brand-soft text-[12.5px] font-semibold text-ink hover:border-brand disabled:opacity-60"><Mark size={14} />Give Pantara AI its {n(canTake.length, "job")}</button>}
      </div>
        {canEdit && !quotes && <button type="button" disabled={busy || !anything} onClick={ask} className="btn-depth btn-dark order-last @lg:order-none @lg:col-start-2 @lg:row-start-1 w-full @lg:w-auto h-10 px-5 inline-flex items-center justify-center rounded-full bg-ink text-paper text-[14px] font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{busy ? "Checking…" : run.start.length && run.post.length + run.held.length ? "Run project" : run.start.length ? "Make with Pantara AI" : `Post ${n(run.post.length, "job")}`}</button>}
      {canEdit && !quotes && run.start.length > 0 && run.post.length + run.held.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="sr-only">What runs</legend>
          <div className="grid grid-cols-3 @md:flex gap-0.5 rounded-full bg-sunk p-0.5 @md:w-fit max-w-full overflow-x-auto [scrollbar-width:none]">
            {MODES.map((m) => (
              <label key={m.id} className="shrink-0 whitespace-nowrap h-8 px-2 @md:px-3 rounded-full inline-flex items-center justify-center text-[12px] @md:text-[12.5px] font-semibold cursor-pointer text-ink-2 hover:text-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
                <input type="radio" name={`run-${planId}`} className="sr-only" checked={mode === m.id} onChange={() => setMode(m.id)} />{m.label}
              </label>
            ))}
          </div>
          <p className="text-[12.5px] text-ink-2">{MODE_SAYS[mode]}</p>
          {mode === "pick" && (
            <div className="flex flex-wrap gap-1.5">{choices.map((b) => (
              <label key={b.seq} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 h-7 text-[12px] cursor-pointer has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
                <input type="checkbox" className="sr-only" checked={picked.includes(b.seq)} onChange={(e) => setPicked(e.target.checked ? [...picked, b.seq] : picked.filter((s) => s !== b.seq))} />
                {run.start.includes(b) && <Mark size={11} />}{b.title}
              </label>
            ))}</div>
          )}
        </fieldset>
      )}
      {quotes && (
        <div className="rounded-[14px] bg-brand-soft p-3.5 grid gap-2.5" role="group" aria-label="Confirm the run">
          {quotes.list.length > 0 && <ul className="grid gap-1 text-[13px]">{quotes.list.map((q) => <li key={q.quoteId} className="flex gap-2"><span className="flex-1 min-w-0 truncate">{title(q.seq)}</span><b className="tabular-nums">{q.credits} credit{q.credits === 1 ? "" : "s"}</b></li>)}</ul>}
          {quotes.skipped.length > 0 && <ul className="grid gap-1 text-[12.5px] text-ink-2">{quotes.skipped.map((s) => <li key={s.seq}>{title(s.seq)}: {s.says}</li>)}</ul>}
          <p className="text-[13.5px]">{quotes.list.length ? <>Pantara AI makes {n(quotes.list.length, "brick")}{quotes.list.length > 1 ? " at the same time" : ""} for <b>{quotes.total} credit{quotes.total === 1 ? "" : "s"}</b> in all; {quotes.list.length > 1 ? "any that fails gives its credits back" : "they come back if it fails"}. </> : null}{quotes.later ? <>{n(quotes.later, "more Pantara AI brick", "more Pantara AI bricks")} {quotes.later === 1 ? "runs" : "run"} on the next press. </> : null}{quotes.post.length ? <>{n(quotes.post.length, "brick")} {quotes.post.length === 1 ? "goes" : "go"} to the market now{quotes.list.length ? "; the Pantara AI work starts even if posting does not" : ""}. </> : null}{quotes.hold.length ? <>{n(quotes.hold.length, "brick")} {quotes.hold.length === 1 ? "is" : "are"} posted once the Pantara AI work {quotes.hold.length === 1 ? "it waits on" : "they wait on"} is done.</> : null}</p>
          <div className="flex gap-2"><button type="button" disabled={busy || !(quotes.list.length + quotes.post.length + quotes.hold.length)} onClick={go} className="btn-depth btn-dark h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold disabled:opacity-60">{busy ? "Starting…" : "Confirm and run"}</button><button type="button" disabled={busy} onClick={() => setQuotes(null)} className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold">Not now</button></div>
        </div>
      )}
      {run.unpriced.length > 0 && <p className="text-[12.5px] text-ink-2">{n(run.unpriced.length, "brick")} still {run.unpriced.length === 1 ? "needs" : "need"} a price before {run.unpriced.length === 1 ? "it" : "they"} can be posted.</p>}
      {queue.length > 0 && <p className="text-[12.5px] text-ink-2">Waiting for Pantara AI: {queue.map(title).join(", ")} will be posted when it is done, if this page stays open.</p>}
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{says.text}</p>}
      </div>
    </div>
  );
}
