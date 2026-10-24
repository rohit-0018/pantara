// A project's jobs as a chain of segments, in order: closed, in hand, open, waiting on an earlier job. The reader's own jobs are
// outlined. The same drawing on the Projects list (the block) and in a project's head.
import { StateMark } from "@/ui/proto";
import type { ChainLink } from "../project-queries";

export const LINK: Record<ChainLink, { label: string; hue: string }> = {
  done: { label: "closed", hue: "var(--color-verified)" },
  running: { label: "in hand", hue: "var(--color-brand)" },
  open: { label: "open", hue: "var(--color-oink-3)" },
  blocked: { label: "waiting on an earlier job", hue: "color-mix(in srgb, var(--color-oink) 16%, transparent)" },
  ended: { label: "ended", hue: "color-mix(in srgb, var(--color-oink) 8%, transparent)" },
};
export const ORDER: ChainLink[] = ["done", "running", "open", "blocked", "ended"];

export function Chain({ segments, height = 8 }: { segments: { code: string; title: string; link: ChainLink; mine: boolean }[]; height?: number }) {
  if (segments.length === 0) return null;
  return (
    <span className="flex gap-[3px]" role="img" aria-label={`${segments.length} jobs: ${ORDER.filter((l) => l !== "ended" || segments.some((s) => s.link === "ended")).map((l) => `${segments.filter((s) => s.link === l).length} ${LINK[l].label}`).join(", ")}`}>
      {segments.map((s) => <span key={s.code} title={`${s.code} · ${s.title} · ${LINK[s.link].label}${s.mine ? " · yours" : ""}`} className="flex-1 rounded-[2px]" style={{ height, background: LINK[s.link].hue, outline: s.mine ? "2px solid var(--color-oink)" : undefined, outlineOffset: 1 }} />)}
    </span>
  );
}

/** The chain's legend, said out loud with its counts; on the dark ground, in the dark ground's inks. */
export function ChainLegend({ counts, mine }: { counts: Record<ChainLink, number>; mine?: number }) {
  return (
    <span className="flex gap-x-4 gap-y-1 flex-wrap text-[12px] text-oink-2">
      {ORDER.filter((l) => l !== "ended" || counts.ended > 0).map((l) => <span key={l} className="inline-flex items-center gap-1.5"><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: l === "blocked" ? "var(--color-oink-2)" : LINK[l].hue }} />{LINK[l].label} <b className="text-oink">{counts[l]}</b></span>)}
      {mine !== undefined && mine > 0 && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-[10px] h-[8px] rounded-[2px] outline outline-2 outline-oink" />yours <b className="text-oink">{mine}</b></span>}
    </span>
  );
}

/** A step's state: an open job that waits on an earlier one is not open to anybody yet, so it reads "Waiting", not "Open". */
export function JobMark({ state, derived }: { state: string; derived: string }) {
  if (derived === "blocked" && state === "open") return <span className="inline-flex items-center gap-1.5 rounded-full h-5 px-2 text-[11px] font-semibold bg-sunk text-ink-2 whitespace-nowrap"><span aria-hidden className="w-[3px] h-[10px] rounded-[2px] bg-ink-4" />Waiting</span>;
  return <StateMark state={state} size="sm" />;
}
