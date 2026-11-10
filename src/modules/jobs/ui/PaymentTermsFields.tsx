"use client";
// How the job is paid: when funds are held, what it is paid in, the share up front. One set of fields for Post work and for a job cut
// from a conversation, so both say the same terms in the same words (SPEC §Posting · 3; §Messages · 5).
import { useState } from "react";
import { Field, Input, Select } from "@/ui/prim";
import type { PaymentTerms } from "../schema";

const HOLD_SAYS: Record<string, string> = {
  on_accept: "You pay the price into a hold when somebody accepts. It goes to them when you both tick the job done.",
  on_post: "You pay into the hold as soon as it is posted. The job is on the market at once; its page says whether the money has arrived yet.",
  none: "Nothing is held here: you pay the holder yourself, outside Pantara. Pantara's fee still applies: it is invoiced to you when someone takes the job, due in 14 days.",
};

export function PaymentTermsFields({ terms = {}, fiatLabel = "bank transfer, from any bank or neobank", crypto = true }: {
  terms?: Partial<PaymentTerms>; /** the host's fiat rail in words (core/rail-words) */ fiatLabel?: string; /** USDC offered only while the rail is on (26 Q-5) */ crypto?: boolean;
}) {
  const [hold, setHold] = useState<string>(terms.hold ?? "on_accept");
  return (
    <>
      <Field label="Funds are held" hint={HOLD_SAYS[hold]}><Select name="hold" defaultValue={terms.hold ?? "on_accept"} onChange={(e) => setHold(e.target.value)}><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held (pay outside)</option></Select></Field>
      <fieldset className="grid gap-2 content-start">
        <legend className="block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Paid in</legend>
        <div className="flex gap-2 flex-wrap">
          {(["fiat", "usdc", "other"] as const).filter((k) => k !== "usdc" || crypto).map((k) => (
            <label key={k} className="inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink">
              <input type="checkbox" name="kinds" value={k} defaultChecked={(terms.kinds ?? ["fiat"]).includes(k)} className="accent-brand" />{k === "fiat" ? fiatLabel.charAt(0).toUpperCase() + fiatLabel.slice(1) : k === "usdc" ? "USDC" : "Agreed otherwise"}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Up front, %" hint={hold === "none" ? "What you pay them when they accept; the rest when you both tick it." : "Recorded as the share you agree is theirs first. Pantara does not pay any of it early yet: it holds the whole price and releases it when you both tick it done."}><Input name="upfrontPct" type="number" min={0} max={100} defaultValue={String(terms.upfrontPct ?? 0)} /></Field>
    </>
  );
}
