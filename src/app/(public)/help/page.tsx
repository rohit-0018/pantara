import Link from "next/link";
import { fmtDate } from "@/core/when";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { ticketsOf } from "@/modules/support/queries";
import { Room, Display, Lead, Field, Input, Textarea, Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { openTicketAction } from "@/app/_actions/support";
import { appealAction } from "@/app/_actions/moderation";
import { myCases } from "@/modules/moderation/queries";
import { stateWord } from "@/ui/labels";
import { shortRef } from "@/core/ids";

export const metadata = { title: "Help" };

const COMMON = [
  ["I never got the code", "Codes arrive within a minute and last ten. Press \"Send a new code\" on the confirm page; check the address shown there is right."],
  ["I cannot post or accept", "Acting needs a confirmed email address. The top bar tells you when it is not."],
  ["Somebody signed in that was not me", "Settings → Sign-in and devices: end that device, then change your password. Changing it signs every other device out."],
  ["A page showed a code like PT-XXXXXX", "That is a fault reference. Quote it below; it points at exactly what happened."],
  ["Where is the money", "Money → Held shows every hold with its state. It releases when both sides tick; a dispute freezes it until an operator decides. \"Release pending\" means the payment provider has not confirmed yet."],
  ["I was asked to pay a hold", "A job whose funds are held from acceptance or posting waits for your payment: Money → You owe lists it with the reference to quote on the transfer, or, where card payment is on, a link to pay by card."],
  ["My score did not move", "Only work both sides ticked moves it: a job both sides ticked. Vouches, profile edits and messages never do. The record page names each component and its cause."],
  ["I cannot accept this job", "Accepting needs a passed identity check (Settings → Verification) and, for some fields, a confirmed licence. The refusal names which."],
  ["I ran out of credits", "The assistant and SEO scans spend credits; the grant lands on the first of each month and the Plans page shows what is left. A refusal costs nothing."],
  ["The terms changed and I cannot act", "Read the new version on Terms and accept it there; reading never needs it."],
];

export default async function Help({ searchParams }: { searchParams: Promise<{ fault?: string; appeal?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  const mine = actor ? await ticketsOf(actor.personId, actor.email) : [];
  const cases = actor?.companyId ? await myCases(actor.companyId) : { reports: [], appeals: [] };
  return (
    <div className="grid gap-6 pt-2 max-w-[1100px]">
      <header className="grid gap-2 px-1">
        <Display>Help</Display>
        <Lead>The things that go wrong most often, each answered in a line, and a person at the end of it.</Lead>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] items-start">
        <section aria-label="Common questions" className="rounded-[20px] bg-surface divide-y divide-line">
          {COMMON.map(([q, a]) => (
            <details key={q} className="group px-5 py-4">
              <summary className="cursor-pointer font-semibold text-[14.5px] flex items-center justify-between gap-3 list-none [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-ink-3 text-[18px] leading-none group-open:rotate-45 transition-transform">+</span></summary>
              <p className="text-[13.5px] text-ink-2 mt-2 leading-[1.5]">{a}</p>
            </details>
          ))}
        </section>
        <Room tone="soft" id="reach" className="lg:sticky lg:top-4 !px-6 !py-7">
          <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em]">Reach a person</h2>
          <p className="text-[13.5px] text-ink-2 mt-1">A reference comes straight back and the answer goes to your address. Or write to <a className="underline" href={`mailto:${env().SUPPORT_EMAIL}`}>{env().SUPPORT_EMAIL}</a>.</p>
          <ActForm action={openTicketAction} submit="Send" tone="dark" className="mt-4 grid gap-3" follow={false}>
            <Field label="Your email"><Input name="email" type="email" required defaultValue={actor?.email ?? ""} className="bg-surface" /></Field>
            <Field label="What is it about"><Input name="subject" required maxLength={160} className="bg-surface" /></Field>
            <Field label="What happened"><Textarea name="body" required rows={4} maxLength={5000} className="bg-surface" /></Field>
            <Field label="Fault code, if a page showed one"><Input name="faultCode" defaultValue={sp.fault ?? ""} placeholder="PT-XXXXXX" pattern="(PT-[A-Z2-9]{6})?" className="bg-surface font-mono" /></Field>
          </ActForm>
        </Room>
      </div>
      {actor?.companyId && (cases.reports.length > 0 || cases.appeals.length > 0) && (
        <Room>
          <div className="font-semibold">Reports and appeals</div>
          <ul className="mt-3 grid gap-2 text-[13.5px]">
            {cases.reports.map((r) => <li key={r.id} className="flex justify-between gap-3 flex-wrap"><span>{r.against ? "Decision against you" : "Report"} · <Mono>{shortRef("RP", r.id)}</Mono> · {r.kind} · {r.reason.slice(0, 80)}{r.against && <> · <Link className="underline" href={`/help?appeal=${r.id}#appeal`}>appeal it</Link></>}</span><span><Pill>{stateWord("report", r.state)}{r.decision && ` · ${stateWord("decision", r.decision)}`}</Pill>{r.decision_reason && <span className="text-ink-3 ml-2">· {r.decision_reason}</span>}</span></li>)}
            {cases.appeals.map((a) => <li key={a.id} className="flex justify-between gap-3 flex-wrap"><span>Appeal · {a.about}</span><span><Pill>{stateWord("appeal", a.state)}{a.decision && ` · ${stateWord("decision", a.decision)}`}</Pill>{a.decision_reason && <span className="text-ink-3 ml-2">{a.decision_reason}</span>}</span></li>)}
          </ul>
        </Room>
      )}
      {actor?.companyId && (
        <Room id="appeal">
          <div className="font-semibold">Appeal a decision</div>
          <p className="text-[13.5px] text-ink-2 mt-1">A decision against your company (a restriction, a removed post, a dismissed report) can be appealed; you see where it has got to here.</p>
          <ActForm gate={actor ? allowed(actor, "company.edit", null) : undefined} action={appealAction} submit="Appeal" tone="line" className="mt-3 grid md:grid-cols-2 gap-3" follow={false}>
            <Field label="What it is about"><Input name="about" required maxLength={200} defaultValue={sp.appeal ? "A decided report against us" : ""} /></Field>
            {sp.appeal ? <div><input type="hidden" name="reportId" value={sp.appeal} /><p className="text-[13.5px] mt-6">About report <Mono>{shortRef("RP", sp.appeal)}</Mono>; an upheld appeal reverses that decision.</p></div> : <Field label="Report, if it is about one (press 'appeal it' beside the decision above to fill this in)"><Input name="reportId" /></Field>}
            <div className="md:col-span-2"><Field label="Your case"><Textarea name="body" required rows={3} maxLength={4000} /></Field></div>
          </ActForm>
        </Room>
      )}
      {mine.length > 0 && (
        <Room>
          <div className="font-semibold">What you have reported</div>
          <ul className="mt-3 grid gap-2 text-[13.5px]">{mine.map((t) => <li key={t.id} className="flex justify-between gap-3 flex-wrap"><span><Mono>{t.reference}</Mono> · {t.subject}{t.fault_code && <> · {t.fault_code}</>}{t.answers.map((a, i) => <span key={i} className="block mt-1 pl-3 border-l-2 border-line text-ink-2">{a.body} <span className="text-ink-3">· answered {fmtDate(a.at, actor?.settings)}</span></span>)}</span><span><Pill>{stateWord("ticket", t.state)}</Pill> <span className="text-ink-3">{fmtDate(t.updated_at, actor?.settings)}</span></span></li>)}</ul>
        </Room>
      )}
    </div>
  );
}
