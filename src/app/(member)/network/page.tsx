import { fmtDate } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { edgesFor, reach, shortestPath, gaps, availabilityOf, availableNow } from "@/modules/network/queries";
import { companyByHandle } from "@/modules/companies/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { Room, Display, Lead, Card, Meta, Pill, Input, Select, Textarea, Field, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { askIntroductionAction, availabilityAction } from "@/app/_actions/network";

export const metadata = { title: "Network" };

// a filter that is not a date or a number is ignored, not a crash; "to" includes the whole of that day (QA row 32)
const day = (v?: string) => { if (!v) return undefined; const d = new Date(v); return Number.isNaN(d.getTime()) ? undefined : d; };
const dayEnd = (v?: string) => { const d = day(v); if (!d) return undefined; if (/^\d{4}-\d{2}-\d{2}$/.test(v!)) d.setUTCHours(23, 59, 59, 999); return d; };
const minor = (v?: string) => { if (!v) return undefined; const n = Number(String(v).replace(/[,£$€\s]/g, "")); return Number.isFinite(n) && n >= 0 ? BigInt(Math.round(n * 100)) : undefined; };

export default async function Network({ searchParams }: { searchParams: Promise<{ field?: string; from?: string; to?: string; min?: string; path?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/network");
  if (!actor.companyId) redirect("/settings");
  const target = sp.path ? await companyByHandle(sp.path.toLowerCase()) : null;
  const available = await availableNow(sp.field); // the stored flag, read here as well as in the directory
  const [edges, within, holes, avail, fields, path] = await Promise.all([
    edgesFor(actor.companyId, { field: sp.field, from: day(sp.from), to: dayEnd(sp.to), minPrice: minor(sp.min) }, actor),
    reach(actor.companyId), gaps(actor.companyId), availabilityOf(actor.companyId), fieldCatalogue(), target ? shortestPath(actor.companyId, target.company.id) : null,
  ]);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const tz = actor.settings;
  const byHop = [1, 2, 3].map((h) => within.filter((w) => w.hops === h).length);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>Network</Display><Lead className="mt-2">Every company you have worked with, drawn from real jobs: a job you accepted is a line, and reach follows those lines. A vouch is a dotted line until a real job makes it solid.</Lead></div>
          <ButtonLink href="/network/export" tone="line">Export CSV</ButtonLink>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-5 text-[13px]">{byHop.map((n, i) => <div key={i}><div className="font-display font-[800] text-[28px] tracking-[-0.03em]">{n}</div><div className="text-ink-3">{i === 0 ? "worked with you" : i === 1 ? "one introduction away" : "two introductions away"}</div></div>)}</div>
        <form method="get" className="mt-4 grid md:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-end">
          <Select name="field" defaultValue={sp.field ?? ""} aria-label="Field"><option value="">Any field</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
          <Input name="from" type="date" defaultValue={sp.from ?? ""} aria-label="From" /><Input name="to" type="date" defaultValue={sp.to ?? ""} aria-label="To" />
          <Input name="min" defaultValue={sp.min ?? ""} placeholder="Min job size" inputMode="decimal" aria-label="Minimum job size" />
          <button className="rounded-full bg-ink text-paper px-5 py-2.5 text-[13px] font-semibold" type="submit">Filter</button>
        </form>
      </Room>
      {edges.length === 0 ? <EmptyState title="No lines yet" what="A line appears when a job is accepted between you and another company, and thickens as you both confirm." next={{ label: "Open the market", href: "/market" }} /> : (
        <Room>
          <Meta>Companies you have worked with · {edges.length}</Meta>
          <div className="grid gap-2 mt-3">{edges.map((e) => (
            <Card key={e.id} tone="sunk" className="py-3 text-[13.5px] flex items-center justify-between gap-3 flex-wrap">
              <div><span className={e.kind === "dotted" ? "border-b border-dashed border-ink" : "border-b-2 border-ink"}><Link className="font-semibold hover:underline" href={`/record/${e.handle}`}>{e.name}</Link></span>{e.score !== null && <> · score {e.score}</>}{e.kind === "solid" ? <> · {e.jobs} job{e.jobs === 1 ? "" : "s"} · {Object.entries(e.totals).map(([c, v]) => fmt(v, c)).join(" + ")} · {e.first_at && fmtDate(e.first_at, tz)} → {e.last_at && fmtDate(e.last_at, tz)}</> : " · vouch, dotted"}<div className="mt-1 flex gap-1 flex-wrap">{e.fields.map((f) => hue[f] && <Pill key={f} hue={{ room: hue[f].hue_room, deep: hue[f].hue_deep }}>{hue[f].name}</Pill>)}</div></div>
              <PairLink handle={e.handle} />
            </Card>
          ))}</div>
        </Room>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        <Room>
          <Meta>Reach</Meta>
          {within.filter((w) => w.hops > 1).length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nobody beyond your first degree yet.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{within.filter((w) => w.hops > 1).slice(0, 40).map((w) => <li key={w.id}><Link className="underline" href={`/record/${w.handle}`}>{w.name}</Link> · {w.hops} hops{w.via && <> · via {within.find((x) => x.id === w.via)?.name ?? "a counterparty"}</>}</li>)}</ul>}
          <form method="get" className="mt-3 flex gap-2 items-end"><Field label="Shortest path to (handle)"><Input name="path" defaultValue={sp.path ?? ""} /></Field><button className="rounded-full bg-sunk px-4 py-2.5 text-[13px] font-semibold" type="submit">Find</button></form>
          {sp.path && (path ? <p className="text-[13px] mt-2">{path.map((c) => c.name).join(" → ")}</p> : <p className="text-[13px] mt-2 text-ink-3">No path over real jobs within six hops.</p>)}
          {path && path.length === 3 && (
            <ActForm gate={canAct} action={askIntroductionAction} submit={`Ask ${path[1]!.name} for an introduction`} tone="line" className="mt-3 grid gap-2"><input type="hidden" name="viaCompanyId" value={path[1]!.id} /><input type="hidden" name="toCompanyId" value={path[2]!.id} /><Field label="What to say"><Textarea name="body" rows={2} required maxLength={1000} /></Field></ActForm>
          )}
        </Room>
        <Room>
          <Meta>Available now</Meta>
          {available.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Nobody has set the flag{sp.field ? " for this field" : ""}.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{available.slice(0, 10).map((a) => <li key={a.id}><Link className="underline" href={`/record/${a.handle}`}>{a.name}</Link>{a.note && <span className="text-ink-3"> · {a.note}</span>}{a.until && <span className="text-ink-3"> · until {fmtDate(a.until, tz)}</span>}</li>)}</ul>}
          <Meta className="mt-5">Fields where you know nobody yet</Meta>
          <div className="mt-2 flex gap-1.5 flex-wrap">{holes.map((h) => <Pill key={h.id} hue={{ room: h.hue_room, deep: h.hue_deep }}>{h.name}</Pill>)}{holes.length === 0 && <span className="text-[13px] text-ink-3">None: you have worked in every open field.</span>}</div>
          <Meta className="mt-5">Availability · shown on the market</Meta>
          <ActForm gate={canAct} action={availabilityAction} submit="Save" tone="line" follow={false} className="mt-2 grid gap-2">
            <label className="flex gap-2 text-[13px]"><input type="checkbox" name="available" defaultChecked={!!avail?.available} /> Available for work</label>
            <Field label="Note"><Input name="note" defaultValue={avail?.note ?? ""} maxLength={300} /></Field>
            <Field label="Until (optional)"><Input name="until" type="date" defaultValue={avail?.until ? new Date(avail.until).toISOString().slice(0, 10) : ""} /></Field>
            <div className="flex gap-2 flex-wrap text-[12.5px]">{fields.map((f) => <label key={f.id} className="flex gap-1"><input type="checkbox" name="fields" value={f.id} defaultChecked={avail?.fields?.includes(f.id) ?? false} />{f.name}</label>)}</div>
          </ActForm>
        </Room>
      </div>
    </div>
  );
}
