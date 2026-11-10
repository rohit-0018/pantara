// The plan (legacy/src/components/MakeDesk.tsx): how it could be cut, the plan drawn as columns by when each job can start, and "The
// jobs" as one editable row each: title, kind and where its price came from, price, phase and what it waits on, with "Take it out"
// beside it. Scope, checks, field and type open under the row, with Split. The form posts row.<seq>.<field> exactly as the editor
// always has; Take it out, Split, Merge and "Put them in order" send the same form with one more word, so what is typed is saved too.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PHASES } from "@/core/engine/cut";
import { fmt, toInputString } from "@/core/money";
import { FieldMark, H, Money } from "@/ui/proto";
import { Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { savePlanAction } from "@/app/_actions/studio";
import { ReshapeButton } from "./Reshape";
import { CutShapes } from "./CutShapes";
import { PlanDrawn } from "./PlanDrawn";
import { SampleLine } from "./SampleLine";
import type { Estimate } from "../acts/plan";
import type { PlanRow } from "../schema";
import { QUIET_HUE, cutShapes, type FieldHue, type shapeOf } from "../studio-queries";

type Row = PlanRow & { couldDoItself: boolean };
type FieldOpt = { id: string; name: string; open: boolean };
type TypeOpt = { code: string; field_id: string; name: string };

const lab = "block text-[12px] font-semibold text-ink-2 mb-1";
const small = "text-[13px] py-2";
const COLS = "md:grid-cols-[34px_minmax(0,1fr)_150px_112px_84px]";

/** Scope, checks, field and type: the parts of a row that are read once and changed rarely. */
function MoreFields({ r, fields, types }: { r: Row; fields: FieldOpt[]; types: TypeOpt[] }) {
  return (
    <div className="grid gap-2.5 pt-2 md:grid-cols-2">
      <label><span className={lab}>Scope</span><Textarea name={`row.${r.seq}.scope`} aria-label={`Row ${r.seq} scope`} defaultValue={r.scope ?? ""} rows={3} maxLength={600} placeholder="What is in, what is out, what it is built against" className={`${small} min-h-[72px]`} /></label>
      <label><span className={lab}>What done means, one per line</span><Textarea name={`row.${r.seq}.criteria`} aria-label={`Row ${r.seq} criteria`} defaultValue={r.criteria.join("\n")} rows={3} className={`${small} min-h-[72px]`} /></label>
      <label><span className={lab}>Field</span><Select name={`row.${r.seq}.fieldId`} aria-label={`Row ${r.seq} field`} defaultValue={r.fieldId} className={small}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select></label>
      <label><span className={lab}>Job type</span><Select name={`row.${r.seq}.typeCode`} aria-label={`Row ${r.seq} job type`} defaultValue={r.typeCode ?? ""} className={small}><option value="">any type</option>{types.filter((t) => t.field_id === r.fieldId).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select></label>
      <input type="hidden" name={`row.${r.seq}.currency`} value={r.currency} />
    </div>
  );
}

const PhaseSelect = ({ r }: { r: Row }) => <Select name={`row.${r.seq}.phase`} aria-label={`Row ${r.seq} phase`} defaultValue={r.phase ?? ""} className={small}><option value="">none</option>{PHASES.map((p) => <option key={p} value={p}>{p}</option>)}</Select>;
const WaitsInput = ({ r }: { r: Row }) => <Input name={`row.${r.seq}.dependsOn`} aria-label={`Row ${r.seq} waits on`} defaultValue={r.dependsOn.join(", ")} placeholder="nothing" className={`${small} font-mono`} />;

function JobRow({ r, at, est, hues, fields, types, editable, typeName }: { r: Row; at: string; est: Estimate; hues: Record<string, FieldHue>; fields: FieldOpt[]; types: TypeOpt[]; editable: boolean; typeName: (c: string) => string }) {
  const f = hues[r.fieldId]; const h = f?.hue ?? QUIET_HUE;
  const priced = est.priced?.[r.seq];
  const posted = !!r.postedJobId;
  const mini = "md:hidden text-[11px] font-semibold text-ink-3 mb-0.5 block";
  return (
    <li className="py-3.5 grid gap-2" style={{ boxShadow: "inset 0 1px 0 var(--color-line)" }}>
      <div className={`grid grid-cols-[34px_minmax(0,1fr)] ${COLS} gap-x-3 gap-y-2.5 items-start`}>
        <span className="grid justify-items-center gap-1 pt-0.5"><FieldMark id={r.fieldId} name={f?.name} hue={h} size={26} /><span className="font-mono text-[10.5px] text-ink-3">#{r.seq}</span></span>
        <span className="grid gap-1.5 min-w-0">
          {editable ? <Input key={at} name={`row.${r.seq}.title`} aria-label={`Row ${r.seq} title`} defaultValue={r.title} readOnly={posted} placeholder="Leave empty to take it out" maxLength={160} className="text-[15px] font-semibold py-1.5 px-2 -ml-2 border-transparent bg-transparent hover:border-line focus:border-ink" />
            : <span className="text-[15px] font-semibold leading-[1.3] break-words">{r.title}</span>}
          <span className="flex gap-x-2.5 gap-y-1 items-center flex-wrap">
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full" style={{ background: h.room, color: h.deep }}>{r.gap ? "no exact kind" : r.typeCode ? typeName(r.typeCode) : "any type"}</span>
            {posted && <span className="rounded-full bg-verified-room text-verified-deep px-2 h-5 inline-flex items-center text-[11px] font-semibold">posted</span>}
            {!posted && <span className="text-[11.5px] text-ink-3">{r.couldDoItself ? "you could do it" : "needs a supplier"}</span>}
            {editable && !posted && <ReshapeButton value={`drop:${r.seq}`} label={`Take row ${r.seq} out`} quiet>Take it out</ReshapeButton>}
          </span>
          {priced && editable && <SampleLine priced={priced} currency={r.currency} fieldName={f?.name ?? r.fieldId} hasPrice={r.price !== null && r.price !== undefined} />}
        </span>
        <span className="col-start-2 md:col-start-auto grid grid-cols-2 sm:grid-cols-3 md:contents gap-2">
          <span className="grid gap-1 content-start min-w-0">
            <span className={mini}>Paid</span>
            {editable ? <span className="flex items-center gap-1.5 min-w-0"><Input key={at} name={`row.${r.seq}.price`} aria-label={`Row ${r.seq} price`} defaultValue={r.price !== null && r.price !== undefined ? toInputString(r.price) : ""} inputMode="decimal" placeholder="Price" className="font-mono text-[14px] py-2 w-full min-w-0" /><span className="font-mono text-[11px] text-ink-3 whitespace-nowrap shrink-0">{r.currency}</span></span>
              : r.price !== null && r.price !== undefined ? <Money minor={r.price} currency={r.currency} size={15} /> : <span className="text-[12.5px] text-ink-3">no price</span>}
          </span>
          <span className="grid gap-1 content-start min-w-0"><span className={mini}>Phase</span>{editable ? <PhaseSelect key={at} r={r} /> : <span className="text-[13px] text-ink-2">{r.phase ?? "—"}</span>}</span>
          <span className="grid gap-1 content-start min-w-0"><span className={mini}>Waits on</span>{editable ? <WaitsInput key={at} r={r} /> : <span className="font-mono text-[12px] text-ink-2">{r.dependsOn.length ? r.dependsOn.map((d) => `#${d}`).join(" ") : "nothing"}</span>}</span>
        </span>
      </div>
      {editable ? (
        <details className="text-[13px] group md:pl-[46px]">
          <summary className="cursor-pointer text-ink-2 font-semibold w-fit">Scope, checks, field and type</summary>
          <MoreFields key={at} r={r} fields={fields} types={types} />
          {!posted && <div className="pt-2.5 flex items-center gap-2 flex-wrap"><ReshapeButton value={`split:${r.seq}`} label={`Split row ${r.seq} in two`}>Split in two</ReshapeButton><span className="text-[11.5px] text-ink-3">the second half waits on the first and takes what waits on this</span></div>}
        </details>
      ) : r.scope && <p className="text-[12.5px] text-ink-2 md:pl-[46px]">{r.scope}</p>}
    </li>
  );
}

export function PlanBoard({ plan, shape, fields, types, hues, actor }: { plan: { id: string; objective: string; rows: Row[]; estimate: Estimate; state: string; updated_at: Date | string }; shape: ReturnType<typeof shapeOf<Row>>; fields: FieldOpt[]; types: TypeOpt[]; hues: Record<string, FieldHue>; actor: Actor }) {
  const editable = plan.state !== "posted";
  const at = new Date(plan.updated_at).toISOString();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const open = plan.rows.filter((r) => !r.postedJobId); // only rows not posted yet can be merged
  const thin = plan.rows.filter((r) => plan.estimate.priced?.[r.seq]?.thin).length; // said once here, not on every row (design/21 rule 2)
  const blank: Row = { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: plan.rows[0]?.currency ?? "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null };
  const typeName = (c: string) => types.find((t) => t.code === c)?.name ?? c;
  const shapes = cutShapes(plan.rows, plan.estimate.priced ?? {});
  const by = new Map<string, bigint>(); for (const r of plan.rows) if (r.price) by.set(r.currency, (by.get(r.currency) ?? 0n) + BigInt(r.price));
  const cost = [...by].map(([c, v]) => fmt(v, c)).join(" · ") || "no price yet";
  const single = by.size === 1 ? { minor: [...by.values()][0]!.toString(), currency: [...by.keys()][0]! } : null;
  const fieldsUsed = new Map<string, number>(); for (const r of plan.rows) fieldsUsed.set(r.fieldId, (fieldsUsed.get(r.fieldId) ?? 0) + 1);
  const mainField = [...fieldsUsed].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const hue = hues[mainField]?.hue.solid ?? "var(--color-ink-3)";
  const table = (
    <section className="grid gap-2" aria-labelledby="jobs-h">
      <H sub={editable ? "Each row is one job. Change the title, the price, the phase or what it waits on, or take a row out; Save before you post." : "Posted: these rows are jobs now."}><span id="jobs-h">The jobs</span></H>
      {editable && thin > 0 && <p className="text-[13px] text-ink-2 pl-3 max-w-[72ch]" style={{ boxShadow: "inset 3px 0 0 var(--color-open)" }}>{thin === plan.rows.length ? "No row has enough settled work of its type or in its field to suggest a price yet; price them as you would quote. Each row says how many settled jobs there were." : `${thin} of ${plan.rows.length} rows have too few settled jobs of their type or in their field to suggest a price; price ${thin === 1 ? "it" : "them"} as you would quote.`}</p>}
      <div className={`hidden md:grid ${COLS} gap-x-3 pt-2 pb-1 text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3`} aria-hidden><span>#</span><span>Job</span><span>Paid</span><span>Phase</span><span>Waits on</span></div>
      <ol className="grid">{plan.rows.map((r) => <JobRow key={r.seq} r={r} at={at} est={plan.estimate} hues={hues} fields={fields} types={types} editable={editable} typeName={typeName} />)}</ol>
    </section>
  );
  const top = <><CutShapes shapes={shapes} cost={cost} total={single} field={mainField} editable={editable} hue={hue} /><PlanDrawn rows={plan.rows} shape={shape} hues={hues} typeName={typeName} weeks={shapes.cut.weeks} /></>;
  if (!editable) return <div className="grid gap-8">{top}{table}</div>;
  return (
    <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="dark" className="grid gap-8" follow={false} fleeting>
      <input type="hidden" name="planId" value={plan.id} />
      {/* a board drawn before another change (the Studio, a teammate, another tab) is refused, not saved over it */}
      <input type="hidden" name="at" value={at} />
      {/* the plan's name, saved with its rows: there was no field for it, so a rename never reached the save (walkthrough 2026-10-24 S6) */}
      <label className="grid gap-1 max-w-[720px]"><span className="text-[12px] font-semibold text-ink-2">Plan title</span>
        <Input key={at} name="title" defaultValue={plan.objective.slice(0, 160)} minLength={3} maxLength={160} required className="text-[16px] font-semibold" /></label>
      {top}
      {table}
      <div className="grid md:grid-cols-2 gap-3 items-start">
        {open.length > 1 && (
          <details className="rounded-[20px] bg-surface p-4 text-[13px]" style={{ boxShadow: "inset 4px 0 0 var(--color-line)" }}>
            <summary className="cursor-pointer font-semibold">Merge two jobs into one</summary>
            <p className="pt-2 text-[12.5px] text-ink-2">The lower number stays. It waits on what either waited on, takes what waited on either, and carries both prices, scopes and checks (up to five). What you typed above is kept.</p>
            <div className="pt-2.5 flex items-end gap-2 flex-wrap">
              <label><span className={lab}>Merge</span><Select name="mergeA" aria-label="First row to merge" defaultValue={open[0]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
              <label><span className={lab}>with</span><Select name="mergeB" aria-label="Second row to merge" defaultValue={open[1]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
              <ReshapeButton value="merge">Merge</ReshapeButton>
            </div>
          </details>
        )}
        <details className="rounded-[20px] bg-surface p-4 text-[13px]" style={{ boxShadow: "inset 4px 0 0 var(--color-line)" }}>
          <summary className="cursor-pointer font-semibold">+ Add a job</summary>
          <div className="grid gap-2.5 pt-2">
            <label><span className={lab}>Title</span><Input name={`row.${next}.title`} aria-label={`Row ${next} title`} placeholder="Leave empty to add nothing" maxLength={160} className={small} /></label>
            <div className="grid grid-cols-3 gap-2">
              <label><span className={lab}>Price</span><Input name={`row.${next}.price`} aria-label={`Row ${next} price`} inputMode="decimal" placeholder="Price" className={`${small} font-mono`} /></label>
              <label><span className={lab}>Phase</span><PhaseSelect r={blank} /></label>
              <label><span className={lab}>Waits on</span><WaitsInput r={blank} /></label>
            </div>
            <MoreFields r={blank} fields={fields} types={types} />
          </div>
        </details>
      </div>
    </ActForm>
  );
}
