// Who may reach you (prototype inbox page's closing panel), read from the contact rule the send act enforces: behind the list head's gear,
// where a messenger keeps its message settings, not a panel under the panes. The contract room's panel went on 2026-11-23 (Kirill: nothing
// duplicated): its count is in What needs an answer and its door is the Job rooms view.
import Link from "next/link";
import { IconDialog } from "./IconDialog";
import { GearIcon } from "./marks";

const RULE: Record<string, string> = {
  anyone: "Anyone on Pantara.",
  worked_with: "Only companies you have worked with.",
  nobody: "No one. New messages wait for you.",
};

// said plainly (Kirill 2026-11-27: "wording sounds like AI; more minimalist and to the point")
export function Closing({ reach }: { reach: { rule: string; reachable: number; held: number } }) {
  return (
    <IconDialog label="Who can message you" title="Who can message you" lead={RULE[reach.rule] ?? reach.rule} trigger={<GearIcon />}>
      <div className="grid gap-3 pt-2">
        <div className="grid gap-px rounded-[16px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] text-[14px]">
          <div className="flex items-center justify-between gap-3 bg-surface px-4 py-3"><span>Can message you</span><b className="tabular-nums">{reach.reachable} {reach.reachable === 1 ? "company" : "companies"}</b></div>
          <div className="flex items-center justify-between gap-3 bg-surface px-4 py-3">
            <span>Waiting for you</span>
            <span className="flex items-center gap-3"><b className="tabular-nums">{reach.held}</b>{reach.held > 0 && <Link className="underline text-[13px] text-ink-2 hover:text-ink" href="/inbox?view=outside">See them</Link>}</span>
          </div>
        </div>
        <Link href="/settings#privacy" className="justify-self-start inline-flex items-center min-h-10 px-4 rounded-full text-ink text-[13.5px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-[color:var(--tint-brand)]">Change</Link>
      </div>
    </IconDialog>
  );
}
