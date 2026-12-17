// The posting form (SPEC §Posting · 1–4, 6). Serves /jobs/new and /jobs/[code]/edit with the same fields, in four numbered steps
// with a live card beside them; the fields, their names and the one submit are what they always were.
import type { FormAction } from "@/ui/ActForm";
import { fiatWords, cryptoOn, currenciesOn } from "@/core/rail-words";
import type { PaymentTerms } from "../schema";
import type { TypicalRow } from "../queries";
import { PostDesk } from "./post/PostDesk";

export type FormValues = {
  title?: string; description?: string; fieldId?: string; jobTypeCode?: string | null; price?: string; currency?: string; deadline?: string | null;
  criteria?: { text: string }[]; paymentTerms?: Partial<PaymentTerms>; visibility?: string; societyId?: string | null;
  /** the card's picture on the Market, as its number in text; "" or absent is the field's own colours */ cardBg?: string | null;
};

type FieldRow = { id: string; name: string; open: boolean; hue_solid: string; hue_room: string; hue_deep: string; /** Capital and Introductions moved to their own tabs (client checklist, item 77): not offered, kept for a job already in one */ retired_to?: string | null };

export function JobForm({ action, submit, values, fields, jobTypes, societies = [], hidden, secondary, typical = [], code, offer = false, ownHandle, routing }: {
  /** the company's routing switches, drawn as this job's own on a new job (Checklist 49-50) */ routing?: { teamFirst: boolean; knownFirst: boolean; movesOn: boolean } | null;
  /** the poster's own handle, so the card can say an offer to it would be refused */ ownHandle?: string | null;
  /** a new job may be offered to one named company instead of the open market (26 C-11) */ offer?: boolean;
  action: FormAction; submit: string; values: FormValues;
  fields: FieldRow[]; jobTypes: { code: string; field_id: string; name: string }[];
  societies?: { id: string; name: string }[]; // rooms the company belongs to: a job can be scoped to one (SPEC §Societies · 12)
  hidden?: Record<string, string>; secondary?: React.ReactNode;
  typical?: TypicalRow[]; code?: string; // the job's own code on edit; a new job has none until it is posted
}) {
  return (
    <PostDesk offer={offer} routing={routing} ownHandle={ownHandle} fiatLabel={fiatWords()} crypto={cryptoOn() || values.currency === "USDC" || !!values.paymentTerms?.kinds?.includes("usdc")} currencies={values.currency === "USDC" && !cryptoOn() ? [...currenciesOn(), "USDC"] : currenciesOn()} action={action} submit={submit} values={values} hidden={hidden} secondary={secondary} societies={societies} typical={typical} code={code}
      jobTypes={jobTypes.map((t) => ({ code: t.code, field_id: t.field_id, name: t.name }))}
      fields={fields.filter((f) => !f.retired_to || f.id === values.fieldId).map((f) => ({ id: f.id, name: f.name, open: f.open, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } }))} />
  );
}
