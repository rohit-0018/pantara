// One view of Money (legacy money/[view]/page.tsx): the way back, every view with its count, the figure and what it means, then the
// jobs behind it as tiles. The four states, what it is paid in, how the last payment split, and what is still to come.
import Link from "next/link";
import { H, Chip, Empty } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import { isMoneyState, MONEY_STATES, type HoldRow } from "../../queries";
import { paidPick } from "../HoldList";
import { STATE_META, stateTiles, outsideTiles } from "./reasons";
import { Figs, TileGrid, type TileRow } from "./Tiles";
import { stateBy, MORE_VIEWS } from "./Stands";
import { PaidInWhat } from "./PaidInWhat";
import { Cascade } from "./Cascade";
import { MONEY_HUE, plural } from "./tones";
import { VaultDefs, VaultDoor } from "./Vault";

export const MONEY_VIEWS = [...MONEY_STATES, ...MORE_VIEWS.map((v) => v.id)] as const;
export type MoneyViewId = (typeof MONEY_VIEWS)[number];
export const isMoneyView = (x: unknown): x is MoneyViewId => typeof x === "string" && (MONEY_VIEWS as readonly string[]).includes(x);
const OTHER = {
  assets: { name: "Paid in what", title: "Each currency on its own", fact: "Money in one currency is never added to money in another. Each card holds that currency's four states." },
  cascade: { name: "The cascade", title: "Where one settlement went", fact: "The most recent hold of yours that released, part by part: to the holder, Pantara's fee, and anything a split sent back." },
  pending: { name: "Still to come", title: "Promised, frozen, or on its way", fact: "Work paid outside Pantara, money behind a dispute, releases being confirmed and refunds on their way back." },
} as const;

const holdTiles = (rows: HoldRow[], why: (h: HoldRow) => string, amount: (h: HoldRow) => bigint = (h) => h.amount): TileRow[] =>
  rows.map((h) => ({ key: h.id, code: h.code, title: h.title, jobState: h.job_state, amount: amount(h), currency: h.currency, why: why(h), jobId: h.job_id }));

export function MoneyView({ view, d, s }: { view: MoneyViewId; d: MoneyBoard; s: MoneyStates }) {
  const pending = {
    outside: outsideTiles(s.outside),
    frozen: holdTiles(d.frozen, () => "Frozen while the dispute runs; an operator decides"),
    sending: holdTiles(d.beingSent, (h) => (h.iAmPayer ? "Released to the holder; Pantara is confirming it" : "Released to your balance; Pantara is confirming it"), paidPick),
    refunds: holdTiles(d.refundPendingRows, () => "Refunded; on its way back to you"),
  };
  const count = (v: MoneyViewId) => (isMoneyState(v) ? s.states[v].n : v === "assets" ? d.positions.length : v === "cascade" ? d.cascade?.parts.length ?? 0
    : pending.outside.length + pending.frozen.length + d.n.beingSent + pending.refunds.length);
  const name = (v: MoneyViewId) => (isMoneyState(v) ? STATE_META[v].name : OTHER[v].name);
  const meta = isMoneyState(view) ? STATE_META[view] : OTHER[view];
  const tiles = isMoneyState(view) ? stateTiles(view, s.states[view].rows) : null;
  const front = tiles?.[0] ?? null;
  const f = { ...d.fields, ...s.fields };
  const heldRows = view === "held" ? s.states.held.rows : null;
  const vault = heldRows && {
    seal: heldRows.some((h) => h.state === "frozen" || h.job_state === "disputed"),
    lamps: { buyer: heldRows.some((h) => (h.ticked_by ?? []).includes(h.payer_company_id)), seller: heldRows.some((h) => !!h.payee_company_id && (h.ticked_by ?? []).includes(h.payee_company_id)), call: heldRows.length > 0 },
  };
  return (
    <div className="grid gap-6 pt-2">
      <nav aria-label="Breadcrumb" className="text-[13.5px] text-ink-2"><Link href="/money" className="font-semibold underline underline-offset-2">Money</Link> <span aria-hidden>›</span> <span aria-current="page">{name(view)}</span></nav>
      <nav aria-label="Money views" className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {MONEY_VIEWS.map((v) => <Chip key={v} href={`/money/${v}`} active={v === view} slide="money-view" scroll count={count(v)} className="shrink-0">{name(v)}</Chip>)}
      </nav>
      {/* the money hue's room, flat, with a hairline ring in the hue (Kirill's review 2026-11-22: no decorative gradients) */}
      <header className="rounded-[28px] p-5 md:p-7 grid gap-3" style={{ background: MONEY_HUE.room, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${MONEY_HUE.solid} 30%, transparent)` }}>
        <div className="flex items-center gap-3 flex-wrap">
          {vault ? <span aria-hidden className="mvl-face"><VaultDefs /><VaultDoor glass seal={vault.seal} lamps={vault.lamps} /></span>
            : <span aria-hidden className="w-9 h-9 rounded-full grid place-items-center font-display font-[800] text-[16px]" style={{ background: MONEY_HUE.solid, color: "#1b1420" /* ink on a solid colour is the literal: the night's ink is white */ }}>£</span>}
          {isMoneyState(view) ? <span className="font-display"><Figs by={stateBy(d, s, view)} order={d.currencies} size={48} tone={STATE_META[view].tone.deep} /></span>
            : <span className="font-display font-[800] text-[40px] tracking-[-0.03em] leading-none">{count(view)}</span>}
          <span className="text-[13px] text-ink-2">{isMoneyState(view) ? `across ${plural(s.states[view].n, "job")}` : view === "assets" ? plural(d.positions.length, "currency", "currencies") : view === "cascade" ? "parts of one payment" : "rows with a condition or a date"}</span>
        </div>
        <h1 className="font-display font-[800] text-[26px] md:text-[34px] tracking-[-0.04em] leading-[1.02]">{meta.title}</h1>
        <p className="text-[15px] leading-[1.45] max-w-[62ch]">{meta.fact}</p>
        {isMoneyState(view) && (front ? <ButtonLink href={`/jobs/${front.code}`} className="justify-self-start">Open the one at the front</ButtonLink> : <ButtonLink href="/market" className="justify-self-start">Find work that pays</ButtonLink>)}
      </header>
      {tiles && (tiles.length === 0 ? <Empty title={`Nothing ${name(view).toLowerCase()}`}>{STATE_META[view as keyof typeof STATE_META].fact}</Empty> : <>
        <TileGrid tiles={tiles} fields={f} wide />
        {s.states[view as keyof typeof STATE_META].n > tiles.length && <p className="text-[13px] text-ink-3">The largest {tiles.length} of {s.states[view as keyof typeof STATE_META].n}. The lists on Money page through every one.</p>}
      </>)}
      {view === "assets" && (d.positions.length ? <PaidInWhat d={d} /> : <Empty title="Nothing is in play yet">When a job of yours has a hold, its currency is here with its four states.</Empty>)}
      {view === "cascade" && <Cascade c={d.cascade} />}
      {view === "pending" && (count("pending") === 0 ? <Empty title="Nothing still to come">Nothing of yours is paid outside Pantara, frozen, being confirmed or on its way back.</Empty> : (
        <div className="grid gap-7">
          {([["Paid outside Pantara", pending.outside, "Pantara sees the work, never the payment."], ["Frozen", pending.frozen, "Held behind a dispute until an operator decides."], ["Being confirmed", pending.sending, "Both ticked and released; an operator records the transfer."], ["On its way back to you", pending.refunds, "Refunded; the transfer back is being sent."]] as const)
            .filter(([, t]) => t.length > 0).map(([title, t, sub]) => (
              <section key={title} className="grid gap-3"><H sub={sub}>{title}</H><TileGrid tiles={[...t]} fields={f} wide /></section>
            ))}
        </div>
      ))}
    </div>
  );
}
