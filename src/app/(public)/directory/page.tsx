import { OG_IMAGES } from "@/core/og";
import Form from "next/form";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { companiesPage, shortlistOf } from "@/modules/directory/queries";
import { noteAppearances } from "@/core/views";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { CompanyCard } from "@/modules/directory/ui/CompanyCard";
import { Chip, H } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { FilterDialog } from "@/modules/directory/ui/FilterDialog";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode, num } from "@/core/params";
import { fieldTree, industryTree } from "@/core/industry-reads";

export const metadata = { title: "Companies", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", openGraph: { images: OG_IMAGES, title: "Companies · Pantara", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

type SP = { q?: string; field?: string; industry?: string; location?: string; size?: string; score?: string; available?: string; recent?: string; sort?: string; demo?: string; page?: string };
const SORTS = [{ k: "deliveries", label: "Most delivered" }, { k: "score", label: "Highest score" }, { k: "recent", label: "Finished most recently" }, { k: "name", label: "Name" }] as const;
const MEET = [
  { title: "A company finds the job", href: "/market", go: "Open the Market" },
  { title: "A poster finds the company", href: "/directory/shortlist", go: "Your shortlist" },
  { title: "The job suggests companies", href: "/work?side=issued", go: "Your posted jobs" },
];
// the house's pills (2026-11-25): a quiet one on the sunk ground that lights in the brand's tint, and the outlined one
const QUIET = "inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold text-ink-2 transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink";
const LINE = "inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface text-[13.5px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-sunk";

export default async function Directory({ searchParams }: { searchParams: Promise<SP> }) {
  const read = await readParams(searchParams);
  const sp = { ...read, field: fieldCode(read.field), industry: read.industry && /^[a-z][a-z0-9.-]{1,60}$/.test(read.industry) ? read.industry : undefined }; // an unknown shape of code is no filter, not a fault
  const actor = await viewer();
  const pageNo = Math.max(1, num(sp.page) ?? 1);
  const [{ rows, more }, fields, listed, posted, workTree, indTree] = await Promise.all([
    companiesPage({ page: pageNo, q: sp.q?.slice(0, 80), field: sp.field?.slice(0, 8), industry: sp.industry, location: sp.location?.slice(0, 80), size: sp.size, scoreMin: num(sp.score), available: sp.available === "1", demo: sp.demo !== "0", /* shown and marked, as the market shows its demo jobs (25 T-20) */ deliveredWithinDays: num(sp.recent), sort: (sp.sort as "deliveries") ?? "deliveries" }, actor?.companyId ?? null, actor),
    fieldCatalogue(),
    actor?.companyId ? shortlistOf(actor.companyId, actor.personId, actor) : [],
    actor?.companyId ? postedBy(actor.companyId) : [],
    fieldTree(), industryTree(), // the one list, by bracket (client checklist, item 74.6)
  ]);
  if (pageNo === 1) void noteAppearances(rows.map((r) => r.id), actor);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const filtered = Object.entries(sp).some(([k, v]) => v && k !== "page");
  const canAct = allowed(actor, "company.act", null);
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const onList = new Set(listed.map((l) => l.id));
  const shown = rows.filter((c) => c.id !== actor?.companyId); // your own company is not listed to you, so it is not counted either
  const openJobs = posted.filter((j) => j.state === "open");
  /** A chip is a link that applies at once: this page's query with one key set, or cleared when it is already set. */
  const href = (k: keyof SP, v: string | null) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== k && key !== "page") q.set(key, val); if (v !== null && sp[k] !== v) q.set(k, v); const s = q.toString(); return s ? `/directory?${s}` : "/directory"; };
  const pageHref = (n: number) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== "page") q.set(key, val); if (n > 1) q.set("page", String(n)); const s = q.toString(); return s ? `/directory?${s}` : "/directory"; };
  const sort = sp.sort ?? "deliveries";
  const fieldOn = sp.field ? hue[sp.field] : null;
  const on = [
    ...(sp.field ? [{ k: "field", label: fieldOn?.name ?? sp.field, hue: fieldOn?.hue_solid, off: href("field", null) }] : []),
    ...(sp.industry ? [{ k: "industry", label: indTree.find((b) => b.id === sp.industry)?.name ?? indTree.flatMap((b) => b.subs).find((x) => x.id === sp.industry)?.name ?? sp.industry, hue: undefined, off: href("industry", null) }] : []),
    ...(sp.available === "1" ? [{ k: "available", label: "Available now", hue: undefined, off: href("available", null) }] : []),
    ...(sp.recent ? [{ k: "recent", label: "Delivered in the last 90 days", hue: undefined, off: href("recent", null) }] : []),
    ...(sp.sort && sp.sort !== "deliveries" ? [{ k: "sort", label: SORTS.find((x) => x.k === sp.sort)?.label ?? sp.sort, hue: undefined, off: href("sort", null) }] : []),
    ...(sp.location ? [{ k: "location", label: sp.location, hue: undefined, off: href("location", null) }] : []),
    ...(sp.size ? [{ k: "size", label: `${sp.size} people`, hue: undefined, off: href("size", null) }] : []),
    ...(sp.score ? [{ k: "score", label: `Score ${sp.score} or more`, hue: undefined, off: href("score", null) }] : []),
  ];
  // the entrance: the first dozen cards staggered and the rest together (design/11: stagger only the first 12)
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 12) * 30}ms` } as React.CSSProperties);
  return (
    // the page walks in (design/11 motion): the head, then the count, then the first dozen cards; travel only
    <div className="grid gap-6 pt-2 min-w-0">
      {/* the head (2026-11-25, flat as the house's other heads: no dark room): the title and its claim, the shortlist as an outlined door,
          one search box on the surface, then the fields and the orders as the house's chips, whose pick slides from one to the next */}
      <header className="arrive grid gap-5 pb-6 border-b border-line">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h1 className="font-display font-[800] text-[32px] md:text-[42px] leading-[0.95] tracking-[-0.04em] text-ink min-w-0">Companies</h1>
          {actor?.companyId && (
            <Link href="/directory/shortlist" className={LINE}>
              <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" /></svg>
              My shortlist{listed.length > 0 && <span className="grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-brand text-[11px] font-bold text-[#1b1420] tabular-nums">{listed.length}</span>}
            </Link>
          )}
        </div>
        {/* the search and the filters on one line (2026-11-25): the filters live in a modal behind one button, and what is on shows under
            the line as pills, each one press from gone */}
        <div className="flex gap-2 items-center w-full sm:max-w-[680px]">
          <Form action="/directory" scroll={false} role="search" className="flex items-center flex-1 min-w-0 h-12 rounded-full pl-4 pr-1.5 gap-2 bg-surface shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-shadow focus-within:shadow-[inset_0_0_0_2px_var(--color-ink-3)]">
            {Object.entries(sp).filter(([k, v]) => v && k !== "q" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-ink-3"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            {/* no focus ring on the inner box: the pill itself darkens its ring as the focus */}
            <input key={`q:${sp.q ?? ""}`} name="q" type="search" defaultValue={sp.q ?? ""} placeholder="Name, trade or what they do" maxLength={80} aria-label="Search"
              className="mk-doorsearch flex-1 min-w-0 h-full bg-transparent text-[15px] text-ink placeholder:text-ink-3" />
            <button type="submit" className="shrink-0 h-9 px-4 rounded-full bg-ink text-paper text-[13.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90">Find</button>
          </Form>
          <FilterDialog on={on.length} done={`Show ${shown.length} ${shown.length === 1 ? "company" : "companies"}${more ? " and more" : ""}`} clearHref={on.length ? (sp.q ? `/directory?q=${encodeURIComponent(sp.q)}` : "/directory") : null}>
            <section className="grid gap-2.5">
              <h3 className="text-[13px] font-semibold text-ink-3">Industry</h3>
              <div role="group" aria-label="Industry" className="flex gap-1.5 flex-wrap">
                <Chip href={href("industry", null)} active={!sp.industry}>Every industry</Chip>
                {indTree.map((b) => <Chip key={b.id} href={href("industry", b.id)} active={sp.industry === b.id || !!sp.industry?.startsWith(`${b.id}.`)}>{b.name}</Chip>)}
              </div>
              {sp.industry && (() => { const b = indTree.find((x) => x.id === sp.industry!.split(".")[0]); return b ? (
                <div role="group" aria-label={`In ${b.name}`} className="flex gap-1.5 flex-wrap pl-3">
                  {b.subs.map((x) => <Chip key={x.id} href={href("industry", x.id)} active={sp.industry === x.id}>{x.name}</Chip>)}
                </div>) : null; })()}
            </section>
            <section className="grid gap-2.5">
              <h3 className="text-[13px] font-semibold text-ink-3">Field of work</h3>
              <Chip href={href("field", null)} active={!sp.field}>Every field</Chip>
              {workTree.map((b) => (
                <div key={b.id || "loose"} role="group" aria-label={b.name} className="grid gap-1">
                  <span className="text-[12px] text-ink-3">{b.name}</span>
                  <div className="flex gap-1.5 flex-wrap">{b.fields.map((f) => { const h = hue[f.id]; return <Chip key={f.id} href={href("field", f.id)} active={sp.field === f.id} tint={false} hue={h ? { solid: h.hue_solid, room: h.hue_room, deep: h.hue_deep } : undefined}>{f.name}</Chip>; })}</div>
                </div>
              ))}
            </section>
            <section className="grid gap-2.5">
              <h3 className="text-[13px] font-semibold text-ink-3">Show</h3>
              <div role="group" aria-label="Show" className="flex gap-1.5 flex-wrap">
                <Chip href={href("available", "1")} active={sp.available === "1"}>Available now</Chip>
                <Chip href={href("recent", "90")} active={!!sp.recent}>Delivered in the last 90 days</Chip>
              </div>
            </section>
            <section className="grid gap-2.5">
              <h3 className="text-[13px] font-semibold text-ink-3">Order</h3>
              <div role="group" aria-label="Order" className="flex gap-1.5 flex-wrap">
                {SORTS.map((s) => <Chip key={s.k} href={href("sort", s.k === "deliveries" ? null : s.k)} active={sort === s.k}>{s.label}</Chip>)}
              </div>
            </section>
            <section className="grid gap-2.5">
              <h3 className="text-[13px] font-semibold text-ink-3">Where, size and score</h3>
              <Form action="/directory" scroll={false} className="grid gap-2 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-end">
                {Object.entries(sp).filter(([k, v]) => v && !["location", "size", "score", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <Field label="Location"><Input key={`location:${sp.location ?? ""}`} name="location" defaultValue={sp.location ?? ""} placeholder="Any place" aria-label="Location" /></Field>
                <Field label="Size"><Select key={`size:${sp.size ?? ""}`} name="size" defaultValue={sp.size ?? ""} aria-label="Size"><option value="">Any size</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
                <Field label="Score at least"><Select key={`score:${sp.score ?? ""}`} name="score" defaultValue={sp.score ?? ""} aria-label="Score at least"><option value="">Any score</option>{[20, 40, 60, 80].map((s) => <option key={s} value={s}>score ≥ {s}</option>)}</Select></Field>
                <button className="h-11 rounded-full bg-ink text-paper px-5 text-[13.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90" type="submit">Apply</button>
              </Form>
            </section>
          </FilterDialog>
        </div>
        {on.length > 0 && (
          <div className="flex gap-1.5 flex-wrap" aria-label="Filters on">
            {on.map((f) => (
              <Link key={f.k} href={f.off} scroll={false} aria-label={`Remove ${f.label}`} className="group inline-flex items-center gap-1.5 h-8 pl-3 pr-2 rounded-full bg-surface text-[12.5px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-sunk">
                {f.hue && <span aria-hidden className="w-[3px] h-[11px] rounded-[2px]" style={{ background: f.hue }} />}{f.label}
                <span aria-hidden className="grid place-items-center size-5 rounded-full bg-sunk text-ink-3 transition-colors group-hover:bg-line group-hover:text-ink"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></span>
              </Link>
            ))}
          </div>
        )}
      </header>
      <div className="arrive flex items-center justify-between gap-3 flex-wrap" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <span className="text-[13.5px] text-ink-2">{pageNo > 1 && <>Page {pageNo} · </>}<b className="font-display font-[800] text-[20px] text-ink tabular-nums mr-1">{shown.length}</b>{shown.length === 1 ? "company" : "companies"}{more && " shown, more follow"}</span>
        <span className="flex gap-2 flex-wrap">
        {filtered && <Link href="/directory" scroll={false} className={QUIET}><svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>Clear every filter</Link>}
        {/* demo companies are listed and marked, as the market lists its demo jobs, so a company met on the Wire or in a room can be found
            (SPEC §Platform L577, 25 T-20); the link that hid them is gone (user 2026-11-28), ?demo=0 still reads */}
        </span>
      </div>
      {shown.length === 0 ? (
        <EmptyState title={filtered ? "No company matches" : "No companies listed yet"} what={filtered ? "Fewer filters will show more." : "The directory fills as companies join and choose to be listed."} next={filtered ? { label: "Clear the filters", href: "/directory", scroll: false } : { label: "Be the first", href: "/join" }} />
      ) : (
        <MenuRow className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* each card from its wrapper (house hover grammar): the wrapper's box never moves, the card inside lifts and rings */}
          {shown.map((c) => <div key={c.id} className="mk-cardwrap arrive grid min-w-0" style={step()}><CompanyCard c={c} hue={hue} acting={!!actor?.companyId && actor.companyId !== c.id} gate={gate()} listed={onList.has(c.id)} openJobs={openJobs} /></div>)}
        </MenuRow>
      )}
      {/* every company is reachable by browsing, not only the first page (P2-8) */}
      {(more || pageNo > 1) && (
        <nav className="flex gap-2 justify-center" aria-label="Pages">
          {pageNo > 1 && <Link href={pageHref(pageNo - 1)} className={LINE}><span aria-hidden>←</span>Previous companies</Link>}
          {more && <Link href={pageHref(pageNo + 1)} className={LINE}>More companies<span aria-hidden>→</span></Link>}
        </nav>
      )}
      {/* how companies and jobs meet: one grid cut by hairlines, each way with its number in the brand's tint and the way on; it rises in
          as it comes up the screen */}
      <section id="meet" className="scroll-rise grid gap-4 scroll-mt-6" aria-label="How companies and jobs meet">
        <H>How companies and jobs meet</H>
        <ol className="grid gap-px rounded-[22px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] md:grid-cols-3">
          {MEET.map((m, i) => (
            <li key={m.title} className="bg-surface p-5 grid gap-3 content-start">
              <span className="flex items-center gap-3">
                <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px] font-display font-[800] text-[15px]" style={{ background: "var(--tint-brand)", color: "var(--color-brand-ink)" }}>{i + 1}</span>
                <h3 className="text-[15px] font-semibold text-ink">{m.title}</h3>
              </span>
              <Link href={m.href} className="group justify-self-start inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink hover:underline underline-offset-2">{m.go}<svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
