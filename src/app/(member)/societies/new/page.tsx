import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fieldTree } from "@/core/industry-reads";
import { Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { DOORS } from "@/modules/societies/doors";
import { DoorPick } from "@/modules/societies/ui/DoorPick";
import { createSocietyAction } from "@/app/_actions/societies";
import { roomCap } from "@/modules/societies/queries";
import Link from "next/link";

export const metadata = { title: "New society" };

// A new society (tidied 2026-12-08, the owner: "kinda tidy this page up"): a plain head and one card: its name, address and purpose,
// then who can join as tiles, with only the picked door's setting under them.
export default async function NewSociety() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/societies/new");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="A new society" />;
  const [tree, cap] = await Promise.all([fieldTree(), roomCap(actor.companyId)]);
  // the one list of fields of work, by bracket, retired ones left out (client checklist, item 77)
  const fields = tree.flatMap((b) => b.fields.map((f) => ({ id: f.id, name: f.name, group: b.name })));
  // at the plan's cap the form gives way to the sentence before anything is typed (25 T-6; SPEC L636)
  const canAct = cap ? { ok: false as const, why: cap } : allowed(actor, "company.edit", null); // a viewer reads: forms give way to the reason
  // each door as plain data for the picker: its kind and the settings it asks for (the hint now lives behind an "i" in the picker)
  const doors = Object.entries(DOORS).map(([kind, d]) => ({ kind, asks: d.asks.map(({ hint: _hint, ...a }) => a) }));
  return (
    <div className="grid gap-6 pt-2 min-w-0 max-w-[820px]">
      <h1 className="arrive font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">New society</h1>
      <div className="arrive rounded-[22px] bg-surface border border-line p-5 md:p-6" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <ActForm gate={canAct} action={createSocietyAction} submit="Create society" tone="brand" className="grid gap-5">
          <div className="grid md:grid-cols-2 gap-4"><Field label="Name"><Input name="name" required maxLength={80} placeholder="Front-end builders" /></Field><Field label="Address" hint="/societies/…"><Input name="slug" required placeholder="front-end-builders" pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]" /* the trailing hyphen escaped: under the v flag an unescaped one is not a valid class (25 T-5) */ /></Field></div>
          <Field label="What it is for"><Textarea name="purpose" rows={3} required maxLength={2000} placeholder="Teams that build web front ends, and the companies that hire them." /></Field>
          <DoorPick doors={doors} fields={fields} />
        </ActForm>
        {cap && <p className="mt-3 text-[13px]"><Link href="/premium" className="underline font-semibold">See the plans</Link></p>}
      </div>
    </div>
  );
}
