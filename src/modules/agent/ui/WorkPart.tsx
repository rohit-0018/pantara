"use client";
// Pantara AI's piece followed live in the chat, then shown there once done (client call 2026-11-24, 52:00, 01:40:28).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Prose } from "@/modules/assistant/ui/Prose";
import { Mark } from "@/ui/Mark";
import { svgUrl, blackWhite, onDark } from "@/modules/studio/svg-edit";
import { STUDIO_SAY } from "./AskAbout";
import { WorkExpand } from "./WorkExpand";
import { useWorkLive, Progress, OPEN_WORK, type OpenWork } from "./useWorkLive";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { RunAiWorkButton } from "@/modules/studio/ui/AiWork";
import { DirectionTiles } from "./WorkDirections";

const FRESH_MS = 90_000;
const btn = "btn-depth tap-44 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const primary = "btn-depth btn-dark tap-44 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-ink text-paper text-[12px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** A failed piece made again through its priced re-run, or its change asked again (UX walk 2026-12-08). */
export function TryAgain({ w }: { w: WorkLive }) {
  if (w.ask) return <button type="button" className={btn} onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${w.title}": ${w.ask}` }))}>Try this change again</button>;
  return <RunAiWorkButton planId={w.planId} seq={w.seq} redo />;
}

export const openWork = (workId: string, auto = false, newest = false) => window.dispatchEvent(new CustomEvent<OpenWork>(OPEN_WORK, { detail: { workId, auto, newest } }));

/** A piece that has just started opens beside the chat by itself, as Claude opens what it makes (client call 2026-11-24, 01:40:28). */
export function useOpenWhenFresh(workId: string, w: WorkLive | null) {
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !w || w.state !== "running" || Date.now() - Date.parse(w.startedAt) > FRESH_MS) return;
    opened.current = true; openWork(workId, true);
  }, [w, workId]);
}

export function WorkPart({ workId }: { workId: string }) {
  const { w, gone, now } = useWorkLive(workId);
  const [expanded, setExpanded] = useState(false);
  useOpenWhenFresh(workId, w);

  if (gone) return null;
  if (!w) return <p className="text-[12.5px] text-ink-3 inline-flex items-center gap-2"><Mark size={14} className="mark-think" />Looking at Pantara AI&apos;s piece…</p>;

  if (w.state === "running") return (
    <section aria-label={`Pantara AI is making ${w.title}`} className="work-making rounded-[14px] border border-line bg-surface px-3.5 py-2.5 grid gap-2 max-w-[560px]">
      <div className="flex items-center gap-2.5 min-w-0">
        <Mark size={16} className="mark-think shrink-0" />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink">Making {w.title}</span>
        <button type="button" className={btn} onClick={() => openWork(workId)}>Open</button>
      </div>
      <Progress w={w} now={now} />
    </section>
  );

  if (w.state === "failed") return (
    <section aria-label={`${w.title} did not finish`} className="rounded-[18px] border border-line bg-surface p-4 grid gap-2 max-w-[560px]">
      <p role="status" className="text-[13.5px] text-disputed-deep">{w.error}</p>
      <div className="flex flex-wrap items-center gap-2"><TryAgain w={w} /><Link href={w.href} className={btn}>Open it</Link></div>
    </section>
  );

  const change = () => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${w.title}": ` }));
  return (
    <section aria-label={`Made by Pantara AI: ${w.title}`} className="arrive rounded-[18px] border border-line bg-surface p-4 grid gap-3 max-w-[640px]">
      <div className="flex items-center gap-2"><span aria-hidden className="text-verified-deep">✓</span><b className="text-[13.5px] font-semibold text-ink">{w.title}</b><span className="text-[11.5px] text-ink-3">made by Pantara AI</span></div>
      <button type="button" onClick={() => setExpanded(true)} aria-label={`Open ${w.title} larger`} aria-haspopup="dialog" className="block w-full text-left rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        {w.form === "visual" && w.svg && w.concepts.length > 0 && <DirectionTiles w={w} />}
        {w.form === "visual" && w.svg && w.concepts.length === 0 && (
          // the three versions it made, colour, black and white and on dark, in the chat too (call 2026-11-26, 18:46-19:22)
          <span className="grid grid-cols-3 gap-2" aria-label="Colour, black and white, and on dark">
            {([["Colour", w.svg, "bg-white"], ["Black and white", blackWhite(w.svg), "bg-white"], ["On dark", onDark(w.svg), "bg-[#16121a]"]] as const).map(([label, svg, ground]) => (
              <span key={label} className="grid gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as AiDrawing shows it */}
                <img src={svgUrl(svg)} alt={`${w.title}, ${label.toLowerCase()}`} className={`w-full h-28 object-contain rounded-[12px] border border-line-2 ${ground}`} />
                <span className="text-[11px] text-ink-3 text-center">{label}</span>
              </span>
            ))}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w.form === "picture" && w.preview && <img src={w.preview} alt="" className="w-full max-h-[280px] object-contain rounded-[12px] bg-sunk border border-line-2" />}
        {w.form === "site" && w.preview && <iframe sandbox="" src={`${w.preview}?still=1`} title={`Preview: ${w.title}`} tabIndex={-1} referrerPolicy="no-referrer" className="pointer-events-none w-full h-[300px] rounded-[12px] border border-line-2 bg-white" />}
        {w.form === "text" && w.excerpt && <div className="text-[13.5px] leading-[1.6] text-ink max-h-[220px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"><Prose text={w.excerpt} /></div>}
      </button>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => setExpanded(true)} aria-haspopup="dialog">Open</button>
        <button type="button" className={btn} onClick={change}>Change it</button>
        <a href={w.download} download className={btn}>{w.file ? `Download .${w.file}` : "Download"}</a>
      </div>
      {expanded && <WorkExpand w={w} onClose={() => setExpanded(false)} onBeside={() => openWork(workId)} onChange={change} />}
    </section>
  );
}
