// The operator's board (prototype grammar: a dark room with the one number that matters, the journey in coloured rooms, then
// the queues). Money moves only where an operator confirms it, so the money strip says at each step whose move it is.
import { claimsToCheck } from "@/modules/vouches/queries";
import { watchList } from "@/modules/admin/watch-queries";
import { WatchList } from "@/modules/admin/ui/WatchList";
import Link from "next/link";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { fmtDateTime } from "@/core/when";
import { opsCounts, opsBoard, dbReachable, platformText } from "@/modules/admin/queries";
import { PRoom, Label, H, Fig, Money, Journey, cx } from "@/ui/proto";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Operator" };

type Amounts = { currency: string; minor: bigint }[];

/** The money's road, payer to holder. `you` marks the steps that wait on an operator. */
const ROAD = [
  { key: "awaiting", name: "Waiting for the payer", says: "Taken. The payer has not sent the money yet.", who: "The payer", you: false, hue: { solid: "#5f7392", room: "#eaeef5", deep: "#3a475a" } },
  { key: "claimed", name: "Transfer to look for", says: "The payer has the reference. When money arrives with it, confirm receipt.", who: "You", you: true, hue: { solid: "#f0a020", room: "#fdf0db", deep: "#8f5f13" } },
  { key: "held", name: "Held", says: "Pantara holds it. It moves only when both sides tick.", who: "The two parties", you: false, hue: { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17" } },
  { key: "frozen", name: "Frozen", says: "A dispute stopped it. You decide: release, refund or split.", who: "You", you: true, hue: { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34" } },
  { key: "to_send", name: "To confirm or send", says: "Released: confirm it into the holder's balance (their payout sends it on). Refunded: send it back and record the reference.", who: "You", you: true, hue: { solid: "#7c5cff", room: "#efeaff", deep: "#4a2fb8" } },
  { key: "sent", name: "Reached the holder", says: "In the holder's balance, with its reference. A payout takes it to their bank.", who: "Nobody", you: false, hue: { solid: "#0a6e40", room: "#ddf6ea", deep: "#0a6e40" } },
] as const;

function Amount({ list, size = 17 }: { list: Amounts | undefined; size?: number }) {
  if (!list?.length) return <span className="text-[12.5px]">nothing</span>;
  const [first, ...rest] = [...list].sort((a, b) => Number(b.minor - a.minor));
  return <span className="inline-flex items-baseline gap-1.5 flex-wrap"><Money minor={first!.minor} currency={first!.currency} size={size} weight={800} />{rest.length > 0 && <span className="text-[11.5px]">and {rest.map((r) => r.currency).join(", ")}</span>}</span>;
}

export default async function OpsHome() {
  await operatorOnly();
  const reach = await dbReachable();
  if (!reach.ok) return <PRoom tone="dark"><Label>Operator</Label><h1 className="font-display font-[800] text-[40px] tracking-[-0.035em] mt-2">The database did not answer.</h1><p className="mt-2">{reach.error}. Nothing on this board is known until it does.</p></PRoom>;
  const [c, b, me, bank, usdc, watch, lines] = await Promise.all([opsCounts(), opsBoard(), viewer(), platformText("bank_details"), platformText("usdc_address"), watchList(), claimsToCheck()]);
  const step = (k: string) => b.steps[k];
  const queues = [
    // a payer funding by bank transfer is told to ask support for the account until this is set (walkthrough 2026-10-17)
    ...(bank ? [] : [{ label: "Bank details to publish", n: 1, href: "/ops/settings", says: "Payers choosing bank transfer see no account to pay into. Publish the account on Host settings." }]),
    ...(usdc || env().USDC_TREASURY_ADDRESS ? [] : [{ label: "USDC address to publish", n: 1, href: "/ops/settings", says: "Payers funding a USDC job see no address to send to. Publish it on Host settings." }]),
    { label: "Transfers to look for", n: step("claimed")?.n ?? 0, href: "/ops/money", says: "A payer has the payment instructions. Nothing is held until money arrives and you confirm it." },
    { label: "Money to confirm or send", n: (step("to_send")?.n ?? 0) + b.payouts.n, href: "/ops/money", says: "Releases to confirm into balances; refunds and payouts to send to a bank, each with its reference." },
    { label: "Disputes to decide", n: b.jobs.disputed ?? 0, href: "/ops/money#disputes", says: "A poster disputed a delivery, money held or not. Only you can decide it: release, refund or split, or whose account stands when nothing is held." }, // every disputed job, not only frozen holds (27 S-1)
    { label: "Identity checks", n: c.pendingChecks, href: "/ops/checks", says: "A person or company sent proof. Pass or fail it. Some fields need a pass before anyone can hold a job." },
    { label: "Lines to check against a register", n: lines.length, href: "/ops/claims", says: "Members say they hold a licence, sit as a director or closed a raise. Only the register (or the proof) can mark it checked." }, // Checklist 84, 85
    { label: "Reports and appeals", n: b.reports + b.appeals, href: "/ops/reports", says: "Members reported a job, post or company, or appealed a decision." },
    { label: "Tickets", n: c.openTickets, href: "/ops/tickets", says: "Questions members sent to support. Your answer goes to their inbox and email." },
    { label: "Plans to confirm", n: b.plans, href: "/ops/money", says: "A company paid for a plan by transfer. Confirm it and the plan starts." },
    { label: "Faults", n: c.openFaults, href: "/ops/faults", says: "Errors the platform recorded. A member who saw one quotes its PT- code." },
    { label: "Mail not delivered", n: c.failedMail, href: "/ops/platform", says: "Emails the mail service refused. They are retried, then stop." },
    { label: "Background tasks failed", n: c.failedJobs, href: "/ops/platform", says: "Scheduled work that ran out of retries: reconciling, expiring, sending." },
  ];
  const HEALTH = new Set(["Faults", "Mail not delivered", "Background tasks failed"]);
  // the headline counts the queues a person answers; the platform's own health is its own group, so the cards under each heading add up to it (26 V-38)
  const people = queues.filter((q) => !HEALTH.has(q.label)); const health = queues.filter((q) => HEALTH.has(q.label));
  const yours = people.reduce((a, q) => a + q.n, 0);
  const live = (b.jobs.open ?? 0) + (b.jobs.accepted ?? 0) + (b.jobs.delivered ?? 0) + (b.jobs.disputed ?? 0);
  return (
    <div className="grid gap-8">
      <PRoom tone="dark" lit>
        <Label>Operator · counted from the database just now</Label>
        <h1 className="font-display font-[800] text-[40px] md:text-[64px] leading-[1.02] tracking-[-0.045em] mt-4 max-w-[16ch]">
          {yours === 0 ? <>Nothing is waiting on you.</> : <><span className="text-brand">{yours} {yours === 1 ? "thing waits" : "things wait"}</span> on a person.</>}
        </h1>
        <p className="mt-4 text-[15px] max-w-[60ch]" style={{ color: "var(--room-ink-2)" }}>Jobs, ticks and records run by themselves. Money does not: it is held only after you confirm a transfer arrived, and it reaches anyone only after you send it and record the reference. {me?.email ? <>Signed in as {me.email}.</> : null}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 pt-6" style={{ borderTop: "1px solid var(--room-line)" }}>
          <Fig value={b.companies} label="companies and individuals" />
          <Fig value={b.people} label="people signed up" />
          <Fig value={live} label="jobs live right now" sub="open, held, delivered or disputed" />
          <div className="grid gap-0.5"><span className="font-display leading-none"><Amount list={step("held")?.byCurrency} size={32} /></span><span className="text-[12.5px]" style={{ color: "var(--room-ink-2)" }}>held for members now</span></div>
        </div>
      </PRoom>

      <section className="grid gap-4">
        <H sub="Every hold on Pantara, by where its money is. The coloured steps marked Your move wait on an operator.">How the money travels</H>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3">
          {ROAD.map((r, i) => { const s = step(r.key); const extra = r.key === "sent" ? step("returned") : undefined; const inner = (
            <div className={cx("rounded-[20px] p-4 grid gap-1 h-full content-start", r.you && (s?.n ?? 0) > 0 && "ring-2")} style={{ background: r.hue.room, color: r.hue.deep, ["--tw-ring-color" as string]: r.hue.solid, ["--room-ink-3" as string]: r.hue.deep }}>
              <div className="flex items-center justify-between gap-2"><span className="w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold" style={{ background: r.hue.solid, color: "#fff" }}>{i + 1}</span>
                {r.you ? <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: r.hue.deep, color: "#fff" }}>Your move</span> : <span className="text-[11.5px] font-semibold">{r.who}</span>}</div>
              <div className="font-display font-[800] text-[17px] tracking-[-0.02em] mt-1">{r.name}</div>
              <div className="text-[12.5px] leading-[1.35]">{r.says}</div>
              <div className="mt-2 flex items-baseline gap-2 flex-wrap"><span className="font-display font-[800] text-[22px]">{s?.n ?? 0}</span><span className="text-[11.5px]">{(s?.n ?? 0) === 1 ? "hold" : "holds"}</span></div>
              <Amount list={s?.byCurrency} />
              {extra && extra.n > 0 && <div className="text-[11.5px]">and {extra.n} returned to the payer</div>}
            </div>);
            return r.you ? <Link key={r.key} href="/ops/money" className="hover:opacity-95" aria-label={`${r.name}: ${s?.n ?? 0}, open Money`}>{inner}</Link> : <div key={r.key}>{inner}</div>; })}
        </div>
      </section>

      <section className="grid gap-4">
        <H sub="Every job on Pantara by state, the same strip members see on Home. Expired, handed back and withdrawn jobs are left out.">How a job travels</H>
        <Journey counts={b.jobs} />
      </section>

      {([["Waiting on you", `Each queue a person answers, ${yours} in all: the number at the top.`, people], ["The platform's own health", "What broke on its own. Not counted at the top; clear it when you can.", health]] as const).map(([title, sub, list]) => (
      <section key={title} className="grid gap-4">
        <H sub={sub}>{title}</H>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">
          {list.map((q) => (
            <Link key={q.label} href={q.href} className={cx("ops-q rounded-[20px] p-4 grid gap-1 content-start hover:opacity-95", q.n > 0 ? "bg-brand-soft ops-q-on" : "bg-sunk", HEALTH.has(q.label) && "ops-q-health")}>
              <div className="flex items-baseline justify-between gap-2"><span className="font-semibold text-[14px]">{q.label}</span><span className="font-display font-[800] text-[26px] leading-none">{q.n}</span></div>
              <p className="text-[12.5px] text-ink-2 leading-[1.35]">{q.says}</p>
              <span className={cx("text-[12px] mt-1", q.n > 0 ? "font-semibold underline" : "text-ink-3")}>{q.n > 0 ? "Open the queue" : "Nothing waiting"}</span>
            </Link>
          ))}
        </div>
      </section>
      ))}

      <section id="watch" className="grid gap-4 scroll-mt-6">
        <H sub="Signs that work may be leaving Pantara (Take-Rate §8). Leads, not verdicts: open the job or the record and decide.">Watch</H>
        <WatchList w={watch} tz={me?.settings} />
      </section>

      <section className="grid gap-4">
        <H sub="The five newest faults nobody has cleared, repeats counted once. Open one to read it, mark it seen or clear it." right={<Link href="/ops/faults" className="rounded-full bg-sunk px-3 py-1 text-[12.5px] font-semibold">All faults</Link>}>Newest faults</H>
        {b.latest.length === 0 ? <p className="rounded-[20px] bg-sunk p-5 text-[13.5px]">Nothing has broken. Faults appear here the moment a page, act or background task throws.</p> : (
          <div className="rounded-[20px] bg-surface divide-y divide-line">
            {b.latest.map((f) => (
              <Link key={f.code} href={`/ops/faults?code=${f.code}`} className="grid md:grid-cols-[110px_1fr_auto] gap-x-4 gap-y-1 px-4 py-3 hover:bg-sunk">
                <span className="font-mono text-[12.5px] font-semibold whitespace-nowrap">{f.code}</span>
                <span className="text-[13px] min-w-0 break-words">{f.message}<span className="text-ink-3"> · {f.route}{f.count > 1 ? ` · ${f.count} times` : ""}</span></span>
                <span className="text-[12px] text-ink-3 whitespace-nowrap">{fmtDateTime(f.at, me?.settings)}{f.seen_at ? " · seen" : ""}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
