// Start from a draft or a template: each is one door into the form; posting a template straight away, discarding a draft and
// removing a template sit behind one quiet "Manage" so the strip carries one action per thing (design/21 rule 3).
import Link from "next/link";
import { Label } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import "./post.css";
import { deleteDraftAction, postFromTemplateAction, deleteTemplateAction } from "@/app/_actions/jobs";

type Gate = { ok: true } | { ok: false; why: string };
const chip = (on: boolean) => `start-chip inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full text-[13px] font-semibold max-w-full ${on ? "bg-brand-deep text-oink" : "bg-surface text-ink hover:bg-line"}`;
const Kind = ({ on, children }: { on: boolean; children: React.ReactNode }) => <span className={`text-[11px] uppercase tracking-[0.06em] ${on ? "text-oink-2" : "text-ink-3"}`}>{children}</span>;
const SHOWN = 3;

export function StartFrom({ drafts, templates, current, gate }: {
  drafts: { id: string; title: string; when: string }[]; templates: { id: string; name: string }[]; current?: string; gate: Gate;
}) {
  if (!drafts.length && !templates.length) return null;
  const few = <T extends { id: string }>(xs: T[]) => { const top = xs.slice(0, SHOWN); const on = xs.find((x) => x.id === current && !top.includes(x)); return on ? [...top, on] : top; };
  const firstDrafts = few(drafts); const restDrafts = drafts.filter((d) => !firstDrafts.includes(d));
  const firstTemplates = few(templates); const restTemplates = templates.filter((t) => !firstTemplates.includes(t));
  const draftChip = (d: (typeof drafts)[number]) => <Link key={d.id} href={`/jobs/new?draft=${d.id}`} scroll={false} aria-current={current === d.id ? "page" : undefined} className={chip(current === d.id)}><Kind on={current === d.id}>draft</Kind><span className="truncate max-w-[26ch]">{d.title}</span></Link>;
  const templateChip = (t: (typeof templates)[number]) => <Link key={t.id} href={`/jobs/new?template=${t.id}`} scroll={false} aria-current={current === t.id ? "page" : undefined} className={chip(current === t.id)}><Kind on={current === t.id}>template</Kind><span className="truncate max-w-[26ch]">{t.name}</span></Link>;
  return (
    <section aria-label="Start from" className="grid gap-2">
      {/* every chip stood between the keyboard and the form's first field: one stop past them all (25 X-11) */}
      <a href="#job-form" className="sr-only focus:not-sr-only focus:justify-self-start focus:rounded-full focus:bg-ink focus:text-paper focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold">Skip to the job form</a>
      <Label>Start from</Label>
      {/* the newest few, the one open, and the rest one press away: 22 draft chips pushed the form below the fold (26 V-16) */}
      <div className="flex gap-2 flex-wrap" role="group" aria-label="Drafts and templates">
        <Link href="/jobs/new" scroll={false} aria-current={current ? undefined : "page"} className={chip(!current)}>A blank job</Link>
        {firstDrafts.map(draftChip)}
        {firstTemplates.map(templateChip)}
      </div>
      {(restDrafts.length > 0 || restTemplates.length > 0) && (
        <details className="text-[13px]">
          <summary className="cursor-pointer font-semibold w-fit">All {drafts.length} drafts{templates.length > SHOWN ? ` and ${templates.length} templates` : ""}</summary>
          <div className="mt-2 flex gap-2 flex-wrap">{restDrafts.map(draftChip)}{restTemplates.map(templateChip)}</div>
        </details>
      )}
      <details className="text-[13px]">
        <summary className="cursor-pointer text-ink-2 w-fit">Manage drafts and templates</summary>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {drafts.map((d) => (
            <div key={d.id} className="rounded-[14px] bg-surface px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <span className="min-w-0"><b className="break-words">{d.title}</b> <span className="text-ink-3">· draft, {d.when}</span></span>
              <ActForm gate={gate} action={deleteDraftAction} submit="Discard" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="draftId" value={d.id} /></ActForm>
            </div>
          ))}
          {templates.map((t) => (
            <div key={t.id} className="rounded-[14px] bg-surface px-4 py-3 grid gap-2">
              <b className="break-words">{t.name} <span className="font-normal text-ink-3">· template</span></b>
              <ActForm gate={gate} action={postFromTemplateAction} submit="Post now" tone="line" className="grid grid-cols-2 gap-2 items-end [&>div]:mt-1 [&>div]:col-span-2">
                <input type="hidden" name="templateId" value={t.id} />
                <Field label="Deadline"><Input name="deadline" type="datetime-local" /></Field>
                <Field label="Price (optional)"><Input name="price" inputMode="decimal" /></Field>
              </ActForm>
              <ActForm gate={gate} action={deleteTemplateAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="templateId" value={t.id} /></ActForm>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
