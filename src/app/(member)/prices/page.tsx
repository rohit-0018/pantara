import { fmtDate, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt, toMinor } from "@/core/money";
import { stats, jobsBehind, movement, viewsOf, alertsOf } from "@/modules/prices/queries";
import { consensusDoor, priceBoard, settledPrices } from "@/modules/prices/consensus-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Door } from "@/modules/prices/ui/Door";
import { Board } from "@/modules/prices/ui/Board";
import { Spread } from "@/modules/prices/ui/Spread";
import { Figures } from "@/modules/prices/ui/Figures";
import { PRoom, H, Label, Area, Money, Chip } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { saveViewAction, deleteViewAction, setAlertAction, removeAlertAction } from "@/app/_actions/prices";

export const metadata = { title: "Prices" };

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };

const METRIC: Record<string, string> = { p50: "median price", p25: "lower quartile", p75: "upper quartile", n: "settled jobs" };
const panel = "rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0";

export default async function Prices({ searchParams }: { searchParams: Promise<SP> }) {
  let sp = await searchParams;
  const actor = await viewer();
  const [fields, views, alerts] = await Promise.all([fieldCatalogue(), actor?.companyId ? viewsOf(actor.companyId) : [], actor?.companyId ? alertsOf(actor.companyId) : []]);
  const saved = sp.view ? views.find((v) => v.id === sp.view) : null;
  if (saved) sp = { ...(saved.params as SP), view: sp.view };
  const params = { field: sp.field?.slice(0, 8), days: sp.days ? Number(sp.days) : undefined, sizeMin: sp.min ? toMinor(sp.min) ?? undefined : undefined, sizeMax: sp.max ? toMinor(sp.max) ?? undefined : undefined, currency: sp.currency };
  const [rows, behind, moves, door, board, prices] = await Promise.all([
    stats(params), sp.field ? jobsBehind(sp.field, params) : [], sp.field ? movement(sp.field, sp.currency ?? "GBP") : [],
    consensusDoor(params), priceBoard(params.currency ?? "GBP"), settledPrices(params),
  ]);
  // every saved view is answered on open, not only when clicked (SPEC §Prices · 6): one line per view, its first three fields
  const answered = !sp.field && !sp.view ? await Promise.all(views.slice(0, 5).map(async (v) => ({ v, rows: (await stats(v.params as Parameters<typeof stats>[0])).slice(0, 3) }))) : [];
  const tz = actor?.settings ?? DEFAULT_FMT;
  const qs = (f: string) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, field: f, view: undefined })) if (v) u.set(k, String(v)); return `/prices?${u}#field`; };
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const solidOf = Object.fromEntries(fields.map((f) => [f.id, f.hue_solid]));
  const figured = rows.map((r) => ({ ...r, solid: solidOf[r.fieldId] ?? r.hue.deep }));
  const focus = sp.field ? figured.find((r) => r.fieldId === sp.field) : undefined;
  const fieldName = sp.field ? fields.find((f) => f.id === sp.field)?.name ?? sp.field : null;
  const best = figured.filter((r) => !r.thin).sort((a, b) => b.n - a.n)[0];

  return (
    <div className="grid gap-8 pt-2">
      <Door
        exportHref={`/prices/export?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`}
        act={actor?.companyId ? { label: "Price a job from this", href: best ? `/jobs/new?price=${(Number(best.p50) / 100).toFixed(2)}&field=${best.fieldId}` : "/jobs/new" } : undefined}
        figures={[
          { figure: door.settled, label: `settlements in the distribution, all confirmed here, in ${door.currency}` },
          { figure: door.open, label: "unclaimed right now" },
          { figure: door.fields - door.figured, label: "open fields with no figure yet" },
        ]}
        ways={[
          { href: "#figures", name: "What a field pays", figure: <>{door.figured} of {door.fields}</>, label: "fields with a figure", accent: "var(--color-brand)" },
          { href: "#board", name: "Where the market is", figure: board.grand.n, label: "settled in twelve months", accent: "var(--color-d-it)" },
          { href: "#views", name: "Your saved views", figure: views.length, label: "saved", accent: "var(--color-d-fe)" },
          { href: "#alerts", name: "Your alerts", figure: alerts.length, label: "watching a figure", accent: "var(--color-delivered)" },
        ]}
      />

      <PRoom id="views" className="grid gap-4 scroll-mt-20">
        <H sub="Narrow every figure on this page. Save the conditions to have them answered each time you open Prices.">Conditions</H>
        <form method="get" className="grid gap-2 sm:grid-cols-2 md:grid-cols-[repeat(5,minmax(0,1fr))_auto] items-end">
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">All fields</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Select name="days" defaultValue={sp.days ?? "365"} aria-label="Period"><option value="30">30 days</option><option value="90">90 days</option><option value="365">a year</option><option value="730">two years</option></Select>
          <Input name="min" defaultValue={sp.min ?? ""} placeholder="Min size" inputMode="decimal" aria-label="Minimum size" /><Input name="max" defaultValue={sp.max ?? ""} placeholder="Max size" inputMode="decimal" aria-label="Maximum size" />
          <Select name="currency" defaultValue={sp.currency ?? actor?.settings.currency ?? "GBP"} aria-label="Currency">{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select>
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Apply</button>
        </form>
        {actor?.companyId && (
          <div className="flex gap-2 flex-wrap items-end text-[12.5px]">
            <ActForm gate={gate()} action={saveViewAction} submit="Save these conditions" tone="line" follow={false} className="flex gap-2 items-end flex-wrap">
              {Object.entries({ field: sp.field, days: sp.days, min: sp.min, max: sp.max, currency: sp.currency }).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
              <Field label="Name"><Input name="name" required maxLength={80} className="py-1.5" /></Field>
            </ActForm>
            {views.map((v) => <span key={v.id} className="flex items-center gap-1"><Chip href={`/prices?view=${v.id}`} active={sp.view === v.id}>{v.name}</Chip><ActForm gate={gate()} action={deleteViewAction} submit="×" tone="line" follow={false}><input type="hidden" name="viewId" value={v.id} /></ActForm></span>)}
          </div>
        )}
        {answered.length > 0 && (
          <div className="grid gap-2">
            <Label>Your saved views, answered now</Label>
            <div className="grid gap-1.5 text-[13px]">{answered.map(({ v, rows: vr }) => (
              <div key={v.id} className="rounded-[14px] bg-sunk px-3.5 py-2.5 flex gap-x-3 gap-y-1 flex-wrap items-center">
                <Link className="font-semibold underline" href={`/prices?view=${v.id}`}>{v.name}</Link>
                {vr.length === 0 ? <span className="text-ink-3">nothing settled in it yet</span> : vr.map((r) => <span key={r.fieldId} className="text-ink-2">{r.fieldName}: {r.thin ? `${r.n} settled job${r.n === 1 ? "" : "s"} so far; three are needed to say` : <><Money minor={r.p50!} currency={r.currency} size={13} /> median of {r.n}</>}</span>)}
              </div>
            ))}</div>
          </div>
        )}
      </PRoom>

      <Board b={board} hrefFor={qs} />

      {rows.length === 0 ? <EmptyState title="Nothing settled in this view yet" what="Figures appear when real work is confirmed by both sides. Nothing here is estimated." next={{ label: "Open the market", href: "/market" }} /> : (
        <>
          <Spread rows={figured} prices={prices} hrefFor={qs} />
          <section id="figures" className="grid gap-4 scroll-mt-20">
            <H sub="Every figure names its sample. Under three settled jobs a field says so instead of guessing.">What a field pays</H>
            <Figures rows={figured} hrefFor={qs} member={!!actor?.companyId} active={sp.field} />
          </section>
        </>
      )}

      {sp.field && (
        <section id="field" className="grid gap-3.5 md:grid-cols-2 items-start scroll-mt-20">
          <div className={panel}>
            <Label>The jobs behind the figure · {behind.length}</Label>
            {behind.length === 0 ? <p className="text-[13px] text-ink-3">None settled in this view.</p> : (
              <ul className="grid gap-0">{behind.map((j) => (
                <li key={j.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 items-baseline py-2 border-t border-line-2 text-[13px]">
                  <Link href={`/jobs/${j.code}`} className="font-mono text-[11.5px] font-semibold hover:underline">{j.code}</Link>
                  <span className="min-w-0"><Link className="hover:underline truncate block" href={`/jobs/${j.code}`}>{j.title}</Link><span className="text-[11.5px] text-ink-3">{j.holder_name} for {j.poster_name}{j.confirmed_at && <> · {fmtDate(j.confirmed_at, tz)}</>}</span></span>
                  <Money minor={j.price} currency={j.currency} size={13} />
                </li>
              ))}</ul>
            )}
          </div>
          <div className={panel}>
            <Label>Movement · daily snapshots{fieldName ? ` · ${fieldName}` : ""}</Label>
            {moves.length === 0 ? <p className="text-[13px] text-ink-3">No snapshot yet; one is written when work settles and each night.</p> : (
              <>
                <Area points={moves.map((m) => Number(m.p50 ?? 0n) / 100)} hue={focus?.solid ?? "var(--color-brand)"} height={80}
                  note={<><span>{fmtDate(moves[0]!.day, tz)}</span><span>{fmtDate(moves[moves.length - 1]!.day, tz)}</span></>} />
                <ul tabIndex={0} aria-label="Daily snapshots" className="grid gap-0.5 text-[12.5px] text-ink-2 max-h-[180px] overflow-y-auto">{moves.slice().reverse().map((m) => <li key={String(m.day)}>{fmtDate(m.day, tz)} · median {m.p50 !== null ? fmt(m.p50, m.currency) : "—"} · {m.n} jobs</li>)}</ul>
              </>
            )}
            {actor?.companyId && (
              <ActForm gate={gate()} action={setAlertAction} submit="Tell me" tone="line" follow={false} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                <input type="hidden" name="fieldId" value={sp.field} /><input type="hidden" name="currency" value={sp.currency ?? "GBP"} />
                <Field label="When the"><Select name="metric" defaultValue="p50"><option value="p50">median</option><option value="p25">p25</option><option value="p75">p75</option></Select></Field>
                <Field label="goes"><Select name="direction"><option value="above">above</option><option value="below">below</option></Select></Field>
                <Field label="Threshold"><Input name="threshold" inputMode="decimal" required /></Field>
              </ActForm>
            )}
          </div>
        </section>
      )}

      {actor?.companyId && (
        <PRoom id="alerts" tone="sunk" className="grid gap-3 scroll-mt-20">
          <H sub="Each is checked when work settles and each night; it tells you once when it crosses.">Your alerts</H>
          {alerts.length === 0 && <p className="text-[13px] text-ink-2">None yet. Open a field above and set one under its movement.</p>}
          <ul className="grid gap-2 md:grid-cols-2">{alerts.map((a) => (
            <li key={a.id} className="rounded-[20px] bg-surface p-4 grid gap-2 text-[13px]">
              <span><b>{a.field_name}</b> {METRIC[a.metric] ?? a.metric} {a.direction} {fmt(a.threshold, a.currency)}</span>
              <span className="flex gap-2 flex-wrap items-center text-ink-2">{a.last_value !== null && <span>now {fmt(a.last_value, a.currency)}</span>}{a.last_fired_at && <Chip tone="quiet" className="min-h-6 px-2.5 text-[11.5px]">fired {fmtDate(a.last_fired_at, tz)}</Chip>}</span>
              <ActForm gate={gate()} action={removeAlertAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="alertId" value={a.id} /></ActForm>
            </li>
          ))}</ul>
        </PRoom>
      )}
    </div>
  );
}
