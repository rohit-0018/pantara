import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { reach, reachDepth, shortestPath, gaps, availabilityOf, availableNow } from "@/modules/network/queries";
import { networkEdges, capabilityOfNetwork, platformLines, layoutMap, concentration } from "@/modules/network/network-queries";
import { companyByHandle } from "@/modules/companies/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { Door, NETWORK_HUE } from "@/modules/network/ui/Door";
import { NetworkMap } from "@/modules/network/ui/NetworkMap";
import { Capability, Distance, Spread } from "@/modules/network/ui/Readings";
import { H, Label, Chip, Money } from "@/ui/proto";
import { Input, Textarea, Field } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { askIntroductionAction, availabilityAction } from "@/app/_actions/network";
import { readParams, fieldCode } from "@/core/params";
import { handleOf } from "@/modules/network/schema";

export const metadata = { title: "Network" };

// a filter that is not a date or a number is ignored, not a crash; "to" includes the whole of that day (QA row 32)
const day = (v?: string) => { if (!v) return undefined; const d = new Date(v); return Number.isNaN(d.getTime()) ? undefined : d; };
const dayEnd = (v?: string) => { const d = day(v); if (!d) return undefined; if (/^\d{4}-\d{2}-\d{2}$/.test(v!)) d.setUTCHours(23, 59, 59, 999); return d; };
const minor = (v?: string) => { if (!v) return undefined; const n = Number(String(v).replace(/[,£$€\s]/g, "")); return Number.isFinite(n) && n >= 0 ? BigInt(Math.round(n * 100)) : undefined; };

const panel = "rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0";

export default async function Network({ searchParams }: { searchParams: Promise<{ field?: string; from?: string; to?: string; min?: string; path?: string }> }) {
  const read = await readParams(searchParams);
  const sp = { ...read, field: fieldCode(read.field) };
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/network");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Network" />;
  const handle = sp.path ? handleOf(sp.path) : ""; // "@sol-okafor" as people copy it from a record, or a pasted /record/ address (25 T-12)
  const target = handle ? await companyByHandle(handle) : null;
  const available = await availableNow(sp.field); // the stored flag, read here as well as in the directory
  const depth = await reachDepth(actor.companyId); // the plan says how far reach goes, and the page says the same (25 T-25)
  const [edges, within, holes, avail, fields, path, able, platform] = await Promise.all([
    networkEdges(actor.companyId, { field: sp.field, from: day(sp.from), to: dayEnd(sp.to), minPrice: minor(sp.min) }, actor),
    reach(actor.companyId, depth), gaps(actor.companyId), availabilityOf(actor.companyId), fieldCatalogue(), target ? shortestPath(actor.companyId, target.company.id) : null,
    capabilityOfNetwork(actor.companyId), platformLines(),
  ]);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const tz = actor.settings;
  const byHop = [1, 2, 3].map((h) => within.filter((w) => w.hops === h).length);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const filtered = !!(sp.field || sp.from || sp.to || sp.min);
  const solid = edges.filter((e) => e.kind === "solid");
  const map = layoutMap({ id: actor.companyId, handle: actor.companyHandle ?? "", name: actor.companyName ?? "You" }, edges, within, (f) => (f && hue[f]?.hue_solid) || "var(--color-oink-3)");
  const firstAt = solid.map((e) => e.first_at).filter((d): d is Date => !!d).sort((a, b) => +a - +b)[0];
  const onLines = [...new Set(edges.flatMap((e) => e.fields ?? []))].filter((f) => hue[f]).map((f) => ({ name: hue[f]!.name, room: hue[f]!.hue_room, deep: hue[f]!.hue_deep }));
  const nameOf = new Map(within.map((w) => [w.id, w.name]));
  const intros = within.filter((w) => w.hops > 1 && !edges.some((e) => e.id === w.id)) /* a vouched company is a line already, not an introduction (26 C-18) */.map((w) => ({ ...w, viaName: w.via ? nameOf.get(w.via) ?? "a counterparty" : null }));
  const spread = concentration(edges, actor.settings.currency ?? "GBP");
  /** A field chip applies at once and keeps the other filters. */
  const href = (k: "field", v: string | null) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== k && key !== "path") q.set(key, val); if (v) q.set(k, v); const t = q.toString(); return t ? `/network?${t}` : "/network"; };

  return (
    <div className="grid gap-8 pt-2">
      <Door
        act={{ label: "Find a path to somebody", href: "#path" }} exportable={edges.length > 0 || filtered}
        figures={[
          { figure: byHop[0]!, label: "companies you have worked with" },
          { figure: platform.alone, label: "companies on the platform with no line yet" },
          { figure: platform.lines, label: "lines drawn on the whole platform" },
        ]}
        ways={[
          { href: "#map", name: "The map", figure: map.nodes.length - 1, label: "companies drawn" },
          { href: "#reach", name: "Who you can reach", figure: byHop[1]!, label: "one introduction away" },
          { href: "#gaps", name: "Where you know nobody", figure: holes.length, label: holes.length === 1 ? "open field" : "open fields", accent: "var(--color-delivered)" },
          { href: "#available", name: "Free for work", figure: available.length, label: "say so now" },
        ]}
      />

      {/* nothing to narrow on a network with no lines (26 V-48) */}
      {(edges.length > 0 || filtered) && <div className="grid gap-2">
        <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Field">
          <Chip href={href("field", null)} active={!sp.field}>Every field</Chip>
          {fields.map((f) => <Chip key={f.id} href={href("field", f.id)} active={sp.field === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}
        </div>
        <details className="text-[13px]" open={!!(sp.from || sp.to || sp.min)}>
          <summary className="cursor-pointer font-semibold w-fit py-1">More filters{(sp.from || sp.to || sp.min) && " · on"}</summary>
          <Form action="/network" scroll={false} className="mt-2 flex gap-2 flex-wrap items-end">
            {sp.field && <input type="hidden" name="field" value={sp.field} />}
            <Field label="From"><Input name="from" type="date" defaultValue={sp.from ?? ""} className="w-[170px]" /></Field>
            <Field label="To"><Input name="to" type="date" defaultValue={sp.to ?? ""} className="w-[170px]" /></Field>
            <Field label="Smallest job"><Input name="min" defaultValue={sp.min ?? ""} placeholder="e.g. 500" inputMode="decimal" className="w-[140px]" /></Field>
            <button className="rounded-full border border-line px-4 py-2.5 text-[13px] font-semibold hover:bg-sunk" type="submit">Apply</button>
          </Form>
        </details>
        {filtered && <Link href="/network" scroll={false} className="underline text-[12.5px] w-fit">Clear filters</Link>}
      </div>}

      {edges.length === 0 ? (filtered
        // under a filter an empty map says so, not that the member has no network at all (25 T-14)
        ? <EmptyState title={sp.field && hue[sp.field] ? `No lines in ${hue[sp.field]!.name}` : "No lines match the filter"} what={`None of your jobs${sp.field && hue[sp.field] ? ` in ${hue[sp.field]!.name}` : ""}${sp.from || sp.to || sp.min ? " inside these dates and amounts" : ""} drew a line. Your other lines are still there.`} next={{ label: "Show every line", href: "/network", scroll: false }} />
        : <EmptyState title="No lines yet" what="A line appears when a job is accepted between you and another company, and thickens as you both confirm." next={{ label: "Open the market", href: "/market" }} />) : (
        <>
          <NetworkMap nodes={map.nodes} undrawn={map.undrawn} fields={onLines}
            me={{ name: actor.companyName ?? "", handle: actor.companyHandle ?? "", companies: solid.length, settled: solid.reduce((t, e) => t + e.settled, 0), reach: byHop[1]!, firstAt: firstAt ? fmtDate(firstAt, tz) : null, dotted: edges.length - solid.length }} />

          <section className="grid gap-4">
            <H sub={filtered ? "Narrowed by the filter above: a company whose jobs fall outside it drops out. A vouch with no job behind it stays when its own field and date match." : "Solid is a job, dotted is a vouch. Each opens the page you share with them."}>Companies you have worked with · {edges.length}</H>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 items-start">
              {edges.map((e) => {
                const h = e.fields[0] ? hue[e.fields[0]] : undefined;
                return (
                  <article key={e.id} className="rounded-[20px] bg-surface p-5 grid gap-2.5 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${h?.hue_solid ?? "var(--color-ink-4)"}` }}>
                    <div className="flex items-start justify-between gap-3">
                      <Link className={`font-display font-[800] text-[18px] tracking-[-0.03em] leading-tight hover:underline min-w-0 ${e.kind === "dotted" ? "border-b border-dashed border-ink" : ""}`} href={`/record/${e.handle}`}>{e.name}</Link>
                      {e.score !== null && <span className="text-[12px] text-ink-2 shrink-0 tabular-nums">score {e.score}</span>}
                    </div>
                    {e.kind === "solid" ? (
                      <div className="flex gap-x-4 gap-y-1 flex-wrap items-baseline text-[12.5px] text-ink-2">
                        <span title="Jobs that draw the line: accepted, delivered or confirmed. Your shared page also counts the ones handed back."><b className="text-ink">{e.jobs}</b> job{e.jobs === 1 ? "" : "s"} on the line, {e.settled} ticked by both</span>
                        {Object.entries(e.totals).map(([c, v]) => <Money key={c} minor={v} currency={c} size={14} />)}
                        {e.first_at && <span>{fmtDate(e.first_at, tz)} → {e.last_at && fmtDate(e.last_at, tz)}</span>}
                      </div>
                    ) : <span className="text-[12.5px] text-ink-2">vouch, dotted{e.last_at ? ` · confirmed ${fmtDate(e.last_at, tz)}` : ""}</span>}
                    <div className="flex gap-1.5 flex-wrap items-center">
                      {e.fields.map((f) => hue[f] && <Chip key={f} hue={{ solid: hue[f].hue_solid, room: hue[f].hue_room, deep: hue[f].hue_deep }} className="min-h-7 px-3 text-[12px]">{hue[f].name}</Chip>)}
                      <PairLink handle={e.handle} className="ml-auto text-[12.5px] underline" />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      <section id="reach" className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 items-start scroll-mt-20">
        <Distance byHop={byHop} intros={intros} depth={depth} />
        <Capability rows={able} gaps={holes} />
        <Spread c={spread} />
      </section>

      <section className="grid gap-3.5 md:grid-cols-2 items-start">
        <div id="path" className={`${panel} scroll-mt-20`}>
          <Label>Shortest path</Label>
          <Form action="/network" scroll={false} className="flex gap-2 items-end"><div className="flex-1 min-w-0"><Field label="To the company with the handle"><Input name="path" defaultValue={sp.path ?? ""} /></Field></div><button className="rounded-full bg-sunk px-4 py-2.5 text-[13px] font-semibold" type="submit">Find</button></Form>
          {sp.path && (path ? (
            <ol className="flex gap-1.5 flex-wrap items-center text-[13px]" aria-label="The path">
              {path.map((c, i) => <li key={c.id} className="inline-flex items-center gap-1.5">{i > 0 && <span aria-hidden className="text-ink-3">→</span>}{c.handle ? <Link href={`/record/${c.handle}`} className="rounded-full px-3 h-8 inline-flex items-center font-semibold hover:underline" style={i === 0 || i === path.length - 1 ? { background: NETWORK_HUE.room, color: NETWORK_HUE.deep } : { background: "var(--color-sunk)" }}>{c.name}</Link> : <span className="rounded-full px-3 h-8 inline-flex items-center text-ink-3" style={{ background: "var(--color-sunk)" }}>{c.name}</span>/* not in the directory: not named (24 E-17) */}</li>)}
            </ol>
          ) : !target ? <p className="text-[13px] text-ink-3">No company has the handle {handle || sp.path}. The handle is on its record, after the @.</p>
            : target.company.id === actor.companyId ? <p className="text-[13px] text-ink-3">That is your own handle.</p>
            : <p className="text-[13px] text-ink-3">No path over real jobs within six hops.</p>)}
          {path && path.length === 3 && path[1]!.handle && (
            <ActForm gate={canAct} action={askIntroductionAction} submit={`Ask ${path[1]!.name} for an introduction`} tone="line" className="grid gap-2"><input type="hidden" name="viaCompanyId" value={path[1]!.id} /><input type="hidden" name="toCompanyId" value={path[2]!.id} /><Field label="What to say"><Textarea name="body" rows={2} required maxLength={1000} /></Field></ActForm>
          )}
        </div>

        <div id="available" className={`${panel} scroll-mt-20`}>
          <Label>Available now</Label>
          {available.length === 0 ? <p className="text-[13px] text-ink-3">Nobody has set the flag{sp.field ? " for this field" : ""}.</p> : (
            <ul className="grid gap-1.5">{available.slice(0, 10).map((a) => (
              <li key={a.id} className="rounded-[14px] bg-sunk px-3.5 py-2.5 grid gap-0.5 text-[13px]">
                <Link className="font-semibold hover:underline" href={`/record/${a.handle}`}>{a.name}</Link>
                {(a.note || a.until) && <span className="text-[12px] text-ink-2">{a.note}{a.note && a.until && " · "}{a.until && `until ${fmtDate(a.until, tz)}`}</span>}
              </li>
            ))}</ul>
          )}
          <div className="grid gap-1 pt-2">
            <Label>Availability · shown on the market</Label>
            <ActForm gate={canAct} action={availabilityAction} submit="Save" tone="line" follow={false} className="grid gap-2">
              {/* the same pills the job form uses, not raw browser boxes (26 V-42) */}
              <label className="justify-self-start inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"><input type="checkbox" name="available" defaultChecked={!!avail?.available} className="accent-brand" /> Available for work</label>
              <Field label="Note"><Input name="note" defaultValue={avail?.note ?? ""} maxLength={300} /></Field>
              <Field label="Until (optional)"><Input name="until" type="date" defaultValue={avail?.until ? new Date(avail.until).toISOString().slice(0, 10) : ""} /></Field>
              <div className="flex gap-2 flex-wrap" role="group" aria-label="Fields you take on">{fields.map((f) => <label key={f.id} className="inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"><input type="checkbox" name="fields" value={f.id} defaultChecked={avail?.fields?.includes(f.id) ?? false} className="accent-brand" />{f.name}</label>)}</div>
            </ActForm>
          </div>
        </div>
      </section>
    </div>
  );
}
