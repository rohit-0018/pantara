import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fieldCatalogue } from "@/modules/public/queries";
import { Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { DoorMark, DoorFields, doorWord, DOORS } from "@/modules/societies/ui/door";
import { createSocietyAction } from "@/app/_actions/societies";
import { roomCap } from "@/modules/societies/queries";
import Link from "next/link";

export const metadata = { title: "New society" };

// A new society, in the house's look (2026-11-27): a plain head, the form on one flat card, and every door it can have as a hairline list
// beside it, investors' doors included.
export default async function NewSociety() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/societies/new");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="A new society" />;
  const [fields, cap] = await Promise.all([fieldCatalogue(), roomCap(actor.companyId)]);
  // at the plan's cap the form gives way to the sentence before anything is typed (25 T-6; SPEC L636)
  const canAct = cap ? { ok: false as const, why: cap } : allowed(actor, "company.edit", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <header className="arrive grid gap-1.5">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">New society</h1>
        <p className="text-[14px] text-ink-2 max-w-[60ch]">Say what it is for and set its door. You run it, and can hand that over later.</p>
      </header>
      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-8 items-start">
        <section aria-labelledby="build-h" className="arrive grid gap-3.5 min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
          <h2 id="build-h" className="text-[15px] font-semibold">The room</h2>
          <div className="rounded-[22px] bg-surface border border-line p-5 md:p-6">
            <ActForm gate={canAct} action={createSocietyAction} submit="Open it" tone="brand" className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4"><Field label="Name"><Input name="name" required maxLength={80} /></Field><Field label="Address" hint="/societies/…"><Input name="slug" required pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]" /* the trailing hyphen escaped: under the v flag an unescaped one is not a valid class (25 T-5) */ /></Field></div>
              <Field label="What it is for"><Textarea name="purpose" rows={3} required maxLength={2000} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <DoorFields fields={fields} hints />
              </div>
            </ActForm>
            {cap && <p className="mt-3 text-[13px]"><Link href="/premium" className="underline font-semibold">See the plans</Link></p>}
          </div>
        </section>
        <section aria-labelledby="doors-h" className="arrive grid gap-3.5 min-w-0" style={{ "--delay": "100ms" } as React.CSSProperties}>
          <h2 id="doors-h" className="text-[15px] font-semibold">The {Object.keys(DOORS).length} doors</h2>
          <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
            {Object.entries(DOORS).map(([k, { explains: says }]) => (
              <li key={k} className="bg-surface grid grid-cols-[18px_minmax(0,1fr)] gap-2.5 items-start px-4 py-3 text-[13px]">
                <span className="pt-0.5"><DoorMark kind={k} ink="var(--color-ink)" /></span>
                <span><b className="font-semibold">{doorWord(k)}</b><span className="text-ink-2"> · {says}</span></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
