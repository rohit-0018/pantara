"use client";
// A logo made in several directions, all shown in the chat (owner 2026-12-03: only one of the 3 reached the chat until the job was opened).
import { useState, useTransition } from "react";
import { editAiWorkAction } from "@/app/_actions/studio-ai";
import { useFormCompany } from "@/ui/FormCompany";
import { send } from "@/modules/studio/ui/ai-send";
import { svgUrl, blackWhite, onDark } from "@/modules/studio/svg-edit";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { OPEN_WORK, type OpenWork } from "./useWorkLive";

export const directionsOf = (w: Pick<WorkLive, "svg" | "concepts">) => (w.svg ? [w.svg, ...w.concepts] : []);

/** The chat card's row of tiles: every direction in colour on white, the one in use marked. */
export function DirectionTiles({ w }: { w: WorkLive }) {
  const all = directionsOf(w);
  return (
    <ul aria-label={`${all.length} directions`} className="grid grid-cols-2 sm:grid-cols-3 gap-2 m-0 p-0 list-none">
      {all.map((svg, i) => (
        <li key={i} className="grid gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as AiDrawing shows it */}
          <img src={svgUrl(svg)} alt={`${w.title}, direction ${i + 1}`} className={`w-full h-28 object-contain rounded-[12px] border bg-white ${i === 0 ? "border-ink" : "border-line-2"}`} />
          <span className="text-[11px] text-ink-3 text-center">Direction {i + 1}{i === 0 ? " · in use" : ""}</span>
        </li>
      ))}
    </ul>
  );
}

const ground = (svg: string) => ([["Colour", svg, "bg-white"], ["Black and white", blackWhite(svg), "bg-white"], ["On dark", onDark(svg), "bg-[#16121a]"]] as const);
const useBtn = "btn-depth tap-44 inline-flex items-center h-9 px-3.5 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";

/** Every direction with its three versions; "Use this one" makes it the piece's main drawing through the same act the drawing page uses. */
export function DirectionRows({ w }: { w: WorkLive }) {
  const as = useFormCompany();
  const [pending, start] = useTransition();
  const [said, setSaid] = useState<string | null>(null);
  const all = directionsOf(w);
  const use = (i: number) => start(async () => {
    const out = await send(editAiWorkAction, { workId: w.id, concept: String(i - 1) }, as);
    setSaid(out.says);
    const next = out.ok ? (out.shows as { workId?: string } | undefined)?.workId : undefined;
    if (next) window.dispatchEvent(new CustomEvent<OpenWork>(OPEN_WORK, { detail: { workId: next, auto: false } }));
  });
  return (
    <div className="grid gap-6 p-4 md:p-6">
      {all.map((svg, i) => (
        <section key={i} aria-label={`Direction ${i + 1}`} className="grid gap-2">
          <div className="flex items-center gap-3"><b className="text-[13.5px] font-semibold">Direction {i + 1}</b>
            {i === 0 ? <span className="text-[12px] text-ink-3">in use</span> : <button type="button" className={useBtn} disabled={pending} onClick={() => use(i)}>Use this one</button>}</div>
          <div className="grid gap-4 md:grid-cols-3">
            {ground(svg).map(([label, s, bg]) => (
              <figure key={label} className="grid gap-1.5 m-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing */}
                <img src={svgUrl(s)} alt={`${w.title}, direction ${i + 1}, ${label.toLowerCase()}`} className={`w-full aspect-square object-contain rounded-[14px] border border-line-2 p-3 ${bg}`} />
                <figcaption className="text-[12px] text-ink-3 text-center">{label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      <p role="status" className="text-[12.5px] text-ink-2 empty:hidden">{said}</p>
    </div>
  );
}
