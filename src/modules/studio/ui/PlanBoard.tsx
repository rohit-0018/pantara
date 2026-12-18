// The plan's jobs (legacy/src/components/MakeDesk.tsx): one compact row each, closed until opened. The row carries the price; opened, it holds the title,
// scope, checks, field, type, phase, what it waits on, and Split and Take it out. The form posts row.<seq>.<field> exactly as the editor always has;
// Take it out, Split, Merge and "Put them in order" send the same form with one more word, so what is typed is saved too. One save bar, only once
// something is changed (client call 2026-11-07: "too long, scattered").
import { WhyNot } from "@/ui/WhyNot";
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
import type { PlanCard } from "@/core/agent/turns";
import { PlanFormWatch } from "./PlanClient";
import { Info } from "./Info";
import { CHIP, GOLD, H2, COUNT } from "./plan-type";
import type { Estimate } from "../acts/plan";
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue } from "../studio-queries";

type Row = PlanRow & { couldDoItself: boolean };
type FieldOpt = { id: string; name: string; open: boolean };
type TypeOpt = { code: string; field_id: string; name: string };

const lab = "block text-[13px] font-semibold text-ink-2 mb-1.5";
const small = "text-[13px] py-2";
const chip = CHIP;

/** Scope, checks, field and type, and the hidden currency the save needs. */
function MoreFields({ r, fields, types }: { r: Row; fields: FieldOpt[]; types: TypeOpt[] }) {
  return (
    <>
      <label><span className={lab}>Scope</span><Textarea name={`row.${r.seq}.scope`} aria-label={`Row ${r.seq} scope`} defaultValue={r.scope ?? ""} rows={3} maxLength={600} placeholder="In, out, built against" className={`${small} min-h-[76px]`} /></label>
      <label><span className={lab}>What done means</span><Textarea name={`row.${r.seq}.criteria`} aria-label={`Row ${r.seq} criteria`} defaultValue={r.criteria.join("\n")} rows={3} placeholder="One per line" className={`${small} min-h-[76px]`} /></label>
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

function JobRow({ r, at, est, hues, fields, types, editable, ai, doer }: { /** who does it and why (Checklist 29) */ doer?: PlanCard["doer"]; r: Row; at: string; est: Estimate; hues: Record<string, FieldHue>; fields: FieldOpt[]; types: TypeOpt[]; editable: boolean; /** Pantara AI can make it */ ai: boolean }) {
  const f = hues[r.fieldId]; const h = f?.hue ?? QUIET_HUE;
  const priced = est.priced?.[r.seq];
  const posted = !!r.postedJobId;
  const meta = (
    <>
      <span className={chip} style={{ background: h.room, color: h.deep }}>{f?.name ?? r.fieldId}</span>
      {r.phase && <span className={`${chip} bg-sunk text-ink-2 capitalize`}>{r.phase}</span>}
      {r.dependsOn.length > 0 && <span className={`${chip} bg-sunk text-ink-2 tabular-nums`}>After {r.dependsOn.map((d) => `#${d}`).join(", ")}</span>}
      {ai && !posted && <span title="Pantara AI can make this" className={`${chip} bg-brand-soft text-brand-ink`}><Icon name="bolt" size={11} />Pantara AI</span>}
      {doer && doer.who !== "ai" && !posted && <span title={doer.why} className={`${chip} bg-sunk text-ink-2`}>{doer.label}</span>}
      {posted && <span className={`${chip} bg-verified-room text-verified-deep`}>Posted</span>}
      {r.gap && <span className={`${chip} bg-sunk text-ink-2`}>No exact kind</span>}
      {!posted && r.couldDoItself && <span className={`${chip} ${GOLD}`}>You could do it</span>}
    </>
  );
  const price = r.by === "you" ? null : editable // the owner's own job is never priced (QA 15 Dec Q15-17)
    ? <span className="relative block w-[100px] md:w-[132px]"><Input key={at} name={`row.${r.seq}.price`} aria-label={`Row ${r.seq} price`} defaultValue={r.price !== null && r.price !== undefined ? toInputString(r.price) : ""} inputMode="decimal" placeholder="Price" className="font-mono tabular-nums text-[13px] md:text-[14px] py-1 md:py-1.5 pr-11 pl-2.5 w-full text-right" /><span aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10.5px] text-ink-3">{r.currency}</span></span>
    : r.price !== null && r.price !== undefined ? <Money minor={r.price} currency={r.currency} size={15} /> : <span className="text-[12.5px] text-ink-3">no price</span>;
  const who = doer && <p className="md:col-span-2 text-[12.5px] leading-snug text-ink-2"><b className="font-semibold text-ink">Who does it: {doer.label}.</b> {doer.why}</p>;
  return (
    <JobShell seq={r.seq} at={at} spine={h.solid} title={r.title} lead={<FieldMark id={r.fieldId} name={f?.name} hue={h} size={28} />} meta={meta} price={price}>
      {editable ? (
        <>
          {who}
          <label className="md:col-span-2 -mb-1"><span className={lab}>Title</span><Input key={at} name={`row.${r.seq}.title`} aria-label={`Row ${r.seq} title`} defaultValue={r.title} readOnly={posted} maxLength={160} className="text-[14.5px] font-semibold" /></label>
          <div className="grid gap-3 md:grid-cols-2 md:col-span-2">
            <MoreFields key={at} r={r} fields={fields} types={types} />
          </div>
          {priced && <div className="md:col-span-2"><SampleLine priced={priced} currency={r.currency} fieldName={f?.name ?? r.fieldId} hasPrice={r.price !== null && r.price !== undefined} /></div>}
          {!posted && (
            <div className="md:col-span-2 flex items-center justify-between gap-x-3 gap-y-1.5 flex-wrap pt-3 border-t border-line">
              <ReshapeButton value={`split:${r.seq}`} label={`Split row ${r.seq} in two`}>Split in two</ReshapeButton>
              <ReshapeButton value={`drop:${r.seq}`} label={`Take row ${r.seq} out`} quiet>Take it out</ReshapeButton>
            </div>
          )}
        </>
      ) : (
        <>
          {who}
          {r.scope && <p className="text-[13px] text-ink-2 md:col-span-2">{r.scope}</p>}
          {r.criteria.length > 0 && <ul className="md:col-span-2 grid gap-1 text-[13px] text-ink-2 list-disc pl-5">{r.criteria.map((c, i) => <li key={i}>{c}</li>)}</ul>}
          {!r.scope && !r.criteria.length && <p className="text-[13px] text-ink-3 md:col-span-2">Nothing more</p>}
        </>
      )}
    </JobShell>
  );
}

export function PlanBoard({ plan, fields, types, hues, actor, aiSeqs, doers = {} }: { /** each row's doer, by seq, from the board (Checklist 29) */ doers?: Record<number, PlanCard["doer"]>; plan: { id: string; objective: string; rows: Row[]; estimate: Estimate; state: string; updated_at: Date | string }; fields: FieldOpt[]; types: TypeOpt[]; hues: Record<string, FieldHue>; actor: Actor; aiSeqs: number[] }) {
  const at = new Date(plan.updated_at).toISOString();
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const editable = plan.state !== "posted" && canAct.ok; // a viewer reads the jobs, not an empty form (QA 16 Dec 4)
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const open = plan.rows.filter((r) => !r.postedJobId); // only rows not posted yet can be merged
  const thin = plan.rows.filter((r) => plan.estimate.priced?.[r.seq]?.thin).length; // said once here, not on every row (design/21 rule 2)
  const blank: Row = { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: plan.rows[0]?.currency ?? "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null };
  const ai = new Set(aiSeqs);
  const list = <ol className="grid gap-3" aria-label="The jobs">{plan.rows.map((r) => <JobRow key={r.seq} r={r} at={at} est={plan.estimate} hues={hues} fields={fields} types={types} editable={editable} ai={ai.has(r.seq)} doer={doers[r.seq]} />)}</ol>;
  // said once here, as a chip, not on every row (design/21 rule 2); the why behind an "i" (the owner 2026-12-08: no explainer text)
  const note = editable && thin > 0 && (
    <span className="inline-flex items-center gap-1.5">
      <span className={`${CHIP} ${GOLD}`}>{thin === plan.rows.length ? "All" : thin} to price yourself</span>
      <Info about="pricing these yourself">Too few settled jobs of their type or in their field to suggest a price. Open a job to see how many there were.</Info>
    </span>
  );
  if (!editable) return <section aria-labelledby="jobs-h" className="grid gap-3"><h2 id="jobs-h" className={H2}>Jobs <span className={COUNT}>{plan.rows.length}</span></h2>{!canAct.ok && plan.state !== "posted" && <WhyNot why={canAct.why} />}{list}</section>;
  const merge = open.length > 1 ? (
    <div className="grid gap-3 text-[13px]">
      <span className="flex items-center gap-2"><b className="pp-side-h">Merge two jobs</b><Info about="merging">The lower number stays. It waits on what either waited on, takes what waited on either, and carries both prices, scopes and checks (up to five).</Info></span>
      <div className="flex items-end gap-2 flex-wrap">
        <label><span className={lab}>Merge</span><Select name="mergeA" aria-label="First row to merge" defaultValue={open[0]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
        <label><span className={lab}>with</span><Select name="mergeB" aria-label="Second row to merge" defaultValue={open[1]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
        <ReshapeButton value="merge">Merge</ReshapeButton>
      </div>
    </div>
  ) : null;
  const add = (
    <div className="grid gap-3 text-[13px] md:grid-cols-2">
      <b className="pp-side-h md:col-span-2">Add a job</b>
      <label className="md:col-span-2"><span className={lab}>Title</span><Input name={`row.${next}.title`} aria-label={`Row ${next} title`} maxLength={160} className={small} /></label>
      <label><span className={lab}>Price</span><Input name={`row.${next}.price`} aria-label={`Row ${next} price`} inputMode="decimal" placeholder="Price" className={`${small} font-mono`} /></label>
      <MoreFields r={blank} fields={fields} types={types} />
    </div>
  );
  return (
    <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="brand" className="pj-form grid gap-3" follow={false} fleeting after={<span className="text-[12.5px] font-semibold text-ink-2">Unsaved changes</span>}>
      <input type="hidden" name="planId" value={plan.id} />
      {/* a board drawn before another change (the Studio, a teammate, another tab) is refused, not saved over it */}
      <input type="hidden" name="at" value={at} />
      <PlanFormWatch key={at} />
      <JobTools count={plan.rows.length} merge={merge} add={add} chips={note || null} />
      {list}
    </ActForm>
  );
}
