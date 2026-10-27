// "Offer a vouch" from another company's record: only the field and the year (SPEC §Vouches · 1).
import { Field, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { offerVouchAction } from "@/app/_actions/vouches";
import { VOUCH_YEARS } from "../schema";

export function OfferVouch({ toCompanyId, fields, gate }: { toCompanyId: string; fields: { id: string; name: string }[]; gate?: { ok: true } | { ok: false; why: string } }) {
  const year = new Date().getFullYear();
  return (
    <ActForm gate={gate} action={offerVouchAction} submit="Offer a vouch" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
      <input type="hidden" name="toCompanyId" value={toCompanyId} />
      <Field label="Field"><Select name="fieldId" className="py-1.5">{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select></Field>
      <Field label="Year"><Select name="year" defaultValue={String(year)} className="py-1.5">{Array.from({ length: VOUCH_YEARS + 1 }, (_, i) => year - i).map((y) => <option key={y}>{y}</option>)}</Select></Field>
    </ActForm>
  );
}
