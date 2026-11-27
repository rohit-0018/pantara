// The head of Money: its name, one line of what waits on you in plain words, and the one next step as the page's bright button. The rest of
// the page answers the three questions Kirill asked (call of 2026-11-26): what is coming to you and when it lands, what you owe and when,
// and what was paid. The dark door with the four-stop road went: a new member could not read it.
import Link from "next/link";
import { fmt } from "@/core/money";
import { ButtonLink } from "@/ui/prim";
import type { MoneyBoard } from "../../money-queries";
import { saidSent } from "./stage";
import { plural } from "./tones";

const sums = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v > 0n).map(([c, v]) => fmt(v, c)).join(" and ");

/** What waits on the viewer, in a sentence or two; nothing waiting says so. */
export function saidOf(d: MoneyBoard) {
  const toSend = d.toFund.filter((h) => !saidSent(h)).length, sent = d.toFund.length - toSend, ticks = d.n.toTick;
  const parts = [
    toSend > 0 && `${plural(toSend, "job")} ${toSend === 1 ? "needs" : "need"} your payment.`,
    sent > 0 && `${plural(sent, "transfer")} you sent ${sent === 1 ? "waits" : "wait"} on an operator to see ${sent === 1 ? "it" : "them"} arrive.`,
    ticks > 0 && `${plural(ticks, "delivered job")} ${ticks === 1 ? "waits" : "wait"} on your tick.`,
  ].filter(Boolean);
  if (parts.length) return parts.join(" ");
  const held = sums(d.direction.heldForYouNow);
  return held ? `${held} is held for your work. It is yours when both sides tick it done.` : d.n.all ? "Nothing waits on you." : "Nothing has moved yet.";
}

export function Door({ d, canPayOut }: { d: MoneyBoard; canPayOut: boolean }) {
  const ready = sums(d.available); // an owed balance is never offered as a payout (27 M-7)
  // a payment still to send has its own bright button on its row; otherwise a tick waiting on you, then a payout ready to ask for
  const next = d.toFund.some((h) => !saidSent(h)) ? null
    : d.toTick[0] ? { label: "Confirm the work is done", href: `/jobs/${d.toTick[0].code}` }
    : d.toFund.length ? null
    : canPayOut && ready ? { label: `Pay out ${ready}`, href: "/money?tab=payouts#tabs" }
    : null;
  return (
    <header className="flex items-end justify-between gap-x-6 gap-y-4 flex-wrap">
      <div className="grid gap-2 min-w-0">
        <h1 className="font-display font-[800] text-[30px] md:text-[40px] tracking-[-0.04em] leading-[0.95]">Money</h1>
        <p className="text-[14.5px] md:text-[15.5px] leading-[1.45] text-ink-2 max-w-[60ch]">{saidOf(d)}</p>
      </div>
      {next && <ButtonLink href={next.href}>{next.label}</ButtonLink>}
    </header>
  );
}

/** With one list open, the other lists as figures, each a door to its jobs (what the road above the lists used to carry). */
export function ListDoors({ d, at }: { d: MoneyBoard; at: string }) {
  const doors = [
    { list: "toFund", href: "/money?list=toFund#fund", label: "to pay in", by: d.direction.toFund, n: d.n.toFund },
    { list: "heldForYouNow", href: "/money?list=heldForYouNow#held-for-you", label: "held for your work", by: d.direction.heldForYouNow, n: d.n.heldForYouNow },
    { list: "paidInHeld", href: "/money?list=paidInHeld#paid-in", label: "you paid in, held", by: d.direction.paidInHeld, n: d.n.paidInHeld },
    { list: "paid", href: "/money?list=paid#settled", label: "paid to you", by: d.direction.received, n: d.n.received },
    { list: "paid", href: "/money?list=paid#settled", label: "paid by you", by: d.direction.paidOut, n: d.n.paidOut },
  ].filter((x) => sums(x.by));
  if (!doors.length) return null;
  return (
    <nav aria-label="Money's lists" className="flex gap-2 flex-wrap">
      {doors.map((x) => (
        <Link key={x.label} href={x.href} aria-current={x.list === at ? "true" : undefined} aria-label={`${sums(x.by)} ${x.label}, from ${plural(x.n, "job")}`}
          className={`grid gap-0.5 rounded-[14px] border px-3.5 py-2 min-w-0 transition-colors ${x.list === at ? "border-ink" : "border-line hover:bg-[color:var(--tint-brand)]"}`}>
          <b className="text-[15px] font-[800] tracking-[-0.02em] tabular-nums">{sums(x.by)}</b>
          <span className="text-[12.5px] text-ink-2">{x.label} · {plural(x.n, "job")}</span>
        </Link>
      ))}
    </nav>
  );
}
