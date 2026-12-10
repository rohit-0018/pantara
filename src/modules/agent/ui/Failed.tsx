"use client";
// A press or a reply that did not come back, said once and in one line, with the house's Try again beside it (Kirill 2026-12-08: "it says
// there a 'try again' button but there is not one"; "one sentence is enough"). The server's whole sentence stays in the line's title.
import { Button } from "@/ui/prim";
import type { ChatTurn } from "./TurnParts";
import "./turn.css";

/** What a press or a reply says when it never came back: the connection, not the work, failed. */
export const LOST = "Connection lost";

/** A failure in one short line: the known ones by their cause, any other by its first sentence, "Press Try again." dropped (the button says it). */
export function failLine(says: string | null | undefined): string {
  if (!says || says === LOST || /did not go through|connection|could not be reached/i.test(says)) return LOST;
  if (/took longer than/i.test(says)) return "Timed out · no credits used";
  if (/came back incomplete/i.test(says)) return "Came back incomplete · no credits used";
  if (/^The AI model is out of reach/i.test(says)) return "AI model out of reach · no credits used";
  const one = says.replace(/\s*Press Try again\.?\s*$/i, "").trim();
  return (/^.*?[.!?](?=\s|$)/.exec(one)?.[0] ?? one).replace(/[.;:,]$/, "");
}

/** The arrow that turns on a hover, so Try again reads as "once more" at a glance. */
export function AgainIcon() {
  return <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="again-ico"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>;
}

/** The brand Try again, the same on a card and in the chat. */
export function TryAgain({ onPress, busy, disabled, size }: { onPress: () => void; busy?: boolean; disabled?: boolean; size?: "sm" | "md" }) {
  return (
    <Button type="button" tone="brand" size={size} onClick={onPress} disabled={disabled || busy} aria-busy={busy || undefined} className="again-btn">
      <AgainIcon />{busy ? "Trying…" : "Try again"}
    </Button>
  );
}

/** How a reply streamed here ended early, said once under it: Stop as a quiet note; a dropped stream as the failure line with Try again on
 *  the newest turn. A card drawn in the turn already says its own state, so the turn adds nothing under it (Kirill 2026-12-08). */
export function TurnEnd({ t, last, disabled, onRetry }: { t: ChatTurn; /** the newest turn: only it can be asked again */ last: boolean; disabled?: boolean; onRetry: () => void }) {
  if (!t.end) return null;
  if (t.end === "stopped") return <p role="status" className="fail-in justify-self-start text-[12.5px] font-medium text-ink-3">Stopped · not charged</p>;
  if (t.parts.some((x) => x.type === "proposal")) return null;
  return <FailLine says={LOST} action={last ? <TryAgain size="sm" onPress={onRetry} disabled={disabled} /> : undefined} />;
}

/** A turn the member stopped: one with words keeps them and "Stopped"; one stopped before any reads as a reload shows it, with Retry. */
export const STOPPED_EARLY = "No answer was reached, and nothing was made up. No credit was taken.";
export function stoppedTurn(t: ChatTurn): ChatTurn {
  // the server may end the stream before the abort lands, so no AbortError marks it: an empty turn was hidden, no Retry (QA 2026-12-10 #5)
  return t.parts.length ? { ...t, end: t.end ?? "stopped" } : { ...t, end: undefined, parts: [{ type: "text", text: STOPPED_EARLY }] };
}

/** A message sent again as the member typed it: the send adds the "Something else" context again where it belongs, and the attached-files
 *  note goes (the files are not kept, so they are attached again by hand). */
export const resendable = (body: string) => body.replace(/\n\n\(Attached to this message: [^)]*\)$/, "").replace(/\n\nWhat I am doing: [\s\S]*$/, "");

/** One failure line: a soft red tile, the short words, and what to do about it when there is something. */
export function FailLine({ says, action }: { says: string | null | undefined; action?: React.ReactNode }) {
  const line = failLine(says);
  return (
    <div role="status" className="fail-in flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0">
      <span className="flex items-center gap-2.5 min-w-0" title={says && says !== line ? says : undefined}>
        <span aria-hidden className="grid place-items-center size-7 shrink-0 rounded-[9px] bg-disputed-room text-disputed-deep">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 7v6" /><path d="M12 17.2v.1" /></svg>
        </span>
        <b className="text-[13.5px] font-semibold text-disputed-deep leading-snug truncate">{line}</b>
      </span>
      {action}
    </div>
  );
}
