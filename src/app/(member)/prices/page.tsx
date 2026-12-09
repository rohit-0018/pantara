import { DEFAULT_FMT } from "@/core/when";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { toMinor, toDecimalString } from "@/core/money";
import { stats, jobsBehind, movement, viewsOf, alertsOf } from "@/modules/prices/queries";
import { consensusDoor, priceBoard, settledPrices } from "@/modules/prices/consensus-queries";
import { spOfView, statsOfView } from "@/modules/prices/view-params";
import { fieldCatalogue } from "@/modules/public/queries";
import { Door } from "@/modules/prices/ui/Door";
import { Board } from "@/modules/prices/ui/Board";
import { Spread } from "@/modules/prices/ui/Spread";
import { Figures } from "@/modules/prices/ui/Figures";
import { Conditions } from "@/modules/prices/ui/Conditions";
import { Limits } from "@/modules/prices/ui/Limits";
import { Alerts, Views } from "@/modules/prices/ui/Side";
import { FieldDetail } from "@/modules/prices/ui/FieldDetail";
import { H2, COUNT } from "@/modules/prices/ui/type";
import { ButtonLink } from "@/ui/prim";
import { readParams, fieldCode, num } from "@/core/params";

export const metadata = { title: "Prices" };

type SP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };

// Prices (2026-12-08, in the look of the Money overview and Societies): the name with the one next step and the export, this view at a
// glance as one hairline strip, the toolbar that sets what the figures cover; then two columns, as Money and Societies lay out. The wide
// one reads the market: every settled price plotted, what each field pays, the field picked, the board by month. The narrow one keeps
// the member's own (alerts, saved views answered) and what the figures cannot tell. Under 1280 one column.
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
    // the page walks in (design/11 motion): the head, the toolbar, then the two columns; travel only
    <div className="grid gap-8 pt-2 min-w-0">
      <div className="arrive grid min-w-0">
        <Door
          lead={best && best.p50 !== null ? { fieldName: best.fieldName, p50: best.p50, currency: best.currency, n: best.n } : null}
          settled={figured.reduce((t, r) => t + r.n, 0) /* this view: field, period and size, the same rows the figures read */} days={params.days ?? 365} currency={currency} open={door.open} figured={door.figured} fields={door.fields}
          exportHref={`/prices/export?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`}
          act={actor?.companyId ? (best && best.p50 !== null ? { label: "Price a job from this", href: `/jobs/new?price=${toDecimalString(best.p50)}&field=${best.fieldId}&currency=${best.currency}` /* 27 S-12 */ } : { label: fieldName ? `Post a job in ${fieldName}` : "Post a job", href: sp.field ? `/jobs/new?field=${sp.field}` : "/jobs/new" }) : undefined /* no figure, nothing to carry: the button says so */}
        />
      </div>
      <Conditions sp={sp} fields={fields} withData={withData} views={views} member={!!actor?.companyId} gate={gate} currency={currency /* the currency the figures are read in, said as chosen */} />

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0">
        <div className="grid gap-10 content-start min-w-0">
          {rows.length === 0 && (
            <div data-empty="true" className="arrive flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[18px] bg-surface p-4 md:p-5 shadow-[inset_0_0_0_1px_var(--color-line)]" style={{ "--delay": "140ms" } as React.CSSProperties}>
              <span aria-hidden className="grid place-items-center size-10 shrink-0 rounded-[12px] bg-brand-soft text-brand-ink">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19h16" /><path d="M7 15V9M12 15V5M17 15v-4" /></svg>
              </span>
              <h2 className="flex-1 basis-[200px] text-[16px] font-semibold text-ink">Nothing settled yet</h2>
              <ButtonLink href="/market" tone="line">Open the market</ButtonLink>
            </div>
          )}
          {rows.length > 0 && <Spread rows={figured} prices={prices} hrefFor={qs} />}
          {rows.length > 0 && (
            <section id="figures" aria-labelledby="figures-h" className="scroll-rise grid gap-4 scroll-mt-20 min-w-0">
              <h2 id="figures-h" className={H2}>What a field pays <span className={COUNT}>{rows.length}</span></h2>
              <Figures rows={figured} hrefFor={qs} member={!!actor?.companyId} active={sp.field} monthly={Object.fromEntries(board.rows.map((r) => [r.id, r.cells]))} />
            </section>
          )}
          {sp.field && <FieldDetail name={fieldName ?? sp.field} jobs={behind.jobs} moves={moves} hue={focus?.solid ?? "var(--color-brand)"} tz={tz} />}
          <Board b={board} hrefFor={qs} />
        </div>
        <aside aria-label="Your alerts and views" className="grid gap-4 content-start min-w-0">
          {actor?.companyId && <div className="arrive grid min-w-0" style={{ "--delay": "160ms" } as React.CSSProperties}><Alerts alerts={alerts.map((a) => ({ ...a, now: nowOf(a) }))} gate={gate} tz={tz} field={sp.field ? { id: sp.field, name: fieldName ?? sp.field, currency: sp.currency ?? "GBP" } : null} /></div>}
          <div className="arrive grid min-w-0 empty:hidden" style={{ "--delay": "200ms" } as React.CSSProperties}><Views answered={answered} /></div>
          <div className="arrive grid min-w-0" style={{ "--delay": "240ms" } as React.CSSProperties}><Limits /></div>
        </aside>
      </div>
    </div>
  );
}
