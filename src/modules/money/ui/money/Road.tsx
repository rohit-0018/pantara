// The money's road, four stops left to right: what you owe (not yet paid in), what is held (both ways), what was paid (both ways),
// and what reached your bank. Every figure is a door to the jobs, or the payouts, behind it. Currencies are never added together:
// the lead currency is large and any other sits under it.
import { fmt } from "@/core/money";
import { Money } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { TONE, plural } from "./tones";
import { VaultDefs, Pipe, StationArt, Coins, type Kind } from "./Vault";

type By = Record<string, bigint>;
type Line = { href: string; label: string; by: By; n?: number; exact?: boolean; only?: boolean };
type Stop = { name: string; kind: Kind; says: string; tone: { solid: string; deep: string; room: string }; lines: Line[] };

const nonzero = (by: By) => Object.entries(by).filter(([, v]) => v !== 0n);

const Big = ({ big, ...m }: React.ComponentProps<typeof Money> & { big: boolean }) => big
  ? <><span className="sm:hidden"><Money {...m} size={25} /></span><span className="hidden sm:inline"><Money {...m} size={30} /></span></>
  : <Money {...m} />;

function Figure({ l, lead, big }: { l: Line; lead: string; big: boolean }) {
  const e = nonzero(l.by);
  const said = e.length ? `${e.map(([c, v]) => fmt(v, c)).join(" and ")} ${l.label}` : `Nothing ${l.label}`;
  return (
    <a href={l.href} aria-label={l.n !== undefined && e.length ? `${said}, from ${plural(l.n, "job")}` : said} className="grid gap-0.5 rounded-[14px] -mx-2 px-2 py-1.5 hover:bg-surface/70 min-w-0">
      <span className="flex gap-x-2 gap-y-0.5 flex-wrap items-baseline">
        {e.length === 0 ? <Big big={big} minor={0n} currency={lead} size={16} weight={800} tone="var(--color-ink-3)" />
          : e.map(([c, v], i) => <Big key={c} big={big && i === 0} minor={v} currency={c} size={i === 0 ? 16 : 13} weight={800} exact={l.exact} />)}
      </span>
      <span className="text-[12.5px] text-ink-2">{l.label}{l.n ? ` · ${plural(l.n, "job")}` : ""}</span>
    </a>
  );
}

export function Road({ d }: { d: MoneyBoard }) {
  const lead = d.lead?.currency ?? "GBP";
  const banked: By = {};
  const asked: By = {}; const going: By = {};
  for (const p of d.payouts) {
    const to = p.state === "settled" ? banked : p.state === "requested" ? asked : p.state === "sent" ? going : null;
    if (to) to[p.currency] = (to[p.currency] ?? 0n) + p.amount;
  }
  const stops: Stop[] = [
    { name: "You owe", kind: "tray", says: "Asked of you, not paid in yet.", tone: TONE.toFund, lines: [{ href: "/money#fund", label: "to pay in", by: d.direction.toFund, n: d.n.toFund }] },
    { name: "Held", kind: "vault", says: "Locked until both sides tick it done.", tone: TONE.paidIn, lines: [
      { href: "/money?list=heldForYouNow#held-for-you", label: "held for your work", by: d.direction.heldForYouNow, n: d.n.heldForYouNow },
      { href: "/money?list=paidInHeld#paid-in", label: "you paid in, held", by: d.direction.paidInHeld, n: d.n.paidInHeld },
    ] },
    // what reaches you is the whole price (the take rate is paid on top by the buyer), what you paid is that and the fee: the stop says which is which
    { name: "Paid", kind: "gate", says: "Released by both ticks. Paid to you is the whole price; paid by you is the price and Pantara's fee on top, or the part a split released and its fee.", tone: TONE.received, lines: [
      { href: "/money?list=paid#settled", label: "paid to you", by: d.direction.received, n: d.n.received },
      { href: "/money?list=paid#settled", label: "paid by you", by: d.direction.paidOut, n: d.n.paidOut },
      { href: "/money?list=paid#settled", label: "released to your balance, being confirmed", by: d.direction.sendingToYou, n: d.n.sendingToYou, exact: true, only: true },
      { href: "/money?list=paid#settled", label: "released to the holder, being confirmed", by: d.direction.sendingFromYou, n: d.n.sendingFromYou, exact: true, only: true },
    ] },
    // paid to you = ready to pay out + payouts asked for + sent to your bank, so each part is named
    { name: "In your bank", kind: "bank", says: "Sent on to an account you named.", tone: TONE.available, lines: [
      { href: "/money?tab=payouts#tabs", label: "ready to pay out", by: Object.fromEntries(Object.entries(d.available).filter(([, v]) => v > 0n)), exact: true },
      { href: "/money?tab=payouts#tabs", label: "you owe after a chargeback", by: Object.fromEntries(Object.entries(d.available).filter(([, v]) => v < 0n).map(([c, v]) => [c, -v])), exact: true, only: true }, // 27 M-7
      { href: "/money?tab=payouts#tabs", label: "payout requested", by: asked, exact: true, only: true },
      { href: "/money?tab=payouts#tabs", label: "payout on its way to your bank", by: going, exact: true, only: true },
      { href: "/money?tab=payouts#tabs", label: "sent to your bank", by: banked },
    ] },
  ];
  const shown = stops.map((s) => s.lines.filter((l) => !l.only || nonzero(l.by).length > 0));
  // coins read the lead currency alone, the stop's largest line (never a sum), log-scaled to five at the fullest stop
  const leadOf = shown.map((ls) => ls.reduce((m, l) => { const v = l.by[lead] ?? 0n; return v > m ? v : m; }, 0n));
  const top = Math.log1p(Number(leadOf.reduce((m, v) => (v > m ? v : m), 0n)));
  const coins = leadOf.map((v) => (v > 0n && top > 0 ? Math.max(1, Math.ceil((5 * Math.log1p(Number(v))) / top)) : 0));
  const firstCoin = coins.map((_, i) => coins.slice(0, i).reduce((a, b) => a + b, 0));
  const furthest = shown.reduce((f, ls, i) => (ls.some((l) => nonzero(l.by).length > 0) ? i : f), -1);
  const held = [...d.paidInHeld, ...d.heldForYouNow];
  const lamps = { buyer: held.some((h) => (h.ticked_by ?? []).includes(h.payer_company_id)), seller: held.some((h) => !!h.payee_company_id && (h.ticked_by ?? []).includes(h.payee_company_id)), call: held.length > 0 };
  return (
    <div className="mvl-stage">
      <VaultDefs />
      <ol aria-label="Where your money is, from paying in to your bank" className="mvl-line grid gap-3 xl:gap-4 grid-cols-1 xl:grid-cols-4">
        {stops.map((s, i) => (
          <li key={s.name} className="mvl-st relative grid min-w-0 text-ink" style={{ "--i": i } as React.CSSProperties}>
            {i < stops.length - 1 && <><span className="mvl-run-h"><Pipe dir="h" gold={i < furthest} /></span><span className="mvl-run-v"><Pipe dir="v" gold={i < furthest} /></span></>}
            <span aria-hidden className="mvl-art"><StationArt kind={s.kind} lamps={s.kind === "vault" ? lamps : undefined} /><Coins n={coins[i] ?? 0} from={firstCoin[i] ?? 0} /></span>
            <div className="mvl-plate p-3 sm:p-4 grid gap-2 content-start min-w-0" style={{ boxShadow: `inset 0 3px 0 ${s.tone.solid}, 0 14px 28px -14px rgba(0,0,0,.7)` }}>
              <div className="flex items-center gap-2">
                <span aria-hidden className="w-6 h-6 rounded-full grid place-items-center text-[11.5px] font-bold shrink-0" style={{ background: s.tone.deep, color: s.tone.room }}>{i + 1}</span>
                <span className="font-display font-[800] text-[15px] sm:text-[17px] tracking-[-0.02em] leading-tight" style={{ color: s.tone.deep }}>{s.name}</span>
              </div>
              <p className="text-[12px] sm:text-[12.5px] text-ink-2 leading-[1.35]">{s.says}</p>
              {(shown[i] ?? []).map((l, j) => <Figure key={l.label} l={l} lead={lead} big={j === 0} />)}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
