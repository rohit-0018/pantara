// One contact (design/42): who they are and where to reach them, your marks, the reply box that answers on the channel they wrote on, a
// draft from Pantara AI, the timeline, who on your team knows them, where their company fits yours, the mutuals watch and the details.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { SetUp } from "@/ui/UpLink";
import { contactOf, lookalikes } from "@/modules/crm/queries";
import { fitsWith } from "@/modules/crm/today";
import type { EventChannel } from "@/modules/crm/schema";
import { Face } from "@/modules/crm/ui/marks";
import { ReplyBox, type Route } from "@/modules/crm/ui/ReplyBox";
import { DraftPanel } from "@/modules/crm/ui/DraftPanel";
import { Timeline } from "@/modules/crm/ui/Timeline";
import { Fits } from "@/modules/crm/ui/Fits";
import { LinkCompany } from "@/modules/crm/ui/LinkCompany";
import { Marks, Handles, LogNote, Team, Watch, Manage } from "@/modules/crm/ui/ContactParts";
import "@/modules/crm/ui/crm.css";

type P = { params: Promise<{ id: string }> };
export const metadata = { title: "Contact", robots: { index: false } };

export default async function Contact({ params }: P) {
  const { id } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/contacts/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Contacts" />;
  const c = await contactOf(actor, id);
  if (!c) notFound();
  const [fit, twins] = await Promise.all([c.linked_company_id ? fitsWith(actor.companyId, c.linked_company_id, c.linked_name ?? c.name) : null, lookalikes(actor, c)]);
  const routes: Route[] = [
    ...(c.linked_company_id && c.linked_company_id !== actor.companyId ? [{ channel: "pantara" as const, value: null }] : []),
    ...(["whatsapp", "telegram", "email", "linkedin", "x", "instagram", "substack"] as const).flatMap((ch) => { const h = c.handles.find((x) => x.channel === ch) ?? (ch === "whatsapp" ? c.handles.find((x) => x.channel === "phone") : undefined); return h ? [{ channel: ch as EventChannel, value: h.value }] : []; }),
  ];
  const lastIn = c.timeline.find((e) => e.direction === "in")?.channel ?? null;
  const sub = [c.headline, c.linked_name ?? c.org].filter(Boolean).join(" at ");
  return (
    <div className="grid gap-6 pt-2 max-w-[1180px] w-full min-w-0">
      <SetUp label="Contacts" href="/contacts/all" />
      <header className="flex items-start gap-4 flex-wrap">
        <Face name={c.name} size={72} />
        <div className="grid gap-2 min-w-0 flex-1">
          <h1 className="font-display font-[800] text-[30px] md:text-[36px] tracking-[-0.04em] leading-[0.95] [overflow-wrap:anywhere]">{c.name}</h1>
          <p className="text-[15px] text-ink-2">{sub || "No role or company yet"}{c.linked_handle && <> · <Link href={`/record/${c.linked_handle}`} className="font-semibold underline underline-offset-4 text-ink">on Pantara</Link></>}{c.private && " · Private"}{c.demo && " · Demo"}</p>
          <Marks id={c.id} marks={c.marks} />
        </div>
      </header>
      <Handles id={c.id} handles={c.handles} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="grid gap-5 min-w-0">
          <section className="crm-block !pb-4" aria-labelledby="crm-reply-h">
            <h2 id="crm-reply-h">Reply</h2>
            <ReplyBox contactId={c.id} name={c.name} routes={routes} initial={lastIn} toCompanyId={c.linked_company_id} />
          </section>
          {routes.length > 0 && (
            <details className="crm-block !pb-4">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3"><span className="font-display font-[800] text-[18px] tracking-[-0.03em]">Draft a message</span><span className="text-[13px] text-ink-3">Pantara AI, for any channel</span></summary>
              <DraftPanel contactId={c.id} channels={routes.map((r) => r.channel)} initial={lastIn} />
            </details>
          )}
          <LogNote id={c.id} />
          <section className="crm-block" aria-labelledby="crm-tl"><h2 id="crm-tl">Timeline<small>{c.timeline.length ? `${c.timeline.length}${c.timeline.length === 60 ? "+" : ""}` : ""}</small></h2><Timeline rows={c.timeline} name={c.name} /></section>
        </div>
        <div className="grid gap-5 min-w-0">
          {fit ? <Fits fits={fit.fits} name={c.linked_name ?? c.name} empty="Your fields and theirs do not meet yet. Add the fields you work in and look for on your record, and the matches show here." />
            : <section className="crm-block !pb-4"><h2>Their company</h2><LinkCompany contactId={c.id} linked={null} /><p className="text-[13px] text-ink-3">Linked, their news reaches Today, their Pantara messages join this timeline, and you see where your companies fit.</p></section>}
          {fit && <section className="crm-block !pb-4"><h2>Their company</h2><LinkCompany contactId={c.id} linked={c.linked_handle ? { name: c.linked_name!, handle: c.linked_handle } : null} /></section>}
          <Team rows={c.team} me={actor.personId} />
          <Watch id={c.id} watch={c.watch} />
          <Manage c={c} twins={twins} mine={c.owner_person_id === actor.personId} />
        </div>
      </div>
    </div>
  );
}
