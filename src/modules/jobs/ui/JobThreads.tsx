// Questions, counter-offers, invitations and hand-ons on a job page, with the controls each side gets.
import { fmtDateTime, type Fmt } from "@/core/when";
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { Room, Meta, Card, Pill, Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { questionsOf, offersOf, invitationsOf, handOnsOf } from "../queries";
import { stateWord } from "@/ui/labels";

export async function JobThreads({ job, actor, tz }: { job: { id: string; code: string; state: string; company_id: string; holder_company_id: string | null; currency: string }; actor: Actor | null; tz: Fmt | string }) {
  const [questions, offers, invitations, handOns] = await Promise.all([questionsOf(job.id), offersOf(job.id, actor), actor?.companyId === job.company_id ? invitationsOf(job.id) : [], handOnsOf(job.id)]);
  const poster = !!actor?.companyId && actor.companyId === job.company_id;
  const gate = allowed(actor, "company.act", null);
  const holderHere = !!actor?.companyId && actor.companyId === job.holder_company_id;
  const canAsk = !!actor?.companyId && !poster && !holderHere && ["open", "accepted"].includes(job.state);
  const when = (d: Date) => fmtDateTime(d, tz);
  return (
    <>
      <Room id="questions" as="section">
        <Meta>Questions</Meta>
        {questions.length === 0 && <p className="text-[13px] text-ink-3 mt-2">None yet. Answers show here for everyone who can see the job.</p>}
        <div className="grid gap-2 mt-3">
          {questions.map((q) => (
            <Card key={q.id} tone="sunk" className="py-3 text-[13.5px]">
              <div><b>{q.asked_by}</b> <span className="text-ink-3">{when(q.created_at)}</span></div>
              <p className="mt-1">{q.body}</p>
              {q.answer ? <p className="mt-2 pl-3 border-l-2 border-line"><b>{q.answered_by ?? "Poster"}</b> · {q.answer}</p> : poster ? (
                <ActForm gate={gate} action={A.answerAction} submit="Answer" tone="dark" className="mt-2 grid gap-2"><input type="hidden" name="questionId" value={q.id} /><Field label="Your answer"><Textarea name="answer" rows={2} maxLength={4000} required /></Field></ActForm>
              ) : <p className="mt-1 text-ink-3 text-[12.5px]">Not answered yet.</p>}
            </Card>
          ))}
        </div>
        {canAsk && <ActForm gate={gate} action={A.askAction} submit="Ask" tone="line" className="mt-3 grid gap-2 max-w-[560px]"><input type="hidden" name="jobId" value={job.id} /><Field label="Ask the poster"><Textarea name="body" rows={2} maxLength={2000} required /></Field></ActForm>}
      </Room>
      {offers.length > 0 && (
        <Room as="section">
          <Meta>Counter-offers</Meta>
          <div className="grid gap-2 mt-3">
            {offers.map((o) => (
              <Card key={o.id} tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
                <div><b>{o.by_name}</b> · {o.price !== null ? fmt(o.price, o.currency) : "same price"} · {o.deadline ? `by ${when(o.deadline)}` : "same deadline"} <Pill className="ml-1">{stateWord("offer", o.state)}</Pill>{o.note && <div className="text-ink-2 mt-1">{o.note}</div>}</div>
                {o.state === "proposed" && poster && job.state === "open" && <div className="flex gap-2"><ActForm gate={gate} action={A.decideCounterOfferAction} submit="Accept these terms" tone="dark"><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate} action={A.decideCounterOfferAction} submit="Refuse" tone="line"><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></div>}
                {o.state === "proposed" && actor?.companyId === o.by_company_id && <ActForm gate={gate} action={A.withdrawCounterOfferAction} submit="Withdraw" tone="line"><input type="hidden" name="offerId" value={o.id} /></ActForm>}
              </Card>
            ))}
          </div>
        </Room>
      )}
      {poster && job.state === "open" && (
        <Room as="section">
          <Meta>Offer it to one company</Meta>
          <ActForm gate={gate} action={A.inviteAction} submit="Offer directly" tone="line" className="mt-3 grid md:grid-cols-[1fr_auto] gap-2 items-end max-w-[560px]"><input type="hidden" name="jobId" value={job.id} /><Field label="Their handle (as on their record, e.g. northwind)"><Input name="companyId" required /></Field></ActForm>
          {invitations.length > 0 && <ul className="mt-3 grid gap-1 text-[13px]">{invitations.map((i) => <li key={i.id}><Link className="underline" href={`/record/${i.handle}`}>{i.name}</Link> · {stateWord("invitation", i.state)} · {when(i.created_at)}</li>)}</ul>}
        </Room>
      )}
      {handOns.length > 0 && (
        <Room as="section">
          <Meta>Hand-ons</Meta>
          <div className="grid gap-2 mt-3">{handOns.map((h) => (
            <Card key={h.id} tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
              <div>{h.from_name} → {h.to_name} <Pill className="ml-1">{stateWord("hand_on", h.state)}</Pill><div className="text-ink-2 mt-1">{h.reason}</div></div>
              {h.state === "proposed" && poster && <div className="flex gap-2"><ActForm gate={gate} action={A.decideHandOnAction} submit="Agree" tone="dark"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="agree" /></ActForm><ActForm gate={gate} action={A.decideHandOnAction} submit="Refuse" tone="line"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></div>}
            </Card>
          ))}</div>
        </Room>
      )}
    </>
  );
}
