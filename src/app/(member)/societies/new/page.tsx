import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fieldCatalogue } from "@/modules/public/queries";
import { Field, Input, Textarea, Select } from "@/ui/prim";
import { PRoom, Label, H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { DoorMark, doorWord } from "@/modules/societies/ui/door";
import { createSocietyAction } from "@/app/_actions/societies";
import { roomCap } from "@/modules/societies/queries";
import Link from "next/link";

export const metadata = { title: "Open a room" };

const HUE = { solid: "var(--color-d-gr)", room: "var(--color-d-gr-room)", deep: "var(--color-d-gr-deep)" };
const DOORS: [string, string][] = [
  ["open", "Anybody with a company walks in."],
  ["score_min", "A company whose score clears the bar walks in; the page tells everybody else how far off they are."],
  ["field", "A company with confirmed work in the field walks in."],
  ["vote", "Members vote; once enough vote for it, the company is in."],
  ["invite", "You or another runner invites a company by its handle; it then applies."],
];

export default async function NewSociety() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/societies/new");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="A new society" />;
  const [fields, cap] = await Promise.all([fieldCatalogue(), roomCap(actor.companyId)]);
  // at the plan's cap the form gives way to the sentence before anything is typed (25 T-6; SPEC L636)
  const canAct = cap ? { ok: false as const, why: cap } : allowed(actor, "company.edit", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-8 pt-2">
      <PRoom tone="hue" hue={HUE} className="grid gap-3">
        <Label tone={HUE.deep} className="tracking-[0.18em]">Societies</Label>
        <h1 className="font-display font-[800] text-[32px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Open a room</h1>
        <p className="text-[15px] leading-[1.45] max-w-[60ch]">Say what it is for and set its door. You run it; you can hand that over later, but a room is never left ownerless.</p>
      </PRoom>
      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-8 items-start">
        <section className="grid gap-3.5">
          <H>Build a room</H>
          <div className="rounded-[20px] bg-surface p-6">
            <ActForm gate={canAct} action={createSocietyAction} submit="Open it" tone="brand" className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4"><Field label="Name"><Input name="name" required maxLength={80} /></Field><Field label="Address" hint="/societies/…"><Input name="slug" required pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]" /* the trailing hyphen escaped: under the v flag an unescaped one is not a valid class (25 T-5) */ /></Field></div>
              <Field label="What it is for"><Textarea name="purpose" rows={3} required maxLength={2000} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Door"><Select name="kind" defaultValue="open"><option value="open">open</option><option value="score_min">score bar</option><option value="field">confirmed work in a field</option><option value="invite">invitation</option><option value="vote">vote of members</option></Select></Field>
                <Field label="Score bar (if score)"><Input name="min" type="number" min={0} max={100} defaultValue={50} /></Field>
                <Field label="Field (if field)"><Select name="fieldId">{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
                <Field label="Votes needed (if vote)" hint="The room starts with one member, you: more votes than members cannot be reached until others join. Raise it from Running the room as it grows."><Input name="threshold" type="number" min={1} max={50} defaultValue={1} /></Field>
              </div>
            </ActForm>
            {cap && <p className="mt-3 text-[13px]"><Link href="/premium" className="underline font-semibold">See the plans</Link></p>}
          </div>
        </section>
        <section className="grid gap-3.5">
          <H>The five doors</H>
          <ul className="rounded-[20px] bg-surface p-6 grid gap-3.5">
            {DOORS.map(([k, says]) => (
              <li key={k} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2.5 items-start text-[13px]">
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
