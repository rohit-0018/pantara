// Every person with an account, on a company or on none (status report 2026-12-11, B11): found by name or email, newest first.
import Link from "next/link";
import Form from "next/form";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { readParams } from "@/core/params";
import { peoplePage, PEOPLE_FILTERS } from "@/modules/admin/queries";
import { Room, Display, Card, Pill, Input } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export async function generateMetadata() { await operatorOnly(); return { title: "People" }; } // a 404 keeps the not-found title (QA 2026-12-11)

export default async function People({ searchParams }: { searchParams: Promise<{ q?: string; only?: string; before?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings;
  const sp = await readParams(searchParams);
  const { rows, next } = await peoplePage({ q: sp.q, only: sp.only, before: sp.before });
  const keep = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(Object.entries({ only: sp.only, q: sp.q, ...extra }).filter(([, v]) => v) as [string, string][]).toString(); return u ? `/ops/people?${u}` : "/ops/people"; };
  return (
    <Room>
      <Display>People</Display>
      <nav aria-label="Show" className="mt-3 flex gap-2 flex-wrap text-[12.5px]">{[["", "Everyone"], ...Object.entries(PEOPLE_FILTERS)].map(([k, label]) => { const on = (sp.only ?? "") === k; return <Link key={k} href={keep({ only: k || undefined })} scroll={false} aria-current={on ? "page" : undefined} className={`rounded-full px-3 py-1 whitespace-nowrap ${on ? "bg-ink text-paper" : "bg-sunk"}`}>{label}</Link>; })}</nav>
      <Form action="/ops/people" scroll={false} role="search" className="mt-3 flex gap-2 flex-wrap items-center">
        {sp.only && <input type="hidden" name="only" value={sp.only} />}
        <label htmlFor="person-q" className="sr-only">Find a person by name or email</label>
        <span className="w-[min(280px,60vw)]"><Input id="person-q" name="q" defaultValue={sp.q ?? ""} placeholder="Name or email" /></span>
        <button className="h-11 shrink-0 rounded-full bg-ink text-paper px-5 text-[13px] font-semibold" type="submit">Find</button>
        {(sp.q || sp.before) && <Link href={keep({ q: undefined })} scroll={false} className="text-[13px] underline">Clear</Link>}
      </Form>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="Nobody found" what={sp.q ? `No name or email has "${sp.q}" in it${sp.only ? " under this filter" : ""}.` : "Nobody is under this filter."} /></div> : (
        <ul className="grid gap-2 mt-5">
          {rows.map((p) => (
            <li key={p.id}>
              <Link href={`/ops/people/${p.id}`} className="block rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                <Card tone="sunk" className={`ops-st ops-st-${p.suspended_at ? "bad" : p.state !== "active" ? "off" : p.verified_at ? "ok" : "warn"} py-3 text-[13px] flex items-center justify-between gap-3 flex-wrap`}>
                  <span className="min-w-0 break-words"><b>{p.name ?? p.email}</b>{p.name && <span className="text-ink-3"> {p.email}</span>} · {p.companies.length ? p.companies.join(", ") : "no company"} · since {fmtDate(p.created_at, when)}</span>
                  <span className="flex gap-1.5 flex-wrap">{p.suspended_at && <Pill>suspended</Pill>}{p.state !== "active" && <Pill>{p.state === "deleted" ? "closed" : "closing"}</Pill>}{!p.verified_at && <Pill>email not confirmed</Pill>}{p.is_operator && <Pill>operator</Pill>}</span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {next && <p className="mt-4"><Link href={keep({ before: next })} className="text-[13px] font-semibold underline">Older accounts →</Link></p>}
    </Room>
  );
}
