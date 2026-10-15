import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { Room, Display, Lead, ButtonLink, Card, Meta, Mono } from "@/ui/prim";
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { workList } from "@/modules/jobs/queries";
import { recordSummary } from "@/modules/records/queries";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Home" };


export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect("/welcome");
  if (actor.operator && !actor.companyId) redirect("/ops"); // an operator without a company has nothing on the member home
  const [work, record] = actor.companyId ? await Promise.all([workList(actor.companyId), recordSummary(actor.companyId)]) : [null, null];
  return (
    <div className="grid gap-6 pt-2">
      <Room tone="dark">
        <Display size="hero">Ask for anything.<br />Offer anything back.</Display>
        <Lead className="mt-4 text-oink-2">Money moves when you both say so. You name the price. You name the deadline. Nobody else does.</Lead>
        <div className="mt-6 flex gap-3 flex-wrap">
          <ButtonLink href="/market">Browse the market</ButtonLink>
          <ButtonLink href="/studio" tone="quiet">Describe what you need</ButtonLink>
        </div>
      </Room>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <Meta>Waiting on you{work && work.toMove.length > 0 && <> · {work.toMove.length}</>}</Meta>
          {!work || work.toMove.length === 0 ? <EmptyState title="Nothing yet" what="Jobs you hold and jobs you posted will show here, soonest deadline first, once you have some." next={{ label: "Open the market", href: "/market" }} /> : (
            <ul className="mt-2 grid gap-1 text-[13.5px]">{work.toMove.slice(0, 6).map((j) => <li key={j.id} className="flex justify-between gap-2 flex-wrap"><Link className="underline" href={`/jobs/${j.code}`}><Mono>{j.code}</Mono> · {j.title}</Link><span className="text-ink-3">{j.move}{j.deadline && <> · due {fmtDate(j.deadline, actor.settings)}</>}</span></li>)}{work.toMove.length > 6 && <li><Link className="underline" href="/work">and {work.toMove.length - 6} more on your work list</Link></li>}</ul>
          )}
        </Card>
        <Card>
          <Meta>Your record</Meta>
          {!record || record.confirmed === 0 ? <EmptyState title="A record starts empty" what="Every line on it is written by a counterparty who confirmed your work. You cannot write a word of it." next={{ label: "See your record", href: `/record/${actor.companyHandle ?? ""}` }} /> : (
            <div className="mt-2 text-[13.5px]"><div className="font-display font-[800] text-[40px] tracking-[-0.04em] leading-none">{record.score}</div><div className="text-ink-3 mt-1">{record.confirmed} confirmed {record.confirmed === 1 ? "delivery" : "deliveries"} · {record.counterparties} {record.counterparties === 1 ? "counterparty" : "counterparties"}</div><Link className="underline" href={`/record/${actor.companyHandle ?? ""}`}>See your record</Link></div>
          )}
        </Card>
      </div>
    </div>
  );
}
