"use client";
// Step 1's field and kind of job, as two choosing bars beside each other (the user, 2026-12-01: "for fields just a choosing input bar,
// that's all"): the house Select, a native <select> underneath, so the form posts fieldId and jobTypeCode with no script. The kinds
// follow the field chosen and wait for one, and a kind from another field is dropped when the field changes, so the form never posts a
// kind its field does not have.
import { useState } from "react";
import { Field, Select } from "@/ui/prim";

type FieldRow = { id: string; name: string; open: boolean };
type TypeRow = { code: string; field_id: string; name: string };

export function FieldPicker({ fields, jobTypes, fieldId, jobTypeCode, onPick }: {
  fields: FieldRow[]; jobTypes: TypeRow[]; fieldId?: string; jobTypeCode?: string | null;
  /** read the form again once the kinds have followed the field (the change event fires before they do) */ onPick?: () => void;
}) {
  const [field, setField] = useState(fieldId ?? "");
  const [type, setType] = useState(jobTypeCode ?? "");
  const types = jobTypes.filter((t) => t.field_id === field);
  const after = () => requestAnimationFrame(() => onPick?.());
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Field label="Field">
        <Select name="fieldId" value={field} required onChange={(e) => { const f = e.target.value; setField(f); if (!jobTypes.some((t) => t.code === type && t.field_id === f)) setType(""); after(); }}>
          <option value="" hidden>Choose a field</option>
          {fields.map((f) => <option key={f.id} value={f.id} disabled={!f.open}>{f.name}{!f.open ? " (not open yet)" : ""}</option>)}
        </Select>
      </Field>
      <Field label="Kind of job (optional)" hint={field ? "It sharpens the price suggestion." : "Choose a field first."}>
        <Select name="jobTypeCode" value={type} disabled={!field} onChange={(e) => { setType(e.target.value); after(); }}>
          <option value="">{field ? "Any kind" : "Choose a field first"}</option>
          {types.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
        </Select>
      </Field>
    </div>
  );
}
