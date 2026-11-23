// The plan's jobs (legacy/src/components/MakeDesk.tsx): one compact row each, closed until opened. The row carries the price; opened, it holds the title,
// scope, checks, field, type, phase, what it waits on, and Split and Take it out. The form posts row.<seq>.<field> exactly as the editor always has;
// Take it out, Split, Merge and "Put them in order" send the same form with one more word, so what is typed is saved too. One save bar, only once
// something is changed (client call 2026-11-07: "too long, scattered").
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PHASES } from "@/core/engine/cut";
import { toInputString } from "@/core/money";
import { FieldMark, Money } from "@/ui/proto";
import { Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { savePlanAction } from "@/app/_actions/studio";
import { ReshapeButton } from "./Reshape";
import { SampleLine } from "./SampleLine";
import { JobShell, JobTools } from "./JobShell";
import { PlanFormWatch } from "./PlanClient";
import type { Estimate } from "../acts/plan";
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue } from "../studio-queries";

type Row = PlanRow & { couldDoItself: boolean };
type FieldOpt = { id: string; name: string; open: boolean };
type TypeOpt = { code: string; field_id: string; name: string };

const lab = "block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3 mb-1";
const small = "text-[13px] py-2";
const chip = "inline-flex items-center h-5 px-2 rounded-full text-[11px] font-semibold whitespace-nowrap";

/** Scope, checks, field and type, and the hidden currency the save needs. */
function MoreFields({ r, fields, types }: { r: Row; fields: FieldOpt[]; types: TypeOpt[] }) {
  return (
    <>
      <label><span className={lab}>Scope</span><Textarea name={`row.${r.seq}.scope`} aria-label={`Row ${r.seq} scope`} defaultValue={r.scope ?? ""} rows={3} maxLength={600} placeholder="What is in, what is out, what it is built against" className={`${small} min-h-[76px]`} /></label>
      <label><span className={lab}>What done means, one per line</span><Textarea name={`row.${r.seq}.criteria`} aria-label={`Row ${r.seq} criteria`} defaultValue={r.criteria.join("\n")} rows={3} className={`${small} min-h-[76px]`} /></label>
      <div className="md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">
        <label><span className={lab}>Field</span><Select name={`row.${r.seq}.fieldId`} aria-label={`Row ${r.seq} field`} defaultValue={r.fieldId} className={small}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select></label>
        <label><span className={lab}>Job type</span><Select name={`row.${r.seq}.typeCode`} aria-label={`Row ${r.seq} job type`} defaultValue={r.typeCode ?? ""} className={small}><option value="">any type</option>{types.filter((t) => t.field_id === r.fieldId).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select></label>
        <label><span className={lab}>Phase</span><PhaseSelect r={r} /></label>
        <label><span className={lab}>Waits on</span><WaitsInput r={r} /></label>
      </div>
      <input type="hidden" name={`row.${r.seq}.currency`} value={r.currency} />
    </>
  );
}

const PhaseSelect = ({ r }: { r: Row }) => <Select name={`row.${r.seq}.phase`} aria-label={`Row ${r.seq} phase`} defaultValue={r.phase ?? ""} className={small}><option value="">none</option>{PHASES.map((p) => <option key={p} value={p}>{p}</option>)}</Select>;
const WaitsInput = ({ r }: { r: Row }) => <Input name={`row.${r.seq}.dependsOn`} aria-label={`Row ${r.seq} waits on`} defaultValue={r.dependsOn.join(", ")} placeholder="nothing" className={`${small} font-mono`} />;

function JobRow({ r, at, est, hues, fields, types, editable, ai }: { r: Row; at: string; est: Estimate; hues: Record<string, FieldHue>; fields: FieldOpt[]; types: TypeOpt[]; editable: boolean; /** Pantara AI can make it */ ai: boolean }) {
  const f = hues[r.fieldId]; const h = f?.hue ?? QUIET_HUE;
  const priced = est.priced?.[r.seq];
  const posted = !!r.postedJobId;
  const meta = (
    <>
      <span className={chip} style={{ background: h.room, color: h.deep }}>{f?.name ?? r.fieldId}</span>
      {r.phase && <span className={`${chip} bg-sunk text-ink-2`}>{r.phase}</span>}
      {r.dependsOn.length > 0 && <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">after{r.dependsOn.map((d) => <span key={d} className="font-mono font-semibold text-ink-2 bg-sunk rounded-full px-1.5">#{d}</span>)}</span>}
      {ai && !posted && <span title="Pantara AI can make this" className={`${chip} gap-1 bg-brand-soft text-brand-ink`}><Icon name="bolt" size={10} />AI</span>}
      {posted && <span className={`${chip} bg-verified-room text-verified-deep`}>posted</span>}
      {r.gap && <span className="text-[11px] text-ink-3">no exact kind</span>}
      {!posted && <span className="text-[11px] text-ink-3">{r.couldDoItself ? "you could do it" : "needs a supplier"}</span>}
    </>
  );
  const price = editable
    ? <span className="relative block w-[100px] md:w-[132px]"><Input key={at} name={`row.${r.seq}.price`} aria-label={`Row ${r.seq} price`} defaultValue={r.price !== null && r.price !== undefined ? toInputString(r.price) : ""} inputMode="decimal" placeholder="Price" className="font-mono tabular-nums text-[13px] md:text-[14px] py-1 md:py-1.5 pr-11 pl-2.5 w-full text-right" /><span aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10.5px] text-ink-3">{r.currency}</span></span>
    : r.price !== null && r.price !== undefined ? <Money minor={r.price} currency={r.currency} size={15} /> : <span className="text-[12.5px] text-ink-3">no price</span>;
  return (
    <JobShell seq={r.seq} at={at} spine={h.solid} title={r.title} lead={<FieldMark id={r.fieldId} name={f?.name} hue={h} size={28} />} meta={meta} price={price}>
      {editable ? (
        <>
          <label className="md:col-span-2 -mb-1"><span className={lab}>Title</span><Input key={at} name={`row.${r.seq}.title`} aria-label={`Row ${r.seq} title`} defaultValue={r.title} readOnly={posted} placeholder="Leave empty to take it out" maxLength={160} className="text-[14.5px] font-semibold" /></label>
          <div className="grid gap-3 md:grid-cols-2 md:col-span-2">
            <MoreFields key={at} r={r} fields={fields} types={types} />
          </div>
          {priced && <div className="md:col-span-2"><SampleLine priced={priced} currency={r.currency} fieldName={f?.name ?? r.fieldId} hasPrice={r.price !== null && r.price !== undefined} /></div>}
          {!posted && (
            <div className="md:col-span-2 flex items-center gap-x-3 gap-y-1.5 flex-wrap pt-1">
              <ReshapeButton value={`split:${r.seq}`} label={`Split row ${r.seq} in two`}>Split in two</ReshapeButton>
              <span className="text-[11.5px] text-ink-3 mr-auto">the second half waits on the first and takes what waits on this</span>
              <ReshapeButton value={`drop:${r.seq}`} label={`Take row ${r.seq} out`} quiet>Take it out</ReshapeButton>
            </div>
          )}
        </>
      ) : (
        <>
          {r.scope && <p className="text-[13px] text-ink-2 md:col-span-2">{r.scope}</p>}
          {r.criteria.length > 0 && <ul className="md:col-span-2 grid gap-1 text-[13px] text-ink-2 list-disc pl-5">{r.criteria.map((c, i) => <li key={i}>{c}</li>)}</ul>}
          {!r.scope && !r.criteria.length && <p className="text-[13px] text-ink-3 md:col-span-2">Nothing more was written for this job.</p>}
        </>
      )}
    </JobShell>
  );
}

export function PlanBoard({ plan, fields, types, hues, actor, aiSeqs }: { plan: { id: string; objective: string; rows: Row[]; estimate: Estimate; state: string; updated_at: Date | string }; fields: FieldOpt[]; types: TypeOpt[]; hues: Record<string, FieldHue>; actor: Actor; aiSeqs: number[] }) {
  const editable = plan.state !== "posted";
  const at = new Date(plan.updated_at).toISOString();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const open = plan.rows.filter((r) => !r.postedJobId); // only rows not posted yet can be merged
  const thin = plan.rows.filter((r) => plan.estimate.priced?.[r.seq]?.thin).length; // said once here, not on every row (design/21 rule 2)
  const blank: Row = { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: plan.rows[0]?.currency ?? "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null };
  const ai = new Set(aiSeqs);
  const list = <ol className="grid gap-2.5" aria-label="The jobs">{plan.rows.map((r) => <JobRow key={r.seq} r={r} at={at} est={plan.estimate} hues={hues} fields={fields} types={types} editable={editable} ai={ai.has(r.seq)} />)}</ol>;
  const note = editable && thin > 0 && <p className="text-[12.5px] text-ink-2 pl-3 max-w-[72ch]" style={{ boxShadow: "inset 3px 0 0 var(--color-open)" }}>{thin === plan.rows.length ? "No job has enough settled work of its type or in its field to suggest a price yet; price them as you would quote. Open a job to see how many there were." : `${thin} of ${plan.rows.length} jobs have too few settled jobs of their type or in their field to suggest a price; price ${thin === 1 ? "it" : "them"} as you would quote.`}</p>;
  if (!editable) return <section aria-labelledby="jobs-h" className="grid gap-3"><h2 id="jobs-h" className="text-[11.5px] uppercase tracking-[0.1em] font-bold text-ink-2">The jobs <span className="tabular-nums text-ink-3">{plan.rows.length}</span></h2>{list}</section>;
  const merge = open.length > 1 ? (
    <div className="grid gap-2.5 text-[13px]">
      <b className="font-semibold">Merge two jobs into one</b>
      <p className="text-[12.5px] text-ink-2 max-w-[70ch]">The lower number stays. It waits on what either waited on, takes what waited on either, and carries both prices, scopes and checks (up to five). What you typed is kept.</p>
      <div className="flex items-end gap-2 flex-wrap">
        <label><span className={lab}>Merge</span><Select name="mergeA" aria-label="First row to merge" defaultValue={open[0]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
        <label><span className={lab}>with</span><Select name="mergeB" aria-label="Second row to merge" defaultValue={open[1]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
        <ReshapeButton value="merge">Merge</ReshapeButton>
      </div>
    </div>
  ) : null;
  const add = (
    <div className="grid gap-3 text-[13px] md:grid-cols-2">
      <b className="font-semibold md:col-span-2">Add a job</b>
      <label className="md:col-span-2"><span className={lab}>Title</span><Input name={`row.${next}.title`} aria-label={`Row ${next} title`} placeholder="Leave empty to add nothing" maxLength={160} className={small} /></label>
      <label><span className={lab}>Price</span><Input name={`row.${next}.price`} aria-label={`Row ${next} price`} inputMode="decimal" placeholder="Price" className={`${small} font-mono`} /></label>
      <MoreFields r={blank} fields={fields} types={types} />
    </div>
  );
  return (
    <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="brand" className="pj-form grid gap-3" follow={false} fleeting after={<span className="text-[12.5px] text-ink-2 max-w-[28ch] sm:max-w-none">Unsaved changes. Posting sends what was last saved.</span>}>
      <input type="hidden" name="planId" value={plan.id} />
      {/* a board drawn before another change (the Studio, a teammate, another tab) is refused, not saved over it */}
      <input type="hidden" name="at" value={at} />
      <PlanFormWatch key={at} />
      <JobTools count={plan.rows.length} merge={merge} add={add} />
      {note}
      {list}
    </ActForm>
  );
}
