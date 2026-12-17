import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { reach, reachDepth, gaps, availabilityOf, availableNow } from "@/modules/network/queries";
import { routesTo, reachFacts, networkPlan, introRefusal } from "@/modules/network/routes";
import { networkEdges, capabilityOfNetwork, platformLines, layoutMap, concentration } from "@/modules/network/network-queries";
import { companyByHandle } from "@/modules/companies/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { Door } from "@/modules/network/ui/Door";
import { Routes } from "@/modules/network/ui/Routes";
import { NetworkMap } from "@/modules/network/ui/NetworkMap";
import { Tools, smallestJob } from "@/modules/network/ui/Tools";
import { Capability, Distance, Spread } from "@/modules/network/ui/Readings";
import { H, Label, Chip, Money } from "@/ui/proto";
import { Input, Field } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { Faced } from "@/ui/FaceName";
import { availabilityAction, scanNetworkAction, watchScansAction } from "@/app/_actions/network";
import { scanView, scanWatch } from "@/modules/network/scan-queries";
import { Scan, Weekly } from "@/modules/network/ui/Scan";
import { readParams, fieldCode, dayEdge, postCurrency } from "@/core/params";
import { handleOf } from "@/modules/network/schema";

export const metadata = { title: "Network" };

// a date that is not a date is ignored, a smallest job that is not a number is refused by the filter, not a crash; "to" includes the whole
// of that day in the member's zone (QA rows 32, 48)
const minor = (v?: string) => smallestJob(v).minor;

const panel = "rounded-[20px] bg-surface p-5 grid gap-3 content-start min-w-0";

export default async function Network({ searchParams }: { searchParams: Promise<{ field?: string; from?: string; to?: string; min?: string; cur?: string; path?: string }> }) {
  const read = await readParams(searchParams);
  const sp = { ...read, field: fieldCode(read.field) };
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/network");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Network" />;
  const handle = sp.path ? handleOf(sp.path) : ""; // "@sol-okafor" as people copy it from a record, or a pasted /record/ address (25 T-12)
  const target = handle ? await companyByHandle(handle) : null;
  const available = await availableNow(sp.field); // the stored flag, read here as well as in the directory
  const depth = await reachDepth(actor.companyId); // the plan says how far reach goes, and the page says the same (25 T-25)
  const filters = { field: sp.field, from: dayEdge(sp.from, actor.settings.timezone, "start"), to: dayEdge(sp.to, actor.settings.timezone, "end"), minPrice: minor(sp.min), minCurrency: postCurrency(sp.cur) ?? postCurrency(actor.settings.currency) ?? "GBP" };
  const narrowed = !!(filters.field || filters.from || filters.to || filters.minPrice !== undefined);
  const asking = target && target.company.id !== actor.companyId ? target.company.id : null;
  const [edges, within, holes, avail, fields, found, able, platform, mapReach, { exportWhy, intros: allowance }, scan, watch] = await Promise.all([
    networkEdges(actor.companyId, filters, actor),
    reach(actor.companyId, depth), gaps(actor.companyId), availabilityOf(actor.companyId), fieldCatalogue(), asking ? routesTo(actor.companyId, asking, depth - 1) : null,
    capabilityOfNetwork(actor.companyId), platformLines(),
    narrowed ? reach(actor.companyId, depth, filters) : null, // the map's outer rings obey the filter as its first ring does (QA row 32)
    networkPlan(actor.companyId),
    scanView(actor), // the newest network scan, read again for this viewer (client status 2026-12-07)
    scanWatch(actor.companyId), // scanned again every week, if switched on
  ]);
  const facts = asking && !found?.direct ? await reachFacts(actor.companyId, asking, actor) : null;
  const introWhy = introRefusal(allowance, fmtDate(allowance.resets, { ...actor.settings, timezone: "UTC" })); // said where the button would be
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const tz = actor.settings;
  const byHop = [1, 2, 3].map((h) => within.filter((w) => w.hops === h).length);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const filtered = !!(sp.field || sp.from || sp.to || sp.min);
  const solid = edges.filter((e) => e.jobs > 0); // every company worked with, a vouched one still dotted among them
  const map = layoutMap({ id: actor.companyId, handle: actor.companyHandle ?? "", name: actor.companyName ?? "You" }, edges, mapReach ?? within, (f) => (f && hue[f]?.hue_solid) || "var(--color-oink-3)");
  const firstAt = solid.map((e) => e.first_at).filter((d): d is Date => !!d).sort((a, b) => +a - +b)[0];
  const onLines = [...new Set(edges.flatMap((e) => e.fields ?? []))].filter((f) => hue[f]).map((f) => ({ name: hue[f]!.name, room: hue[f]!.hue_room, deep: hue[f]!.hue_deep }));
  const nameOf = new Map(within.map((w) => [w.id, w.name]));
  const intros = within.filter((w) => w.hops > 1 && !edges.some((e) => e.id === w.id)) /* a vouched company is a line already, not an introduction (26 C-18) */.map((w) => ({ ...w, viaName: w.via ? nameOf.get(w.via) ?? "a counterparty" : null }));
  const spread = concentration(edges, actor.settings.currency ?? "GBP");

  return (
    <div className="grid gap-8 pt-2">
      <Door
        act={{ label: "Find a path to somebody", href: "#path" }} exportable={edges.length > 0 || filtered}
        exportWhy={exportWhy}
        figures={[
          { figure: byHop[0]!, label: byHop[0] === 1 ? "company you have worked with" : "companies you have worked with" },
          { figure: platform.alone, label: platform.alone === 1 ? "company on the platform with no line yet" : "companies on the platform with no line yet" },
          { figure: platform.lines, label: "lines drawn on the whole platform" },
        ]}
        ways={[
          { href: "#map", name: "The map", figure: map.nodes.length - 1, label: map.nodes.length === 2 ? "company drawn" : "companies drawn" },
          { href: "#reach", name: "Who you can reach", figure: byHop[1]!, label: "one introduction away" },
          { href: "#gaps", name: "Where you know nobody", figure: holes.length, label: holes.length === 1 ? "open field" : "open fields", accent: "var(--color-delivered)" },
          { href: "#available", name: "Free for work", figure: available.length, label: "say so now" },
        ]}
      />

      <Link href="/network/links" className="rounded-[20px] bg-surface p-5 grid gap-1 hover:opacity-95">
        <Label>Links</Label>
        <span className="font-display font-[800] text-[18px] tracking-[-0.02em]">Who you could work with, and why; add someone you met</span>
        <span className="text-[13px] text-ink-2">Suppliers, customers, partners, introductions worth making, each with its reasons.</span>
      </Link>

      <Scan view={scan} action={scanNetworkAction} gate={canAct} tz={tz} weekly={<Weekly watch={watch} action={watchScansAction} gate={canAct} tz={tz} me={actor.personId} />} />

      {edges.length === 0 ? (filtered
        // under a filter an empty map says so, not that the member has no network at all (25 T-14)
        ? <EmptyState title={sp.field && hue[sp.field] ? `No lines in ${hue[sp.field]!.name}` : "No lines match the filter"} what={`None of your jobs${sp.field && hue[sp.field] ? ` in ${hue[sp.field]!.name}` : ""}${sp.from || sp.to || sp.min ? " inside these dates and amounts" : ""} drew a line. Your other lines are still there.`} next={{ label: "Show every line", href: "/network", scroll: false }} />
        : <EmptyState title="No lines yet" what="A line appears when a job is accepted between you and another company, and thickens as you both confirm." next={{ label: "Open the market", href: "/market" }} />) : (
        <>
          <NetworkMap nodes={map.nodes} undrawn={map.undrawn} fields={onLines} tools={<Tools sp={sp} fields={fields} currency={filters.minCurrency} />}
            me={{ name: actor.companyName ?? "", handle: actor.companyHandle ?? "", companies: solid.length, settled: solid.reduce((t, e) => t + e.settled, 0), reach: mapReach ? mapReach.filter((w) => w.hops === 2).length : byHop[1]!, firstAt: firstAt ? fmtDate(firstAt, tz) : null, dotted: edges.filter((e) => e.kind === "dotted").length }} />

          <section className="grid gap-4">
            <H sub={filtered ? "Narrowed by the filter above." : "Solid is a job, dotted is a vouch. Each opens the page you share with them."}>Companies you have worked with · {edges.length}</H>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 items-start">
              {edges.map((e) => {
                const h = e.fields[0] ? hue[e.fields[0]] : undefined;
                return (
                  <article key={e.id} className="rounded-[20px] bg-surface p-5 grid gap-2.5 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${h?.hue_solid ?? "var(--color-ink-4)"}` }}>
                    <div className="flex items-start justify-between gap-3">
                      <Link className={`font-display font-[800] text-[18px] tracking-[-0.03em] leading-tight hover:underline min-w-0 ${e.kind === "dotted" ? "border-b border-dashed border-ink" : ""}`} href={`/record/${e.handle}`}><Faced face={e.face}>{e.name}</Faced></Link>
                      {e.score !== null && <span className="text-[12px] text-ink-2 shrink-0 tabular-nums">score {e.score}</span>}
                    </div>
                    {e.jobs > 0 ? (
                      <div className="flex gap-x-4 gap-y-1 flex-wrap items-baseline text-[12.5px] text-ink-2">
                        <span title="Jobs that draw the line: accepted, delivered or confirmed. Your shared page also counts the ones handed back."><b className="text-ink">{e.jobs}</b> job{e.jobs === 1 ? "" : "s"} on the line, {e.settled} ticked by both</span>
                        {Object.entries(e.totals).map(([c, v]) => <Money key={c} minor={v} currency={c} size={14} />)}
                        {e.first_at && <span>{fmtDate(e.first_at, tz)} → {e.last_at && fmtDate(e.last_at, tz)}</span>}
                      </div>
                    ) : <span className="text-[12.5px] text-ink-2">vouch, dotted{e.last_at ? ` · confirmed ${fmtDate(e.last_at, tz)}` : ""}</span>}
                    {e.jobs > 0 && e.kind === "dotted" && <span className="text-[12.5px] text-ink-2">vouch, dotted until you both tick a job</span>}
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
        <Routes asked={sp.path} handle={handle} target={target ? { id: target.company.id, name: target.company.name, handle: target.company.handle } : null} isSelf={!!target && !asking}
          introductions={depth - 1} found={found} facts={facts} allowance={allowance} gate={!canAct.ok ? canAct : introWhy ? { ok: false, why: introWhy } : canAct} />

        <div id="available" className={`${panel} scroll-mt-20`}>
          <Label>Available now</Label>
          {available.length === 0 ? <p className="text-[13px] text-ink-3">Nobody has set the flag{sp.field ? " for this field" : ""}.</p> : (
            <ul className="grid gap-1.5">{available.slice(0, 10).map((a) => (
              <li key={a.id} className="rounded-[14px] bg-sunk px-3.5 py-2.5 grid gap-0.5 text-[13px]">
                <Link className="font-semibold hover:underline" href={`/record/${a.handle}`}><Faced face={a.face}>{a.name}</Faced></Link>
                {(a.note || a.until) && <span className="text-[12px] text-ink-2">{a.note}{a.note && a.until && " · "}{a.until && `until ${fmtDate(a.until, tz)}`}</span>}
              </li>
            ))}</ul>
          )}
          <div className="grid gap-1 pt-2">
            <Label>Availability · shown on your record, in the directory and Available now</Label>
            <ActForm gate={canAct} action={availabilityAction} submit="Save" tone="line" follow={false} className="grid gap-2">
              {/* the same pills the job form uses, not raw browser boxes (26 V-42) */}
              <label className="justify-self-start inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"><input type="checkbox" name="available" defaultChecked={!!avail?.available} className="accent-brand" /> Available for work</label>
              <Field label="Note"><Input name="note" defaultValue={avail?.note ?? ""} maxLength={300} /></Field>
              <Field label="Until (optional)"><Input name="until" type="date" defaultValue={avail?.until ? new Date(avail.until).toISOString().slice(0, 10) : ""} /></Field>
              <div className="flex gap-2 flex-wrap" role="group" aria-label="Fields you take on">{fields.filter((f) => !f.retired_to || avail?.fields?.includes(f.id)).map((f) => <label key={f.id} className="inline-flex gap-2 items-center rounded-full bg-sunk px-3.5 h-9 text-[13px] font-semibold cursor-pointer has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"><input type="checkbox" name="fields" value={f.id} defaultChecked={avail?.fields?.includes(f.id) ?? false} className="accent-brand" />{f.name}</label>)}</div>
            </ActForm>
          </div>
        </div>
      </section>
    </div>
  );
}
