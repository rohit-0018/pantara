// The posting form (SPEC §Posting · 1–4, 6). Serves /jobs/new and /jobs/[code]/edit with the same fields.
import { Field, Input, Textarea, Select, Meta } from "@/ui/prim";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { CURRENCIES } from "@/core/money";
import type { PaymentTerms } from "../schema";

export type FormValues = {
  title?: string; description?: string; fieldId?: string; jobTypeCode?: string | null; price?: string; currency?: string; deadline?: string | null;
  criteria?: { text: string }[]; paymentTerms?: Partial<PaymentTerms>; visibility?: string; societyId?: string | null;
};

export function JobForm({ action, submit, values, fields, jobTypes, societies = [], hidden, secondary }: {
  action: FormAction; submit: string; values: FormValues;
  fields: { id: string; name: string; open: boolean }[]; jobTypes: { code: string; field_id: string; name: string }[];
  societies?: { id: string; name: string }[]; // rooms the company belongs to: a job can be scoped to one (SPEC §Societies · 12)
  hidden?: Record<string, string>; secondary?: React.ReactNode;
}) {
  const criteria = [...(values.criteria ?? []), { text: "" }, { text: "" }, { text: "" }].slice(0, Math.max(3, (values.criteria?.length ?? 0) + 1));
  const terms = values.paymentTerms ?? {};
  return (
    <ActForm action={action} submit={submit} tone="brand" className="grid gap-5" after={secondary}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Field label="Title"><Input name="title" defaultValue={values.title ?? ""} maxLength={160} required /></Field>
      <Field label="What it is" hint="What you need, in plain words. The criteria below say what done means."><Textarea name="description" defaultValue={values.description ?? ""} rows={5} maxLength={8000} /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Field"><Select name="fieldId" defaultValue={values.fieldId ?? ""} required><option value="">—</option>{fields.map((f) => <option key={f.id} value={f.id} disabled={!f.open}>{f.name}{!f.open ? " (not open yet)" : ""}</option>)}</Select></Field>
        <Field label="Job type (optional)"><Select name="jobTypeCode" defaultValue={values.jobTypeCode ?? ""}><option value="">—</option>{fields.map((f) => <optgroup key={f.id} label={f.name}>{jobTypes.filter((t) => t.field_id === f.id).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</optgroup>)}</Select></Field>
        <Field label="Price" hint={`In ${values.currency === "USDC" ? "USDC" : values.currency === "USD" ? "dollars" : values.currency === "EUR" ? "euros" : "pounds"}: 1250 or 1250.50.`}><Input name="price" defaultValue={values.price ?? ""} inputMode="decimal" required /></Field>
        <Field label="Currency"><Select name="currency" defaultValue={values.currency ?? "GBP"}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Deadline (optional)"><Input name="deadline" type="datetime-local" defaultValue={values.deadline ?? ""} /></Field>
        <Field label="Who can see it"><Select name="visibility" defaultValue={values.visibility ?? "public"}><option value="public">Everyone</option><option value="members">Members only</option><option value="society" disabled={societies.length === 0}>One society{societies.length === 0 ? " (join a room first)" : ""}</option></Select></Field>
        {societies.length > 0 && <Field label="Which society (when it is visible to one society)"><Select name="societyId" defaultValue={values.societyId ?? societies[0]!.id}>{societies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>}
      </div>
      <div>
        <Meta>What done means</Meta>
        <p className="text-[12.5px] text-ink-3 mt-1">Fixed when you post; the holder and you both confirm against these.</p>
        <div className="grid gap-2 mt-2">{criteria.map((c, i) => <Input key={i} name="criteria" defaultValue={c.text} maxLength={300} placeholder={`Criterion ${i + 1}`} aria-label={`Criterion ${i + 1}`} />)}</div>
      </div>
      <div>
        <Meta>Payment terms</Meta>
        <div className="grid md:grid-cols-3 gap-4 mt-2">
          <Field label="Funds are held" hint="When somebody accepts: you pay the price into a hold at acceptance; it is released to them when you both confirm. From posting: you pay before it goes on the market. Not held: you pay the holder outside Pantara."><Select name="hold" defaultValue={terms.hold ?? "on_accept"}><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held (pay outside)</option></Select></Field>
          <Field label="Paid in"><div className="grid gap-1 text-[13px]">{(["fiat", "usdc", "other"] as const).map((k) => <label key={k} className="flex gap-2 items-center"><input type="checkbox" name="kinds" value={k} defaultChecked={(terms.kinds ?? ["fiat"]).includes(k)} />{k === "fiat" ? "Bank, card or neobank" : k === "usdc" ? "USDC" : "Agreed otherwise"}</label>)}</div></Field>
          <Field label="Up front, %" hint="Share of the price released to the holder as soon as they accept; the rest when you both confirm."><Input name="upfrontPct" type="number" min={0} max={100} defaultValue={String(terms.upfrontPct ?? 0)} /></Field>
        </div>
      </div>
    </ActForm>
  );
}
