import { Icon } from "@/ui/icons";

export function DictateButton({ listening, busy, error, disabled, onToggle }: { listening: boolean; busy: boolean; error: string | null; disabled: boolean; onToggle: () => void }) {
  return (
    <>
      <span className="sr-only" role="status" aria-live="polite">{listening ? "Listening" : busy ? "Transcribing" : ""}</span>
      {busy && <span className="text-[11.5px] text-ink-3" aria-hidden="true">…</span>}
      {error && <span role="alert" className="text-[11.5px] text-brand-hi truncate">{error}</span>}
      <button type="button" onClick={onToggle} disabled={disabled || (busy && !listening)} aria-pressed={listening} aria-label={listening ? "Stop dictation" : "Start dictation"}
        className={`hit-44 dictate shrink-0 w-9 h-9 rounded-full grid place-items-center border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-30 ${listening ? "dictate-on bg-brand text-paper border-brand" : "border-line text-ink-2 hover:bg-sunk hover:text-ink hover:border-ink/30 active:scale-95 transition-[transform,background-color,border-color] motion-reduce:transition-none"}`}>
        <Icon name="mic" size={16} />
      </button>
    </>
  );
}
