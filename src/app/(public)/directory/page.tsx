import { OG_IMAGES } from "@/core/og";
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
import { PRoom, Chip, Label } from "@/ui/proto";
import { Input, Select, ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { readParams, fieldCode, num } from "@/core/params";

export const metadata = { title: "Companies", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", openGraph: { images: OG_IMAGES, title: "Companies · Pantara", description: "Companies on Pantara, ranked by work other companies confirmed, never by money.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

type SP = { q?: string; field?: string; location?: string; size?: string; score?: string; available?: string; recent?: string; sort?: string; demo?: string; page?: string };
const SORTS = [{ k: "deliveries", label: "Most delivered" }, { k: "score", label: "Highest score" }, { k: "recent", label: "Finished most recently" }, { k: "name", label: "Name" }] as const;
const MEET = [
  { title: "A company finds the job", body: "Open jobs sit on the Market. Fits my record shows the ones in fields the company has already worked in; it applies or takes the job from there.", href: "/market", go: "Open the Market" },
  { title: "A poster finds the company", body: "Here: filter by field, see what each company delivered and its score, shortlist a few and invite one to a job you posted.", href: "/directory/shortlist", go: "Your shortlist" },
  { title: "The job suggests companies", body: "On an open job you posted, Pantara lists companies with confirmed work in that job's field, most first, each with an Offer it to them button.", href: "/work?side=issued", go: "Your posted jobs" },
];
const HUB = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };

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
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <PRoom tone="hue" hue={HUB} className="grid gap-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="rise-stagger grid gap-2 min-w-0">
            <Label>Find a company</Label>
            <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Companies</h1>
            <p className="text-[15px] leading-[1.45] max-w-[58ch]">Ranked by work other companies confirmed, never by money. Shortlist the ones you like, then invite them to a job. <a href="#meet" className="underline font-semibold">How companies and jobs meet ↓</a></p>
          </div>
          {actor?.companyId && <ButtonLink href="/directory/shortlist" tone="quiet">My shortlist{listed.length > 0 && ` · ${listed.length}`}</ButtonLink>}
        </div>
        <Form action="/directory" scroll={false} role="search" className="flex gap-2 flex-wrap">
          {Object.entries(sp).filter(([k, v]) => v && k !== "q" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <Input key={`q:${sp.q ?? ""}`} name="q" defaultValue={sp.q ?? ""} placeholder="Name, trade or what they do" maxLength={80} aria-label="Search" className="flex-1 min-w-[200px] bg-surface" />
          <button className="rounded-full bg-brand text-on-brand px-6 py-2.5 text-[14px] font-semibold hover:bg-brand-lo" type="submit">Find</button>
        </Form>
        <div className="grid gap-2.5">
          <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Field">
            <Chip href={href("field", null)} active={!sp.field}>Every field</Chip>
            {fields.map((f) => <Chip key={f.id} href={href("field", f.id)} active={sp.field === f.id} hue={{ solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}
          </div>
          <div className="flex gap-1.5 items-center overflow-x-auto fade-x md:flex-wrap -mx-1 px-1 pb-1 md:pb-0 [&>*]:shrink-0" role="group" aria-label="Show and order">
            <Chip href={href("available", "1")} active={sp.available === "1"}>Available now</Chip>
            <Chip href={href("recent", "90")} active={!!sp.recent}>Delivered in the last 90 days</Chip>
            <span aria-hidden className="w-px h-6 bg-line mx-1" />
            {SORTS.map((s) => <Chip key={s.k} href={href("sort", s.k === "deliveries" ? null : s.k)} active={sort === s.k}>{s.label}</Chip>)}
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
      <div className="flex items-baseline justify-between gap-3 flex-wrap text-[13px]">
        <span>{pageNo > 1 && <>Page {pageNo} · </>}<b className="font-display font-[800] text-[18px]">{rows.length}</b> {rows.length === 1 ? "company" : "companies"}{more && " shown, more follow"}{filtered && <> · <Link href="/directory" scroll={false} className="underline">clear every filter</Link></>}</span>
        {/* demo companies are listed and marked, as the market lists its demo jobs, so a company met on the Wire or in a room can be found
            (SPEC §Platform L577, 25 T-20); one link hides them */}
        <Link href={href("demo", "0")} scroll={false} className="underline">{sp.demo === "0" ? "Show demo companies" : "Hide demo companies"}</Link>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? "No company matches" : "No companies listed yet"} what={filtered ? "Fewer filters will show more." : "The directory fills as companies join and choose to be listed."} next={filtered ? { label: "Clear the filters", href: "/directory", scroll: false } : { label: "Be the first", href: "/join" }} />
      ) : (
        <div className="rise-stagger grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {rows.filter((c) => c.id !== actor?.companyId).map((c) => <CompanyCard key={c.id} c={c} hue={hue} tz={tz} acting={!!actor?.companyId && actor.companyId !== c.id} gate={gate()} listed={onList.has(c.id)} openJobs={openJobs} />)}
        </div>
      )}
      {/* every company is reachable by browsing, not only the first page (P2-8) */}
      {(more || pageNo > 1) && (
        <nav className="flex gap-3 justify-center text-[14px] font-semibold" aria-label="Pages">
          {pageNo > 1 && <Link href={pageHref(pageNo - 1)} className="underline">← Previous companies</Link>}
          {more && <Link href={pageHref(pageNo + 1)} className="underline">More companies →</Link>}
        </nav>
      )}
      <section id="meet" className="grid gap-3 scroll-mt-6" aria-labelledby="meet-h">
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
