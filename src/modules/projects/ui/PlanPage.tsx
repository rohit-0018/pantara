// One plan's page (Checklist 52): its goal and how success is measured, its pot, a timeline that highlights what holds it up, and each
// brick with who does it, the price, whether the money is held, its checks, its due date and its status. The run and the brick map sit
// under it (the page composes RunProject and MapSection). Server component; the settings form is an ActForm.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { setPlanAction, setRepeatPostingAction } from "@/app/_actions/project-page";
import { TICK_WORDS } from "@/core/tick-words";
import { brickDone, CADENCE_LABEL, STATUS_LABEL, type PlanCardView, type PlanMeta } from "../plans-map";
import type { Brick } from "../workspace-queries";

type Gate = { ok: true } | { ok: false; why: string };
export type BrickLine = { seq: number; title: string; who: string; price: string; held: string; checks: string; due: string | null; status: string; hold: string | null; done: boolean };

const JOB_STATE: Record<string, string> = { open: "Posted, waiting for someone", accepted: "In hand", delivered: "Delivered, to sign off", disputed: "In dispute", confirmed: "Done", paid: "Done and paid", withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back" };
const HOLD: Record<string, string> = { held: "Held", releasing: "Paying out", released: "Paid out", refunded: "Refunded" };

/** Each brick as a line: the six things item 52 asks for, and what holds it up, if anything. */
export function brickLines(bricks: Brick[], o: { dues: Record<number, string>; holds: Map<string, string>; takers: Map<string, string>; checks: Record<string, { met: boolean }[]>; now: Date }): BrickLine[] {
  const done = new Set(bricks.filter(brickDone).map((b) => b.seq));
  return bricks.filter((b) => !b.optional).map((b) => {
    const isDone = done.has(b.seq);
    const due = o.dues[b.seq] ?? null;
    const late = !isDone && due && new Date(`${due}T23:59:59Z`).getTime() < o.now.getTime();
    const ai = b.ai?.by === "ai";
    const who = b.yours ? "You" : b.postedJobId && o.takers.get(b.postedJobId) ? o.takers.get(b.postedJobId)! : ai ? "Pantara AI" : b.doer?.who === "professional" ? "A licensed professional" : "A person or company on the Market";
    const price = ai ? (b.ai?.credits ? `${b.ai.credits} credits` : "Credits") : b.yours ? "No charge" : b.price ? fmt(BigInt(b.price), b.currency) : "No price yet";
    const held = b.postedJobId ? HOLD[o.holds.get(b.postedJobId) ?? ""] ?? "Not held yet" : ai || b.yours ? "Not needed" : "Not posted";
    const ticks = b.postedJobId ? o.checks[b.postedJobId] : undefined;
    const checks = ticks ? `${ticks.filter((c) => c.met).length} of ${ticks.length} met` : `${b.criteria.length} ${b.criteria.length === 1 ? "check" : "checks"}`;
    const status = isDone ? "Done" : b.ai?.work?.state === "running" ? "Being made" : b.ai?.work?.state === "failed" ? "Did not finish" : b.jobState ? JOB_STATE[b.jobState] ?? b.jobState : b.yours ? "Yours to do" : b.locked ? "Locked" : "Not started";
    const waitsOnYou = b.after.some((a) => !done.has(a.seq) && bricks.find((x) => x.seq === a.seq)?.yours);
    const hold = isDone ? null : b.jobState === "disputed" ? "In dispute" : b.ai?.work?.state === "failed" ? "Pantara AI did not finish it" : late ? "Past its date" : !b.postedJobId && !ai && !b.yours && !b.price && !b.capital ? "Needs a price" : waitsOnYou ? "Waits on your own job" : null;
    return { seq: b.seq, title: b.title, who, price, held, checks, due, status, hold, done: isDone };
  });
}

export function PlanHead({ meta, card, code, plans, canEdit, gate, tz, isOwner = false }: { meta: PlanMeta; card: PlanCardView; code: string; plans: { id: string; goal: string }[]; canEdit: boolean; gate: Gate; tz: Fmt; /** only an owner lets a repeating plan post on its own */ isOwner?: boolean }) {
  const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";
  const repeat = CADENCE_LABEL[card.cadence];
  return (
    <header className="grid gap-3 rounded-[20px] border border-line bg-surface p-4 md:p-5">
      <Link href={`/projects/${code}#plans`} className="text-[13px] text-ink-2 hover:underline justify-self-start">← All plans</Link>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <h1 className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.05] tracking-[-0.03em] text-ink [overflow-wrap:anywhere]">{card.goal}</h1>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-[3px] text-[12px] font-semibold">{STATUS_LABEL[card.status]}{card.why ? ` · ${card.why}` : ""}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
        <dt className="text-ink-3">Success</dt><dd className="text-ink-2">{card.successMeasure ?? "Not set yet: say how you will know it worked"}</dd>
        <dt className="text-ink-3">Done</dt><dd className="text-ink-2">{card.done} of {card.all}</dd>
        <dt className="text-ink-3">Pot</dt><dd className="text-ink-2">{card.pot ? `${card.pot.name}: ${fmt(BigInt(card.pot.used), card.pot.currency)} of ${fmt(BigInt(card.pot.size), card.pot.currency)} used, ${fmt(BigInt(card.pot.spent), card.pot.currency)} spent` : <Link href={`/projects/${code}#pots`} className="underline underline-offset-2">No pot yet: set one</Link>}</dd>
        {repeat && <><dt className="text-ink-3">Repeats</dt><dd className="text-ink-2">↻ {repeat}</dd></>}
        {repeat && <><dt className="text-ink-3">New jobs</dt><dd className="text-ink-2">{meta.autoPost ? "Posted on their own, within your limits" : "Wait for you to post them"}{meta.autoPost && meta.autoHeldWhy ? ` · the last ones waited: ${meta.autoHeldWhy}` : ""}</dd></>}
        {card.due && <><dt className="text-ink-3">Due</dt><dd className="text-ink-2">{fmtDate(new Date(`${card.due}T12:00:00Z`), tz)}</dd></>}
      </dl>
      {repeat && isOwner && canEdit && (
        <ActForm action={setRepeatPostingAction} submit={meta.autoPost ? "Wait for me instead" : "Post new jobs on their own, within my limits"} tone="quiet" gate={gate} className="[&>div]:mt-0">
          <input type="hidden" name="planId" value={meta.id} /><input type="hidden" name="on" value={meta.autoPost ? "off" : "on"} />
          {!meta.autoPost && <label className="flex items-start gap-2 text-[12.5px] text-ink-2 cursor-pointer"><input type="checkbox" name="confirmed" required className="accent-brand mt-0.5 w-4 h-4 shrink-0" />{TICK_WORDS} Each period&apos;s jobs go out as they are written on this plan.</label>}
        </ActForm>
      )}
      {canEdit && (
        <details data-fold-action>
          <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">Change the plan&rsquo;s goal, measure, dates or what it waits on</summary>
          <ActForm action={setPlanAction} submit="Save the plan" gate={gate} className="mt-3 grid gap-2">
            <input type="hidden" name="planId" value={meta.id} />
            <input type="hidden" name="waitsSet" value="1" />
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Goal</span><input name="title" maxLength={120} defaultValue={card.goal} className={field} /></label>
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">How success is measured</span><input name="successMeasure" maxLength={160} defaultValue={meta.successMeasure ?? ""} placeholder="40 bookings a month" className={field} /></label>
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Repeats</span><select name="cadence" defaultValue={meta.cadence} className={field}><option value="once">Once</option><option value="weekly">Every week</option><option value="monthly">Every month</option></select></label>
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Due</span><input type="date" name="dueOn" defaultValue={meta.dueOn ?? ""} className={field} /></label>
            </div>
            {plans.length > 0 && <fieldset className="grid gap-1"><legend className="text-[12.5px] font-semibold">Waits on</legend>
              {plans.map((p) => <label key={p.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="waitsOn" value={p.id} defaultChecked={meta.waitsOn.includes(p.id)} /> {p.goal}</label>)}</fieldset>}
          </ActForm>
        </details>
      )}
    </header>
  );
}

export function PlanTimeline({ lines, tz, code, planId }: { lines: BrickLine[]; tz: Fmt; code: string; planId: string }) {
  const holding = lines.filter((l) => l.hold);
  const ordered = [...lines].sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1) || (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.seq - b.seq);
  return (
    <section aria-labelledby="tl-h" className="grid gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="tl-h" className="text-[17px] font-semibold tracking-[-0.015em] text-ink">Timeline</h2>
        <span className="text-[12.5px] text-ink-3">{holding.length ? `${holding.length} ${holding.length === 1 ? "thing holds" : "things hold"} it up` : "Nothing holds it up"}</span>
      </div>
      <div className="overflow-x-auto rounded-[14px] border border-line">
        <table className="w-full text-[12.5px] min-w-[720px]">
          <thead className="bg-paper text-ink-3 text-left"><tr><th className="px-3 py-2 font-semibold">Job</th><th className="px-3 py-2 font-semibold">Who does it</th><th className="px-3 py-2 font-semibold">Price</th><th className="px-3 py-2 font-semibold">Money</th><th className="px-3 py-2 font-semibold">Checks</th><th className="px-3 py-2 font-semibold">Due</th><th className="px-3 py-2 font-semibold">Status</th></tr></thead>
          <tbody>
            {ordered.map((l) => (
              <tr key={l.seq} id={`brick-${l.seq}`} data-hold={l.hold ? "yes" : undefined} className={`border-t border-line align-top ${l.hold ? "bg-[var(--color-warn-lit,#fdecec)]" : ""}`}>
                <td className="px-3 py-2 font-semibold text-ink [overflow-wrap:anywhere]">{l.title}{l.hold && <span className="block text-[11.5px] font-semibold" style={{ color: "var(--color-warn-deep, #9b1c1c)" }}>Holding it up: {l.hold}</span>}</td>
                <td className="px-3 py-2 text-ink-2">{l.who}</td><td className="px-3 py-2 text-ink-2">{l.price}</td><td className="px-3 py-2 text-ink-2">{l.held}</td><td className="px-3 py-2 text-ink-2">{l.checks}</td>
                <td className="px-3 py-2 text-ink-2">{l.due ? fmtDate(new Date(`${l.due}T12:00:00Z`), tz) : "No date"}</td><td className="px-3 py-2 text-ink-2">{l.status}{l.done && <> · <Link href={`/projects/${code}/plans/${planId}/receipt/${l.seq}`} className="underline underline-offset-2 font-semibold">Receipt</Link></>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-ink-3">Run the plan below, or open a job on the map. <Link href={`/projects/${code}/plans/${planId}?view=list#bricks`} className="underline underline-offset-2">See it as a list</Link></p>
    </section>
  );
}
