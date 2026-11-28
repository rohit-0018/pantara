"use client";
// Where a dropped brick goes (client call 2026-11-26, 14:16: "if I want to change the arrow so it comes after this, I can"): after the
// brick it was dropped on, in the same step, before it, or after it as well. A move that cannot be made says why on its own line, and
// one across a job and an unposted brick says to post the brick first. The chosen move runs as the acts arrange.ts named, one after another, and stops at the first refused.
import { useEffect, useRef } from "react";
import type { Outcome } from "@/core/act";
import { setDependencyAction, removeDependencyAction, reorderAction } from "@/app/_actions/projects";
import { moveBrickAction } from "@/app/_actions/project-map";
import { moveOptions, shortName, type Arrange, type Step } from "./arrange";

/** The acts of one move, in turn; the first refusal is what the member reads. */
export async function runSteps(projectId: string, steps: Step[]): Promise<{ ok: boolean; says: string }> {
  for (const s of steps) {
    let o: Outcome;
    if (s.act === "plan") o = await moveBrickAction({ planId: s.planId, at: s.at, order: s.order, links: s.links });
    else {
      const d = new FormData();
      d.set("projectId", projectId);
      if (s.act === "order") { d.set("order", s.jobIds.join(",")); o = await reorderAction(null, d); }
      else { d.set("jobId", s.jobId); d.set("dependsOnJobId", s.on); o = await (s.set ? setDependencyAction : removeDependencyAction)(null, d); }
    }
    if (!o.ok) return { ok: false, says: o.says };
  }
  return { ok: true, says: "Moved." };
}

export function MoveMenu({ model, moved, onto, busy, onPick, onClose }: { model: Arrange; moved: string; onto: string; busy: boolean; onPick: (steps: Step[]) => void; onClose: () => void }) {
  const opts = moveOptions(model, moved, onto);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true }); }, [moved, onto]);
  const B = shortName(model.names[onto] ?? "it");
  return (
    <div ref={box} role="dialog" aria-label={`Move ${model.names[moved] ?? "the brick"}`} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
      className="rounded-[16px] border border-line bg-surface p-1.5 shadow-[var(--lift-2)] grid gap-0.5 transition-[opacity,translate] duration-200 ease-out starting:opacity-0 starting:translate-y-1 motion-reduce:transition-none">
      <p className="px-2.5 pt-1.5 pb-1 text-[12.5px] font-semibold text-ink break-words">{shortName(model.names[moved] ?? "This brick")}</p>
      {opts.map((o) => (
        <button key={o.kind} type="button" disabled={!o.ok || busy} onClick={() => { if (o.ok) onPick(o.steps); }}
          className="group text-left rounded-[10px] px-2.5 py-2 grid gap-0.5 cursor-pointer enabled:hover:bg-sunk disabled:cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
          <span className={`text-[13px] leading-[1.3] break-words ${o.ok ? "text-ink" : "text-ink-3"}`}><b className="font-semibold">{o.verb}</b> {B}</span>
          {!o.ok && <span className="text-[11.5px] text-ink-3">{o.why}</span>}
        </button>
      ))}
      <button type="button" onClick={onClose} className="text-left rounded-[10px] px-2.5 h-9 text-[13px] font-semibold text-ink-2 cursor-pointer hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">{busy ? "Moving…" : "Cancel"}</button>
    </div>
  );
}
