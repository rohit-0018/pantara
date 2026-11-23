// The map's small marks: where a brick stands, and what Pantara AI is doing with it. Tokens only, so both themes read them.
import type { AiState, MapState } from "../../map";

const INK = "#1b1420"; // the ink on a solid colour stays the literal ink in both themes

export const MARK: Record<MapState, { word: string; ink: string }> = {
  done: { word: "Done", ink: "text-verified-deep" },
  held: { word: "In hand", ink: "text-brand-ink" },
  open: { word: "Open", ink: "text-open-deep" },
  waiting: { word: "Waiting", ink: "text-ink-3" },
  ended: { word: "Ended", ink: "text-ink-3" },
  draft: { word: "Not posted", ink: "text-ink-3" },
};

export function Dot({ state }: { state: MapState }) {
  if (state === "done") return <span aria-hidden className="grid place-items-center size-4 shrink-0 rounded-full bg-verified"><svg width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
  if (state === "held") return <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-brand ring-[3px] ring-[color-mix(in_srgb,var(--color-brand)_28%,transparent)]" />;
  if (state === "open") return <span aria-hidden className="size-2.5 shrink-0 rounded-full border-2 border-open" />;
  if (state === "ended") return <span aria-hidden className="w-2.5 h-[2px] shrink-0 rounded-full bg-ink-3" />;
  return <span aria-hidden className={`size-2.5 shrink-0 rounded-full border-2 ${state === "waiting" ? "border-dashed border-ink-3" : "border-dotted border-ink-3"}`} />;
}

export function StateMark({ state, word }: { state: MapState; word?: string }) {
  const m = MARK[state];
  return <span className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold whitespace-nowrap ${m.ink}`}><Dot state={state} />{word ?? m.word}</span>;
}

export type AiShown = { state: AiState | "queued"; progress?: number; preview?: boolean };

export function Bolt({ size = 11 }: { size?: number }) {
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className="shrink-0"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" fill="currentColor" /></svg>;
}

const AI: Record<AiShown["state"], { word: string; cls: string }> = {
  idle: { word: "Pantara AI", cls: "bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))] text-brand-ink" },
  queued: { word: "Queued", cls: "bg-sunk text-ink-2" },
  running: { word: "Making", cls: "bg-[color-mix(in_srgb,var(--color-brand)_15%,var(--color-surface))] text-brand-ink" },
  done: { word: "Made by AI", cls: "bg-[color-mix(in_srgb,var(--color-verified)_16%,var(--color-surface))] text-verified-deep" },
  failed: { word: "Did not finish", cls: "bg-[color-mix(in_srgb,var(--color-disputed)_16%,var(--color-surface))] text-disputed-deep" },
};

export function AiBadge({ ai }: { ai: AiShown }) {
  const a = AI[ai.state];
  const pct = ai.state === "running" && ai.progress !== undefined ? ` ${Math.round(ai.progress * 100)}%` : "";
  return (
    <span className={`inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-[11px] font-bold whitespace-nowrap ${a.cls}`}>
      {ai.state === "running" ? <span aria-hidden className="size-1.5 rounded-full bg-brand animate-pulse motion-reduce:animate-none" /> : ai.state === "done" ? <svg aria-hidden width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : <Bolt />}
      <span className="tabular-nums">{a.word}{pct}{ai.preview && ai.state === "done" ? " · Preview" : ""}</span>
    </span>
  );
}

/** "Preview" or "Sample": said on everything the backend does not stand behind yet. */
export function Tag({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className="hue-ink inline-flex items-center h-[20px] px-1.5 rounded-[6px] border border-dashed text-[10px] font-bold uppercase tracking-[0.1em] whitespace-nowrap"
      style={{ "--hue-ink": "#8f5f13", borderColor: "color-mix(in srgb, #f0a020 60%, transparent)" } as React.CSSProperties}>{children}</span>
  );
}
