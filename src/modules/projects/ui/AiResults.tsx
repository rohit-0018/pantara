"use client";
// Pantara AI's results in one list at the foot of the project (client calls 2026-11-07, 16:00: "not pop up, expand, view tabs"; 2026-11-24, 01:44: open in place, download): each opens in place, downloads, runs again
// for its credits after one confirm, and the market bricks left are posted only when the member presses for it.
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { Prose } from "@/modules/assistant/ui/Prose";
import { svgUrl } from "@/modules/studio/svg-edit";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import { OPEN_WORK, useWorkLive, type OpenWork } from "@/modules/agent/ui/useWorkLive";
import { quoteRunAction, runProjectAction, postReadyAction } from "@/app/_actions/project-map";
import type { Brick, Workspace } from "../workspace-queries";
import { runPlan, workIdOf } from "./map-model";

const WORD = { running: "Making it…", done: "Ready", failed: "Did not finish" } as const;
const PILL = { running: "bg-brand-soft text-brand-ink", done: "bg-verified-room text-verified-deep", failed: "bg-disputed-room text-disputed-deep" } as const;
const ghost = "inline-flex items-center h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
type Ask = { planId: string; seq: number; quoteId: string; credits: number } | { planId: string; post: number[] };

/** A finished piece read in place (client call 2026-11-24, 01:43:19): the words, the drawing, the picture or the page in a sandbox, with its file to keep. */
function Opened({ workId, title }: { workId: string; title: string }) {
  const { w, gone } = useWorkLive(workId, true);
  if (gone) return <p className="text-[13px] text-ink-2">This piece can no longer be read here.</p>;
  if (!w || w.state !== "done") return <p className="text-[12.5px] text-ink-3 inline-flex items-center gap-2"><Mark size={14} className="mark-think" />Opening…</p>;
  return (
    <div className="grid gap-2.5 tab-in">
      <div className="max-h-[420px] overflow-auto rounded-[14px] border border-line bg-paper">
        {w.form === "text" && w.excerpt && <div className="p-4 text-[14px] leading-[1.65] text-ink"><Prose text={w.excerpt} /></div>}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as the chat shows it */}
        {w.form === "visual" && w.svg && <img src={svgUrl(w.svg)} alt={title} className="block w-full h-auto bg-white p-4" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w.form === "picture" && w.preview && <img src={w.preview} alt={title} className="block w-full h-auto" />}
        {w.form === "site" && w.preview && <iframe sandbox="" src={w.preview} title={`Preview: ${title}`} referrerPolicy="no-referrer" className="block w-full h-[420px] bg-white" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={w.download} download className={`${ghost} bg-ink text-paper border-ink`}>{w.file ? `Download .${w.file}` : "Download"}</a>
        <button type="button" className={ghost} onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${title}": ` }))}>Change it</button>
      </div>
    </div>
  );
}

export function AiResults({ ws, canEdit }: { ws: Workspace[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { // a piece the chat made, opened from there
    const show = (e: Event) => { const id = (e as CustomEvent<OpenWork>).detail.workId; setOpen(id); requestAnimationFrame(() => document.getElementById(`res-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };
    window.addEventListener(OPEN_WORK, show);
    return () => window.removeEventListener(OPEN_WORK, show);
  }, []);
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
      <div className="flex items-center gap-x-3 min-h-9">
        <h2 id="ai-results" className="font-display font-[800] text-[17.5px] tracking-[-0.02em] leading-none text-ink inline-flex items-center gap-2"><Mark size={18} />Pantara AI results</h2>
        <span className="font-mono text-[12px] text-ink-3">{made.length} piece{made.length === 1 ? "" : "s"}</span>
      </div>
      <ul className="@container grid divide-y divide-line rounded-[20px] border border-line bg-surface overflow-hidden">
        {made.map(({ planId, b }) => (
          <li key={`${planId}-${b.seq}`} id={`res-${workIdOf(b.ai.work.href)}`} className="grid gap-2 px-4 py-3.5 md:px-5">
            <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 h-5 text-[11px] font-semibold ${PILL[b.ai.work.state]}`}>{b.ai.work.state === "running" && <Mark size={11} className="mark-think" />}{WORD[b.ai.work.state]}</span>
              <span className="text-[13.5px] font-semibold flex-1 min-w-0 line-clamp-2 @min-[820px]:line-clamp-1" title={b.title}>{b.title}{b.ai.what && <span className="font-normal text-ink-3"> · {b.ai.what}</span>}</span>
              <span className="flex items-center gap-2 flex-wrap w-full @min-[820px]:w-auto">
                {b.ai.work.state === "done" && <>
                  <button type="button" aria-expanded={open === workIdOf(b.ai.work.href)} onClick={() => setOpen(open === workIdOf(b.ai.work.href) ? null : workIdOf(b.ai.work.href))} className={btn}>{open === workIdOf(b.ai.work.href) ? "Close" : "Open"}</button>
                  {open !== workIdOf(b.ai.work.href) && <a href={`${b.ai.work.href}/download`} download className={`${btn} inline-flex items-center`}>Download</a>}
                </>}
                {b.ai.work.state === "failed" && <button type="button" aria-expanded={why === `${planId}-${b.seq}`} onClick={() => setWhy(why === `${planId}-${b.seq}` ? null : `${planId}-${b.seq}`)} className={btn}>See why</button>}
                {canEdit && b.ai.work.state !== "running" && <button type="button" disabled={busy} onClick={() => again(planId, b.seq)} className={btn}>Run again</button>}
              </span>
            </div>
            {open === workIdOf(b.ai.work.href) && b.ai.work.state === "done" && <Opened workId={open!} title={b.title} />}
            {why === `${planId}-${b.seq}` && b.ai.work.state === "failed" && (
              <div className="rounded-[12px] bg-disputed-room p-3 text-[13px] text-disputed-deep grid gap-1.5 tab-in">
                <p>{b.workSays ?? "Pantara AI did not finish this one, and its credits went back."}</p>
                <Link href={b.ai.work.href} className="font-semibold underline underline-offset-2 w-fit">Open the full page</Link>
              </div>
            )}
            {ask && "quoteId" in ask && ask.planId === planId && ask.seq === b.seq && askBox(<>Make <b>{b.title}</b> again for <b>{ask.credits} credit{ask.credits === 1 ? "" : "s"}</b>; the version you have stays.</>)}
          </li>
        ))}
        {canEdit && ready.map((r) => (
          <li key={r.planId} className="flex items-center gap-x-3 gap-y-2 flex-wrap px-4 py-3 md:px-5 bg-sunk/60 text-[13px] text-ink-2">{/* the post line is the card's foot, not a stray row under it (user 2026-11-26) */}
            <span className="flex-1 min-w-[10rem] inline-flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-verified shrink-0" />{r.post.length} brick{r.post.length === 1 ? " is" : "s are"} ready for the market.</span>
            {!(ask && "post" in ask && ask.planId === r.planId) && <button type="button" disabled={busy} onClick={() => setAsk({ planId: r.planId, post: r.post })} className={btn}>Post them</button>}
            {ask && "post" in ask && ask.planId === r.planId && <div className="w-full">{askBox(<>Post {r.post.length} brick{r.post.length === 1 ? "" : "s"} to the market now?</>)}</div>}
          </li>
        ))}
      </ul>
      {says && <p role={says.ok ? "status" : "alert"} className={`text-[12.5px] ${says.ok ? "text-verified-deep" : "text-disputed-deep"}`}>{says.text}</p>}
    </section>
  );
}
