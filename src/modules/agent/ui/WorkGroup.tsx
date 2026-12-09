"use client";
// A run of Pantara AI's pieces as ONE card, a row each: made (Open), making, failed (one sentence and Try again). The live line owns progress.
import { Icon, type IconName } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { useWorkLive } from "./useWorkLive";
import { TryAgain, openWork, useOpenWhenFresh } from "./WorkPart";
import type { WorkLive } from "@/modules/studio/ai-queries";

const KIND: Record<WorkLive["form"], { icon: IconName; hue: string }> = { text: { icon: "doc", hue: "rs" }, site: { icon: "laptop", hue: "fe" }, visual: { icon: "sprout", hue: "ds" }, picture: { icon: "eye", hue: "ds" } };
const line = "btn-depth tap-44 inline-flex items-center h-8 px-3 rounded-full border border-line bg-surface text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Row({ workId }: { workId: string }) {
  const { w, gone } = useWorkLive(workId);
  useOpenWhenFresh(workId, w);
  if (gone) return null;
  const k = w ? KIND[w.form] : KIND.text;
  const failed = w?.state === "failed", running = !w || w.state === "running";
  return (
    <li className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2.5 min-h-[52px]">
      <span aria-hidden className="grid place-items-center size-9 rounded-[10px]" style={{ background: `var(--color-d-${k.hue}-room)`, color: `var(--color-d-${k.hue}-deep)` }}>{running ? <Mark size={18} className="mark-think" /> : <Icon name={k.icon} size={18} />}</span>
      {failed ? <p role="status" className="text-[13px] text-disputed-deep">{w.error}</p>
        : <span className="min-w-0 grid"><b className="truncate text-[13.5px] font-semibold text-ink">{w?.title ?? "Looking at the piece"}</b><span className={`text-[12px] font-semibold ${running ? "text-brand-ink" : "text-verified-deep"}`}>{running ? "Making" : "Made"}</span></span>}
      {failed ? <TryAgain w={w} /> : w?.state === "done" ? <button type="button" className={line} aria-label={`Open ${w.title}`} onClick={() => openWork(workId)}>Open</button> : <span />}
    </li>
  );
}

export function WorkGroup({ ids }: { ids: string[] }) {
  return (
    <section aria-label={`Pantara AI's ${ids.length} pieces`} className="rounded-[18px] border border-line bg-surface max-w-[640px] overflow-hidden">
      <header className="flex items-center gap-2 px-3.5 py-3 text-[14px] font-semibold text-ink"><Mark size={16} />Pantara AI&apos;s {ids.length} pieces</header>
      <ul className="grid divide-y divide-line border-t border-line">{ids.map((id) => <Row key={id} workId={id} />)}</ul>
    </section>
  );
}
