"use client";
// "Run project" (client calls 2026-11-07, 2026-11-13; user 2026-11-27): two lists, Pantara AI's jobs and the market's, every job ticked
// to start and each one can be left out; the AI jobs start together after one confirm that names the credits, and nothing is posted that
// was not ticked. Results land in the list at the foot of the page.
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { fmt } from "@/core/money";
import { quoteRunAction, runProjectAction, postReadyAction, type RunQuote } from "@/app/_actions/project-map";
import type { Brick } from "../workspace-queries";
import { runPlan } from "./map-model";

const POLL_MS = 4000;
const FIRST = 6; // rows in view per list before "Show all"
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

type Row = { seq: number; title: string; note?: string; field: string; hue: string; price: string | null; currency: string };
/** One list of jobs, each with its own tick; All and None for the list, and a long list folded after six. */
function Pick({ id, title, icon, rows, off, setOff, disabled }: { id: string; title: string; icon?: React.ReactNode; rows: Row[]; off: number[]; setOff: (f: (o: number[]) => number[]) => void; disabled: boolean }) {
  const [all, setAll] = useState(false);
  const on = rows.filter((r) => !off.includes(r.seq)).length;
  const sums = rows.filter((r) => !off.includes(r.seq) && r.price !== null).reduce<Record<string, bigint>>((a, r) => ({ ...a, [r.currency]: (a[r.currency] ?? 0n) + BigInt(r.price!) }), {});
  const total = Object.entries(sums).map(([c, v]) => fmt(v, c)).join(" + ");
  const shown = all ? rows : rows.slice(0, FIRST);
  return (
    <fieldset className="grid gap-2 content-start min-w-0 w-full rounded-[16px] bg-sunk p-3" aria-labelledby={`${id}-h`} disabled={disabled}>
      <div className="flex items-center gap-2">
        {icon}
        <b id={`${id}-h`} className="text-[13px] font-semibold text-ink">{title}</b>
        <span className="text-[12px] text-ink-3 tabular-nums">{on} of {rows.length}{total ? ` · ${total}` : ""}</span>
        <span className="ml-auto flex gap-2 text-[12px] font-semibold">
          <button type="button" onClick={() => setOff((o) => o.filter((s) => !rows.some((r) => r.seq === s)))} className="text-ink-2 hover:text-ink underline-offset-2 hover:underline disabled:opacity-40" disabled={on === rows.length}>All</button>
          <button type="button" onClick={() => setOff((o) => [...new Set([...o, ...rows.map((r) => r.seq)])])} className="text-ink-2 hover:text-ink underline-offset-2 hover:underline disabled:opacity-40" disabled={on === 0}>None</button>
        </span>
      </div>
      <ul className="grid gap-1.5 w-full @xl:grid-cols-2 @4xl:grid-cols-3">
        {shown.map((r) => {
          const ticked = !off.includes(r.seq);
          return (
            <li key={r.seq}>
              <label className={`flex w-full h-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 cursor-pointer text-[13px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink ${ticked ? "bg-surface border-line hover:border-ink/25" : "bg-transparent border-dashed border-line"}`}>
                <input type="checkbox" className="sr-only" checked={ticked} onChange={(e) => setOff((o) => (e.target.checked ? o.filter((s) => s !== r.seq) : [...o, r.seq]))} />
                <span aria-hidden className={`mt-0.5 grid place-items-center size-[18px] shrink-0 rounded-[6px] border text-[11px] font-bold transition-colors ${ticked ? "bg-brand border-brand text-[#1b1420]" : "border-line-2 bg-paper"}`}>{ticked ? "✓" : ""}</span>
                <span className="min-w-0 flex-1 grid gap-0.5">
                  <span className={`line-clamp-2 leading-snug ${ticked ? "text-ink font-medium" : "text-ink-3"}`} title={r.title}>{r.title}</span>
                  <span className="flex items-center gap-1.5 text-[11.5px] text-ink-3 min-w-0"><span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: r.hue }} /><span className="truncate">{r.field}</span>{r.note && <span className="shrink-0">· {r.note}</span>}</span>
                </span>
                {r.price !== null && <span className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${ticked ? "text-ink" : "text-ink-3"}`}>{fmt(BigInt(r.price), r.currency)}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      {rows.length > FIRST && <button type="button" onClick={() => setAll((a) => !a)} className="justify-self-start text-[12px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2">{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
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
  const going = plan.post.length + plan.hold.length;
  const label = plan.start.length && going ? `Make ${plan.start.length} · post ${going}` : plan.start.length ? `Make ${n(plan.start.length, "job")} with Pantara AI` : going ? `Post ${n(going, "job")}` : "Nothing ticked";
  const row = (b: Brick, note?: string): Row => ({ seq: b.seq, title: b.title, field: b.fieldName, hue: b.hue.solid, price: b.price, currency: b.currency, ...(note && { note }) });
  const aiRows: Row[] = run.start.map((b) => ({ ...row(b), price: null })); // Pantara AI's are paid in credits, quoted at the confirm
  const marketRows: Row[] = [...run.post.map((b) => row(b)), ...run.held.map((b) => row(b, "after Pantara AI's"))];

  return (
    <div className="@container rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-3.5" aria-label="Run the project">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="grid gap-0.5 min-w-0 flex-1">
          <b className="text-[15px] font-semibold text-ink">Run this project</b>
          <span className="text-[12.5px] text-ink-2">{making ? <><Mark size={13} className="mark-think inline-block align-[-2px]" /> Pantara AI is making {n(making, "job")} now. </> : null}Tick what runs now; the rest waits here.</span>
        </div>
        {canEdit && !quotes && <button type="button" disabled={busy || !anything} onClick={ask} className="btn-depth btn-dark w-full @md:w-auto h-10 px-5 inline-flex items-center justify-center rounded-full bg-ink text-paper text-[14px] font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{busy ? "Checking…" : label}</button>}
      </div>
      {canEdit && !quotes && (aiRows.length > 0 || marketRows.length > 0) && (
        <div className="grid gap-3">
          {aiRows.length > 0 && <Pick id={`ai-${planId}`} title="Pantara AI makes" icon={<Mark size={16} />} rows={aiRows} off={off} setOff={setOff} disabled={busy} />}
          {marketRows.length > 0 && <Pick id={`mk-${planId}`} title="Post to the market" rows={marketRows} off={off} setOff={setOff} disabled={busy} />}
        </div>
      )}
      {quotes && (
        <div className="rounded-[14px] bg-brand-soft p-3.5 grid gap-2.5" role="group" aria-label="Confirm the run">
          {quotes.list.length > 0 && <ul className="grid gap-1 text-[13px]">{quotes.list.map((q) => <li key={q.quoteId} className="flex gap-2"><span className="flex-1 min-w-0 truncate">{title(q.seq)}</span><b className="tabular-nums">{q.credits} credit{q.credits === 1 ? "" : "s"}</b></li>)}</ul>}
          {quotes.skipped.length > 0 && <ul className="grid gap-1 text-[12.5px] text-ink-2">{quotes.skipped.map((s) => <li key={s.seq}>{title(s.seq)}: {s.says}</li>)}</ul>}
          <p className="text-[13.5px]">{quotes.list.length ? <>Pantara AI makes {n(quotes.list.length, "job")}{quotes.list.length > 1 ? " at the same time" : ""} for <b>{quotes.total} credit{quotes.total === 1 ? "" : "s"}</b> in all; {quotes.list.length > 1 ? "any that fails gives its credits back" : "they come back if it fails"}. </> : null}{quotes.later ? <>{n(quotes.later, "more Pantara AI job", "more Pantara AI jobs")} {quotes.later === 1 ? "runs" : "run"} on the next press. </> : null}{quotes.post.length ? <>{n(quotes.post.length, "job")} {quotes.post.length === 1 ? "goes" : "go"} to the market now{quotes.list.length ? "; the Pantara AI work starts even if posting does not" : ""}. </> : null}{quotes.hold.length ? <>{n(quotes.hold.length, "job")} {quotes.hold.length === 1 ? "is" : "are"} posted once the Pantara AI work {quotes.hold.length === 1 ? "it waits on" : "they wait on"} is done.</> : null}</p>
          <div className="flex gap-2"><button type="button" disabled={busy || !(quotes.list.length + quotes.post.length + quotes.hold.length)} onClick={go} className="btn-depth btn-dark h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold disabled:opacity-60">{busy ? "Starting…" : "Confirm and run"}</button><button type="button" disabled={busy} onClick={() => setQuotes(null)} className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold">Not now</button></div>
        </div>
      )}
      {run.unpriced.length > 0 && <p className="text-[12.5px] text-ink-2">{n(run.unpriced.length, "job")} still {run.unpriced.length === 1 ? "needs" : "need"} a price before {run.unpriced.length === 1 ? "it" : "they"} can be posted.</p>}
      {queue.length > 0 && <p className="text-[12.5px] text-ink-2">Waiting for Pantara AI: {queue.map(title).join(", ")} will be posted when it is done, if this page stays open.</p>}
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{says.text}</p>}
    </div>
  );
}
