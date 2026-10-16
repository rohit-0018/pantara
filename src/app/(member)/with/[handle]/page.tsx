import type { Metadata } from "next";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { fmtDate, fmtMonth } from "@/core/when";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { pair } from "@/modules/pairs/queries";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Figure, Select, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { openToAction } from "@/app/_actions/pairs";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ of?: string }> }): Promise<Metadata> {
  const { handle } = await params; const sp = await searchParams;
  const actor = await viewer();
  const meId = sp.of ? await (await import("@/modules/companies/queries")).companyByHandle(sp.of.toLowerCase()).then((c) => c?.company.id ?? null) : actor?.companyId ?? null;
  const p = actor && meId ? await pair(meId, handle.toLowerCase(), actor) : null;
  return { title: p ? `${p.me.name} & ${p.other.name}` : "Two companies" };
}
export default async function With({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ of?: string }> }) {
  const { handle } = await params;
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/with/${handle}`);
  // the page belongs to neither: a member sees "me and them"; `?of=` reads another pair when it has been opened
  const meId = sp.of ? (await import("@/modules/companies/queries")).companyByHandle(sp.of.toLowerCase()).then((c) => c?.company.id ?? null) : actor.companyId;
  const myId = await meId;
  if (!myId) return <NeedsCompany actor={actor} place="The shared page" />;
  const p = await pair(myId, handle.toLowerCase(), actor);
  if (!p) notFound();
  const tz = actor.settings;
  const sums = (t: Record<string, bigint>) => Object.entries(t).map(([c, v]) => fmt(v, c)).join(" · ") || "—";
  const warn = p.concentration.mine >= 0.6 || p.concentration.theirs >= 0.6;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Meta>Shared page · belongs to neither</Meta>
        <Display className="mt-1"><Link className="hover:underline" href={`/record/${p.me.handle}`}>{p.me.name}</Link> <span className="text-ink-3">&</span> <Link className="hover:underline" href={`/record/${p.other.handle}`}>{p.other.name}</Link></Display>
        <Lead className="mt-2">Every job between the two, open and finished, from the record. Who may open this page: {p.access === "parties" ? "the two of you" : p.access === "members" ? "any member" : "anyone"}{p.party && p.mine !== p.theirs && <> (you chose {p.mine === "parties" ? "the two of you" : p.mine}; {p.other.name} chose {p.theirs === "parties" ? "the two of you" : p.theirs}; the narrower choice wins)</>}.</Lead>
        <div className="grid md:grid-cols-4 gap-4 mt-5">
          <Figure value={p.counts.all} label="jobs between you" source={`${p.counts.done} of them confirmed`} />
          <Figure value={p.counts.first ? `${fmtMonth(p.counts.first, tz)} → ${fmtMonth(p.counts.last!, tz)}` : "—"} label="period" thin={!p.counts.first} />
          <Figure value={p.counts.largest ? fmt(p.counts.largest.price, p.counts.largest.currency) : "—"} label="largest" source={p.counts.largest?.code} thin={!p.counts.largest} />
          <Figure value={p.counts.handedBack} label="handed back" />
        </div>
        <p className="text-[13px] mt-4">Confirmed volume: {sums(p.counts.totals)}. Concentration: {Math.round(p.concentration.mine * 100)}% of {p.me.name}&apos;s confirmed volume is with {p.other.name}; {Math.round(p.concentration.theirs * 100)}% of theirs is with you.{warn && <b> The two trade mostly with each other and little else.</b>}{p.vouch && <> · Vouch: {p.vouch === "solid" ? "superseded by real work (solid line)" : "confirmed (dotted line)"}</>}</p>
        {p.party && actor.companyId === p.me.id && (
          <div className="mt-4 flex gap-3 flex-wrap items-end">
            <ButtonLink href={`/inbox?with=${p.other.handle}`} tone="quiet">Message them</ButtonLink>
            <ButtonLink href={`/jobs/new?invite=${p.other.id}`} tone="quiet">Post a job to them</ButtonLink>
            <ButtonLink href="/jobs/new" tone="quiet">Start a new job</ButtonLink>
            <ActForm gate={canAct} action={openToAction} submit="Set" tone="line" follow={false} className="flex gap-2 items-end"><input type="hidden" name="otherCompanyId" value={p.other.id} /><Select name="audience" aria-label="Who may open this page" defaultValue={p.mine} className="py-1.5"><option value="parties">readable by the two of us</option><option value="members">readable by members</option><option value="public">readable by anyone</option></Select></ActForm>
          </div>
        )}
      </Room>
      {p.waiting.length > 0 && (
        <Room tone="soft"><Meta>Who waits on whom</Meta><ul className="mt-2 grid gap-1 text-[13.5px]">{p.waiting.map((w) => <li key={w.code}><Mono>{w.code}</Mono> · <Link className="underline" href={`/jobs/${w.code}`}>{w.title}</Link> · {STATE_LABEL[w.state]} · {w.waitsOnMe && w.waitsOnThem ? "waits on both" : w.waitsOnMe ? `waits on ${p.me.name}` : w.waitsOnThem ? `waits on ${p.other.name}` : "waits on nobody"}{w.what && <> · {w.what}</>}</li>)}</ul></Room>
      )}
      {p.jobs.length === 0 ? <EmptyState title="No jobs between you yet" what="Post one and offer it to them, or accept one of theirs." next={{ label: "Post a job", href: "/jobs/new" }} /> : (
        <Room>
          <Meta>Every job between you</Meta>
          <div className="grid gap-2 mt-3">{p.jobs.map((j) => (
            <Card key={j.id} tone="sunk" className="py-3 text-[13.5px] flex items-center justify-between gap-3 flex-wrap">
              <div><Mono>{j.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${j.code}`}>{j.title}</Link> · <Pill hue={{ room: j.hue_room, deep: j.hue_deep }}>{j.field_name}</Pill> <Pill>{STATE_LABEL[j.state]}</Pill><div className="text-[12.5px] text-ink-3 mt-0.5">{j.posterIsMe ? `${p.me.name} posted` : `${p.other.name} posted`}{j.accepted_at && <> · accepted {fmtDate(j.accepted_at, tz)}</>}{j.confirmed_at && <> · confirmed {fmtDate(j.confirmed_at, tz)}</>}</div></div>
              <div className="font-semibold">{fmt(j.price, j.currency)}</div>
            </Card>
          ))}</div>
        </Room>
      )}
    </div>
  );
}
