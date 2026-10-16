// The jobs (legacy/src/app/make "The jobs"): one card per row, the field as its left rule and mark, its phase, its price beside
// the median it was read from and the settled jobs behind that median. The editor posts row.<seq>.<field> exactly as before; a
// row whose title is emptied is taken out, and the last, empty row adds one.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { PHASE_WORDS as phaseWords } from "@/core/engine/cut";
import { FieldMark, H, Chip, Money } from "@/ui/proto";
import { Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { savePlanAction } from "@/app/_actions/studio";
import type { Estimate } from "../acts/plan";
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue } from "../studio-queries";

type Row = PlanRow & { couldDoItself: boolean };
type FieldOpt = { id: string; name: string; open: boolean };
type TypeOpt = { code: string; field_id: string; name: string };

function Head({ r, hues, blank }: { r: Row; hues: Record<string, FieldHue>; blank?: boolean }) {
  const f = hues[r.fieldId];
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <FieldMark id={r.fieldId} name={f?.name} hue={f?.hue ?? QUIET_HUE} size={26} />
      <span className="font-mono text-[12px] text-ink-3">#{r.seq}</span>
      {blank && <span className="text-[12.5px] text-ink-2">a new row</span>}
      {r.phase && <span title={phaseWords[r.phase]}><Chip className="min-h-6 px-2.5 text-[11.5px]">{r.phase}</Chip></span>}
      {r.gap && <Chip className="min-h-6 px-2.5 text-[11.5px]">gap</Chip>}
    </div>
  );
}

export function PlanRows({ plan, fields, types, hues, actor }: { plan: { id: string; rows: Row[]; estimate: Estimate; state: string }; fields: FieldOpt[]; types: TypeOpt[]; hues: Record<string, FieldHue>; actor: Actor }) {
  const est = plan.estimate;
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const editable = plan.state !== "posted";
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const blank: Row = { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null };
  return (
    <section className="grid gap-4">
      <H sub={editable ? "Each row is one job. Change it, empty a title to take the row out, or fill the last row to add one." : "Posted: these rows are jobs now."}>The jobs <span className="font-mono text-[14px] text-ink-3 tracking-normal">{plan.rows.length}</span></H>
      {editable ? (
        <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="dark" className="grid gap-3" follow={false}>
          <input type="hidden" name="planId" value={plan.id} />
          {[...plan.rows, blank].map((r) => {
            const priced = est.priced?.[r.seq];
            const h = hues[r.fieldId]?.hue ?? QUIET_HUE;
            const isBlank = r.seq === next;
            return (
              <article key={r.seq} className="rounded-[20px] bg-surface p-4 md:p-5 grid gap-3 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${isBlank ? "var(--color-line)" : h.solid}` }}>
                <Head r={r} hues={hues} blank={isBlank} />
                <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr] items-start">
                  <div className="grid gap-2 min-w-0">
                    <Input name={`row.${r.seq}.title`} aria-label={`Row ${r.seq} title`} defaultValue={r.title} placeholder={isBlank ? "Add a job (leave empty to skip)" : "Title"} maxLength={160} className="font-semibold" />
                    <Textarea name={`row.${r.seq}.scope`} aria-label={`Row ${r.seq} scope`} defaultValue={r.scope ?? ""} rows={2} maxLength={600} placeholder="Scope: what is in, what is out, what it is built against" className="min-h-[64px]" />
                    <Textarea name={`row.${r.seq}.criteria`} aria-label={`Row ${r.seq} criteria`} defaultValue={r.criteria.join("\n")} rows={2} placeholder="What done means, one line each" className="min-h-[64px]" />
                    <input type="hidden" name={`row.${r.seq}.phase`} value={r.phase ?? ""} />
                  </div>
                  <div className="grid gap-2 min-w-0">
                    <Select name={`row.${r.seq}.fieldId`} aria-label={`Row ${r.seq} field`} defaultValue={r.fieldId}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select>
                    <Select name={`row.${r.seq}.typeCode`} aria-label={`Row ${r.seq} job type`} defaultValue={r.typeCode ?? ""}><option value="">any type</option>{types.filter((t) => t.field_id === r.fieldId).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select>
                    <Input name={`row.${r.seq}.dependsOn`} aria-label={`Row ${r.seq} waits on`} defaultValue={r.dependsOn.join(", ")} placeholder="Waits on rows, e.g. 1, 3" />
                    <div className="text-[11.5px] text-ink-3">{r.couldDoItself ? "you could do this yourself" : r.title ? "needs a supplier" : ""}</div>
                  </div>
                  <div className="grid gap-1.5 min-w-0">
                    <Input name={`row.${r.seq}.price`} aria-label={`Row ${r.seq} price`} defaultValue={r.price !== null && r.price !== undefined ? (Number(r.price) / 100).toFixed(2) : ""} inputMode="decimal" placeholder="Price" />
                    <input type="hidden" name={`row.${r.seq}.currency`} value={r.currency} />
                    <div className="text-[11.5px] text-ink-3">{priced ? priced.thin ? `record too thin (${priced.n} settled)` : `median of ${priced.n} settled: ${fmt(BigInt(priced.p50!), r.currency)}` : ""}</div>
                    {priced && priced.sample.length > 0 && <div className="flex gap-1 flex-wrap text-[11px]">{priced.sample.slice(0, 3).map((c) => <Link key={c} href={`/jobs/${c}`} className="font-mono rounded-full bg-sunk px-2 h-5 inline-flex items-center text-ink-2 hover:underline">{c}</Link>)}</div>}
                  </div>
                </div>
              </article>
            );
          })}
        </ActForm>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {plan.rows.map((r) => (
            <article key={r.seq} className="rounded-[20px] bg-surface p-5 grid gap-2 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${(hues[r.fieldId]?.hue ?? QUIET_HUE).solid}` }}>
              <div className="flex items-start justify-between gap-2"><Head r={r} hues={hues} />{r.price !== null && r.price !== undefined ? <Money minor={r.price} currency={r.currency} size={16} /> : <span className="text-[12.5px] text-ink-3">no price</span>}</div>
              <div className="font-display font-[800] text-[17px] tracking-[-0.02em] leading-[1.15]">{r.title}</div>
              {r.scope && <p className="text-[12.5px] text-ink-2">{r.scope}</p>}
              {r.dependsOn.length > 0 && <span className="text-[11.5px] text-ink-3">after #{r.dependsOn.join(", #")}</span>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
