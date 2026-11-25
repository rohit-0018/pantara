import { fmtDate, DEFAULT_FMT } from "@/core/when";
import { Amount } from "@/ui/Approx";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt, toMinor, toDecimalString } from "@/core/money";
import { stats, jobsBehind, movement, viewsOf, alertsOf } from "@/modules/prices/queries";
import { consensusDoor, priceBoard, settledPrices } from "@/modules/prices/consensus-queries";
import { spOfView, statsOfView } from "@/modules/prices/view-params";
import { fieldCatalogue } from "@/modules/public/queries";
import { Door } from "@/modules/prices/ui/Door";
import { Board } from "@/modules/prices/ui/Board";
import { Spread } from "@/modules/prices/ui/Spread";
import { Figures } from "@/modules/prices/ui/Figures";
import { H, Area, Money, compact } from "@/ui/proto";
import { Conditions } from "@/modules/prices/ui/Conditions";
import { Limits, Jumps } from "@/modules/prices/ui/Limits";
import { ButtonLink, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { setAlertAction, removeAlertAction } from "@/app/_actions/prices";
import { readParams, fieldCode, num } from "@/core/params";

export const metadata = { title: "Prices" };

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };

const METRIC: Record<string, string> = { p50: "median price", p25: "lower quartile", p75: "upper quartile", n: "settled jobs" };
// the house's panel (2026-11-25): the surface with a hairline; a panel's title in the body face, its lists cut by hairlines
const cell = "bg-surface p-5 md:p-6 grid gap-4 content-start min-w-0";
const title = "text-[15px] font-semibold text-ink";
const list = "grid gap-px rounded-[16px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]";

export default async function Prices({ searchParams }: { searchParams: Promise<SP> }) {
  let sp = await readParams(searchParams);
  const actor = await viewer();
  const [fields, views, alerts] = await Promise.all([fieldCatalogue(), actor?.companyId ? viewsOf(actor.companyId) : [], actor?.companyId ? alertsOf(actor.companyId) : []]);
  const saved = sp.view ? views.find((v) => v.id === sp.view) : null;
  if (saved) sp = { ...spOfView(saved.params), view: sp.view }; // the size is stored in minor units as sizeMin/sizeMax (P4-4)
  sp = { ...sp, field: fieldCode(sp.field) }; // an unknown shape of field code is no filter, not a fault
  const params = { field: sp.field, days: num(sp.days), sizeMin: sp.min ? toMinor(sp.min) ?? undefined : undefined, sizeMax: sp.max ? toMinor(sp.max) ?? undefined : undefined, currency: sp.currency };
  const [rows, behind, moves, door, board, prices] = await Promise.all([
    stats(params, actor), sp.field ? jobsBehind(sp.field, params, actor) : { jobs: [] }, sp.field ? movement(sp.field, sp.currency ?? "GBP") : [],
    consensusDoor(params, actor), priceBoard(params, actor), settledPrices(params, actor), // only jobs this member may see (24 E-6)
  ]);
  // every saved view is answered on open, not only when clicked (SPEC §Prices · 6): one line per view, its first three fields
  // an alert's "now" is read here with the headline's own computation (stats, this member, 365 days), not the value the hourly check
  // last stored: the headline said £500 while the alert beside it said £650 (26 C-4)
  const alertNow = new Map(await Promise.all([...new Set(alerts.map((a) => a.currency))].map(async (c) => [c, await stats({ currency: c, days: 365 }, actor)] as const)));
  const nowOf = (a: (typeof alerts)[number]) => { const r = alertNow.get(a.currency)?.find((x) => x.fieldId === a.field_id); return r && !r.thin ? (r[a.metric as "p50" | "p25" | "p75"] ?? null) : null; };
  const answered = !sp.field && !sp.view ? await Promise.all(views.slice(0, 20).map(async (v) => ({ v, rows: (await stats(statsOfView(v.params), actor)).slice(0, 3) }))) : [];
  const tz = actor?.settings ?? DEFAULT_FMT;
  const qs = (f: string) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, field: f, view: undefined })) if (v) u.set(k, String(v)); return `/prices?${u}#field`; };
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const solidOf = Object.fromEntries(fields.map((f) => [f.id, f.hue_solid]));
  const figured = rows.map((r) => ({ ...r, solid: solidOf[r.fieldId] ?? r.hue.deep }));
  const focus = sp.field ? figured.find((r) => r.fieldId === sp.field) : undefined;
  const fieldName = sp.field ? fields.find((f) => f.id === sp.field)?.name ?? sp.field : null;
  const best = figured.filter((r) => !r.thin).sort((a, b) => b.n - a.n)[0];

  const currency = params.currency ?? "GBP";
  const withData = new Set(figured.map((r) => r.fieldId));
  return (
    <div className="grid gap-7 pt-2">
      <Door
        lead={best && best.p50 !== null ? { fieldName: best.fieldName, p50: best.p50, currency: best.currency, n: best.n } : null}
        settled={figured.reduce((t, r) => t + r.n, 0) /* this view: field, period and size, the same rows the figures read */} period={`the last ${params.days ?? 365} days`} currency={currency} open={door.open} figured={door.figured} fields={door.fields}
        exportHref={`/prices/export?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`}
        act={actor?.companyId ? (best && best.p50 !== null ? { label: "Price a job from this", href: `/jobs/new?price=${toDecimalString(best.p50)}&field=${best.fieldId}&currency=${best.currency}` /* 27 S-12 */ } : { label: fieldName ? `Post a job in ${fieldName}` : "Post a job", href: sp.field ? `/jobs/new?field=${sp.field}` : "/jobs/new" }) : undefined /* no figure, nothing to carry: the button says so */}
      />
      <Jumps figures={rows.length > 0} alerts={!!actor?.companyId} />
      <Conditions sp={sp} fields={fields} withData={withData} views={views} member={!!actor?.companyId} gate={gate} currency={currency /* the currency the figures are read in, said as chosen */} />
      {answered.some((a) => a.rows.some((r) => !r.thin)) && (
        <div className={`arrive ${list} text-[13px]`} style={{ "--delay": "140ms" } as React.CSSProperties}>{answered.filter((a) => a.rows.some((r) => !r.thin)).map(({ v, rows: vr }) => (
          <div key={v.id} className="bg-surface px-4 py-3 flex gap-x-3 gap-y-1 flex-wrap items-center">
            <Link className="font-semibold text-ink hover:underline underline-offset-2" href={`/prices?view=${v.id}`} scroll={false}>{v.name}</Link>
            {vr.filter((r) => !r.thin).map((r) => <span key={r.fieldId} className="text-ink-2">{r.fieldName}: <Money minor={r.p50!} currency={r.currency} size={13} /> median of {r.n}</span>)}
          </div>
        ))}</div>
      )}

      {rows.length > 0 && (
        <>
          <Spread rows={figured} prices={prices} hrefFor={qs} />
          {rows.length > 0 && (
            <section id="figures" className="grid gap-4 scroll-mt-20">
              <H>What a field pays</H>
              <Figures rows={figured} hrefFor={qs} member={!!actor?.companyId} active={sp.field} monthly={Object.fromEntries(board.rows.map((r) => [r.id, r.cells]))} />
            </section>
          )}
        </>
      )}

      {(rows.length === 0 || sp.field) && (
        <section id="field" className="scroll-rise grid gap-px rounded-[22px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] md:grid-cols-2 scroll-mt-20">
          {rows.length === 0 && (
            <div data-empty="true" className="md:col-span-2 flex flex-wrap items-center gap-x-5 gap-y-4 bg-surface p-5 md:px-6">
              <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[12px]" style={{ background: "var(--tint-brand)", color: "var(--color-brand-ink)" }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19h16" /><path d="M7 15V9M12 15V5M17 15v-4" /></svg>
              </span>
              <div className="grid gap-1 min-w-0 flex-1 basis-[260px]">
                <h2 className="text-[16px] font-semibold text-ink">Nothing settled in this view yet</h2>
                <p className="text-[13px] text-ink-2">Figures appear when real work is confirmed by both sides. Nothing here is estimated.</p>
              </div>
              <ButtonLink href="/market">Open the market</ButtonLink>
            </div>
          )}
          {sp.field && <>
          <div className={cell}>
            <span className={title}>The jobs behind the figure · {behind.jobs.length}</span>
            {behind.jobs.length === 0 ? <p className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-3">None settled in this view.</p> : (
              <ul className={list}>{behind.jobs.map((j) => (
                <li key={j.id} className="bg-surface"><Link href={`/jobs/${j.code}`} className="group grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 items-center px-4 py-3 text-[13px] transition-colors hover:bg-sunk">
                  <span className="min-w-0 grid gap-0.5"><span className="truncate font-medium text-ink">{j.title}</span><span className="truncate text-[12px] text-ink-3">{j.holder_name} for {j.poster_name}{j.confirmed_at && <> · {fmtDate(j.confirmed_at, tz)}</>}</span></span>
                  <Money minor={j.price} currency={j.currency} size={13.5} />
                  <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
                </Link></li>
              ))}</ul>
            )}
          </div>
          <div className={cell}>
            <div className="grid gap-0.5"><span className={title}>How it has moved{fieldName ? ` · ${fieldName}` : ""}</span><span className="text-[12.5px] text-ink-3">Daily snapshots of the median</span></div>
            {moves.length === 0 ? <p className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-3">No snapshot yet; one is written when work settles and each night.</p> : (
              <>
                <Area points={moves.map((m) => Number(m.p50 ?? 0n) / 100)} hue={focus?.solid ?? "var(--color-brand)"} height={80} labels={moves.map((m) => fmtDate(m.day, tz))} prefix={compact(0, moves[0]!.currency).symbol}
                  note={<><span>{fmtDate(moves[0]!.day, tz)}</span><span>{fmtDate(moves[moves.length - 1]!.day, tz)}</span></>} />
                <ul tabIndex={0} aria-label="Daily snapshots" className={`${list} text-[12.5px] max-h-[200px] overflow-y-auto`}>{moves.slice().reverse().map((m) => <li key={String(m.day)} className="flex justify-between gap-3 bg-surface px-4 py-2"><span className="text-ink-2">{fmtDate(m.day, tz)}</span><span className="text-ink tabular-nums">median {m.p50 !== null ? <Amount minor={m.p50} currency={m.currency} /> : "none"} · {m.n} {m.n === 1 ? "job" : "jobs"}</span></li>)}</ul>
              </>
            )}
            {actor?.companyId && (
              <div className="grid gap-3 pt-4 border-t border-line">
              <span className={title}>Tell me when it moves</span>
              <ActForm gate={gate()} action={setAlertAction} submit="Tell me" tone="line" follow={false} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                <input type="hidden" name="fieldId" value={sp.field} /><input type="hidden" name="currency" value={sp.currency ?? "GBP"} />
                <Field plain label="When the"><Select name="metric" defaultValue="p50"><option value="p50">median price</option><option value="p25">lower-quartile price</option><option value="p75">upper-quartile price</option></Select></Field>
                <Field plain label="goes"><Select name="direction"><option value="above">above</option><option value="below">below</option></Select></Field>
                <Field plain label="Threshold"><Input name="threshold" inputMode="decimal" required /></Field>
              </ActForm>
              </div>
            )}
          </div>
          </>}
        </section>
      )}

      <Board b={board} hrefFor={qs} />
      <Limits />

      {actor?.companyId && (
        <section id="alerts" className="scroll-rise grid gap-3.5 scroll-mt-20">
          <H sub="Checked when work settles and each night; you are told once when one crosses.">Your alerts · {alerts.length}</H>
          {alerts.length === 0 ? <p className="rounded-[18px] bg-sunk px-5 py-4 text-[13.5px] text-ink-2">None yet. Choose a field above and set one under how it has moved.</p> : (
            <ul className={`${list} rounded-[20px]`}>{alerts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 flex-wrap bg-surface px-4 py-3 text-[13.5px]">
                <span className="flex items-center gap-3 min-w-0"><span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px] bg-sunk text-ink-2"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg></span><span className="min-w-0"><b className="font-semibold text-ink">{a.field_name}</b> {METRIC[a.metric] ?? a.metric} {a.direction} <Amount minor={a.threshold} currency={a.currency} />{(() => { const now = nowOf(a); return <span className="text-ink-2"> · {now !== null ? `now ${fmt(now, a.currency)}` : "too few settled to say now"}</span>; })()}{a.last_fired_at && <span className="text-ink-2"> · told you {fmtDate(a.last_fired_at, tz)}</span>}</span></span>
                <ActForm gate={gate()} action={removeAlertAction} submit="Remove" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="alertId" value={a.id} /></ActForm>
              </li>
            ))}</ul>
          )}
        </section>
      )}
    </div>
  );
}
