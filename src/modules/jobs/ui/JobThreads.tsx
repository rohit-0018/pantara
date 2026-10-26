// Questions, counter-offers, invitations and hand-ons on a job page, with the controls each side gets.
import { Amount } from "@/ui/Approx";
import { fmtDateTime, type Fmt } from "@/core/when";
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Pill, Field, Input, Textarea } from "@/ui/prim";
import { H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { questionsOf, offersOf, invitationsOf, handOnsOf } from "../queries";
import { stateWord } from "@/ui/labels";
import { Faced } from "@/ui/FaceName";

export async function JobThreads({ job, actor, tz }: { job: { id: string; code: string; state: string; company_id: string; holder_company_id: string | null; currency: string }; actor: Actor | null; tz: Fmt | string }) {
  const [questions, offers, invitations, handOns] = await Promise.all([questionsOf(job.id), offersOf(job.id, actor), actor?.companyId === job.company_id ? invitationsOf(job.id) : [], handOnsOf(job.id, actor)]);
  const poster = !!actor?.companyId && actor.companyId === job.company_id;
  const gate = allowed(actor, "company.act", null);
  const holderHere = !!actor?.companyId && actor.companyId === job.holder_company_id;
  const canAsk = !!actor?.companyId && !poster && !holderHere && ["open", "accepted"].includes(job.state);
  const when = (d: Date) => fmtDateTime(d, tz);
  // the poster weighs proposed offers on the board beside the job (OfferBoard); here they read only what was decided
  const listed = poster && job.state === "open" ? offers.filter((o) => o.state !== "proposed") : offers;
  return (
    <>
      <section id="questions" className="grid gap-3.5">
        <H level={2} sub={questions.length === 0 ? "None yet. Answers show here for everyone who can see the job." : `${questions.length} asked, ${questions.filter((q) => q.answer).length} answered. Answers show for everyone who can see the job.`}>Questions</H>
        <div className="grid gap-2">
          {questions.map((q) => (
            <div key={q.id} className="rounded-[20px] bg-surface p-5 text-[13.5px]">
              <div><b><Faced face={q.asked_by_face}>{q.asked_by}</Faced></b> <span className="text-ink-3">{when(q.created_at)}</span></div>
              <p className="mt-1">{q.body}</p>
              {q.answer ? <p className="mt-2 pl-3 border-l-2 border-line"><b>{q.answered_by ?? "Poster"}</b> · {q.answer}</p> : poster ? (
                <ActForm gate={gate} action={A.answerAction} submit="Answer" tone="dark" className="mt-2 grid gap-2"><input type="hidden" name="questionId" value={q.id} /><Field label="Your answer"><Textarea name="answer" rows={2} maxLength={4000} required /></Field></ActForm>
              ) : <p className="mt-1 text-ink-3 text-[12.5px]">Not answered yet.</p>}
            </div>
          ))}
        </div>
        {canAsk && <ActForm gate={gate} action={A.askAction} submit="Ask" tone="line" className="rounded-[20px] bg-surface p-5 grid gap-2"><input type="hidden" name="jobId" value={job.id} /><Field label="Ask the poster"><Textarea name="body" rows={2} required /></Field></ActForm>}
      </section>
      {listed.length > 0 && (
        <section className="grid gap-3.5">
          <H level={2} sub="Different terms proposed against this job; the poster accepts or refuses each.">Counter-offers</H>
          <div className="grid gap-2">
            {listed.map((o) => (
              <div key={o.id} className="rounded-[20px] bg-surface p-5 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
                <div><b><Faced face={o.by_face}>{o.by_name}</Faced></b> · {o.price !== null ? <Amount minor={o.price} currency={o.currency} /> : "same price"} · {o.deadline ? `by ${when(o.deadline)}` : "same deadline"} <Pill className="ml-1">{stateWord("offer", o.state)}</Pill>{o.note && <div className="text-ink-2 mt-1">{o.note}</div>}</div>
                {o.state === "proposed" && poster && job.state === "open" && <div className="flex gap-2"><ActForm gate={gate} action={A.decideCounterOfferAction} submit="Accept these terms" tone="dark"><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate} action={A.decideCounterOfferAction} submit="Refuse" tone="line"><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></div>}
                {o.state === "proposed" && actor?.companyId === o.by_company_id && <ActForm gate={gate} action={A.withdrawCounterOfferAction} submit="Withdraw" tone="line" confirm="Withdraw your offer? The poster can no longer accept it."><input type="hidden" name="offerId" value={o.id} /></ActForm>}
              </div>
            ))}
          </div>
        </section>
      )}
      {poster && job.state === "open" && (
        <section className="grid gap-3.5">
          <H level={2} sub="It is then theirs to accept or decline.">Offer it to one company</H>
          <ActForm gate={gate} action={A.inviteAction} submit="Offer directly" tone="line" className="rounded-[20px] bg-surface p-5 grid md:grid-cols-[1fr_auto] gap-2 items-end"><input type="hidden" name="jobId" value={job.id} /><Field label="Their handle (as on their record, e.g. northwind)"><Input name="companyId" required /></Field></ActForm>
          {invitations.length > 0 && <ul className="rounded-[20px] bg-surface p-5 grid gap-1 text-[13px]">{invitations.map((i) => <li key={i.id}><Link className="underline" href={`/record/${i.handle}`}><Faced face={i.face}>{i.name}</Faced></Link> · {stateWord("invitation", i.state)} · {when(i.created_at)}</li>)}</ul>}
        </section>
      )}
      {handOns.length > 0 && (
        <section className="grid gap-3.5">
          <H level={2} sub="The holder proposes another company; the poster agrees or refuses, then that company accepts or declines.">Hand-ons</H>
          <div className="grid gap-2">{handOns.map((h) => (
            <div key={h.id} className="rounded-[20px] bg-surface p-5 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
              <div><Faced face={h.from_face}>{h.from_name}</Faced> → <Faced face={h.to_face}>{h.to_name}</Faced> <Pill className="ml-1">{stateWord("hand_on", h.state)}</Pill><div className="text-ink-2 mt-1">{h.reason}</div></div>
              {h.state === "proposed" && poster && h.live && <div className="flex gap-2"><ActForm gate={gate} action={A.decideHandOnAction} submit="Agree" tone="dark"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="agree" /></ActForm><ActForm gate={gate} action={A.decideHandOnAction} submit="Refuse" tone="line"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></div>}
              {h.state === "poster_agreed" && h.live && actor?.companyId === h.to_company_id && <div className="flex gap-2"><ActForm gate={gate} action={A.respondHandOnAction} submit="Accept the job" tone="dark"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate} action={A.respondHandOnAction} submit="Decline" tone="line"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>}
              {/* the holder takes back what it proposed, the poster an agreement nobody answered (review 23 R-2) */}
              {((h.state === "proposed" || h.state === "poster_agreed") && actor?.companyId === h.from_company_id || h.state === "poster_agreed" && poster) && <ActForm gate={gate} action={A.withdrawHandOnAction} submit={poster && actor?.companyId !== h.from_company_id ? "Withdraw my agreement" : "Withdraw"} tone="line"><input type="hidden" name="handOnId" value={h.id} /></ActForm>}
            </div>
          ))}</div>
        </section>
      )}
    </>
  );
}
