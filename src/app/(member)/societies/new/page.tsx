import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fieldCatalogue } from "@/modules/public/queries";
import { Room, Display, Lead, Field, Input, Textarea, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { createSocietyAction } from "@/app/_actions/societies";

export const metadata = { title: "Open a room" };

export default async function NewSociety() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/societies/new");
  if (!actor.companyId) redirect("/settings");
  const fields = await fieldCatalogue();
  const canAct = allowed(actor, "company.edit", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2 max-w-[760px]">
      <Room>
        <Display>Open a room</Display>
        <Lead className="mt-2">Say what it is for and set its door. You run it; you can hand that over later, but a room is never left ownerless.</Lead>
        <ActForm gate={canAct} action={createSocietyAction} submit="Open it" tone="brand" className="mt-5 grid gap-4">
          <div className="grid md:grid-cols-2 gap-4"><Field label="Name"><Input name="name" required maxLength={80} /></Field><Field label="Address" hint="/societies/…"><Input name="slug" required pattern="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]" /></Field></div>
          <Field label="What it is for"><Textarea name="purpose" rows={3} required maxLength={2000} /></Field>
          <div className="grid md:grid-cols-4 gap-4">
            <Field label="Door"><Select name="kind" defaultValue="open"><option value="open">open</option><option value="score_min">score bar</option><option value="field">confirmed work in a field</option><option value="invite">invitation</option><option value="vote">vote of members</option></Select></Field>
            <Field label="Score bar (if score)"><Input name="min" type="number" min={0} max={100} defaultValue={50} /></Field>
            <Field label="Field (if field)"><Select name="fieldId">{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
            <Field label="Votes needed (if vote)"><Input name="threshold" type="number" min={1} max={50} defaultValue={3} /></Field>
          </div>
        </ActForm>
      </Room>
    </div>
  );
}
