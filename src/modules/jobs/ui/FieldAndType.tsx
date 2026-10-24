"use client";
// Field and job type together: the type list narrows to the field chosen (clarity review, 2026-10-15), and a type from
// another field is dropped when the field changes, so the form never posts a type the field does not have.
import { useState } from "react";
import { Field, Select } from "@/ui/prim";

type FieldRow = { id: string; name: string; open: boolean };
type TypeRow = { code: string; field_id: string; name: string };

export function FieldAndType({ fields, jobTypes, fieldId, jobTypeCode }: { fields: FieldRow[]; jobTypes: TypeRow[]; fieldId?: string; jobTypeCode?: string | null }) {
  const [field, setField] = useState(fieldId ?? "");
  const [type, setType] = useState(jobTypeCode ?? "");
  const types = field ? jobTypes.filter((t) => t.field_id === field) : jobTypes;
  return (
    <>
      <Field label="Field"><Select name="fieldId" value={field} onChange={(e) => { setField(e.target.value); if (!jobTypes.some((t) => t.code === type && t.field_id === e.target.value)) setType(""); }} required><option value="" hidden>—</option>{fields.map((f) => <option key={f.id} value={f.id} disabled={!f.open}>{f.name}{!f.open ? " (not open yet)" : ""}</option>)}</Select></Field>
      <Field label="Job type (optional)" hint={field ? `Types in ${fields.find((f) => f.id === field)?.name ?? "this field"}; it helps the price suggestion.` : "Choose a field first to narrow the list."}>
        <Select name="jobTypeCode" value={type} onChange={(e) => setType(e.target.value)}><option value="">—</option>{types.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select>
      </Field>
    </>
  );
}
