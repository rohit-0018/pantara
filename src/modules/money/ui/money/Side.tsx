// The overview's side column, under the bars (2026-12-07, the owner: "remodel this into a better UI/UX"): what Pantara holds right now,
// for your work and from what you paid in, each a door to the jobs behind it; and the refunds, one short row each. The full lists with
// their steps stay one press away (/money?list=).
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import { Mark } from "@/ui/Mark";
import type { MoneyBoard } from "../../money-queries";
import { plural, COUNT } from "./tones";
import "./money-depth.css";

const said = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");

/** The balance as a card in Pantara's ink, as a bank draws its own: what is ready to pay out, the account it goes to, and the way to
 *  send it (the Payouts tab). */
export function Wallet({ d, canPayOut }: { d: MoneyBoard; /** an owner who may act: the button is theirs */ canPayOut: boolean }) {
  const ready = Object.entries(d.available).filter(([, v]) => v > 0n).sort((a, z) => (z[1] > a[1] ? 1 : z[1] < a[1] ? -1 : 0));
  const to = d.destinations[0];
  return (
    <section aria-labelledby="wallet-h" className="m-wallet max-xl:order-2">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em]"><Mark size={24} />Pantara</span>
        <span className="text-[12px] font-semibold" style={{ color: "var(--color-oink-2)" }}>Balance</span>
      </div>
      <div className="grid gap-1 min-w-0">
        <h2 id="wallet-h" className="text-[13px] font-semibold" style={{ color: "var(--color-oink-2)" }}>Ready to pay out</h2>
        <b className="font-display font-[800] text-[34px] leading-none tracking-[-0.035em] tabular-nums [overflow-wrap:anywhere]">{ready[0] ? fmt(ready[0][1], ready[0][0]) : fmt(0n, d.lead?.currency ?? "GBP")}</b>
        {ready.length > 1 && <span className="text-[12.5px]" style={{ color: "var(--color-oink-2)" }}>and {ready.slice(1).map(([c, v]) => fmt(v, c)).join(", ")}</span>}
      </div>
      <div className="flex items-center justify-between gap-3 pt-3.5 text-[12.5px] border-t" style={{ borderColor: "var(--color-oline)", color: "var(--color-oink-2)" }}>
        {to ? <><span className="truncate">{to.label}</span><span className="shrink-0 font-semibold tabular-nums" style={{ color: "var(--color-oink)" }}>{to.masked}</span></> : <span>No bank account yet</span>}
      </div>
      {canPayOut && <ButtonLink href="/money?tab=payouts#tabs" className="w-full">{ready.length ? "Pay out" : to ? "Open payouts" : "Add a bank account"}</ButtonLink>}
    </section>
  );
}

/** Held by Pantara: the money held for your work, and what you paid in that is held until you tick the work done. */
export function Held({ d }: { d: MoneyBoard }) {
  const rows = [
    { href: "/money?list=heldForYouNow#held-for-you", name: "For your work", label: "held for your work", by: d.direction.heldForYouNow, n: d.n.heldForYouNow },
    { href: "/money?list=paidInHeld#paid-in", name: "You paid in", label: "you paid in, held", by: d.direction.paidInHeld, n: d.n.paidInHeld },
  ].filter((x) => said(x.by));
  if (!rows.length) return null;
  return (
    <section aria-labelledby="held-h" className="m-side-card max-xl:order-6">
      <h2 id="held-h" className="m-side-h">Held by Pantara</h2>
      <ul className="grid -mx-2">
        {rows.map((x) => (
          <li key={x.name}>
            <Link href={x.href} aria-label={`${said(x.by)} ${x.label}, from ${plural(x.n, "job")}`} className="flex items-center justify-between gap-3 rounded-[12px] px-2 py-2 hover:bg-sunk min-w-0">
              <span className="grid min-w-0"><span className="text-[14px] font-semibold text-ink">{x.name}</span><span className="text-[12.5px] text-ink-2">{plural(x.n, "job")}</span></span>
              <span className="flex gap-x-2 flex-wrap justify-end items-baseline">{Object.entries(x.by).filter(([, v]) => v !== 0n).map(([c, v], i) => <Money key={c} minor={v} currency={c} size={i === 0 ? 16 : 13} weight={800} />)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Refunds: what went back, to whom, and whether it has been sent yet. */
export function Refunds({ d, tz, more }: { d: MoneyBoard; tz: Fmt | string; /** every refund, when the board holds only the newest */ more?: { href: string; label: string } | null }) {
  if (d.refunds.length === 0) return null;
  return (
    <section id="refunds" aria-labelledby="refunds-h" className="m-side-card scroll-mt-20 max-xl:order-7">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="refunds-h" className="m-side-h">Refunds <span className={COUNT}>{d.n.refunds}</span></h2>
        {more && <ButtonLink href={more.href} tone="line" size="sm">{more.label}</ButtonLink>}
      </div>
      <ul className="grid -mx-2">
        {d.refunds.slice(0, 5).map((h) => (
          <li key={h.id}>
            <Link href={`/jobs/${h.code}`} className="flex items-center justify-between gap-3 rounded-[12px] px-2 py-2 hover:bg-sunk min-w-0">
              <span className="grid gap-0.5 min-w-0">
                <span className="text-[14px] font-semibold text-ink sm:truncate">{h.title}</span>
                <span className="text-[12.5px] text-ink-2 sm:truncate">{h.iAmPayer ? "Back to you" : <>Back to <Faced face={h.payer_face}>{h.payer_name}</Faced></>} · {h.refundPending ? "being sent" : h.released_at ? `returned ${fmtDate(h.released_at, tz)}` : "returned"}</span>
              </span>
              <Money minor={h.amount} currency={h.currency} size={15} weight={800} exact className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
