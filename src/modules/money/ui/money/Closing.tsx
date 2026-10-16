// Where the money actually sits: the custody of each rail, said plainly in the dark room (legacy money page foot).
import { PRoom, Label } from "@/ui/proto";

export function Closing() {
  return (
    <PRoom tone="dark" lit className="grid gap-4">
      <Label tone="var(--color-oink-2)">Where the money actually sits</Label>
      <div className="grid gap-4 md:grid-cols-3 text-[14px] leading-[1.5]">
        <p><b>By card.</b> The held money sits with the payment provider, not in a Pantara account. Pantara&apos;s ledger mirrors it.</p>
        <p><b>By bank transfer.</b> The money sits with Pantara until it is released or returned. An operator confirms each transfer by its reference.</p>
        <p><b>In USDC.</b> It goes to Pantara&apos;s treasury address, and an operator confirms each transfer by its hash. No smart contract holds it.</p>
      </div>
      <p className="text-[13px]" style={{ color: "var(--color-oink-2)" }}>A hold releases when both sides tick the job, or when an operator decides a dispute. Pantara is not a party to the work.</p>
    </PRoom>
  );
}
