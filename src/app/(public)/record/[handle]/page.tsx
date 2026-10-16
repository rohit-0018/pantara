import { fmtMonth, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { headers } from "next/headers";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { noteRecordView } from "@/core/views";
import { visible, type ViewerKind } from "@/core/visibility";
import { recordFor } from "@/modules/records/queries";
import { ScoreCard, Deliveries, DocumentsCard, VouchesCard, PeopleCard, ViewsFigure } from "@/modules/records/ui/RecordSections";
import { Room, Display, Lead, Card, Meta, Pill, DemoMark, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { OfferVouch } from "@/modules/vouches/ui/OfferVouch";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { reportCompanyAction } from "@/app/_actions/moderation";
import { Field, Input } from "@/ui/prim";
import { fieldCatalogue } from "@/modules/public/queries";
import { vouchesBy } from "@/modules/vouches/queries";
import type { Metadata } from "next";

/** The link preview: a stranger's view of the record, title and one line (SPEC §Signed out · 5, U2). */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) return { title: "Record" };
  const r = await recordFor(handle.toLowerCase(), null, null);
  if (!r) return { title: "Record" };
  const line = [r.company.headline ?? r.company.trade, r.company.location].filter(Boolean).join(" · ") || "A company record on Pantara: confirmed work, counter-signed.";
  return { title: `${r.company.name} · Pantara`, description: line, openGraph: { title: r.company.name, description: line, type: "profile" } /* the image comes from opengraph-image.tsx beside this page */, twitter: { card: "summary_large_image", title: r.company.name, description: line } };
}

export default async function Record({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ as?: string }> }) {
  const { handle } = await params;
  const sp = await searchParams;
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) notFound();
  const actor = await viewer();
  const editGate = allowed(actor, "company.edit", null);
  const editOnce = sayOnce(editGate); // the reason once across the sections
  const actGate = allowed(actor, "company.act", null); // reporting is a company act too // pins, hides, vouches: an owner or a manager, not a viewer
  const previewAs: ViewerKind | null = sp.as === "public" || sp.as === "member" || sp.as === "counterparty" ? sp.as : null;
  const r = await recordFor(handle.toLowerCase(), actor, previewAs);
  if (!r) notFound();
  if (r.redirectedFrom) permanentRedirect(`/record/${r.company.handle}`);
  if (!previewAs) void noteRecordView(r.company.id, r.viewerKind, (await headers()).get("x-vercel-ip-country"));
  const c = r.company;
  const tz = actor?.settings ?? DEFAULT_FMT;
  const self = r.viewerKind === "self";
  const given = visible(r.viewerKind, "vouches", r.map) ? await vouchesBy(c.id) : []; // the same rule as the vouches received; the offerer sees their open offers and may withdraw
  const cards: Record<string, React.ReactNode> = {
    about: (c.description || r.fields.length > 0 || r.social.length > 0) && (
      <Card>
        <Meta>About</Meta>
        {c.description && <p className="text-[14px] text-ink-2 mt-2 max-w-[70ch] whitespace-pre-wrap">{c.description}</p>}
        {r.fields.length > 0 && <div className="mt-3 flex gap-1.5 flex-wrap">{r.fields.map((f) => <Pill key={`${f.id}-${f.kind}`} hue={{ room: f.hue_room, deep: f.hue_deep }}>{f.name}{f.kind === "wanted" && " · wants"}</Pill>)}</div>}
        {r.social.length > 0 && <div className="mt-3 flex gap-3 text-[13px]">{r.social.map((s) => <a key={s.id} className="underline" href={s.url} rel="noopener nofollow">{s.kind}</a>)}</div>}
      </Card>
    ),
    deliveries: <Deliveries r={r} tz={tz} gate={editOnce} />,
    score: <ScoreCard r={r} tz={tz} />,
    documents: <DocumentsCard r={r} tz={tz} />,
    vouches: <VouchesCard r={r} given={given} gate={editOnce} />,
    people: <PeopleCard r={r} />,
  };
  return (
    <div className="grid gap-5 pt-2">
      {(self || previewAs) && (
        <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
          <Meta>Seeing it as {previewAs ?? "yourself"}</Meta>
          {(["public", "member", "counterparty"] as const).map((k) => <Link key={k} href={`/record/${c.handle}?as=${k}`} className={`rounded-full px-3 py-1 ${previewAs === k ? "bg-line" : "bg-sunk"}`}>{k}</Link>)}
          <Link href={`/record/${c.handle}`} className="rounded-full px-3 py-1 bg-sunk">yourself</Link>
          <ButtonLink href="/settings#record" tone="line">Change what shows</ButtonLink>
        </div>
      )}
      <Room>
        <div className="flex items-start gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- served by our own /f route with visibility applied */}
          {c.logo_file_id && <img src={`/f/${c.logo_file_id}`} alt="" className="w-16 h-16 rounded-[16px] object-cover bg-sunk" />}
          {/* eslint-disable-next-line @next/next/no-img-element -- same route */}
          {c.photo_file_id && <img src={`/f/${c.photo_file_id}`} alt="" className="w-16 h-16 rounded-[16px] object-cover bg-sunk" />}
          <div className="min-w-0">
            <Meta>{c.kind === "individual" ? "Individual" : "Company"} · @{c.handle}{c.state !== "active" && <> · {c.state}</>}{!c.in_directory && self && " · not listed"}</Meta>
            <Display className="mt-1">{c.name}{c.demo && <DemoMark />}</Display>
            {c.headline && <Lead className="mt-2">{c.headline}</Lead>}
            {c.summary && <p className="text-[14px] text-ink-2 mt-2 max-w-[70ch]">{c.summary}</p>}
            <div className="mt-3 text-[12.5px] text-ink-3">{[c.trade, c.location, c.size && `${c.size} people`].filter(Boolean).join(" · ")}{(c.trade || c.location || c.size) && " · "}since {fmtMonth(c.created_at, undefined, true)} · {r.people} {r.people === 1 ? "person" : "people"}</div>
          </div>
          {self && <div className="ml-auto"><ViewsFigure r={r} /></div>}
        </div>
        {!self && actor?.companyId && !previewAs && <div className="mt-5 flex gap-3 flex-wrap items-end"><OfferVouch gate={editGate} toCompanyId={c.id} fields={await fieldCatalogue()} /><ButtonLink href={`/inbox?with=${c.handle}`} tone="line">Write to them</ButtonLink><PairLink handle={c.handle} label="your shared page" className="underline text-[13px] self-center" /><ActForm gate={actGate} action={reportCompanyAction} submit="Report" tone="line" follow={false} className="flex gap-2 items-end"><input type="hidden" name="companyId" value={c.id} /><Field label="Report this company: why"><Input name="reason" minLength={10} maxLength={2000} required className="py-1.5" /></Field></ActForm></div>}
      </Room>
      <div className="grid md:grid-cols-2 gap-4">{r.sections.filter((s) => s.shown || self).map((s) => cards[s.section] && <div key={s.section}>{cards[s.section]}</div>)}</div>
    </div>
  );
}
