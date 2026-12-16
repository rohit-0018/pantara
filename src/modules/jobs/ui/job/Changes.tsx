// A taken job's changes (Checklist items 14-15), for its two sides: the ask that stands, with Agree and Decline for the other side or Take
// back for the side that asked; a form to ask for a new price, deadline or checklist while the work is not yet handed in; and every change
// asked before, with what it changed from. An agreed change also reads under "The terms have moved".
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { fmtDate, type Fmt } from "@/core/when";
import { decideChangeAction, withdrawChangeAction, askChangeAction } from "@/app/_actions/jobs";
import type { JobChange } from "../../change-queries";
import { Card, Section } from "./parts";
import { H } from "@/ui/proto";

type Gate = { ok: true } | { ok: false; why: string };
const STATE: Record<JobChange["state"], string> = { proposed: "Waiting for an answer", agreed: "Agreed", declined: "Declined", withdrawn: "Taken back" };

export function Changes({ jobId, changes, canAsk, priceLocked, criteria, gate, tz }: {
  jobId: string; changes: JobChange[]; /** taken and not yet handed in */ canAsk: boolean; /** why the price stays, when the money is held or on its way */ priceLocked: string | null;
  criteria: string[]; gate: Gate; tz?: Fmt;
}) {
  const open = changes.find((c) => c.state === "proposed");
  const past = changes.filter((c) => c !== open);
  return (
    <Section className="jp-rise">
      <div id="changes" className="scroll-mt-24" />
      <H level={2} sub="Either side may ask to change the price, the deadline or what “done” means. Nothing changes until the other side agrees, and every change stays on the job's record.">Changes</H>
      {open && <Card className="grid gap-2.5">
        <span className="text-[13px] font-semibold">{open.mine ? "You asked" : `${open.by ?? "The other side"} asks`} · {fmtDate(open.at, tz ?? null)}</span>
        <ul className="grid gap-1">{open.lines.map((l) => <li key={l.term} className="text-[13.5px] flex gap-2 flex-wrap items-baseline"><span className="font-semibold capitalize">{l.term}</span><span className="line-through text-ink-3">{l.from}</span><span aria-hidden className="text-ink-3">→</span><b>{l.to}</b></li>)}</ul>
        {open.criteria && <ol className="list-decimal pl-5 text-[13px] text-ink-2">{open.criteria.map((t, i) => <li key={i}>{t}</li>)}</ol>}
        {open.note && <p className="text-[13px] text-ink-2">&ldquo;{open.note}&rdquo;</p>}
        <div className="flex flex-wrap gap-2">
          {open.mine
            ? <ActForm gate={gate} action={withdrawChangeAction} submit="Take it back" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="changeId" value={open.id} /></ActForm>
            : <>
              <ActForm gate={gate} action={decideChangeAction} submit="Agree" tone="brand" follow={false} confirm="Agree to these terms? They apply at once." className="[&>div]:mt-0"><input type="hidden" name="changeId" value={open.id} /><input type="hidden" name="decision" value="agree" /></ActForm>
              <ActForm gate={gate} action={decideChangeAction} submit="Decline" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="changeId" value={open.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
            </>}
        </div>
      </Card>}
      {canAsk && !(open && !open.mine) && <details className="rounded-[14px] bg-sunk px-3 py-2 text-[13px]">
        <summary className="cursor-pointer font-semibold max-md:leading-[44px]">{open ? "Ask for something else instead" : "Ask for a change"}</summary>
        <ActForm gate={gate} action={askChangeAction} submit="Ask the other side" tone="line" className="grid gap-2 mt-2">
          <input type="hidden" name="jobId" value={jobId} />
          <div className="grid md:grid-cols-2 gap-2">
            {priceLocked ? <p className="text-[12.5px] text-ink-3 self-end">{priceLocked}</p> : <Field label="New price (blank: the same)"><Input name="price" inputMode="decimal" /></Field>}
            <Field label="New deadline (blank: the same)"><Input name="deadline" type="datetime-local" /></Field>
          </div>
          <Field label="What “done” means, one per line (blank: the same)"><Textarea name="criteria" rows={3} placeholder={criteria.join("\n")} /></Field>
          <Field label="Why (optional)"><Input name="note" maxLength={1000} /></Field>
          <p className="text-[12px] text-ink-3">A new price has Pantara&rsquo;s fee worked out again on it. On money already held, a higher price is paid in before the work is handed in, and a lower one goes back to the payer at once. Changed checklist items are ticked again.</p>
        </ActForm>
      </details>}
      {!canAsk && !open && <p className="text-[13px] text-ink-3">The work has been handed in, so its terms no longer change. The payer may still add a bonus.</p>}
      {past.length > 0 && <ul className="grid gap-1.5">{past.map((c) => (
        <li key={c.id} className="text-[12.5px] flex flex-wrap gap-x-2.5 gap-y-1 items-baseline">
          <span className="font-semibold">{STATE[c.state]}</span>
          <span>{c.lines.map((l) => `${l.term} ${l.from} → ${l.to}`).join(" · ")}</span>
          <span className="text-ink-3">asked by {c.mine ? "you" : c.by ?? "the other side"} · {fmtDate(c.decidedAt ?? c.at, tz ?? null)}</span>
        </li>))}</ul>}
    </Section>
  );
}
