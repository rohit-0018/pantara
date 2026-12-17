// Settings → Privacy: what the company gives the outcomes library (Checklist Part 5 items 60, 72), and the way in for other AI tools (item 75).
// Finished work goes in without names; the business's own sales and profit only with the owner's yes. Async server component.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { InstantForm } from "@/ui/InstantForm";
import { Switch } from "@/ui/Switch";
import { accountsConsentAction } from "@/app/_actions/outcomes";
import { accountsConsent } from "../queries";

export async function OutcomesRoom({ actor }: { actor: Actor }) {
  const c = await accountsConsent(actor.companyId);
  const gate = allowed(actor, "company.share", null);
  return (
    <section id="outcomes" aria-labelledby="outcomes-h" className="grid gap-3 rounded-[18px] border border-line bg-surface p-4 md:p-5 scroll-mt-20">
      <h2 id="outcomes-h" className="text-[16px] font-semibold">Outcomes library</h2>
      <p className="text-[13px] text-ink-2">Every finished job goes into Pantara&apos;s outcomes library without your name: what it cost, how long it took, which checks passed and the result measured after. It makes the next price, shortlist and idea better for everyone. <Link href="/prices/outcomes" className="underline underline-offset-2">See the library</Link></p>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="grid gap-0.5 text-[13px]"><span className="font-semibold">Add our sales and profit, without our name</span><span className="text-ink-3">Off unless you say yes. Only ever in figures of three businesses or more; turning it off takes them out again.</span></span>
        {gate.ok ? (
          <InstantForm action={accountsConsentAction} className="flex items-center gap-3 flex-row-reverse"><Switch name="accounts" label="Add our sales and profit to the outcomes library" defaultChecked={c.accounts} /></InstantForm>
        ) : <span className="text-[12.5px] text-ink-3">{c.accounts ? "On. " : "Off. "}{gate.why}</span>}
      </div>
      <p className="text-[13px] text-ink-2">Other AI tools, such as Claude or ChatGPT, can send work to Pantara for you with a key. <Link href="/settings/api" className="underline underline-offset-2">Keys for other AI tools</Link></p>
    </section>
  );
}
