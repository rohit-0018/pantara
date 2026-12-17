// The work card (Checklist 78-79, design/58): fields of work, what they sell and at what price, licences, past work with receipts, what
// clients wrote, the trust score and the badges, each line as its owner lets this viewer see it; and the editor for its owner. Server components.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { fmtDate, type Fmt } from "@/core/when";
import { CURRENCIES } from "@/core/money";
import { AUDIENCES, AUDIENCE_LABEL, type Audience } from "@/modules/accounts/cards";
import { setWorkCardAction, addOfferAction, removeOfferAction } from "@/app/_actions/life";
import { WORK_LINES, UNITS, type WorkCard as Card, type WorkLine } from "../work-card";

const chip = "inline-flex items-center h-7 px-3 rounded-full text-[12.5px] font-semibold bg-sunk text-ink-2";
const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";

export function WorkCard({ card, tz }: { card: Card; tz: Fmt }) {
  const row = (label: string, body: React.ReactNode) => <div className="grid gap-1"><h3 className="text-[12px] font-semibold text-ink-3">{label}</h3>{body}</div>;
  const empty = <p className="text-[13px] text-ink-3">Nothing yet.</p>;
  return (
    <section aria-label="Work card" className="grid gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold text-ink">Work card</h2>
        <span className="flex flex-wrap items-center gap-1.5">
          {card.identity && <span className={chip}>Identity checked</span>}
          {card.score !== null && <span className={chip} title="Their company's Trust Score">Trust Score {card.score}</span>}
          {card.badges?.accreditedRaiser && <span className={chip}>Accredited raiser</span>}
          {card.badges?.investor && <span className={chip}>{card.badges.investor === "gold" ? "Investor Pro" : "Investor"}</span>}
          {card.lifeHref && <Link href={card.lifeHref} className="text-[12.5px] font-semibold underline underline-offset-2">Pantara Life card</Link>}
        </span>
      </div>
      {card.fields && row("Fields of work", card.fields.length ? <span className="flex flex-wrap gap-1.5">{card.fields.map((f) => <span key={f.id} className={chip}>{f.name}</span>)}</span> : empty)}
      {card.sells && row("What they sell", card.sells.length || card.smallestJob ? <ul className="grid gap-0.5 text-[13.5px]">{card.sells.map((o) => <li key={o.id}><b className="font-semibold">{o.title}</b> · {o.price} {o.unit}</li>)}{card.smallestJob && <li className="text-ink-2">Smallest job they take: {card.smallestJob}</li>}</ul> : empty)}
      {card.licences && card.licences.length > 0 && row("Licences", <span className="flex flex-wrap gap-1.5">{card.licences.map((l) => <span key={`${l.kind}${l.number}`} className={chip}>{l.kind.toUpperCase()} {l.number}</span>)}</span>)}
      {card.pastWork && row("Past work", card.pastWork.length ? <ul className="grid gap-1 text-[13.5px]">{card.pastWork.map((w) => <li key={w.code} className="flex flex-wrap justify-between gap-2"><span><Link href={`/jobs/${w.code}`} className="font-semibold hover:underline">{w.title}</Link> <span className="text-ink-3">for {w.client}{w.confirmedAt ? ` · ${fmtDate(w.confirmedAt, tz)}` : ""}</span></span><Link href={w.receipt} className="text-[12.5px] underline underline-offset-2">Receipt</Link></li>)}</ul> : empty)}
      {card.clientsWrote && card.clientsWrote.length > 0 && row("What clients wrote", <ul className="grid gap-1.5">{card.clientsWrote.map((n) => <li key={n.code} className="text-[13.5px]"><q className="text-ink">{n.note}</q> <span className="text-ink-3">· {n.client}</span></li>)}</ul>)}
      {card.mine && <Link href="/settings/work-card" className="justify-self-start text-[12.5px] font-semibold underline underline-offset-2">Choose who sees each line</Link>}
    </section>
  );
}

export function WorkCardEditor({ shown, offers }: { shown: Record<WorkLine, Audience>; offers: { id: string; title: string; price: string; unit: string }[] }) {
  return (
    <div className="grid gap-5 max-w-[760px]">
      <section aria-labelledby="wcs-h" className="grid gap-3 rounded-[20px] border border-line p-5 md:p-6">
        <h2 id="wcs-h" className="text-[17px] font-semibold text-ink">Who sees each line</h2>
        <ActForm action={setWorkCardAction} submit="Save" keep className="grid gap-2">
          {WORK_LINES.map((l) => (
            <label key={l.key} className="flex items-center justify-between gap-3 text-[13.5px]">{l.label}
              <select name={`shown.${l.key}`} defaultValue={shown[l.key]} className={field}>{AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE_LABEL[a]}</option>)}</select>
            </label>
          ))}
        </ActForm>
        <p className="text-[12px] text-ink-3">Your company&apos;s record decides first: a line it keeps from someone stays kept.</p>
      </section>
      <section aria-labelledby="wco-h" className="grid gap-3 rounded-[20px] border border-line p-5 md:p-6">
        <h2 id="wco-h" className="text-[17px] font-semibold text-ink">What you sell</h2>
        {offers.length > 0 && <ul className="grid gap-1.5">{offers.map((o) => (
          <li key={o.id} className="flex items-center justify-between gap-2 rounded-[10px] border border-line px-3 py-2 text-[13.5px]"><span><b className="font-semibold">{o.title}</b> · {o.price} {UNITS[o.unit as keyof typeof UNITS] ?? o.unit}</span>
            <ActForm action={removeOfferAction} submit="Take off" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="offerId" value={o.id} /></ActForm></li>
        ))}</ul>}
        <ActForm action={addOfferAction} submit="Add" tone="line" follow={false} className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto]">
          <input name="title" required minLength={2} maxLength={120} placeholder="A logo and brand guide" aria-label="What you sell" className={field} />
          <input name="price" required inputMode="decimal" placeholder="250" aria-label="Price" className={field} />
          <select name="currency" defaultValue="GBP" aria-label="Currency" className={field}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select name="unit" defaultValue="job" aria-label="Per" className={field}>{Object.entries(UNITS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </ActForm>
      </section>
    </div>
  );
}
