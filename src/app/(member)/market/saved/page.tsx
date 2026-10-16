import { EmptyState } from "@/ui/EmptyState";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt } from "@/core/money";
import { savedOf, searchesOf } from "@/modules/jobs/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { unsaveJobAction, saveSearchAction, deleteSearchAction } from "@/app/_actions/jobs";

export const metadata = { title: "Saved" };

/** A saved search in words: what it filters by, nothing else. */
const describe = (p: Record<string, string>) => [p.q && `"${p.q}"`, p.field && `field ${p.field}`, p.state && p.state !== "open" && p.state, p.priceMin && `from ${(Number(p.priceMin) / 100).toLocaleString("en-GB")}`, p.priceMax && `up to ${(Number(p.priceMax) / 100).toLocaleString("en-GB")}`, p.paymentKind && `paid in ${p.paymentKind}`, p.dueBefore && `due before ${p.dueBefore}`].filter(Boolean).join(" · ") || "every open job";

export default async function Saved() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/market/saved");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Saved" />;
  const [jobs, searches] = await Promise.all([savedOf(actor.companyId), searchesOf(actor.companyId)]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room><Display>Saved</Display><Lead className="mt-2">Jobs you kept to come back to, and searches that tell you when something new matches.</Lead></Room>
      <Room as="section">
        <Meta>Saved jobs · {jobs.length}</Meta>
        {jobs.length === 0 ? <div className="mt-3"><EmptyState title="Nothing saved yet" what="Save for later on any open job and it waits here; a saved search tells you when a new match appears." next={{ label: "Open the market", href: "/market" }} /></div> : <div className="grid gap-2 mt-3">{jobs.map((j) => (
          <Card key={j.id} tone="sunk" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
            <div><Mono>{j.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${j.code}`}>{j.title}</Link> · <Pill hue={{ room: j.hue_room, deep: j.hue_deep }}>{j.field_name}</Pill> <Pill>{STATE_LABEL[j.state]}</Pill> · {fmt(j.price, j.currency)} · {j.poster_name}</div>
            <ActForm gate={gate()} action={unsaveJobAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="jobId" value={j.id} /></ActForm>
          </Card>
        ))}</div>}
      </Room>
      <Room as="section">
        <Meta>Saved searches · {searches.length}</Meta>
        <ActForm gate={gate()} action={saveSearchAction} submit="Save this search" tone="line" className="mt-3 grid md:grid-cols-4 gap-2 items-end">
          <Field label="Name"><Input name="name" required maxLength={80} /></Field>
          <Field label="Words"><Input name="q" maxLength={120} /></Field>
          <Field label="Field id"><Input name="field" maxLength={8} placeholder="PR" /></Field>
          <Field label="Price from"><Input name="priceMin" inputMode="numeric" /></Field>
          <Field label="Price up to"><Input name="priceMax" inputMode="numeric" /></Field>
          <Field label="Payment kind"><Select name="paymentKind" defaultValue=""><option value="">any</option><option value="fiat">fiat</option><option value="usdc">USDC</option></Select></Field>
          <Field label="Due before"><Input name="dueBefore" type="date" /></Field>
        </ActForm>
        {searches.length > 0 && <ul className="mt-3 grid gap-1 text-[13px]">{searches.map((s) => <li key={s.id} className="flex items-center justify-between gap-2 flex-wrap"><span><b>{s.name}</b> · {describe(s.params as Record<string, string>)} · {s.last_seen_count} matching{s.last_run_at && <> · checked {fmtDateTime(s.last_run_at, actor.settings)}</>}</span><ActForm gate={gate()} action={deleteSearchAction} submit="Delete" tone="line" follow={false}><input type="hidden" name="searchId" value={s.id} /></ActForm></li>)}</ul>}
      </Room>
    </div>
  );
}
