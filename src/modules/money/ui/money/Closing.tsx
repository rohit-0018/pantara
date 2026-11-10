// Where the money actually sits: the custody of each rail, said plainly in the dark room (legacy money page foot).
import { PRoom, Label } from "@/ui/proto";
import { Tilt } from "@/ui/fx/Tilt";
import "./money-depth.css";

export function Closing() {
  return (
    <PRoom tone="dark" lit className="grid gap-4">
      <Label tone="var(--color-oink-2)">Where the money actually sits</Label>
      <div className="grid gap-4 md:grid-cols-3 text-[14px] leading-[1.5]">
        <Tilt max={6}><p className="m-glass h-full"><span aria-hidden className="absolute inset-0 rounded-[20px] fx-sheen" /><b>By card.</b> The held money sits with the payment provider, not in a Pantara account. Pantara&apos;s ledger mirrors it.</p></Tilt>
        <Tilt max={6}><p className="m-glass h-full"><span aria-hidden className="absolute inset-0 rounded-[20px] fx-sheen" /><b>By bank transfer.</b> The money sits with Pantara until it is released or returned. An operator confirms each transfer by its reference.</p></Tilt>
        <Tilt max={6}><p className="m-glass h-full"><span aria-hidden className="absolute inset-0 rounded-[20px] fx-sheen" /><b>In USDC.</b> It goes to Pantara&apos;s treasury address, and an operator confirms each transfer by its hash. No smart contract holds it.</p></Tilt>
      </div>
      <p className="text-[13px]" style={{ color: "var(--color-oink-2)" }}>A hold releases when both sides tick the job, or when an operator decides a dispute. Pantara is not a party to the work.</p>
    </PRoom>
  );
}
