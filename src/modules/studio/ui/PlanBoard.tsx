// The plan, by phase (design/19: ground → build → verify → ship; a cut without phases is laid out by when each job can start).
// Each job is a card in its field's hue with its price editable where it stands; everything else about the row (title, scope,
// checks, field, type, what it waits on, its phase) is behind the card's own Edit. The form posts row.<seq>.<field> exactly as
// the editor always has: a row whose title is emptied is taken out, and the "Add a job" card adds one. Split (on a card) and Merge
// (below the board) send the same form with one more word, so they save what is typed too.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt, toDecimalString } from "@/core/money";
import { PHASES, PHASE_WORDS, type Phase } from "@/core/engine/cut";
import { FieldMark, H, Money } from "@/ui/proto";
import { Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { savePlanAction } from "@/app/_actions/studio";
import { ReshapeButton } from "./Reshape";
import type { Estimate, Priced } from "../acts/plan";
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";

type Row = PlanRow & { couldDoItself: boolean };
type FieldOpt = { id: string; name: string; open: boolean };
type TypeOpt = { code: string; field_id: string; name: string };
type Lane = { key: string; title: string; words?: string; rows: Row[] };

const lab = "block text-[11px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1";
const small = "text-[13px] py-2";

/** What a lane comes to, per currency, from the rows that carry a price. */
const subtotal = (rows: Row[]) => {
  const by = new Map<string, bigint>();
  for (const r of rows) if (r.price) by.set(r.currency, (by.get(r.currency) ?? 0n) + BigInt(r.price));
  return [...by].map(([c, v]) => fmt(v, c)).join(" · ");
};

function RowFields({ r, fields, types, posted }: { r: Row; fields: FieldOpt[]; types: TypeOpt[]; posted: boolean }) {
  return (
    <div className="grid gap-2.5 pt-2">
      <label><span className={lab}>Title</span><Input name={`row.${r.seq}.title`} aria-label={`Row ${r.seq} title`} defaultValue={r.title} readOnly={posted} placeholder="Leave empty to take it out" maxLength={160} className={small} /></label>
      <label><span className={lab}>Scope</span><Textarea name={`row.${r.seq}.scope`} aria-label={`Row ${r.seq} scope`} defaultValue={r.scope ?? ""} rows={3} maxLength={600} placeholder="What is in, what is out, what it is built against" className={`${small} min-h-[72px]`} /></label>
      <label><span className={lab}>What done means, one per line</span><Textarea name={`row.${r.seq}.criteria`} aria-label={`Row ${r.seq} criteria`} defaultValue={r.criteria.join("\n")} rows={3} className={`${small} min-h-[72px]`} /></label>
      <label><span className={lab}>Field</span><Select name={`row.${r.seq}.fieldId`} aria-label={`Row ${r.seq} field`} defaultValue={r.fieldId} className={small}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select></label>
      <label><span className={lab}>Job type</span><Select name={`row.${r.seq}.typeCode`} aria-label={`Row ${r.seq} job type`} defaultValue={r.typeCode ?? ""} className={small}><option value="">any type</option>{types.filter((t) => t.field_id === r.fieldId).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select></label>
      <div className="grid grid-cols-2 gap-2">
        <label><span className={lab}>Waits on</span><Input name={`row.${r.seq}.dependsOn`} aria-label={`Row ${r.seq} waits on`} defaultValue={r.dependsOn.join(", ")} placeholder="1, 3" className={small} /></label>
        <label><span className={lab}>Phase</span><Select name={`row.${r.seq}.phase`} aria-label={`Row ${r.seq} phase`} defaultValue={r.phase ?? ""} className={small}><option value="">none</option>{PHASES.map((p) => <option key={p} value={p}>{p}</option>)}</Select></label>
      </div>
      <input type="hidden" name={`row.${r.seq}.currency`} value={r.currency} />
    </div>
  );
}

/** The jobs a row's price came from, named every time (SPEC §The Studio · U3): the codes link to the jobs themselves. */
function Codes({ sample }: { sample: string[] }) {
  if (!sample.length) return null;
  return <>{sample.slice(0, 3).map((c, i) => <span key={c}>{i > 0 && ", "}<Link href={`/jobs/${c}`} className="underline font-mono">{c}</Link></span>)}{sample.length > 3 && ` and ${sample.length - 3} more`}</>;
}

/** Where a row's suggested price came from, in words: its own type, its field when the type is thin, or too few to say. */
export function SampleLine({ priced, currency, fieldName, hasPrice = false }: { priced: Priced; currency: string; fieldName: string; /** the row carries a figure: then it is the member's own, and the line says so rather than "no price" beside a price (26 C-6) */ hasPrice?: boolean }) {
  const jobs = (n: number) => `${n} settled job${n === 1 ? "" : "s"}`;
  const yours = hasPrice ? "The price here is yours, not from settled work." : "Set a price as you would quote.";
  if (priced.thin) return (
    <span className="text-[11.5px] text-ink-3">{priced.n === 0 ? `Nothing of this type or in ${fieldName} has settled yet, so Pantara suggests no price. ${yours}` : <>Only {jobs(priced.n)} {priced.basis === "field" ? `in ${fieldName}` : "of this type"} (<Codes sample={priced.sample} />): a price needs three, so none is suggested. {yours}</>}</span>
  );
  const figure = priced.p50 ? fmt(BigInt(priced.p50), currency) : "";
  return (
    <span className="text-[11.5px] text-ink-3">
      {priced.basis === "field" ? <>Priced from {jobs(priced.n)} in {fieldName}, not this exact type{priced.typeN ? ` (only ${priced.typeN} of it)` : ""}: median {figure}</> : <>Median of {jobs(priced.n)} of this type: {figure}</>}
      {priced.sample.length > 0 && <> · <Codes sample={priced.sample} /></>}
    </span>
  );
}

function Card({ r, est, hues, fields, types, editable }: { r: Row; est: Estimate; hues: Record<string, FieldHue>; fields: FieldOpt[]; types: TypeOpt[]; editable: boolean }) {
  const f = hues[r.fieldId]; const h = f?.hue ?? QUIET_HUE;
  const priced = est.priced?.[r.seq];
  const posted = !!r.postedJobId;
  return (
    <article className="rounded-[20px] bg-surface p-4 grid gap-2.5 min-w-0 content-start" style={{ boxShadow: `inset 4px 0 0 ${h.solid}` }}>
      <div className="flex items-center gap-2 flex-wrap">
        <FieldMark id={r.fieldId} name={f?.name} hue={h} size={22} />
        <span className="font-mono text-[11.5px] text-ink-3">#{r.seq}</span>
        {posted && <span className="rounded-full bg-verified-room text-verified-deep px-2 h-5 inline-flex items-center text-[11px] font-semibold">posted</span>}
        {r.gap && <span className="rounded-full bg-sunk text-ink-2 px-2 h-5 inline-flex items-center text-[11px] font-semibold" title="No exact kind of work set up here fits this row; it posts as a general job in its field">no exact kind</span>}
        {!posted && <span className="text-[11px] text-ink-3">{r.couldDoItself ? "you could do it" : "needs a supplier"}</span>}
      </div>
      <div className="font-semibold text-[14.5px] leading-[1.3] break-words">{r.title}</div>
      {r.dependsOn.length > 0 && <div className="text-[11.5px] text-ink-3">after #{r.dependsOn.join(", #")}</div>}
      {editable ? (
        <div className="grid gap-1">
          <div className="flex items-center gap-2">
            <Input name={`row.${r.seq}.price`} aria-label={`Row ${r.seq} price`} defaultValue={r.price !== null && r.price !== undefined ? toDecimalString(r.price) : ""} inputMode="decimal" placeholder="Price" className="font-mono text-[14px] py-2 w-[130px]" />
            <span className="font-mono text-[11.5px] text-ink-3">{r.currency}</span>
          </div>
          {priced && <SampleLine priced={priced} currency={r.currency} fieldName={f?.name ?? r.fieldId} hasPrice={r.price !== null && r.price !== undefined} />}
        </div>
      ) : r.price !== null && r.price !== undefined ? <Money minor={r.price} currency={r.currency} size={17} /> : <span className="text-[12.5px] text-ink-3">no price</span>}
      {editable ? (
        <details className="text-[13px] group">
          <summary className="cursor-pointer text-ink-2 w-fit">Edit<span className="group-open:hidden"> scope, checks and order</span></summary>
          <RowFields r={r} fields={fields} types={types} posted={posted} />
          {!posted && <div className="pt-2.5 flex items-center gap-2 flex-wrap"><ReshapeButton value={`split:${r.seq}`} label={`Split row ${r.seq} in two`}>Split in two</ReshapeButton><span className="text-[11.5px] text-ink-3">the second half waits on the first and takes what waits on this</span><ReshapeButton value={`remove:${r.seq}`} label={`Remove row ${r.seq}`}>Remove</ReshapeButton></div>}
        </details>
      ) : r.scope && <p className="text-[12.5px] text-ink-2">{r.scope}</p>}
    </article>
  );
}

export function PlanBoard({ plan, shape, fields, types, hues, actor }: { plan: { id: string; rows: Row[]; estimate: Estimate; state: string }; shape: ReturnType<typeof shapeOf<Row>>; fields: FieldOpt[]; types: TypeOpt[]; hues: Record<string, FieldHue>; actor: Actor }) {
  const editable = plan.state !== "posted";
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const lanes: Lane[] = shape.phased
    ? [...shape.phases.map((p) => ({ key: p.phase, title: p.phase, words: PHASE_WORDS[p.phase as Phase], rows: p.rows })), ...(shape.unphased.length ? [{ key: "none", title: "No phase", rows: shape.unphased }] : [])]
    : shape.perStep.map((rows, i) => ({ key: `s${i}`, title: i === 0 ? "Can start now" : `After step ${i}`, rows }));
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const open = plan.rows.filter((r) => !r.postedJobId); // only rows not posted yet can be merged
  const thin = plan.rows.filter((r) => plan.estimate.priced?.[r.seq]?.thin).length; // said once here, not on every card (design/21 rule 2)
  const blank: Row = { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: plan.rows[0]?.currency ?? "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null };
  const board = (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[repeat(var(--lanes),minmax(0,1fr))] items-start" style={{ ["--lanes" as string]: Math.min(4, Math.max(1, lanes.length)) }}>
      {lanes.map((l) => (
        <section key={l.key} aria-label={l.title} className="rounded-[20px] bg-sunk p-3 grid gap-3 content-start min-w-0">
          <div className="px-1.5 pt-1 grid gap-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className={`font-display font-[800] text-[18px] tracking-[-0.02em] ${l.words ? "capitalize" : ""}`}>{l.title}</h3>
              <span className="text-[12px] text-ink-2 tabular-nums">{l.rows.length} {l.rows.length === 1 ? "job" : "jobs"} · {subtotal(l.rows) || "no price"}</span>
            </div>
            {l.words && <p className="text-[12px] text-ink-2 leading-[1.35]">{l.words}</p>}
          </div>
          {l.rows.length ? l.rows.map((r) => <Card key={r.seq} r={r} est={plan.estimate} hues={hues} fields={fields} types={types} editable={editable} />) : <p className="px-1.5 pb-1 text-[12.5px] text-ink-2">Nothing in this phase.</p>}
        </section>
      ))}
    </div>
  );
  return (
    <section className="grid gap-4">
      <H sub={editable ? "Set a price on each job where it stands; Edit opens the rest of the row. Save before you post." : "Posted: these rows are jobs now."}>{shape.phased ? "The plan, by phase" : "The plan, in order"}</H>
      {editable && thin > 0 && <p className="text-[13px] text-ink-2 pl-3 max-w-[72ch]" style={{ boxShadow: "inset 3px 0 0 var(--color-open)" }}>{thin === plan.rows.length ? "No row has enough settled work of its type or in its field to suggest a price yet; price them as you would quote. Each row says how many settled jobs there were." : `${thin} of ${plan.rows.length} rows have too few settled jobs of their type or in their field to suggest a price; price ${thin === 1 ? "it" : "them"} as you would quote.`}</p>}
      {editable ? (
        <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="dark" className="grid gap-4" follow={false}>
          <input type="hidden" name="planId" value={plan.id} />
          {board}
          {open.length > 1 && (
            <details className="rounded-[20px] bg-surface p-4 text-[13px] max-w-[520px]" style={{ boxShadow: "inset 4px 0 0 var(--color-line)" }}>
              <summary className="cursor-pointer font-semibold">Merge two jobs into one</summary>
              <p className="pt-2 text-[12.5px] text-ink-2">The lower number stays. It waits on what either waited on, takes what waited on either, and carries both prices, scopes and checks (up to five). What you typed above is kept.</p>
              <div className="pt-2.5 flex items-end gap-2 flex-wrap">
                <label><span className={lab}>Merge</span><Select name="mergeA" aria-label="First row to merge" defaultValue={open[0]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
                <label><span className={lab}>with</span><Select name="mergeB" aria-label="Second row to merge" defaultValue={open[1]!.seq} className={small}>{open.map((r) => <option key={r.seq} value={r.seq}>#{r.seq} {r.title.slice(0, 40)}</option>)}</Select></label>
                <ReshapeButton value="merge">Merge</ReshapeButton>
              </div>
            </details>
          )}
          <details className="rounded-[20px] bg-surface p-4 text-[13px] max-w-[520px]" style={{ boxShadow: "inset 4px 0 0 var(--color-line)" }}>
            <summary className="cursor-pointer font-semibold">+ Add a job</summary>
            <div className="grid gap-2.5 pt-2">
              <label><span className={lab}>Price</span><Input name={`row.${next}.price`} aria-label={`Row ${next} price`} inputMode="decimal" placeholder="Price" className={`${small} font-mono w-[160px]`} /></label>
              <RowFields r={blank} fields={fields} types={types} posted={false} />
            </div>
          </details>
        </ActForm>
      ) : board}
    </section>
  );
}
