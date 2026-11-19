"use client";
// Pantara AI's results in one list at the foot of the project (client call 2026-11-07, 16:00: "not pop up, expand, view tabs"): each opens, runs again
// for its credits after one confirm, and the market bricks left are posted only when the member presses for it.
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { quoteRunAction, runProjectAction, postReadyAction } from "@/app/_actions/project-map";
import type { Brick, Workspace } from "../workspace-queries";
import { runPlan } from "./map-model";

const WORD = { running: "Making it…", done: "Ready", failed: "Did not finish" } as const;
const PILL = { running: "bg-brand-soft text-brand-ink", done: "bg-verified-room text-verified-deep", failed: "bg-disputed-room text-disputed-deep" } as const;
type Ask = { planId: string; seq: number; quoteId: string; credits: number } | { planId: string; post: number[] };

export function AiResults({ ws, canEdit }: { ws: Workspace[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const plans = ws.map((w) => ({ w, bricks: w.bricks ?? [...w.done, ...w.market] }));
  const made = plans.flatMap(({ w, bricks }) => bricks.filter((b): b is Brick & { ai: { work: NonNullable<NonNullable<Brick["ai"]>["work"]> } } => !!b.ai?.work).map((b) => ({ planId: w.planId, b })));
  const ready = plans.map(({ w, bricks }) => ({ planId: w.planId, post: runPlan(bricks).post.map((b) => b.seq) })).filter((r) => r.post.length);
  if (!made.length) return null;
  const again = (planId: string, seq: number) => start(async () => {
    setSays(null);
    const q = await quoteRunAction({ planId, seqs: [seq], redo: true });
    if (!q.ok || !q.quotes[0]) { setSays({ ok: false, text: q.ok ? q.skipped[0]?.says ?? "Pantara AI is making it already." : q.says }); return; }
    setAsk({ planId, seq, quoteId: q.quotes[0].quoteId, credits: q.quotes[0].credits });
  });
  const confirm = () => start(async () => {
    const a = ask!;
    const o = "quoteId" in a ? await runProjectAction({ planId: a.planId, quoteIds: [a.quoteId], post: [] }) : await postReadyAction({ planId: a.planId, seqs: a.post });
    setAsk(null); setSays({ ok: o.ok, text: o.says }); router.refresh();
  });
  const btn = "h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold hover:border-ink/30 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  const askBox = (text: React.ReactNode) => (
    <div className="rounded-[12px] bg-brand-soft p-3 flex flex-wrap items-center gap-2 text-[13px]" role="group" aria-label="Confirm">
      <span className="flex-1 min-w-[12rem]">{text}</span>
      <button type="button" disabled={busy} onClick={confirm} className="btn-depth btn-dark h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold disabled:opacity-60">{busy ? "Starting…" : "Confirm"}</button>
      <button type="button" disabled={busy} onClick={() => setAsk(null)} className={btn}>Not now</button>
    </div>
  );
  return (
    <section aria-labelledby="ai-results" className="grid gap-3">
      <h2 id="ai-results" className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">Pantara AI results</h2>
      <ul className="grid divide-y divide-line rounded-[18px] border border-line bg-surface">
        {made.map(({ planId, b }) => (
          <li key={`${planId}-${b.seq}`} className="grid gap-2 p-3.5">
            <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 h-5 text-[11px] font-semibold ${PILL[b.ai.work.state]}`}>{b.ai.work.state === "running" && <Mark size={11} className="mark-think" />}{WORD[b.ai.work.state]}</span>
              <span className="text-[13.5px] font-semibold flex-1 min-w-[55%] sm:min-w-0 line-clamp-2 sm:line-clamp-1" title={b.title}>{b.title}{b.ai.what && <span className="font-normal text-ink-3"> · {b.ai.what}</span>}</span>
              {b.ai.work.state === "done" && <Link href={b.ai.work.href} className={`${btn} inline-flex items-center`}>Open</Link>}
              {b.ai.work.state === "failed" && <button type="button" aria-expanded={why === `${planId}-${b.seq}`} onClick={() => setWhy(why === `${planId}-${b.seq}` ? null : `${planId}-${b.seq}`)} className={btn}>See why</button>}
              {canEdit && b.ai.work.state !== "running" && <button type="button" disabled={busy} onClick={() => again(planId, b.seq)} className={btn}>Run again</button>}
            </div>
            {why === `${planId}-${b.seq}` && b.ai.work.state === "failed" && (
              <div className="rounded-[12px] bg-disputed-room p-3 text-[13px] text-disputed-deep grid gap-1.5 tab-in">
                <p>{b.workSays ?? "Pantara AI did not finish this one, and its credits went back."}</p>
                <Link href={b.ai.work.href} className="font-semibold underline underline-offset-2 w-fit">Open the full page</Link>
              </div>
            )}
            {ask && "quoteId" in ask && ask.planId === planId && ask.seq === b.seq && askBox(<>Make <b>{b.title}</b> again for <b>{ask.credits} credit{ask.credits === 1 ? "" : "s"}</b>; the version you have stays.</>)}
          </li>
        ))}
      </ul>
      {canEdit && ready.map((r) => (
        <div key={r.planId} className="flex items-center gap-3 flex-wrap text-[13px]">
          <span className="flex-1">{r.post.length} brick{r.post.length === 1 ? " is" : "s are"} ready for the market.</span>
          {!(ask && "post" in ask && ask.planId === r.planId) && <button type="button" disabled={busy} onClick={() => setAsk({ planId: r.planId, post: r.post })} className={btn}>Post them</button>}
          {ask && "post" in ask && ask.planId === r.planId && askBox(<>Post {r.post.length} brick{r.post.length === 1 ? "" : "s"} to the market now?</>)}
        </div>
      ))}
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{says.text}</p>}
    </section>
  );
}
