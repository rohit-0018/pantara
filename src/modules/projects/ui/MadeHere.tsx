"use client";
// Made for this project (design/35, 2026-12-09): right under the head. What Pantara AI has made, each with its field's own mark and Open, and the
// pieces on the way: being made, stopped (said here once, with Try again) and next. Elsewhere on the page a failure is only a state word.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/ui/Mark";
import { FieldMark } from "@/ui/proto";
import { OPEN_WORK, useWorkLive } from "@/modules/agent/ui/useWorkLive";
import { Thumb } from "@/modules/agent/ui/MadeHere";
import { quoteRunAction, runWithEditsAction } from "@/app/_actions/project-map";
import type { Brick, Workspace } from "../workspace-queries";
import { workIdOf } from "./map-model";
import { sayStarting } from "./run-context";

type Piece = { planId: string; b: Brick };
const n = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
const btn = "tap-44 inline-flex items-center justify-center min-h-11 md:min-h-8 px-3.5 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink hover:border-ink/30 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const short = (t: string) => (t.length > 26 ? `${t.slice(0, 24).trimEnd()}…` : t);
const ORDER = { running: 0, failed: 1 } as const;
const Dot = ({ tone }: { tone: string }) => <span aria-hidden className={`size-1.5 rounded-full shrink-0 ${tone}`} />;

export function MadeHere({ ws, canEdit }: { ws: Workspace[]; canEdit: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [ask, setAsk] = useState<{ planId: string; seq: number; quoteId: string; credits: number } | null>(null);
  const [says, setSays] = useState<string | null>(null);
  const all: Piece[] = ws.flatMap((w) => (w.bricks ?? [...w.done, ...w.market]).filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId).map((b) => ({ planId: w.planId, b })));
  const made = all.filter(({ b }) => b.ai?.work?.state === "done");
  const way = all.filter(({ b }) => b.ai?.work?.state !== "done").sort((x, y) => (ORDER[x.b.ai?.work?.state as keyof typeof ORDER] ?? 2) - (ORDER[y.b.ai?.work?.state as keyof typeof ORDER] ?? 2));
  if (!all.length) return null;
  const open = (b: Brick) => { const id = workIdOf(b.ai?.work?.href ?? null); if (!id) return; window.dispatchEvent(new CustomEvent(OPEN_WORK, { detail: { workId: id, auto: false } })); requestAnimationFrame(() => document.getElementById(`res-${id}`)?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); };
  const again = (planId: string, seq: number) => start(async () => {
    setSays(null);
    const q = await quoteRunAction({ planId, seqs: [seq], redo: true });
    if (!q.ok || !q.quotes[0]) { setSays(q.ok ? q.skipped[0]?.says ?? "Pantara AI is making it already." : q.says); return; }
    setAsk({ planId, seq, quoteId: q.quotes[0].quoteId, credits: q.quotes[0].credits });
  });
  const confirm = () => start(async () => {
    const a = ask!;
    const w = ws.find((x) => x.planId === a.planId)!;
    sayStarting([`${a.planId}:${a.seq}`]); // its brick reads as being made at once (Checklist 34.2)
    const o = await runWithEditsAction({ planId: a.planId, at: w.at, edits: [], quoteIds: [a.quoteId], post: [] });
    if (!o.ok) sayStarting([]);
    setAsk(null); setSays(o.ok ? null : o.says); router.refresh();
  });
  // said as each piece reads, never "on the way" beside "Not started" (QA 15 Dec L-P4)
  const st = ({ b }: Piece) => b.ai?.work?.state, making = way.filter((x) => st(x) === "running").length, stopped = way.filter((x) => st(x) === "failed").length;
  const wayWords = [making ? `${making} being made` : "", stopped ? `${stopped} stopped` : "", way.length - making - stopped ? `${way.length - making - stopped} not started` : ""].filter(Boolean);
  const next = (b: Brick) => (b.after[0] ? `After ${short(b.after[0].title)}` : "Not started");
  return (
    <section id="made-here" aria-labelledby="mh-h" className="grid gap-3.5 scroll-mt-4">
      <div className="flex items-baseline gap-x-3 flex-wrap"><h2 id="mh-h" className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">Made for this project</h2><span className="text-[12.5px] text-ink-3 tabular-nums">{[`${n(made.length, "piece")} made`, ...wayWords].join(" · ")}</span></div>
      <div className={`grid gap-5 ${made.length && way.length ? "md:grid-cols-[auto_minmax(0,1fr)]" : ""} items-start`}>
        {made.length > 0 ? (
          <ul className={`flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap ${way.length ? "md:max-w-[560px]" : ""}`}>{/* capped only beside On the way (QA 2026-12-10 #13) */}
            {made.map(({ b, planId }) => (
              <li key={`${planId}-${b.seq}`} className="shrink-0 w-[148px] md:w-[134px] grid gap-1.5 content-start">
                <span aria-hidden className="grid place-items-center h-[92px] md:h-24 rounded-[10px] border border-line overflow-hidden" style={{ background: `color-mix(in srgb, ${b.hue.solid} 14%, var(--color-surface))` }}><Still b={b} /></span>
                <span className="font-semibold text-[14px] leading-snug line-clamp-3" title={b.title}>{b.title}</span>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-verified-deep"><Dot tone="bg-verified" />Made</span>
                <button type="button" onClick={() => open(b)} aria-label={`Open ${b.title}`} className={`${btn} justify-self-start`}>Open</button>
              </li>
            ))}
          </ul>
        ) : <p className="text-[13.5px] text-ink-3">{n(way.length, "piece")} will land here as Pantara AI makes them.</p>}
        {way.length > 0 && (
          <ul aria-label="On the way" className={`grid ${made.length ? "md:border-l md:border-line md:pl-5 max-md:border-t max-md:border-line max-md:pt-3" : ""}`}>
            {way.slice(0, 3).map(({ b, planId }) => {
              const st = b.ai?.work?.state;
              return (
                <li key={`${planId}-${b.seq}`} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 min-h-[52px] py-1.5 border-b border-line last:border-b-0">
                  <span aria-hidden className={`grid place-items-center size-9 rounded-[8px] border ${st ? "border-line" : "border-dashed border-line"}`} style={st ? { background: `color-mix(in srgb, ${b.hue.solid} 18%, var(--color-surface))` } : undefined}>{st === "running" ? <Mark size={18} className="mark-think" /> : <FieldMark id={b.fieldId} hue={b.hue} size={28} />}</span>
                  <span className="grid gap-0.5 min-w-0">
                    {st === "failed" ? <span className="text-[13.5px] leading-snug">{b.title} stopped before it finished. {b.workSays && /credit|charged/i.test(b.workSays) ? b.workSays : `${b.workSays ? `${b.workSays} ` : ""}No credits were taken.`}</span> : <span className="font-medium text-[13.5px] leading-snug">{b.title}</span>}
                    {st === "running" && <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-ink"><Dot tone="bg-brand" />Making</span>}
                    {!st && <span className="text-[12px] text-ink-3">{next(b)}</span>}
                  </span>
                  {st === "failed" && canEdit && !(ask?.planId === planId && ask.seq === b.seq) && <button type="button" disabled={busy} onClick={() => again(planId, b.seq)} className={btn}>Try again</button>}
                  {ask?.planId === planId && ask.seq === b.seq && (
                    <span role="group" aria-label="Confirm" className="col-span-3 flex flex-wrap items-center gap-2 rounded-[10px] bg-brand-soft px-3 py-2 text-[13px]">
                      <span className="flex-1 min-w-[10rem]">Make it again for <b>{n(ask.credits, "credit")}</b>?</span>
                      <button type="button" disabled={busy} onClick={confirm} className="btn-depth btn-dark tap-44 min-h-11 md:min-h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold disabled:opacity-60">{busy ? "Starting…" : "Confirm"}</button>
                      <button type="button" disabled={busy} onClick={() => setAsk(null)} className={btn}>Not now</button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {says && <p role="alert" className="text-[13px] text-disputed-deep">{says}</p>}
    </section>
  );
}

/** The piece itself as its still (the logo, the site's first screen, a picture, a document's first lines), as the Studio shows it; its field's mark until read (user 2026-12-09). */
function Still({ b }: { b: Brick }) {
  const id = workIdOf(b.ai?.work?.href ?? null);
  return id ? <Live id={id} b={b} /> : <FieldMark id={b.fieldId} hue={b.hue} size={44} />;
}
function Live({ id, b }: { id: string; b: Brick }) {
  const { w } = useWorkLive(id);
  return w && w.form !== "text" ? <Thumb w={w} size={92} /> : /* a document's excerpt is unreadable at this size: its field's mark stands */ <FieldMark id={b.fieldId} hue={b.hue} size={44} />;
}
