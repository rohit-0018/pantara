import { PHASE_WORDS as phaseWords } from "@/core/engine/cut";
import type { Metadata } from "next";
import { stateWord } from "@/ui/labels";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { planById } from "@/modules/studio/queries";
import { jobTypes } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { Room, Display, Lead, Card, Meta, Pill, Figure, Field, Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { savePlanAction, postPlanAction } from "@/app/_actions/studio";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const actor = await viewer();
  const plan = actor?.companyId && /^[0-9a-f-]{36}$/.test(id) ? await planById(id, actor.companyId) : null;
  return { title: plan ? `Studio · ${plan.objective.slice(0, 60)}` : "Studio" };
}
export default async function Plan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/studio/${id}`);
  if (!actor.companyId) redirect("/settings");
  const [plan, fields, types] = await Promise.all([planById(id, actor.companyId), allFields(), jobTypes()]);
  if (!plan) notFound();
  const est = plan.estimate;
  const cost = Object.entries(est.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · ") || "—";
  const next = Math.max(0, ...plan.rows.map((r) => r.seq)) + 1;
  const editable = plan.state !== "posted";
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Meta>{plan.path === "template" ? "Based on a written-up trade" : "Cut by the model"}: {(plan.from_label ?? "").replace(/ · (\d+) of (\d+) terms/, " · $1 of its $2 lines matched")} <Pill>{stateWord("studio", plan.state)}</Pill>{plan.project && <> · <Link className="underline" href={`/projects/${plan.project.code}`}>project {plan.project.code}</Link></>}</Meta>
        <Display className="mt-1">{plan.objective.length > 90 ? `${plan.objective.slice(0, 90)}…` : plan.objective}</Display>
        <Lead className="mt-2">Every price is the median of settled work in that field; rows the record is too thin for say so and wait for your figure.</Lead>
        <div className="grid md:grid-cols-3 gap-4 mt-5">
          <Figure value={cost} label="Total, from the rows below" n={plan.rows.length} source="jobs" />
          <Figure value={est.weeks === null ? "—" : `${est.weeks} wk`} label="Duration along the longest chain" thin={est.weeks === null} source="median weeks per field, from settled jobs" />
          <Figure value={plan.rows.filter((r) => r.couldDoItself).length} label="You could do yourself" source="fields you have worked in" />
        </div>
      </Room>
      <Room>
        <Meta>Jobs · {plan.rows.length}</Meta>
        {editable ? (
          <ActForm gate={canAct} action={savePlanAction} submit="Save the plan" tone="dark" className="mt-3 grid gap-3" follow={false}>
            <input type="hidden" name="planId" value={plan.id} />
            {[...plan.rows, { seq: next, title: "", fieldId: fields[0]?.id ?? "PR", typeCode: null, price: null, currency: "GBP", criteria: [], dependsOn: [], couldDoItself: false, gap: false, scope: null, phase: null }].map((r) => {
              const priced = est.priced?.[r.seq];
              return (
                <Card key={r.seq} tone="sunk" className="py-3 grid md:grid-cols-[48px_2fr_1fr_1fr_1fr] gap-2 items-start">
                  <div className="font-mono text-ink-3 pt-2 grid gap-1">{r.seq}{r.gap && <Pill>gap</Pill>}{r.phase && <span title={phaseWords[r.phase]}><Pill>{r.phase}</Pill></span>}</div>
                  <div className="grid gap-2">
                    <Input name={`row.${r.seq}.title`} defaultValue={r.title} placeholder={r.seq === next ? "Add a job (leave empty to skip)" : "Title"} maxLength={160} />
                    <Textarea name={`row.${r.seq}.scope`} defaultValue={r.scope ?? ""} rows={2} maxLength={600} placeholder="Scope: what is in, what is out, what it is built against" />
                    <Textarea name={`row.${r.seq}.criteria`} defaultValue={r.criteria.join("\n")} rows={2} placeholder="What done means, one line each" />
                    <input type="hidden" name={`row.${r.seq}.phase`} value={r.phase ?? ""} />
                  </div>
                  <div className="grid gap-2">
                    <Select name={`row.${r.seq}.fieldId`} defaultValue={r.fieldId}>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}{f.open ? "" : " (not open yet)"}</option>)}</Select>
                    <Select name={`row.${r.seq}.typeCode`} defaultValue={r.typeCode ?? ""}><option value="">any type</option>{types.filter((t) => t.field_id === r.fieldId).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</Select>
                  </div>
                  <div className="grid gap-1">
                    <Input name={`row.${r.seq}.price`} defaultValue={r.price !== null ? (Number(r.price) / 100).toFixed(2) : ""} inputMode="decimal" placeholder="Price" />
                    <input type="hidden" name={`row.${r.seq}.currency`} value={r.currency} />
                    <div className="text-[11.5px] text-ink-3">{priced ? priced.thin ? `record too thin (${priced.n} settled)` : `median of ${priced.n} settled: ${fmt(BigInt(priced.p50!), r.currency)}` : ""}</div>
                  </div>
                  <div className="grid gap-1">
                    <Input name={`row.${r.seq}.dependsOn`} defaultValue={r.dependsOn.join(", ")} placeholder="Waits on rows, e.g. 1, 3" />
                    <div className="text-[11.5px] text-ink-3">{r.couldDoItself ? "you could do this yourself" : r.title ? "needs a supplier" : ""}</div>
                  </div>
                </Card>
              );
            })}
          </ActForm>
        ) : <ul className="mt-3 grid gap-2 text-[13.5px]">{plan.rows.map((r) => <li key={r.seq}>{r.seq}. {r.title} · {r.fieldId}{r.phase ? ` · ${r.phase}` : ""} · {r.price !== null ? fmt(r.price, r.currency) : "—"}{r.scope && <div className="text-ink-2 text-[12.5px]">{r.scope}</div>}</li>)}</ul>}
      </Room>
      {editable && (
        <Room tone="soft">
          <Meta>Post</Meta>
          <p className="text-[13.5px] text-ink-2 mt-2">All rows become a project with the dependencies above; a single row posts on its own.</p>
          <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand" className="mt-3 grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <input type="hidden" name="planId" value={plan.id} />
            <Field label="Project title"><Input name="title" defaultValue={plan.objective.slice(0, 160)} maxLength={160} /></Field>
            <Field label="Deadline for every job (optional)"><Input name="deadline" type="datetime-local" /></Field>
            <Field label="Funds are held"><Select name="hold" defaultValue="on_accept"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
            <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
            <div className="md:col-span-3 flex gap-2 flex-wrap text-[12.5px]">{plan.rows.map((r) => <label key={r.seq} className="flex gap-1 items-center"><input type="checkbox" name="seqs" value={r.seq} defaultChecked /> {r.seq}</label>)}<span className="text-ink-3">untick to leave a row out</span></div>
          </ActForm>
        </Room>
      )}
    </div>
  );
}
