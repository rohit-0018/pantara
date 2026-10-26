// The two closing panels (prototype inbox page): who may reach you, read from the contact rule the send act enforces, and the
// contract room, which is the job room this app opens on acceptance.
import Link from "next/link";
import { PRoom, Label, Fig } from "@/ui/proto";

const RULE: Record<string, string> = {
  anyone: "Any company on Pantara can write to you.",
  worked_with: "Only companies you have finished work with.",
  nobody: "Nobody. A message sent to you is held, not delivered.",
};

const btn = "inline-flex items-center justify-center min-h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold hover:bg-line";

export function Closing({ reach, rooms }: { reach: { rule: string; reachable: number; held: number }; rooms: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <PRoom className="grid gap-3 content-start">
        <Label>Who may reach you</Label>
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] font-semibold">Direct messages</span><span className="font-mono text-[13.5px] font-bold">{reach.reachable}</span></div>
          <span className="text-[12px] text-ink-3 leading-[1.45]">{RULE[reach.rule] ?? reach.rule} That is how many companies may write to you now.</span>
        </div>
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] font-semibold">Held under this rule</span><span className="font-mono text-[13.5px] font-bold">{reach.held}</span></div>
          <span className="text-[12px] text-ink-3 leading-[1.45]">Messages from outside it wait under <Link className="underline" href="/inbox?view=outside">Outside</Link>, where you release or dismiss each, and arrive if you open up.</span>
        </div>
        <p className="text-[12px] text-ink-3 leading-[1.45] pt-2 border-t border-line-2">Read from the contact rule of your company&rsquo;s owners, the strictest one, which is the rule applied when somebody sends.</p>
        <Link href="/settings#privacy" className={btn}>Change who may reach you</Link>
      </PRoom>
      <PRoom className="grid gap-3 content-start">
        <Label>The contract room</Label>
        <p className="text-[13.5px] text-ink-2 leading-[1.55]">When a job is accepted a room opens with the job and both parties in it, and it stays: every conversation persists.</p>
        <Fig value={rooms} size={26} label={`job ${rooms === 1 ? "room" : "rooms"} you are in`} />
        <Link href="/inbox?kind=job" scroll={false} className={btn}>Open the job rooms</Link>
      </PRoom>
    </div>
  );
}
