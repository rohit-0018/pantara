// Trust & Safety's side column (pantara1 /trust): "Report somebody" through moderation.reportCompany, what a report does and does not do,
// and the rules the writes themselves enforce. Each rule names a refusal or a reader that exists in this app.
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { reportByHandleAction } from "@/app/_actions/moderation";

export function ReportSomebody({ gate, handle }: { gate: { ok: true } | { ok: false; why: string }; handle?: string }) {
  return (
    <section id="report" aria-labelledby="report-h" className="rounded-[28px] bg-surface px-5 py-6 md:px-6 grid gap-4 scroll-mt-20" style={{ boxShadow: "inset 0 5px 0 var(--color-disputed), var(--lift-2)" }}>
      <h2 id="report-h" className="font-display font-[800] text-[24px] tracking-[-0.035em] flex items-center gap-2"><span aria-hidden className="sec-mark" style={{ "--mark": "var(--color-disputed)" } as React.CSSProperties} />Report somebody</h2>
      <ActForm gate={gate} action={reportByHandleAction} submit="File the report" tone="dark" className="grid gap-3">
        <Field label="Their handle" hint="As on their record, after the @."><Input name="handle" required maxLength={40} defaultValue={handle ?? ""} placeholder="e.g. northwind-audits" /></Field>
        <Field label="What happened"><Textarea name="reason" rows={3} required minLength={10} maxLength={2000} /></Field>
        <Field label="Evidence, if any" hint="A link, an invoice number or a job code."><Input name="evidence" maxLength={2000} /></Field>
      </ActForm>
      <dl className="grid gap-1.5 rounded-[18px] px-4 py-3.5 text-[13px] leading-[1.5]" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>
        <dt className="font-bold">What this does</dt>
        <dd>A person on Pantara reads it. If they uphold it, the company is restricted and told why; it can appeal. You are told the decision either way.</dd>
        <dt className="font-bold pt-1">What it does not do</dt>
        <dd>It moves no money and does not decide who was right about a job. For delivered work you disagree with, dispute the job from its page; that freezes what is held.</dd>
      </dl>
    </section>
  );
}

const RULES: [string, string][] = [
  ["One person cannot be both sides of a job", "Taking your own company's job, or confirming both sides of one, is refused when you try, not flagged afterwards."],
  ["Working again and again with one company counts for less", "Each further job with the same company adds less to the Trust Score, and the share of work with your largest counterparty shows on your record. You can move that line, never hide it."],
  ["A decided dispute is not delivered work", "Work released or split by a person's decision never raises a score, a record or a price."],
  ["Demonstration companies never count for real ones", "A confirmation from a demo company leaves a real company's score where it was."],
  ["A report counts only once a person upholds it", "A report about a message takes 5 off the sender's Trust Score only when a person on Pantara upholds it, at most 20, and each stops counting after a year. Filing one moves nothing."],
  ["Only a person decides", "Deciding a dispute over held money, and restricting or suspending a company, is done by a person, with the reason written to both sides."],
];

export function Rules() {
  return (
    <section aria-labelledby="rules-h" className="rounded-[28px] px-5 py-6 md:px-6 grid gap-4" style={{ background: "var(--color-verified-room)", boxShadow: "inset 0 5px 0 var(--color-verified)" }}>{/* flat (2026-11-23): its colour's room, not a wash into the well */}
      <h2 id="rules-h" className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-[0.98] flex items-center gap-2"><span aria-hidden className="sec-mark" style={{ "--mark": "var(--color-verified)" } as React.CSSProperties} />Confirming is not a favour you can trade</h2>
      <ul className="grid gap-3">
        {RULES.map(([t, d]) => (
          <li key={t} className="grid gap-0.5 pl-4" style={{ boxShadow: "inset 4px 0 0 var(--color-verified)" }}>
            <span className="text-[14.5px] font-bold">{t}</span>
            <span className="text-[13px] text-ink-2 leading-[1.5]">{d}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
