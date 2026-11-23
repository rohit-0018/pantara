// The closing panel (prototype inbox page): who may reach you, read from the contact rule the send act enforces. The prototype's second
// panel, the contract room, went (2026-11-23, Kirill: nothing duplicated): its count is in the head and its door is the Job rooms tab.
import Link from "next/link";
import { PRoom, Label } from "@/ui/proto";

const RULE: Record<string, string> = {
  anyone: "Any company on Pantara can write to you.",
  worked_with: "Only companies you have finished work with.",
  nobody: "Nobody. A message sent to you is held, not delivered.",
};

const btn = "inline-flex items-center justify-center min-h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold hover:bg-line";

export function Closing({ reach }: { reach: { rule: string; reachable: number; held: number } }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <PRoom className="grid gap-3 content-start">
        <Label>Who may reach you</Label>
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] font-semibold">Direct messages</span><span className="font-mono text-[13.5px] font-bold">{reach.reachable}</span></div>
          <span className="text-[12px] text-ink-3 leading-[1.45]">{RULE[reach.rule] ?? reach.rule}</span>
        </div>
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] font-semibold">Held under this rule</span><span className="font-mono text-[13.5px] font-bold">{reach.held}</span></div>
          <span className="text-[12px] text-ink-3 leading-[1.45]">Messages from outside it wait under <Link className="underline" href="/inbox?view=outside">Outside</Link>, where you release or dismiss each, and arrive if you open up.</span>
        </div>
        <Link href="/settings#privacy" className={btn}>Change who may reach you</Link>
      </PRoom>
    </div>
  );
}
