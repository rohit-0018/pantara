"use client";
// "Run project" (client calls 2026-11-07, 2026-11-13; user 2026-11-27): two ticked lists, each job can be left out; one confirm names the credits.
// Each list says what happens to its ticked jobs, the bar at the foot says what the press does, and the press opens a review that runs
// nothing until Run now (user 2026-11-27: "run this project needs to be intuitive").
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { Icon } from "@/ui/icons";
import { fmt } from "@/core/money";
import { quoteRunAction, runProjectAction, postReadyAction, type RunQuote } from "@/app/_actions/project-map";
import type { Brick } from "../workspace-queries";
import { runPlan } from "./map-model";

const POLL_MS = 4000;
const FIRST = 6; // rows in view per lane before "Show all"
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

type Row = { seq: number; title: string; waits: boolean; field: string; hue: string; price: string | null; currency: string };

/** What the ticked rows cost, one figure per currency. */
function totalOf(rows: Row[], off: number[]) {
  const sums = rows.filter((r) => !off.includes(r.seq) && r.price !== null).reduce<Record<string, bigint>>((a, r) => ({ ...a, [r.currency]: (a[r.currency] ?? 0n) + BigInt(r.price!) }), {});
  return Object.entries(sums).map(([c, v]) => fmt(v, c)).join(" + ");
}

/** The drawn box over a hidden checkbox: persimmon with a tick when on, a bar when only some are, empty when off. */
function Box({ on, some = false, className = "" }: { on: boolean; some?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`grid place-items-center size-[18px] shrink-0 rounded-[6px] border text-[11px] font-bold transition-colors motion-reduce:transition-none ${on || some ? "bg-brand border-brand text-[#1b1420]" : "border-ink-3 bg-paper"} ${className}`}>
      {on ? "✓" : some ? <span className="w-2 h-0.5 rounded-full bg-current" /> : null}
    </span>
  );
}

/** One lane: what happens to its ticked jobs, a select-all in its head, each job its own tick, a long lane folded after six. */
function Lane({ id, title, sub, allName, chip, rows, off, setOff, disabled }: { id: string; title: string; sub: string; allName: string; chip: React.ReactNode; rows: Row[]; off: number[]; setOff: (f: (o: number[]) => number[]) => void; disabled: boolean }) {
  const [all, setAll] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const seqs = rows.map((r) => r.seq);
  const on = rows.filter((r) => !off.includes(r.seq)).length;
  const every = on === rows.length, some = on > 0 && !every;
  useEffect(() => { if (pick.current) pick.current.indeterminate = some; }, [some]); // "some ticked" has no attribute, only this property
  const total = totalOf(rows, off);
  const shown = all ? rows : rows.slice(0, FIRST);
  return (
    <fieldset className="@container grid gap-2.5 content-start min-w-0 rounded-[16px] bg-sunk p-3" aria-labelledby={`${id}-h`} aria-describedby={`${id}-s`} disabled={disabled}>
      <div className="flex items-start gap-2.5">
        {chip}
        <div className="grid gap-0.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2"><h3 id={`${id}-h`} className="text-[13.5px] text-ink">{title}</h3><span className="text-[12px] text-ink-3 tabular-nums">{`${on} of ${rows.length}${total ? ` · ${total}` : ""}`}</span></div>
          <p id={`${id}-s`} className="text-[12px] text-ink-2">{sub}</p>
        </div>
        <label className="shrink-0 inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] font-semibold text-ink-2 cursor-pointer transition-colors motion-reduce:transition-none hover:bg-surface hover:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
          <input ref={pick} type="checkbox" className="sr-only" aria-label={allName} checked={every} onChange={(e) => setOff((o) => (e.target.checked ? o.filter((s) => !seqs.includes(s)) : [...new Set([...o, ...seqs])]))} />
          <Box on={every} some={some} />All
        </label>
      </div>
      <ul className="grid gap-1.5 w-full @xl:grid-cols-2 @4xl:grid-cols-3">{/* a fieldset sizes its children to their content: the list and each row span the lane */}
        {shown.map((r) => {
          const ticked = !off.includes(r.seq);
          return (
            <li key={r.seq} className="min-w-0">
              <label className={`flex w-full h-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 cursor-pointer text-[13px] transition-colors motion-reduce:transition-none hover:border-ink/25 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink ${ticked ? "bg-surface border-line" : "bg-transparent border-dashed border-line"}`}>
                <input type="checkbox" className="sr-only" checked={ticked} onChange={(e) => setOff((o) => (e.target.checked ? o.filter((s) => s !== r.seq) : [...o, r.seq]))} />
                <Box on={ticked} className="mt-0.5" />
                <span className="min-w-0 flex-1 grid gap-1">
                  <span className={`line-clamp-2 leading-snug ${ticked ? "text-ink font-medium" : "text-ink-3"}`} title={r.title}>{r.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-[11.5px] text-ink-3">
                    <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: r.hue }} /><span className="truncate">{r.field}</span></span>
                    {r.waits && <span title="Posted once the Pantara AI job it waits on is done" className={`inline-flex items-center h-[18px] px-1.5 rounded-full text-[11px] font-semibold ${ticked ? "bg-brand-soft text-brand-ink" : "border border-dashed border-line"}`}>Waits for Pantara AI</span>}
                  </span>
                </span>
                {r.price !== null && <span className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${ticked ? "text-ink" : "text-ink-3"}`}>{fmt(BigInt(r.price), r.currency)}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      {rows.length > FIRST && <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="justify-self-start text-[12px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2">{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </fieldset>
  );
}

export function RunProject({ planId, bricks, canEdit }: { planId: string; bricks: Brick[]; canEdit: boolean }) {
  const router = useRouter();
  const run = runPlan(bricks);
  const [busy, start] = useTransition();
  const [off, setOff] = useState<number[]>([]); // the jobs left out; every job is in until unticked
  const [quotes, setQuotes] = useState<{ list: RunQuote[]; total: number; skipped: { seq: number; says: string }[]; later: number; post: number[]; hold: number[] } | null>(null);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const [queue, setQueue] = useState<number[]>([]); // human bricks held for AI work, posted when it lands
  const sending = useRef(false);
  const review = useRef<HTMLButtonElement>(null), check = useRef<HTMLHeadingElement>(null), opened = useRef(false);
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
  useEffect(() => { // focus follows the swap: to the review's title (never Run now, so a second press cannot run it), then back to the button
    if (quotes) { opened.current = true; check.current?.focus(); }
    else if (opened.current) { opened.current = false; review.current?.focus(); }
  }, [quotes]);
  const keep = (bs: { seq: number }[]) => bs.map((b) => b.seq).filter((s) => !off.includes(s));
  const plan = { start: keep(run.start), post: keep(run.post), hold: keep(run.held) };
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
    if (o.ok) { setQueue(quotes!.hold); setOff([]); }
    setQuotes(null);
    router.refresh();
  });
  const title = (seq: number) => bricks.find((b) => b.seq === seq)?.title ?? `Brick ${seq}`;
  const row = (b: Brick, waits = false): Row => ({ seq: b.seq, title: b.title, field: b.fieldName, hue: b.hue.solid, price: b.price, currency: b.currency, waits });
  const aiRows: Row[] = run.start.map((b) => ({ ...row(b), price: null })); // Pantara AI's are paid in credits, quoted at the review
  const marketRows: Row[] = [...run.post.map((b) => row(b)), ...run.held.map((b) => row(b, true))];
  const both = aiRows.length > 0 && marketRows.length > 0;
  const going = plan.post.length + plan.hold.length, cost = totalOf(marketRows, off);
  const summary = [plan.start.length ? `Pantara AI makes ${n(plan.start.length, "job")}` : "", going ? `${plan.start.length ? going : n(going, "job")} ${going === 1 ? "goes" : "go"} to the Market${cost ? ` (${cost})` : ""}` : ""].filter(Boolean).join(" · ") || "Nothing ticked yet";
  const does = both ? "Pantara AI starts its jobs now; the others go to the Market." : aiRows.length ? "Pantara AI starts its jobs now." : marketRows.length ? "The jobs go to the Market for people to take." : making ? null : "Nothing is ready to run.";
  const can = !!quotes && quotes.list.length + quotes.post.length + quotes.hold.length > 0;
  const id = `run-${planId}`;
  const btn = "h-10 inline-flex items-center justify-center rounded-full font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  const dark = `btn-depth btn-dark px-5 bg-ink text-paper text-[14px] disabled:opacity-50 ${btn}`;

  return (
    <section aria-labelledby={`${id}-h`} className="@container rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-4">
      <div className="grid gap-1">
        <h2 id={`${id}-h`} className="text-[15px] text-ink">Run this project</h2>
        {does && <p className="text-[13px] text-ink-2">{does}</p>}
        {making > 0 && <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink"><Mark size={14} className="mark-think" />Pantara AI is making {n(making, "job")} now.</p>}
      </div>
      {canEdit && !quotes && (aiRows.length > 0 || marketRows.length > 0) && <>
        <div className={`grid gap-3 ${both ? "@3xl:grid-cols-2" : ""}`}>
          {aiRows.length > 0 && <Lane id={`ai-${planId}`} title="Pantara AI makes these" sub="Starts now, paid in credits" allName="Select all jobs Pantara AI makes" chip={<Mark size={32} />} rows={aiRows} off={off} setOff={setOff} disabled={busy} />}
          {marketRows.length > 0 && <Lane id={`mk-${planId}`} title="Posted to the Market" sub="People can take them once posted" allName="Select all jobs posted to the Market" chip={<span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] border border-line bg-surface text-ink"><Icon name="market" /></span>} rows={marketRows} off={off} setOff={setOff} disabled={busy} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
          <p id={`${id}-sum`} className={`flex-1 min-w-[min(100%,14rem)] text-[13.5px] ${anything ? "font-medium text-ink" : "text-ink-3"}`}>{summary}</p>
          <button ref={review} type="button" disabled={busy || !anything} onClick={ask} aria-describedby={`${id}-sum`} className={`w-full @md:w-auto ${dark}`}>{busy ? "Checking…" : "Review and run"}</button>
        </div>
      </>}
      {quotes && (
        <div className="rounded-[16px] bg-brand-soft p-4 grid gap-3" role="group" aria-labelledby={`${id}-c`}>
          <h3 ref={check} id={`${id}-c`} tabIndex={-1} className="justify-self-start text-[14px] text-ink">Check and run</h3>
          {quotes.list.length > 0 && (
            <div className="grid gap-2">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink"><Mark size={20} />Pantara AI makes {n(quotes.list.length, "job")}</p>
              <ul className="grid divide-y divide-line rounded-[12px] bg-surface text-[13px]">
                {quotes.list.map((q) => <li key={q.quoteId} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2"><span className="flex-1 min-w-0 truncate" title={title(q.seq)}>{title(q.seq)}</span><span className="shrink-0 tabular-nums text-ink-2">{n(q.credits, "credit")}</span>{q.model && <span className="basis-full text-[12px] text-ink-2">{q.model}</span>}</li>)}
                <li className="flex items-baseline gap-3 px-3 py-2"><span className="flex-1 font-semibold">Total</span><b className="shrink-0 tabular-nums">{n(quotes.total, "credit")}</b></li>
              </ul>
              <p className="text-[12.5px] text-ink-2">{quotes.list.length > 1 ? "They run at the same time; any that fails gives its credits back." : "Its credits come back if it fails."}</p>
            </div>
          )}
          {(quotes.post.length > 0 || quotes.hold.length > 0) && (
            <ul className="grid gap-1.5 text-[13px] text-ink">
              {quotes.post.length > 0 && <li className="flex items-start gap-2"><Icon name="market" size={16} className="mt-px shrink-0 text-ink-2" /><span>{n(quotes.post.length, "job")} {quotes.post.length === 1 ? "goes" : "go"} to the Market now.{quotes.list.length ? " Pantara AI's work starts even if posting fails." : ""}</span></li>}
              {quotes.hold.length > 0 && <li className="flex items-start gap-2"><Icon name="market" size={16} className="mt-px shrink-0 text-ink-2" /><span>{n(quotes.hold.length, "job")} {quotes.hold.length === 1 ? "goes" : "go"} to the Market once the Pantara AI work {quotes.hold.length === 1 ? "it waits" : "they wait"} on is done.</span></li>}
            </ul>
          )}
          {(quotes.later > 0 || quotes.skipped.length > 0) && <ul className="grid gap-1 text-[12.5px] text-ink-2">{quotes.later > 0 && <li>{n(quotes.later, "more Pantara AI job", "more Pantara AI jobs")} {quotes.later === 1 ? "starts" : "start"} on your next run.</li>}{quotes.skipped.map((s) => <li key={s.seq}>{title(s.seq)}: {s.says}</li>)}</ul>}
          {!can && <p className="text-[13px] text-ink-2">Nothing here can run yet.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !can} onClick={go} className={dark}>{busy ? "Starting…" : "Run now"}</button>
            <button type="button" disabled={busy} onClick={() => setQuotes(null)} className={`px-4 border border-line bg-surface text-ink text-[13.5px] transition-colors motion-reduce:transition-none hover:border-ink/30 disabled:opacity-50 ${btn}`}>Back</button>
          </div>
        </div>
      )}
      {run.unpriced.length > 0 && <p className="text-[12.5px] text-ink-2">{n(run.unpriced.length, "job")} still {run.unpriced.length === 1 ? "needs" : "need"} a price before {run.unpriced.length === 1 ? "it" : "they"} can be posted.</p>}
      {queue.length > 0 && <p className="text-[12.5px] text-ink-2">Waiting for Pantara AI: {queue.map(title).join(", ")} will be posted when it is done, if this page stays open.</p>}
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{says.text}</p>}
    </section>
  );
}
