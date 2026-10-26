// "How do I reach this person?": routes strongest first, who to ask first, what you share, or the room that would meet them (Plans p4).
import Form from "next/form";
import Link from "next/link";
import { Label } from "@/ui/proto";
import { Input, Textarea, Field } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { askIntroductionAction } from "@/app/_actions/network";
import { NETWORK_HUE } from "./Door";
import { Faced } from "@/ui/FaceName";
import { LINK_SAYS, type Link as By, type Step, type reachFacts } from "../routes";

type Gate = { ok: true } | { ok: false; why: string };
type Props = {
  asked?: string; handle: string; target: { id: string; name: string; handle: string } | null; isSelf: boolean; introductions: number;
  found: { direct: By | null; routes: Step[][] } | null; facts: Awaited<ReturnType<typeof reachFacts>> | null;
  allowance: { allowance: number | null; used: number; plan: string }; gate: Gate;
};
const WITHIN = ["", "one introduction", "two introductions"];

function Ask({ route, gate, open }: { route: Step[]; gate: Gate; open: boolean }) {
  const [first, next] = [route[0]!, route[1]!];
  const form = <ActForm gate={gate} action={askIntroductionAction} submit={`Ask ${first.name}`} tone="line" className="grid gap-2"><input type="hidden" name="viaCompanyId" value={first.id} /><input type="hidden" name="toCompanyId" value={next.id} /><Field label={`What to say to ${first.name}`}><Textarea name="body" rows={2} required minLength={3} maxLength={1000} /></Field></ActForm>;
  const say = route.length > 2 ? `Ask ${first.name} to introduce you to ${next.name}; from there ${next.name} can introduce you on.` : `Ask ${first.name} to introduce you.`;
  return open ? <div className="grid gap-2"><p className="text-[13px]">{say}</p>{form}</div>
    : <details className="text-[13px] [&[open]>summary]:mb-2"><summary className="cursor-pointer font-semibold w-fit">{say}</summary>{form}</details>;
}

export function Routes({ asked, handle, target, isSelf, introductions, found, facts, allowance, gate }: Props) {
  const steps = (s: Step[]) => s.map((c, i) => (
    <li key={c.id} className="inline-flex items-center gap-1.5 min-w-0">
      <span aria-hidden className="text-ink-3">→</span><span className="sr-only">{LINK_SAYS[c.by]}:</span>
      <Link href={`/record/${c.handle}`} className="rounded-full px-3 min-h-8 inline-flex items-center font-semibold hover:underline break-words" style={i === s.length - 1 ? { background: NETWORK_HUE.room, color: NETWORK_HUE.deep } : { background: "var(--color-sunk)" }}><Faced face={c.face}>{c.name}</Faced></Link>
      <span className="text-[11.5px] text-ink-3">{LINK_SAYS[c.by]}</span>
    </li>
  ));
  return (
    <div id="path" className="rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0 scroll-mt-20">
      <Label>How do I reach this person?</Label>
      <Form action="/network" scroll={false} className="flex gap-2 items-end"><div className="flex-1 min-w-0"><Field label="To the company with the handle"><Input name="path" defaultValue={asked ?? ""} /></Field></div><button className="rounded-full bg-sunk px-4 py-2.5 text-[13px] font-semibold" type="submit">Find</button></Form>
      {!asked ? <p className="text-[13px] text-ink-3">Routes run through work done together first, then vouches, then shared societies{introductions ? `, within ${WITHIN[introductions]}` : ""}.</p>
        : !target ? <p className="text-[13px] text-ink-3">No company has the handle {handle || asked}. The handle is on its record, after the @.</p>
        : isSelf ? <p className="text-[13px] text-ink-3">That is your own handle.</p>
        : found?.direct ? <p className="text-[13px]">You and {target.name} {LINK_SAYS[found.direct]} already. <Link className="underline font-semibold" href={`/inbox?with=${target.handle}`}>Write to them</Link></p>
        : (
          <div className="grid gap-3">
            {facts && <div className="grid gap-1 text-[13px]">
              <p>{facts.fields.length || facts.societies.length ? <>In common with {target.name}: {[...facts.fields.map((f) => f.name), ...facts.societies.map((s) => s.name)].join(", ")}.</> : <>Nothing in common with {target.name} on the record yet.</>}</p>
              <p className="text-ink-2">{facts.contact}</p>
              {facts.hidden && <p className="text-ink-2">{target.name} has hidden its connections, so no route is drawn through them.</p>}
            </div>}
            {introductions === 0 ? <p className="text-[13px] text-ink-2">Your plan reaches the people you have worked with. Routes to anybody further come with Operator (within one introduction) and House (within two). <Link href="/premium" className="underline">See the plans</Link></p>
              : found && found.routes.length > 0 ? (
                <>
                  <ol className="grid gap-3" aria-label="Routes, strongest first">
                    {found.routes.map((r, i) => (
                      <li key={r.map((s) => s.id).join("-")} className="grid gap-2 rounded-[14px] bg-paper p-3">
                        <ul className="flex gap-1.5 flex-wrap items-center text-[13px]" aria-label={`Route ${i + 1}`}><li className="font-semibold">You</li>{steps(r)}</ul>
                        <Ask route={r} gate={gate} open={i === 0} />
                      </li>
                    ))}
                  </ol>
                  <p className="text-[12.5px] text-ink-3">{allowance.allowance === null ? `No limit on introduction requests on ${allowance.plan}.` : `${allowance.used} of ${allowance.allowance} introduction requests this month.`}</p>
                </>
              ) : (
                <div className="grid gap-1.5 text-[13px]">
                  <p>No route to {target.name} within {WITHIN[introductions]}.</p>
                  {facts && (facts.rooms.length > 0 || facts.bricks.length > 0) ? <p className="text-ink-2">To be in the same room: {[
                    ...facts.rooms.map((s) => <Link key={s.id} className="underline font-semibold" href={`/societies/${s.slug}`}>{s.name}</Link>),
                    ...facts.bricks.map((f) => <Link key={f.id} className="underline font-semibold" href={`/market?field=${f.id}`}>a job in {f.name}</Link>),
                  ].flatMap((el, j) => (j ? [<span key={`s${j}`}>, </span>, el] : [el]))}.</p> : <p className="text-ink-2">Nothing on their record points to a room you could share yet.</p>}
                </div>
              )}
          </div>
        )}
    </div>
  );
}
