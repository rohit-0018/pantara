import { fmtDate, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt, toMinor } from "@/core/money";
import { stats, jobsBehind, movement, viewsOf, alertsOf } from "@/modules/prices/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Figure, Field, Input, Select, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { saveViewAction, deleteViewAction, setAlertAction, removeAlertAction } from "@/app/_actions/prices";

export const metadata = { title: "Prices" };

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };

export default async function Prices({ searchParams }: { searchParams: Promise<SP> }) {
  let sp = await searchParams;
  const actor = await viewer();
  const [fields, views, alerts] = await Promise.all([fieldCatalogue(), actor?.companyId ? viewsOf(actor.companyId) : [], actor?.companyId ? alertsOf(actor.companyId) : []]);
  const saved = sp.view ? views.find((v) => v.id === sp.view) : null;
  if (saved) sp = { ...(saved.params as SP), view: sp.view };
  const params = { field: sp.field?.slice(0, 8), days: sp.days ? Number(sp.days) : undefined, sizeMin: sp.min ? toMinor(sp.min) ?? undefined : undefined, sizeMax: sp.max ? toMinor(sp.max) ?? undefined : undefined, currency: sp.currency };
  const [rows, behind, moves] = await Promise.all([stats(params), sp.field ? jobsBehind(sp.field, params) : [], sp.field ? movement(sp.field, sp.currency ?? "GBP") : []]);
  // every saved view is answered on open, not only when clicked (SPEC §Prices · 6): one line per view, its first three fields
  const answered = !sp.field && !sp.view ? await Promise.all(views.slice(0, 5).map(async (v) => ({ v, rows: (await stats(v.params as Parameters<typeof stats>[0])).slice(0, 3) }))) : [];
  const tz = actor?.settings ?? DEFAULT_FMT;
  const qs = (f: string) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, field: f, view: undefined })) if (v) u.set(k, String(v)); return `/prices?${u}`; };
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>Prices</Display><Lead className="mt-2">What every field of work settles at: the middle, the spread, how fast jobs are taken. Every figure comes from real confirmed jobs and names its sample.</Lead></div>
          <ButtonLink href={`/prices/export?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`} tone="line">Export CSV</ButtonLink>
        </div>
        <form method="get" className="mt-4 grid md:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">All fields</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Select name="days" defaultValue={sp.days ?? "365"} aria-label="Period"><option value="30">30 days</option><option value="90">90 days</option><option value="365">a year</option><option value="730">two years</option></Select>
          <Input name="min" defaultValue={sp.min ?? ""} placeholder="Min size" inputMode="decimal" aria-label="Minimum size" /><Input name="max" defaultValue={sp.max ?? ""} placeholder="Max size" inputMode="decimal" aria-label="Maximum size" />
          <Select name="currency" defaultValue={sp.currency ?? actor?.settings.currency ?? "GBP"} aria-label="Currency">{["GBP", "EUR", "USD", "USDC"].map((c) => <option key={c}>{c}</option>)}</Select>
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Apply</button>
        </form>
        {actor?.companyId && (
          <div className="mt-3 flex gap-2 flex-wrap items-end text-[12.5px]">
            <ActForm gate={gate()} action={saveViewAction} submit="Save these conditions" tone="line" follow={false} className="flex gap-2 items-end">
              {Object.entries({ field: sp.field, days: sp.days, min: sp.min, max: sp.max, currency: sp.currency }).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
              <Field label="Name"><Input name="name" required maxLength={80} className="py-1.5" /></Field>
            </ActForm>
            {views.map((v) => <span key={v.id} className="flex items-center gap-1"><Link href={`/prices?view=${v.id}`} className={`rounded-full px-3 py-1 ${sp.view === v.id ? "bg-line" : "bg-sunk"}`}>{v.name}</Link><ActForm gate={gate()} action={deleteViewAction} submit="×" tone="line" follow={false}><input type="hidden" name="viewId" value={v.id} /></ActForm></span>)}
          </div>
        )}
      </Room>
      {answered.length > 0 && <Room><Meta>Your saved views, answered now</Meta><div className="mt-2 grid gap-1 text-[13px]">{answered.map(({ v, rows: vr }) => <div key={v.id} className="flex gap-2 flex-wrap items-center"><Link className="font-semibold underline" href={`/prices?view=${v.id}`}>{v.name}</Link>{vr.length === 0 ? <span className="text-ink-3">nothing settled in it yet</span> : vr.map((r) => <span key={r.fieldId}>{r.fieldName}: {r.thin ? `${r.n} settled job${r.n === 1 ? "" : "s"} so far; three are needed to say` : `${fmt(r.p50!, r.currency)} median of ${r.n}`}</span>)}</div>)}</div></Room>}
      {rows.length === 0 ? <EmptyState title="Nothing settled in this view yet" what="Figures appear when real work is confirmed by both sides. Nothing here is estimated." next={{ label: "Open the market", href: "/market" }} /> : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">{rows.map((r) => (
          <Card key={r.fieldId}>
            <Link href={qs(r.fieldId)}><Pill hue={r.hue}>{r.fieldName}</Pill></Link>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Figure value={r.p50 !== null ? fmt(r.p50, r.currency) : "—"} label="middle (median)" n={r.n} thin={r.thin} source="settled jobs" />
              <Figure value={r.p25 !== null && r.p75 !== null ? `${fmt(r.p25, r.currency)} – ${fmt(r.p75, r.currency)}` : "—"} label="spread (middle half)" thin={r.thin} source={r.thin ? undefined : `${r.n} jobs`} />
              <Figure value={r.hoursToAccept !== null ? `${r.hoursToAccept} h` : "—"} label="until somebody takes it" thin={r.hoursToAccept === null} source="median" />
              <div className="text-[12px] text-ink-3 self-end">{r.thin ? `too few to say (${r.n})` : <>sample: {r.sample.slice(0, 3).map((c) => <Mono key={c}>{c} </Mono>)}<Link className="underline" href={qs(r.fieldId)}>open the jobs</Link></>}</div>
            </div>
            {actor?.companyId && !r.thin && <Link className="text-[12px] underline block mt-2" href={`/jobs/new?price=${(Number(r.p50) / 100).toFixed(2)}&field=${r.fieldId}`}>Carry {fmt(r.p50!, r.currency)} into a job</Link>}
          </Card>
        ))}</div>
      )}
      {sp.field && (
        <div className="grid md:grid-cols-2 gap-4">
          <Room>
            <Meta>The jobs behind the figure · {behind.length}</Meta>
            {behind.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None settled in this view.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{behind.map((j) => <li key={j.id}><Mono>{j.code}</Mono> · <Link className="underline" href={`/jobs/${j.code}`}>{j.title}</Link> · {fmt(j.price, j.currency)} · {j.holder_name} for {j.poster_name}{j.confirmed_at && <> · {fmtDate(j.confirmed_at, tz)}</>}</li>)}</ul>}
          </Room>
          <Room>
            <Meta>Movement · daily snapshots</Meta>
            {moves.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">No snapshot yet; one is written when work settles and each night.</p> : <ul className="mt-2 grid gap-0.5 text-[12.5px]">{moves.map((m) => <li key={String(m.day)}>{fmtDate(m.day, tz)} · median {m.p50 !== null ? fmt(m.p50, m.currency) : "—"} · {m.n} jobs</li>)}</ul>}
            {actor?.companyId && (
              <ActForm gate={gate()} action={setAlertAction} submit="Tell me" tone="line" follow={false} className="mt-4 grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-end">
                <input type="hidden" name="fieldId" value={sp.field} /><input type="hidden" name="currency" value={sp.currency ?? "GBP"} />
                <Field label="When the"><Select name="metric" defaultValue="p50"><option value="p50">median</option><option value="p25">p25</option><option value="p75">p75</option></Select></Field>
                <Field label="goes"><Select name="direction"><option value="above">above</option><option value="below">below</option></Select></Field>
                <Field label="Threshold"><Input name="threshold" inputMode="decimal" required /></Field>
              </ActForm>
            )}
          </Room>
        </div>
      )}
      {alerts.length > 0 && <Room><Meta>Your alerts</Meta><ul className="mt-2 grid gap-1 text-[13px]">{alerts.map((a) => <li key={a.id} className="flex items-center gap-2 flex-wrap">{a.field_name} {({ p50: "median price", p25: "lower quartile", p75: "upper quartile", n: "settled jobs" } as Record<string, string>)[a.metric] ?? a.metric} {a.direction} {fmt(a.threshold, a.currency)}{a.last_value !== null && <> · now {fmt(a.last_value, a.currency)}</>}{a.last_fired_at && <Pill>fired {fmtDate(a.last_fired_at, tz)}</Pill>}<ActForm gate={gate()} action={removeAlertAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="alertId" value={a.id} /></ActForm></li>)}</ul></Room>}
    </div>
  );
}
