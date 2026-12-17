// The offers on an open job, for its poster, as one decision (pantara1 brick "N people have offered to fill this"; SPEC §A job · 5):
// each company's terms said against the job's own price and date, with its standing, and Accept on each. Accepting one makes it the
// holder and closes every other offer, whose companies are told it is taken (closeWaiting, 27 S-8).
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { Label } from "@/ui/proto";
import { decideCounterOfferAction } from "@/app/_actions/jobs";
import { Card, Mark } from "./parts";
import { Faced } from "@/ui/FaceName";

type Offer = { id: string; price: bigint | null; currency: string; deadline: Date | null; note: string | null; by_company_id: string; by_name: string; by_handle: string; by_face?: string | null };
const DAY = 86_400_000;

/** "£1,800 over your price, 7 days past it": the offer said against what was posted. */
export function againstPosted(o: Pick<Offer, "price" | "deadline">, job: { price: bigint; currency: string; deadline: Date | null }) {
  const d = o.price === null ? 0n : o.price - job.price;
  if (o.price === null && o.deadline === null) return "Asks to take it as posted: your price, your date."; // an ask (0082)
  const money = d === 0n ? "Your price" : `${fmt(d < 0n ? -d : d, job.currency)} ${d > 0n ? "over" : "under"} your price`;
  if (!o.deadline || !job.deadline) return `${money}, ${o.deadline ? "with a date of their own" : "your date"}.`;
  const days = Math.round((o.deadline.getTime() - job.deadline.getTime()) / DAY);
  return `${money}, ${days === 0 ? "your date" : `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days > 0 ? "past" : "inside"} it`}.`;
}

export function OfferBoard({ offers: given, job, stats, gate, tz, picks = [], notReady = null }: {
  offers: Offer[]; job: { price: bigint; currency: string; deadline: Date | null; field_name: string | null };
  stats: Map<string, { score: number | null; inField: number }>; gate: { ok: true } | { ok: false; why: string }; tz: Fmt | string;
  /** Pantara AI's shortlist, best first, each with why (Checklist 59.2) */ picks?: { offerId: string; rank: number; reasons: string[] }[];
  /** what holds the job back from reaching a person (Checklist 52), said before anyone is approved */ notReady?: string | null;
}) {
  if (given.length === 0) return null;
  const rank = (id: string) => picks.find((p) => p.offerId === id)?.rank ?? 999;
  const offers = [...given].sort((a, b) => rank(a.id) - rank(b.id));
  return (
    <Card id="offers" tabIndex={-1} className="grid gap-0 p-0 overflow-hidden scroll-mt-24">
      <div className="px-5 pt-4 pb-3 grid gap-1.5">
        <Label>{offers.length === 1 ? "1 company asks to take this" : `${offers.length} companies ask to take this`}</Label>
        <p className="text-[12.5px] text-ink-2 leading-[1.45]">You make one decision here. Accepting one gives them the job at their terms and closes the rest; each of the others is told it was taken.{picks.length ? " Pantara AI put them in the order it would pick, and says why." : ""}</p>
        {notReady && <p role="note" className="text-[12.5px] font-semibold text-disputed-deep leading-[1.45]">{notReady} <a href="#ready" className="underline underline-offset-2">See what is missing</a></p>}
      </div>
      {offers.map((o) => {
        const s = stats.get(o.by_company_id);
        const price = o.price ?? job.price;
        return (
          <div key={o.id} className="grid gap-2 px-5 py-4 border-t border-line">
            <div className="flex items-start justify-between gap-3">
              <Link href={`/record/${o.by_handle}`} className="flex items-center gap-2 min-w-0 hover:underline"><Mark name={o.by_name} size={22} /><b className="text-[14px] truncate"><Faced face={o.by_face}>{o.by_name}</Faced></b></Link>
              <b className="font-display text-[18px] tracking-[-0.02em] tabular-nums shrink-0">{fmt(price, job.currency)}</b>
            </div>
            <p className="text-[12px] text-ink-3">{o.deadline ? `By ${fmtDate(o.deadline, tz)}` : job.deadline ? `By your date, ${fmtDate(job.deadline, tz)}` : "No deadline"} · {s?.inField ?? 0} confirmed in {job.field_name ?? "this field"} · {s?.score != null ? `score ${s.score}` : "score not shown to you"}</p>
            {(() => { const pk = picks.find((p) => p.offerId === o.id); return pk && pk.reasons.length ? <p className="text-[12.5px] text-ink-2 leading-[1.45]">{pk.rank === 1 && <b className="inline-flex items-center h-5 px-2 mr-1.5 rounded-full text-[11px] font-semibold bg-brand text-[#1b1420]">Pantara AI&rsquo;s pick</b>}<span className="sr-only">Why: </span>{pk.reasons.join(" · ")}</p> : null; })()}
            <p className="text-[13px] font-semibold">{againstPosted(o, job)}</p>
            {o.note && <p className="text-[13px] text-ink-2 leading-[1.45]">&ldquo;{o.note}&rdquo;</p>}
            <div className="flex gap-2 flex-wrap">
              <ActForm gate={gate} action={decideCounterOfferAction} submit={o.price === null && o.deadline === null ? "Approve them" : "Accept this one"} tone="dark" className="[&>div]:mt-0"
                confirm={`Give the job to ${o.by_name} at ${fmt(price, job.currency)}${o.deadline ? `, by ${fmtDate(o.deadline, tz)}` : ""}? The other offers close.`}>
                <input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="accept" />
              </ActForm>
              <ActForm gate={gate} action={decideCounterOfferAction} submit="Refuse" tone="line" className="[&>div]:mt-0"><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="refuse" /></ActForm>
            </div>
          </div>
        );
      })}
    </Card>
  );
}
