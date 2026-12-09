// The Prices page's side column (2026-12-08), as the Money overview and Societies keep theirs: quiet ringed cards under a small display
// heading. Your alerts, each with where the figure stands now, and a new one for the field the page is read for; your saved views, each
// answered with its first figures.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Amount } from "@/ui/Approx";
import { Money } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { setAlertAction, removeAlertAction } from "@/app/_actions/prices";
import type { alertsOf, stats } from "../queries";
import { SIDE, SIDE_H, COUNT, CHIP } from "./type";
import "./prices.css";

type Gate = () => { ok: true } | { ok: false; why: string };
type Alert = Awaited<ReturnType<typeof alertsOf>>[number] & { /** the figure now, read as the head reads it; null: too few to say */ now: bigint | null };
const METRIC: Record<string, string> = { p50: "Median", p25: "Lower quartile", p75: "Upper quartile" };
/** an ActForm button at the small size, as ButtonLink size="sm" draws it */
const SM = "[&>div]:mt-0 [&_button]:!px-3.5 [&_button]:!py-1.5 [&_button]:!text-[13px]";

export function Alerts({ alerts, gate, tz, field }: { alerts: Alert[]; gate: Gate; tz: Fmt | string; /** the field the page is read for: a new alert is set on it */ field?: { id: string; name: string; currency: string } | null }) {
  return (
    <section id="alerts" aria-labelledby="alerts-h" className={`${SIDE} scroll-mt-20`}>
      <h2 id="alerts-h" className={SIDE_H}>Your alerts <span className={COUNT}>{alerts.length}</span></h2>
      {alerts.length === 0 ? <p className="text-[13.5px] text-ink-2">No alerts</p> : (
        <ul className="grid -mx-2">
          {alerts.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-2 py-2 min-w-0 transition-colors hover:bg-sunk motion-reduce:transition-none">
              <span className="grid gap-1 min-w-0">
                <span className="text-[14px] font-semibold text-ink truncate">{a.field_name}</span>
                <span className="text-[12.5px] text-ink-2">{METRIC[a.metric] ?? a.metric} {a.direction} <Amount minor={a.threshold} currency={a.currency} /></span>
                <span className="flex gap-1.5 flex-wrap">
                  <span className={`${CHIP} bg-sunk ${a.now !== null ? "text-ink" : "text-ink-3"}`}>{a.now !== null ? `now ${fmt(a.now, a.currency)}` : "too few to say"}</span>
                  {a.last_fired_at && <span className={`${CHIP} bg-brand-soft text-brand-ink`}>told you {fmtDate(a.last_fired_at, tz)}</span>}
                </span>
              </span>
              <ActForm gate={gate()} action={removeAlertAction} submit="Remove" tone="line" follow={false} className={SM}><input type="hidden" name="alertId" value={a.id} /></ActForm>
            </li>
          ))}
        </ul>
      )}
      {field && (
        <div className="grid gap-3 pt-4 border-t border-line">
          <h3 className="text-[14px] font-semibold text-ink">New alert · {field.name}</h3>
          <ActForm gate={gate()} action={setAlertAction} submit="Set alert" tone="line" follow={false} className="grid grid-cols-2 gap-2 items-end [&>div:last-child]:col-span-2 [&>div:last-child]:mt-1">
            <input type="hidden" name="fieldId" value={field.id} /><input type="hidden" name="currency" value={field.currency} />
            <div className="col-span-2"><Field label="Figure"><Select name="metric" defaultValue="p50"><option value="p50">Median</option><option value="p25">Lower quartile</option><option value="p75">Upper quartile</option></Select></Field></div>
            <Field label="Goes"><Select name="direction"><option value="above">Above</option><option value="below">Below</option></Select></Field>
            <Field label="Price"><Input name="threshold" inputMode="decimal" required /></Field>
          </ActForm>
        </div>
      )}
    </section>
  );
}

type Answered = { v: { id: string; name: string }; rows: Awaited<ReturnType<typeof stats>> };

/** Every saved view answered on open (SPEC §Prices · 6): its name, then its first three fields' medians with the jobs each is read from. */
export function Views({ answered }: { answered: Answered[] }) {
  const shown = answered.filter((a) => a.rows.some((r) => !r.thin));
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="views-h" className={SIDE}>
      <h2 id="views-h" className={SIDE_H}>Your views <span className={COUNT}>{shown.length}</span></h2>
      <ul className="grid gap-3.5">
        {shown.map(({ v, rows }) => (
          <li key={v.id} className="grid gap-1.5 min-w-0">
            <Link className="text-[14px] font-semibold text-ink hover:underline underline-offset-2 truncate" href={`/prices?view=${v.id}`} scroll={false}>{v.name}</Link>
            <dl className="grid gap-1 text-[13px]">
              {rows.filter((r) => !r.thin).map((r) => (
                <div key={r.fieldId} className="flex items-baseline justify-between gap-3 min-w-0">
                  <dt className="text-ink-2 truncate">{r.fieldName}</dt>
                  <dd className="flex items-baseline gap-1.5 shrink-0"><Money minor={r.p50!} currency={r.currency} size={13.5} weight={700} /><span className="text-[12px] text-ink-3 tabular-nums">from {r.n} {r.n === 1 ? "job" : "jobs"}</span></dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
