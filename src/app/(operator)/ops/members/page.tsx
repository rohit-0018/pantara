import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import Form from "next/form";
import { companiesPage } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Pill, Input } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { stateWord } from "@/ui/labels";
import { readParams } from "@/core/params";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Members" };

export default async function Members({ searchParams }: { searchParams: Promise<{ state?: string; q?: string; before?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await readParams(searchParams);
  // paged, with a name or handle search, so every company is reachable however many there are (27 S-15)
  const { rows, next } = await companiesPage({ state: sp.state, q: sp.q, before: sp.before });
  const keep = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(Object.entries({ state: sp.state, q: sp.q, ...extra }).filter(([, v]) => v) as [string, string][]).toString(); return u ? `/ops/members?${u}` : "/ops/members"; };
  return (
    <Room>
      <Display>Members</Display>
      <Lead className="mt-2">Every company account and its state. A state change always records a reason and tells the owners.</Lead>
      <nav aria-label="State" className="mt-3 flex gap-2 flex-wrap text-[12.5px]">{["", "active", "restricted", "suspended", "removed", "closed"].map((s) => <Link key={s} href={keep({ state: s || undefined })} scroll={false} className={`rounded-full px-3 py-1 whitespace-nowrap ${sp.state === s || (!sp.state && !s) ? "bg-ink text-paper" : "bg-sunk"}`} aria-current={sp.state === s || (!sp.state && !s) ? "page" : undefined}>{s ? stateWord("company", s) : "All"}</Link>)}</nav>
      <Form action="/ops/members" scroll={false} role="search" className="mt-3 flex gap-2 flex-wrap items-center">
        {sp.state && <input type="hidden" name="state" value={sp.state} />}
        <label htmlFor="member-q" className="sr-only">Find a company by name or handle</label>
        <Input id="member-q" name="q" defaultValue={sp.q ?? ""} placeholder="Name or @handle" className="w-[min(280px,70vw)]" />
        <button className="h-11 shrink-0 rounded-full bg-ink text-paper px-5 text-[13px] font-semibold" type="submit">Find</button>
        {(sp.q || sp.before) && <Link href={keep({ q: undefined })} scroll={false} className="text-[13px] underline">Clear</Link>}
      </Form>
      {rows.length === 0 ? <div className="mt-5"><EmptyState title="No companies" what={sp.q ? `No company's name or handle has "${sp.q}" in it${sp.state ? " in this state" : ""}.` : "Nobody has joined yet, or none is in this state."} /></div> : (
        <div className="grid gap-2 mt-5">
          {rows.map((c) => (
            <Link key={c.id} href={`/ops/members/${c.id}`} className="block">
              <Card tone="sunk" className={`ops-st ops-st-${c.state === "active" ? "ok" : c.state === "restricted" ? "warn" : c.state === "suspended" ? "bad" : "off"} py-3 text-[13px] flex items-center justify-between gap-3 flex-wrap`}>
                <span><b>{c.name}</b> <span className="text-ink-3">@{c.handle}</span> · {c.people} {c.people === 1 ? "person" : "people"} · since {fmtDate(c.created_at, when)}</span>
                <span><Pill>{stateWord("company", c.state)}</Pill>{c.state_reason && <span className="ml-2 text-ink-3">{c.state_reason}</span>}</span>
              </Card>
            </Link>
          ))}
        </div>
      )}
      {next && <p className="mt-4"><Link href={keep({ before: next })} className="text-[13px] font-semibold underline">Older companies →</Link></p>}
    </Room>
  );
}
