// Bricks: the worker's brick board (Kirill 2026-12-08: "we are revolutionising the brick market ... every human piece arrives ready to
// work"). The bricks this company holds, then the open bricks it can take, read from the Market's own query (a project's steps first, then
// lone jobs), each with its price large, whether the money is held, its clock and the six-part ready check. Filters are real URLs: Ready
// only, a field, a price band. The side column charts the board: how many open bricks carry each part, and where they are by field.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { DEFAULT_FMT } from "@/core/when";
import { market, workList, jobByCode, jobLocksFor } from "@/modules/jobs/queries";
import { cardFacts, wallProjects } from "@/modules/jobs/market-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { ButtonLink } from "@/ui/prim";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { Picker, Opt } from "@/modules/jobs/ui/work/Chips";
import { readiness, boardOrder, PART_ORDER, PART_LABEL } from "@/modules/jobs/ui/brick/readiness";
import { BoardCard, Segments, BarRows, CHIP, H2, COUNT, type BrickView } from "@/modules/jobs/ui/brick/parts";

export const metadata = { title: "Bricks" };

/** Price bands, in pounds: a range is read in one currency, as the Market reads it (queries · priceCurrency). */
const BANDS = { small: { text: "Up to £50", min: 0n, max: 5_000n }, mid: { text: "£50 to £250", min: 5_001n, max: 25_000n }, big: { text: "Over £250", min: 25_001n, max: null } } as const;
type Band = keyof typeof BANDS;
type Find = { ready?: boolean; field?: string; price?: Band };
const hrefOf = (f: Find) => {
  const u = new URLSearchParams();
  if (f.ready) u.set("ready", "1");
  if (f.field) u.set("field", f.field);
  if (f.price) u.set("price", f.price);
  const q = u.toString();
  return q ? `/bricks?${q}` : "/bricks";
};
const inBand = (b: Pick<BrickView, "price" | "currency">, band: Band | undefined) => {
  if (!band) return true;
  const x = BANDS[band];
  return b.currency === "GBP" && b.price >= x.min && (x.max === null || b.price <= x.max);
};
const criteriaCount = (c: unknown) => (Array.isArray(c) ? c.filter((x) => typeof (typeof x === "string" ? x : (x as { text?: unknown } | null)?.text) === "string").length : 0);

export default async function Bricks({ searchParams }: { searchParams: Promise<{ ready?: string | string[]; field?: string | string[]; price?: string | string[] }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/bricks");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Bricks" />;
  const me = actor.companyId;
  const sp = await searchParams;
  const find: Find = {
    ready: sp.ready === "1",
    field: typeof sp.field === "string" && /^[A-Z]{2}$/.test(sp.field) ? sp.field : undefined,
    price: typeof sp.price === "string" && sp.price in BANDS ? (sp.price as Band) : undefined,
  };

  // the Market's one query: a project's steps first (the bricks of a plan), then lone jobs; what this company posted is not its to take
  const [steps, lone, work, fields] = await Promise.all([
    market({ shape: "project", sort: "deadline", limit: 60 }, actor),
    market({ shape: "solo", sort: "deadline", limit: 40 }, actor),
    workList(me, {}, { limit: 200 }),
    fieldCatalogue(),
  ]);
  const open = [...steps.rows, ...lone.rows].filter((j) => j.company_id !== me);
  const heldRows = work.rows.filter((r) => r.mine && ["accepted", "delivered", "disputed"].includes(r.state)).slice(0, 12);
  const heldJobs = (await Promise.all(heldRows.map((r) => jobByCode(r.code, actor)))).filter((j): j is NonNullable<typeof j> => !!j);
  const [facts, locks] = await Promise.all([cardFacts([...open.map((j) => j.id), ...heldJobs.map((j) => j.id)], actor), jobLocksFor(actor, open)]);
  const projects = await wallProjects([...new Set([...facts.steps.values()].map((s) => s.projectId))], actor);
  const solid = new Map(fields.map((f) => [f.id, f.hue_solid]));

  type Row = { id: string; code: string; title: string; state: string; field_id: string; field_name: string | null; hue_deep: string; price: bigint; currency: string;
    deadline: Date | null; posted_at: Date | null; accepted_at?: Date | null; description: string | null; criteria: unknown; poster_name: string; demo: boolean | null };
  const view = (j: Row, mine: boolean): BrickView => {
    const st = facts.steps.get(j.id);
    const project = st ? projects.find((p) => p.id === st.projectId) : undefined;
    const held = facts.funded.has(j.id);
    return {
      id: j.id, code: j.code, title: j.title, state: j.state,
      field: { id: j.field_id, name: j.field_name ?? j.field_id, solid: solid.get(j.field_id) ?? j.hue_deep, deep: j.hue_deep },
      price: j.price, currency: j.currency, deadline: j.deadline, from: (mine ? j.accepted_at : null) ?? j.posted_at, held,
      project: st ? { code: st.code, step: st.step, of: st.of } : null,
      waits: (() => { const w = facts.waits.get(j.id); return w ? w.codes.length + w.unseen : 0; })(),
      poster: j.poster_name, mine, lock: locks.get(j.id)?.label ?? null, demo: !!j.demo,
      ready: readiness({ description: j.description, objective: project?.objective, criteria: criteriaCount(j.criteria), held, deadline: j.deadline }),
    };
  };
  const yours = heldJobs.map((j) => view(j, true)).sort(boardOrder);
  const all = open.map((j) => view(j, false));

  // each control counts under the others that are on
  const pass = (b: BrickView, f: Find) => (!f.ready || b.ready.ready) && (!f.field || b.field.id === f.field) && inBand(b, f.price);
  const list = all.filter((b) => pass(b, find)).sort(boardOrder);
  const readyN = all.filter((b) => pass(b, { ...find, ready: true })).length;
  const anyN = all.filter((b) => pass(b, { ...find, ready: false })).length;
  const bandN = (band?: Band) => all.filter((b) => pass(b, { ...find, price: band })).length;
  const byField = [...new Map(all.map((b) => [b.field.id, b.field])).values()].sort((a, z) => a.name.localeCompare(z.name));
  const fieldN = (id?: string) => all.filter((b) => pass(b, { ...find, field: id })).length;
  const fieldName = find.field ? byField.find((f) => f.id === find.field)?.name ?? find.field : "Every field";

  const figs = [
    { n: all.length, label: all.length === 1 ? "open brick" : "open bricks" },
    { n: all.filter((b) => b.ready.ready).length, label: "ready" },
    { n: all.filter((b) => b.held).length, label: "money held" },
    { n: yours.length, label: "you hold" },
  ];
  const tz = actor.settings ?? DEFAULT_FMT;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <header className="grid gap-5">
        <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Bricks</h1>
          <ButtonLink href="/market" tone="line">Market</ButtonLink>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {figs.map((x) => (
            <li key={x.label} className="bg-surface grid gap-1 px-4 md:px-5 py-4 min-w-0">
              <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{x.n.toLocaleString("en-GB")}</b>
              <span className="text-[13px] text-ink-2">{x.label}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 items-start min-w-0">
        <div className="grid gap-10 min-w-0">
          {yours.length > 0 && (
            <section aria-labelledby="yours-h" className="grid gap-4 min-w-0">
              <h2 id="yours-h" className={H2}>You hold <span className={COUNT}>{yours.length}</span></h2>
              <div className="grid gap-4 md:grid-cols-2 items-stretch min-w-0">
                {yours.map((b) => <BoardCard key={b.id} b={b} tz={tz} />)}
              </div>
            </section>
          )}

          <section aria-labelledby="open-h" className="grid gap-4 min-w-0">
            <h2 id="open-h" className={H2}>Open bricks <span className={COUNT}>{list.length}</span></h2>
            <MenuRow className="relative flex gap-2 flex-wrap items-center min-w-0">
              <Segments label="Readiness" items={[{ href: hrefOf({ ...find, ready: false }), on: !find.ready, text: "All", count: anyN }, { href: hrefOf({ ...find, ready: true }), on: !!find.ready, text: "Ready", count: readyN }]} />
              <Picker label={<span className="inline-flex items-center gap-2"><span>{fieldName}</span><span className="text-[12px] tabular-nums text-ink-2">{fieldN(find.field)}</span></span>}>
                <Opt href={hrefOf({ ...find, field: undefined })} on={!find.field} count={fieldN()}>Every field</Opt>
                {byField.map((f) => <Opt key={f.id} href={hrefOf({ ...find, field: f.id })} on={find.field === f.id} count={fieldN(f.id)}>{f.name}</Opt>)}
              </Picker>
              <Segments label="Price" items={[{ href: hrefOf({ ...find, price: undefined }), on: !find.price, text: "Any price", count: bandN() },
                ...(Object.keys(BANDS) as Band[]).map((k) => ({ href: hrefOf({ ...find, price: k }), on: find.price === k, text: BANDS[k].text, count: bandN(k) }))]} />
              {(find.ready || find.field || find.price) && <Link href="/bricks" scroll={false} className="underline text-[12.5px] font-semibold text-ink-2 px-1">Clear</Link>}
            </MenuRow>
            {list.length === 0
              ? <p className="rounded-[20px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] px-5 py-8 text-[15px] font-semibold text-ink-2">No bricks</p>
              : <div className="grid gap-4 md:grid-cols-2 items-stretch min-w-0">{list.map((b) => <BoardCard key={b.id} b={b} tz={tz} />)}</div>}
          </section>
        </div>

        <aside className="grid gap-5 min-w-0 lg:sticky lg:top-20" aria-label="The board at a glance">
          <section aria-labelledby="parts-h" className="grid gap-4 rounded-[20px] bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="parts-h" className="font-display font-[800] text-[16px] tracking-[-0.02em]">Ready check</h2>
              {/* PLACEHOLDER (backend): worked out in the page from the parts it can read; no stored readiness rule yet */}
              <span className={`${CHIP} bg-sunk text-ink-3`}>Sample rule</span>
            </div>
            <BarRows rows={PART_ORDER.map((k) => {
              const soon = all.length > 0 && all.every((b) => b.ready.parts.find((p) => p.key === k)?.state === "soon");
              return { key: k, label: PART_LABEL[k], n: all.filter((b) => b.ready.parts.find((p) => p.key === k)?.state === "ready").length, of: all.length,
                note: soon ? <span className={`${CHIP} bg-sunk text-ink-3`}>Coming soon</span> : undefined };
            })} />
          </section>
          {byField.length > 0 && (
            <section aria-labelledby="fields-h" className="grid gap-4 rounded-[20px] bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
              <h2 id="fields-h" className="font-display font-[800] text-[16px] tracking-[-0.02em]">By field <span className={COUNT}>{byField.length}</span></h2>
              <BarRows rows={byField.map((f) => ({ key: f.id, label: f.name, n: all.filter((b) => b.field.id === f.id).length, of: Math.max(1, ...byField.map((g) => all.filter((b) => b.field.id === g.id).length)), hue: f.solid, href: hrefOf({ ...find, field: find.field === f.id ? undefined : f.id }) }))
                .sort((a, z) => z.n - a.n)} />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
