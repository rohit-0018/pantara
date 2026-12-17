// One platform template, changed by an operator (Checklist 32): its title and match words, each job, a job added, and its questions as plain
// lines. Each job shows what it really cost on finished projects; a job enough projects finished prices from that.
import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { Room, Display, Lead, Card, Field, Input, Textarea, Select, Meta, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { opsTemplate } from "@/modules/studio/template-queries";
import { editTemplateAction } from "@/app/_actions/ops";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Template" };

const PHASES = [["ground", "Groundwork"], ["build", "Build"], ["verify", "Checks"], ["ship", "Launch"]] as const;
const pounds = (minor: string | null) => (minor ? String(Number(minor) / 100) : "");

export default async function TemplatePage({ params }: { params: Promise<{ label: string }> }) {
  await operatorOnly();
  const { label } = await params;
  const [t, when] = await Promise.all([opsTemplate(decodeURIComponent(label)), viewer().then((v) => v?.settings)]);
  if (!t) notFound();
  return (
    <Room>
      <Link href="/ops/templates" className="text-[12.5px] underline">All templates</Link>
      <Display className="mt-1">{t.title}</Display>
      <Lead className="mt-2">
        <Mono>{t.label}</Mono> · {t.rows.length} jobs · {t.questions.length} questions · {t.plans} plan{t.plans === 1 ? "" : "s"} cut from it
        {t.editedAt ? <> · changed {fmtDate(t.editedAt, when)}, so a release leaves it as it is</> : <> · as the release wrote it</>}.
      </Lead>
      <ActForm action={editTemplateAction} submit="Save the template" tone="dark" className="mt-4 grid gap-4">
        <input type="hidden" name="label" value={t.label} />
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Name, as a founder says it"><Input name="title" defaultValue={t.title} required minLength={6} maxLength={120} /></Field>
          <Field label="Words that find it, split by commas" hint="The Studio offers this template when a founder's goal uses one of these."><Input name="matches" defaultValue={t.matches.join(", ")} maxLength={600} /></Field>
        </div>

        <section aria-label="Jobs">
          <Meta>Jobs</Meta>
          <div className="grid gap-2 mt-2">
            {t.rows.map((r) => (
              <Card key={r.seq} tone="sunk" className="py-3 grid gap-2 md:grid-cols-[40px_1fr_150px_120px_auto] items-end text-[13px]">
                <span className="font-[650] pb-2">{r.seq}</span>
                <Field label={`Job ${r.seq}`}><Input name={`row.${r.seq}.title`} defaultValue={r.title} maxLength={160} /></Field>
                <Field label="Phase"><Select name={`row.${r.seq}.phase`} defaultValue={r.phase ?? "build"}>{PHASES.map(([v, w]) => <option key={v} value={v}>{w}</option>)}</Select></Field>
                <Field label="Price, £"><Input name={`row.${r.seq}.price`} defaultValue={pounds(r.minor)} inputMode="decimal" /></Field>
                <label className="flex gap-2 items-center pb-2"><input type="checkbox" name={`row.${r.seq}.remove`} /> Remove</label>
                <div className="md:col-span-5 grid gap-1">
                  <Field label="What is in and out"><Textarea name={`row.${r.seq}.scope`} defaultValue={r.scope ?? ""} rows={2} maxLength={600} className="min-h-[56px]" /></Field>
                  <span className="text-ink-3">
                    {r.field} · {r.gap ? "no job type" : r.typeCode}{r.dependsOn.length ? ` · after ${r.dependsOn.join(", ")}` : ""}
                    {r.estimateSource && (/^https?:\/\//.test(r.estimateSource) ? <> · price from <a className="underline" href={r.estimateSource} rel="noreferrer" target="_blank">its source</a></> : <> · price from {r.estimateSource}</>)}
                    {r.finished.map((f) => <span key={f.currency}> · {f.n} finished: middle {fmt(BigInt(f.p50), f.currency)}{f.days !== null ? `, ${f.days} days` : ""}{f.counts ? ", so plans price from it" : `, prices from it at ${t.learnAfter}`}</span>)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Card tone="sunk" className="grid gap-2 md:grid-cols-[1fr_160px_150px_150px_120px] items-end text-[13px]">
          <Field label="Add a job (optional)"><Input name="add.title" maxLength={160} placeholder="Grooming table and dryers bought" /></Field>
          <Field label="Field"><Select name="add.field" defaultValue="">{[<option key="" value="">Pick one</option>, ...t.fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)]}</Select></Field>
          <Field label="Job type (optional)"><Input name="add.typeCode" list="types" maxLength={24} /></Field>
          <Field label="Phase"><Select name="add.phase" defaultValue="build">{PHASES.map(([v, w]) => <option key={v} value={v}>{w}</option>)}</Select></Field>
          <Field label="Price, £"><Input name="add.price" inputMode="decimal" /></Field>
          <datalist id="types">{t.types.map((x) => <option key={x.code} value={x.code}>{x.field_id} · {x.name}</option>)}</datalist>
        </Card>

        <section aria-label="Questions">
          <Meta>Questions</Meta>
          <p className="mt-1 text-[13px] text-ink-2">
            One question a line; &ldquo;(several)&rdquo; when more than one answer may be ticked. Under it, &ldquo;Why: …&rdquo; and each answer as &ldquo;- [short-name] Label&rdquo;,
            then &ldquo;· drops 2, 3&rdquo; for the jobs it takes out, or &ldquo;· adds Title (FIELD)&rdquo; for a job it adds. The first answer is the template as written.
            Where the business is and the budget are asked of every template already.
          </p>
          <Textarea name="questions" defaultValue={t.questionsText} rows={Math.min(40, Math.max(8, t.questionsText.split("\n").length + 2))} className="mt-2 font-mono text-[12.5px]"
            placeholder={"What do you already have? (several)\n  Why: Anything already done comes off the plan.\n  - [none] Nothing yet, start from zero\n  - [unit] A rented unit · drops 2, 3"} />
        </section>
      </ActForm>
    </Room>
  );
}
