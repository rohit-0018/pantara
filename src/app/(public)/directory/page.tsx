import { DEFAULT_FMT } from "@/core/when";
import Form from "next/form";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { companiesPage, shortlistOf } from "@/modules/directory/queries";
import { noteAppearances } from "@/core/views";
import { postedBy } from "@/modules/jobs/queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { CompanyCard } from "@/modules/directory/ui/CompanyCard";
import { PRoom, Label } from "@/ui/proto";
import { Input, Select, ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode, num } from "@/core/params";
import { NightRoom } from "@/ui/NightRoom";

export const metadata = { title: "Companies", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", openGraph: { title: "Companies · Pantara", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

type SP = { q?: string; field?: string; location?: string; size?: string; score?: string; available?: string; recent?: string; sort?: string; demo?: string; page?: string };
const SORTS = [{ k: "deliveries", label: "Most delivered" }, { k: "score", label: "Highest score" }, { k: "recent", label: "Finished most recently" }, { k: "name", label: "Name" }] as const;
const MEET = [
  { title: "A company finds the job", body: "Open jobs sit on the Market. Fits my record shows the ones in fields the company has already worked in; it applies or takes the job from there.", href: "/market", go: "Open the Market" },
  { title: "A poster finds the company", body: "Here: filter by field, see what each company delivered and its score, shortlist a few and invite one to a job you posted.", href: "/directory/shortlist", go: "Your shortlist" },
  { title: "The job suggests companies", body: "On an open job you posted, Pantara lists companies with confirmed work in that job's field, most first, each with an Offer it to them button.", href: "/work?side=issued", go: "Your posted jobs" },
];
/** The door's chip (the market door's reading chips): a breath of white for the ground, a field marked by a dot in its colour (an inset
 *  stripe bent round the pill's end into a crescent), persimmon with the ink literal when on — the night room flips --color-ink, and
 *  white on persimmon fails AA (design/11). */
function DoorChip({ href, on, hue, children }: { href: string; on: boolean; hue?: string; children: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-current={on ? "true" : undefined} className="inline-flex items-center gap-2 min-h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap"
      style={on ? { background: "var(--color-brand)", color: "#1b1420" } : { background: "rgba(255,255,255,0.07)", color: "#fdfbff" }}>
      {hue && <span aria-hidden className="w-2 h-2 rounded-full shrink-0" style={{ background: on ? "#1b1420" : hue }} />}{children}
    </Link>
  );
}

export default async function Directory({ searchParams }: { searchParams: Promise<SP> }) {
  const read = await readParams(searchParams);
  const sp = { ...read, field: fieldCode(read.field) }; // an unknown shape of field code is no filter, not a fault
  const actor = await viewer();
  const pageNo = Math.max(1, num(sp.page) ?? 1);
  const [{ rows, more }, fields, listed, posted] = await Promise.all([
    companiesPage({ page: pageNo, q: sp.q?.slice(0, 80), field: sp.field?.slice(0, 8), location: sp.location?.slice(0, 80), size: sp.size, scoreMin: num(sp.score), available: sp.available === "1", demo: sp.demo !== "0", /* shown and marked, as the market shows its demo jobs (25 T-20) */ deliveredWithinDays: num(sp.recent), sort: (sp.sort as "deliveries") ?? "deliveries" }, actor?.companyId ?? null, actor),
    fieldCatalogue(),
    actor?.companyId ? shortlistOf(actor.companyId, actor.personId, actor) : [],
    actor?.companyId ? postedBy(actor.companyId) : [],
  ]);
  if (pageNo === 1) void noteAppearances(rows.map((r) => r.id), actor);
  const hue = Object.fromEntries(fields.map((f) => [f.id, f]));
  const filtered = Object.entries(sp).some(([k, v]) => v && k !== "page");
  const tz = actor?.settings ?? DEFAULT_FMT;
  const canAct = allowed(actor, "company.act", null);
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const onList = new Set(listed.map((l) => l.id));
  const openJobs = posted.filter((j) => j.state === "open");
  /** A chip is a link that applies at once: this page's query with one key set, or cleared when it is already set. */
  const href = (k: keyof SP, v: string | null) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== k && key !== "page") q.set(key, val); if (v !== null && sp[k] !== v) q.set(k, v); const s = q.toString(); return s ? `/directory?${s}` : "/directory"; };
  const pageHref = (n: number) => { const q = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (val && key !== "page") q.set(key, val); if (n > 1) q.set("page", String(n)); const s = q.toString(); return s ? `/directory?${s}` : "/directory"; };
  const sort = sp.sort ?? "deliveries";
  const moreFilters = !!(sp.location || sp.size || sp.score);
  // the entrance: the first dozen cards staggered and the rest together (design/11: stagger only the first 12)
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 12) * 30}ms` } as React.CSSProperties);
  return (
    // the page walks in (design/11 motion): the door, then the count, then the first dozen cards; travel only
    <div className="grid gap-6 pt-2 min-w-0">
      <NightRoom />
      {/* the dark counter (hamilton/uiexperiment): the directory joins the market's night door — one white search pill, the fields
          as the door's own chips, persimmon for whatever is picked */}
      <PRoom tone="dark" className="arrive grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="grid gap-2.5 min-w-0 max-w-[56ch]">
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="w-7 h-7 rounded-[8px] grid place-items-center text-white" style={{ background: "var(--color-d-pr)" }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><circle cx="17" cy="9" r="2.4" /><path d="M15.5 14.8c2.3.2 4 1.4 4.6 3.7" /></svg>
              </span>
              <Label className="tracking-[0.18em]">Find a company</Label>
            </div>
            <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[0.95] tracking-[-0.04em]">Companies</h1>
            <p className="text-[14.5px] md:text-[15.5px] leading-[1.45] max-w-[52ch]">Ranked by work other companies confirmed, never by money. Shortlist the ones you like, then invite them to a job. <a href="#meet" className="underline font-semibold">How companies and jobs meet ↓</a></p>
          </div>
          {actor?.companyId && <ButtonLink href="/directory/shortlist" tone="dark" className="border border-oline">My shortlist{listed.length > 0 && ` · ${listed.length}`}</ButtonLink>}
        </div>
        {/* one wide box, as the market's door: the one bright thing in the dark room is the box you type into */}
        <Form action="/directory" scroll={false} role="search" className="flex items-center w-full sm:max-w-[520px] h-12 rounded-full pl-4 pr-1.5 gap-2" style={{ background: "#fff", color: "#1b1420" }}>
          {Object.entries(sp).filter(([k, v]) => v && k !== "q" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 opacity-50"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          {/* no focus ring on the inner box: the white pill is itself the focus (the market door's rule) */}
          <input key={`q:${sp.q ?? ""}`} name="q" type="search" defaultValue={sp.q ?? ""} placeholder="Name, trade or what they do" maxLength={80} aria-label="Search"
            className="mk-doorsearch flex-1 min-w-0 h-full bg-transparent text-[15px] placeholder:text-[color-mix(in_srgb,currentColor_45%,transparent)]" />
          <button type="submit" className="shrink-0 h-9 px-4 rounded-full text-[13.5px] font-semibold cursor-pointer" style={{ background: "#1b1420", color: "#fff" }}>Find</button>
        </Form>
        <div className="grid gap-2.5">
          <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Field">
            <DoorChip href={href("field", null)} on={!sp.field}>Every field</DoorChip>
            {fields.map((f) => <DoorChip key={f.id} href={href("field", f.id)} on={sp.field === f.id} hue={f.hue_solid}>{f.name}</DoorChip>)}
          </div>
          <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Show and order">
            <DoorChip href={href("available", "1")} on={sp.available === "1"}>Available now</DoorChip>
            <DoorChip href={href("recent", "90")} on={!!sp.recent}>Delivered in the last 90 days</DoorChip>
            <span aria-hidden className="w-px h-6 mx-1" style={{ background: "rgba(255,255,255,.18)" }} />
            {SORTS.map((s) => <DoorChip key={s.k} href={href("sort", s.k === "deliveries" ? null : s.k)} on={sort === s.k}>{s.label}</DoorChip>)}
          </div>
          <details className="text-[13px]" open={moreFilters}>
            <summary className="cursor-pointer font-semibold w-fit py-1">More filters{moreFilters && " · on"}</summary>
            <Form action="/directory" scroll={false} className="mt-2 flex gap-2 flex-wrap items-end">
              {Object.entries(sp).filter(([k, v]) => v && !["location", "size", "score", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <Input key={`location:${sp.location ?? ""}`} name="location" defaultValue={sp.location ?? ""} placeholder="Location" aria-label="Location" className="w-[180px] bg-surface" />
              <Select key={`size:${sp.size ?? ""}`} name="size" defaultValue={sp.size ?? ""} aria-label="Size" className="w-[140px] bg-surface"><option value="">Any size</option>{["1", "2-10", "11-50", "51-200", "201+"].map((s) => <option key={s}>{s}</option>)}</Select>
              <Select key={`score:${sp.score ?? ""}`} name="score" defaultValue={sp.score ?? ""} aria-label="Score at least" className="w-[150px] bg-surface"><option value="">Any score</option>{[20, 40, 60, 80].map((s) => <option key={s} value={s}>score ≥ {s}</option>)}</Select>
              <button className="rounded-full border border-current px-4 py-2 text-[13px] font-semibold" type="submit">Apply</button>
            </Form>
          </details>
        </div>
      </PRoom>
      <div className="arrive flex items-baseline justify-between gap-3 flex-wrap text-[13px]" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <span>{pageNo > 1 && <>Page {pageNo} · </>}<b className="font-display font-[800] text-[18px]">{rows.length}</b> {rows.length === 1 ? "company" : "companies"}{more && " shown, more follow"}{filtered && <> · <Link href="/directory" scroll={false} className="underline">clear every filter</Link></>}</span>
        {/* demo companies are listed and marked, as the market lists its demo jobs, so a company met on the Wire or in a room can be found
            (SPEC §Platform L577, 25 T-20); one link hides them */}
        <Link href={href("demo", "0")} scroll={false} className="underline">{sp.demo === "0" ? "Show demo companies" : "Hide demo companies"}</Link>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? "No company matches" : "No companies listed yet"} what={filtered ? "Fewer filters will show more." : "The directory fills as companies join and choose to be listed."} next={filtered ? { label: "Clear the filters", href: "/directory", scroll: false } : { label: "Be the first", href: "/join" }} />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* each card from its wrapper (house hover grammar): the wrapper's box never moves, the card inside lifts and rings */}
          {rows.filter((c) => c.id !== actor?.companyId).map((c) => <div key={c.id} className="mk-cardwrap arrive grid min-w-0" style={step()}><CompanyCard c={c} hue={hue} tz={tz} acting={!!actor?.companyId && actor.companyId !== c.id} gate={gate()} listed={onList.has(c.id)} openJobs={openJobs} /></div>)}
        </div>
      )}
      {/* every company is reachable by browsing, not only the first page (P2-8) */}
      {(more || pageNo > 1) && (
        <nav className="flex gap-3 justify-center text-[14px] font-semibold" aria-label="Pages">
          {pageNo > 1 && <Link href={pageHref(pageNo - 1)} className="underline">← Previous companies</Link>}
          {more && <Link href={pageHref(pageNo + 1)} className="underline">More companies →</Link>}
        </nav>
      )}
      <section id="meet" className="arrive grid gap-3 scroll-mt-6" style={{ "--delay": "180ms" } as React.CSSProperties} aria-labelledby="meet-h">
        <h2 id="meet-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.035em]">How companies and jobs meet</h2>
        <ol className="grid md:grid-cols-3 gap-3">
          {MEET.map((m, i) => (
            <li key={m.title} className="rounded-[20px] bg-surface p-5 grid gap-2 content-start">
              <span className="w-8 h-8 rounded-full bg-sunk grid place-items-center font-display font-[800] text-[15px]">{i + 1}</span>
              <h3 className="font-semibold text-[15px]">{m.title}</h3>
              <p className="text-[13px] text-ink-2 leading-[1.5]">{m.body}</p>
              <Link href={m.href} className="text-[13px] font-semibold hover:underline">{m.go} →</Link>
            </li>
          ))}
        </ol>
        <p className="text-[12.5px] text-ink-2">Nobody is matched by a hidden rule or by paying. Every order on this page comes from the record, and the score says how it is made on each company&apos;s page.</p>
      </section>
    </div>
  );
}
