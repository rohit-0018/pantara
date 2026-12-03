import { planBadgeOf } from "@/modules/premium/queries";
import { DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { type ReactNode } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { viewer, deviceFromRequest } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { admitRecordView, noteRecordView, browseNote, VIEW_LIMIT } from "@/core/views";
import { visible, type ViewerKind } from "@/core/visibility";
import { recordFor, recordHead, credentialsOf, liveComponents } from "@/modules/records/queries";
import { drawnSections, type Section } from "@/modules/records/schema";
import { recordExtras, posterScores, availabilityShown, followOf } from "@/modules/records/record-queries";
import { Hero, isVerified } from "@/modules/records/ui/record/Hero";
import { ProfileCard } from "@/modules/records/ui/person/ProfileCard";
import { personLook } from "@/modules/records/ui/person/look";
import { initialsFor } from "@/modules/records/ui/record/initials";
import { Tiles, OwnerDoors, Mutuals, Sides } from "@/modules/records/ui/record/Strips";
import { FollowButton } from "@/modules/records/ui/record/FollowButton";
import type { Peeks } from "@/modules/records/ui/record/peeks";
import { mutualsWith } from "@/modules/network/queries";
import { RecordTabs, RecordPanel, type RecordTab } from "@/modules/records/ui/record/RecordTabs";
import { ScoreExplained } from "@/modules/records/ui/record/Score";
import { Viewers } from "@/modules/records/ui/record/Viewers";
import { Wall } from "@/modules/records/ui/record/Wall";
import { About, Projects, Attached, Vouches, People, Voices, AcceptedFromOthers } from "@/modules/records/ui/record/Sections";
import { RaceBadge } from "@/modules/records/ui/record/RaceBadge";
import { BadgePills } from "@/modules/feed/ui/wire/Badges";
import { Label, Chip, PRoom, H } from "@/ui/proto";
import { ButtonLink, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { Reveal } from "@/ui/Fx";
import { OfferVouch } from "@/modules/vouches/ui/OfferVouch";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { reportCompanyAction } from "@/app/_actions/moderation";
import { fieldCatalogue } from "@/modules/public/queries";
import { vouchesBy, vouchBetween } from "@/modules/vouches/queries";
import { withdrawVouchAction } from "@/app/_actions/vouches";
import type { Metadata } from "next";
import { readParams } from "@/core/params";

/** The link preview: a stranger's view of the record, title and one line (SPEC §Signed out · 5, U2). */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) return { title: "Record" };
  const r = await recordHead(handle.toLowerCase()); // the stranger's name and line only, not the whole record (25 F-11)
  if (!r) return { title: "Record" };
  const line = [r.headline ?? r.trade, r.location].filter(Boolean).join(" · ") || "A company record on Pantara: confirmed work, counter-signed.";
  const name = `${r.name}${r.demo ? " (demo)" : ""}`; // a demonstration company says so in a shared link too (24 E-16)
  return { title: name /* the layout template adds " · Pantara" */, description: line, ...(r.in_directory ? {} : { robots: { index: false } }) /* out of the directory: out of search engines too */, openGraph: { title: name, description: line, type: "profile" } /* the image comes from opengraph-image.tsx beside this page */, twitter: { card: "summary_large_image", title: name, description: line } };
}

type Sp = { as?: string; wall?: string; voices?: string; accepted?: string };

/** The head's actions as one row (2026-11-28: "why does all of it look bad"): Follow, Write to them, then the vouch and the report each
 *  behind its own button, their forms in a panel that floats under it rather than a form laid open across the head (2026-11-26: a form with
 *  boxes on someone else's record read as editing their profile). */
const MENU = "list-none cursor-pointer [&::-webkit-details-marker]:hidden inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[14px] font-semibold text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)] group-open:bg-[color:var(--tint-brand)]";
const PANEL = "absolute z-30 left-0 top-full mt-2 w-[min(340px,calc(100vw-2.5rem))] rounded-[14px] bg-surface border border-line p-3.5 grid gap-3 text-[13.5px] leading-[1.45]";
/** The vouch's field and year side by side, Offer a vouch under them the panel's width. */
const VOUCH = "[&_form]:grid [&_form]:grid-cols-[minmax(0,1fr)_104px] [&_form]:gap-2 [&_form]:items-end [&_form>div:last-child]:col-span-2 [&_form>div:last-child]:mt-1 [&_form_button]:w-full [&_select]:!py-2 [&_select]:text-[13px]";
const CHEV = <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"><path d="m6 9 6 6 6-6" /></svg>;

export default async function Record({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<Sp> }) {
  const { handle } = await params;
  const sp = await readParams(searchParams);
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) notFound();
  const actor = await viewer();
  const editGate = allowed(actor, "company.record", null);
  const editOnce = sayOnce(editGate); // the reason once across the sections
  const actGate = allowed(actor, "company.act", null); // reporting is a company act too // pins, hides, vouches: an owner or a manager, not a viewer
  const previewAs: ViewerKind | null = sp.as === "public" || sp.as === "member" || sp.as === "counterparty" ? sp.as : null;
  const r = await recordFor(handle.toLowerCase(), actor, previewAs);
  if (!r) notFound();
  if (r.redirectedFrom) permanentRedirect(`/record/${r.company.handle}`);
  const counted = !previewAs && r.viewerKind !== "self" && r.viewerKind !== "operator";
  const country = counted ? (await deviceFromRequest()).country : null; // the edge's country, else the trusted address's
  if (counted && actor && !(await admitRecordView(r.company.id, r.viewerKind, country, actor))) return (
    <PRoom className="grid gap-3 max-w-[640px]"><H level={2}>Slow down</H>
      <p className="text-[14px]">You have opened more than {VIEW_LIMIT} records in the last hour. Opening this many is limited, whether you browse privately or not, to stop scraping and stalking, and Pantara has been told. Records you already opened this hour still open; try this one again in an hour.</p>
    </PRoom>
  );
  if (counted && !actor) void noteRecordView(r.company.id, r.viewerKind, country);
  const seenAs = counted && actor ? await browseNote(actor.personId, actor.companyId) : null;
  const c = r.company;
  const tz = actor?.settings ?? DEFAULT_FMT;
  const self = r.viewerKind === "self";
  // who may change this record from its own page (client call 2026-11-26, 35:34: "Why can I edit someone else's profile?"): the viewer must
  // act as this company and not be previewing it. A member of it acting as another company is "self" for what it may read, and was shown
  // Edit, pin, hide, withdraw and change, each of which then acted on the other company; and ?as= on anybody's address drew the lens with
  // its "Change what shows". Both read `mine` / `own` now.
  const mine = !!actor && actor.companyId === c.id;
  const own = self && mine && !previewAs;
  const live = own && !(r.score?.components as { identity?: unknown } | undefined)?.identity ? await liveComponents(c.id) : undefined; // not counted yet: the steps still show
  const other = !self && !!actor?.companyId && !previewAs; // signed in as another company: follow, vouch, write, report
  const [given, x, fields, creds, available, between, mutuals, plan, follow] = await Promise.all([
    visible(r.viewerKind, "vouches", r.map) ? vouchesBy(c.id) : [], // the same rule as the vouches received; the offerer sees their open offers and may withdraw
    recordExtras(c.id, r.viewerKind, r.deliveries.map((d) => d.id)),
    fieldCatalogue(),
    own ? credentialsOf(c.id) : null,
    availabilityShown(c.id),
    other ? vouchBetween(actor!.companyId!, c.id) : null,
    other ? mutualsWith(actor!.companyId!, c.id) : null,
    planBadgeOf(c.id),
    followOf(c.id, other ? actor!.companyId! : null),
  ]);
  // every other company named on the page gets its card on a resting pointer: its score as it shows it to this viewer, in one read
  const named = [...new Set([...r.deliveries.map((d) => d.poster_handle), ...x.voices.map((v) => v.handle), ...x.accepted.map((a) => a.handle), ...r.vouches.map((v) => v.from_handle), ...given.map((g) => g.to_handle), ...(mutuals?.named.map((m) => m.handle) ?? [])])].filter((h) => h !== c.handle);
  const scores = await posterScores(previewAs ? null : actor, named);
  const jobs: Record<string, number> = {};
  for (const d of r.deliveries) jobs[d.poster_handle] = (jobs[d.poster_handle] ?? 0) + 1;
  const peek: Peeks = { scores: Object.fromEntries(scores), jobs, of: c.name };
  // eslint-disable-next-line react-hooks/purity -- a credential's validity at the moment the page was drawn
  const now = Date.now();
  const validCreds = creds ? creds.filter((k) => !k.revoked_at && (!k.expires_at || new Date(k.expires_at).getTime() > now)).length : null;
  const more = (k: keyof Sp) => { const q = new URLSearchParams(); if (sp.as) q.set("as", sp.as); for (const o of ["wall", "voices", "accepted"] as const) if (sp[o]) q.set(o, sp[o]!); q.set(k, "all"); return `/record/${c.handle}?${q}`; };
  // the badges it wears, as the Wire names them (client call 2026-11-26: "their badges. Accredited investor, they've won a race badge"):
  // verified where the score's detail is shown, its plan, the accredited raiser, the investor's silver or gold, and its Race face
  // the badges it chose to hide are not drawn here (0111, client call 2026-11-26 41:14); the investor badge has its own switch
  const off = new Set(c.hiddenBadges);
  const wears = { verified: !off.has("verified") && isVerified(r), plan: off.has("plan") ? null : plan, raiser: !off.has("raiser") && r.badges.accreditedRaiser, investor: r.badges.investor };
  const face = off.has("race") ? null : c.face;
  const badges = wears.verified || wears.plan || wears.raiser || wears.investor || face ? <><BadgePills b={wears} />{face && <RaceBadge face={face} />}</> : null;
  const vouchLabel = between?.state === "confirmed" ? (between.mine ? "You vouch for them" : "They vouch for you") : between?.mine ? "Vouch offered" : between ? "Vouch back" : "Vouch";
  const acts = other ? (
    <MenuRow className="flex gap-2 flex-wrap items-center text-ink">
      <FollowButton name={c.name} companyId={c.id} on={follow.on} followers={follow.followers} gate={actGate} />
      <ButtonLink href={`/inbox?with=${c.handle}`} tone="line">Write to them</ButtonLink>
      <details data-menu className="group relative">
        <summary className={MENU}>{vouchLabel}{CHEV}</summary>
        <div className={PANEL}>
          {between && (between.mine || between.state === "confirmed") ? (<>
            <p>{between.mine ? (between.state === "confirmed" ? `You vouch for ${c.name}; they confirmed it.` : `You offered ${c.name} a vouch; it waits on them.`) : `${c.name} vouches for you; you confirmed it.`}</p>
            <ActForm gate={editGate} action={withdrawVouchAction} submit="Withdraw the vouch" tone="line" follow={false} className="[&>div]:mt-0" confirm={`Withdraw it? It comes off both records. ${between.mine ? `You can offer ${c.name} a new one after 30 days; they can offer you one at once.` : `${c.name} can offer you a new one after 30 days; you can offer them one at once.`}`}><input type="hidden" name="vouchId" value={between.id} /></ActForm>
          </>) : (<>
            <p className="text-ink-2">{between ? `They offered you a vouch; offer one back and it confirms theirs.${between.state === "offered" ? " It also waits in your requests." : ""}` : `Say what you worked with ${c.name} on and when. A vouch is listed on both records and never moves the score.`}</p>
            <div className={VOUCH}><OfferVouch gate={editGate} toCompanyId={c.id} fields={fields} /></div>
          </>)}
        </div>
      </details>
      <PairLink handle={c.handle} label="Shared page" className="px-2 text-[13.5px] font-semibold underline underline-offset-4 decoration-line hover:decoration-ink" />
      {/* reporting is rare: a small quiet word until it is wanted (client call 2026-11-26: "Report should be somewhere small"); its form floats under it */}
      <details data-menu className="group relative text-[13px]">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden w-fit px-1 text-[12.5px] text-ink-3 underline underline-offset-4 decoration-line hover:text-ink">Report</summary>
        <div className={PANEL}>
          <ActForm gate={actGate} action={reportCompanyAction} submit="Report" tone="line" follow={false} className="grid gap-2 [&>div]:mt-1"><input type="hidden" name="companyId" value={c.id} /><Field label="Report this company: why"><Input name="reason" minLength={10} maxLength={2000} required className="py-1.5" /></Field><Field label="Evidence, if any" hint="A link, an invoice number or a job code."><Input name="evidence" maxLength={2000} className="py-1.5" /></Field></ActForm>
        </div>
      </details>
    </MenuRow>
  ) : !actor && !previewAs ? (
    // a stranger at a record is told what an account would let them do here (SPEC §Signed out · 6; verify B-C25)
    <p className="text-[13.5px] text-ink-2"><Link className="underline font-semibold text-ink" href={`/enter?to=${encodeURIComponent(`/record/${c.handle}`)}`}>Sign in</Link> or <Link className="underline font-semibold text-ink" href={`/join?to=${encodeURIComponent(`/record/${c.handle}`)}`}>join</Link> to follow {c.name}, vouch for them, write to them or report them.</p>
  ) : null;
  // a one-person company's record is that person's (Kirill 2026-12-03: "redesign the user profiles ... visually imagine it as a card"): their
  // card leads it in place of the company head, with the record's own buttons, its owner's doors and its badges; the score keeps its tab
  const solo = c.kind === "individual" && r.profiles.length === 1 ? r.profiles[0]! : null;
  const soloLook = solo ? personLook(solo.id) : null;
  const doors = own ? (<>
    <ButtonLink href="/settings#company" tone="brand">Edit the record</ButtonLink>
    <ButtonLink href="#credential" tone="quiet">Make a credential from this</ButtonLink>
    {!c.logo_file_id && <ButtonLink href="/settings#record" tone="quiet">Set a picture</ButtonLink>}
  </>) : null;
  // a section the company switched off is left out for others; the company still sees it, to switch it back on
  const drawn = drawnSections(r.sections, self);
  const show = (k: Section) => drawn.includes(k);
  const attached = show("documents") && (self || r.documents.length + r.licences.length > 0);
  const vouched = show("vouches") && (self || r.vouches.length > 0 || given.some((g) => g.state === "confirmed"));
  const docs = (attached ? r.documents.length + r.licences.length : 0) + (vouched ? r.vouches.length + given.filter((g) => g.state === "confirmed").length : 0); // only what is drawn (QA W3-4)
  const docsAt = drawn.find((k) => (k === "documents" && attached) || (k === "vouches" && vouched)); // the Documents tab jumps to whichever of the two comes first
  const part: Record<Section, ReactNode> = {
    about: <About r={r} />,
    deliveries: <>
      <div id="work" className="grid gap-10 scroll-mt-16">
        {self && <Projects x={x} />}
        <div id="wall" className="scroll-mt-16"><Wall r={r} x={x} tz={tz} gate={editOnce} all={sp.wall === "all"} moreHref={more("wall")} fields={fields} credentials={validCreds} showScore={!!r.score} scores={scores} own={own} peek={peek} /></div>
      </div>
      {x.voices.length > 0 && <div id="voices" className="scroll-mt-16"><Voices x={x} tz={tz} all={sp.voices === "all"} moreHref={more("voices")} peek={peek} /></div>}
      {x.accepted.length > 0 && <div id="accepted" className="scroll-mt-16"><AcceptedFromOthers x={x} tz={tz} all={sp.accepted === "all"} moreHref={more("accepted")} peek={peek} /></div>}
    </>,
    documents: attached && <div id={docsAt === "documents" ? "documents" : undefined} className="scroll-mt-16"><Attached r={r} tz={tz} own={own} /></div>,
    vouches: vouched && <div id={docsAt === "vouches" ? "documents" : undefined} className="scroll-mt-16"><Vouches r={r} given={given} gate={editOnce} own={own} peek={peek} /></div>,
    people: null, // a tab of its own
  };
  // the overview is the prototype's one long record; Work and Documents jump into it, and only the score's workings and the people keep
  // panels of their own. A tab with nothing behind it for a visitor is left out; the company keeps it, to fill it
  const placed: [Section | undefined, RecordTab][] = [
    ["deliveries", { id: "work", label: "Work", count: r.deliveriesTotal, sections: ["wall", "voices", "accepted"], into: "overview" }],
    ...(attached || vouched ? [[docsAt, { id: "documents", label: "Documents and vouches", count: docs, sections: ["attached", "licences"], into: "overview" }] as [Section | undefined, RecordTab]] : []),
    ...(show("people") && (self || r.profiles.length > 0) ? [["people", { id: "people", label: "People", count: r.profiles.length }] as [Section | undefined, RecordTab]] : []),
  ];
  const rank = (k: Section | undefined) => { const i = k ? drawn.indexOf(k) : -1; return i < 0 ? drawn.length : i; };
  // the tab strip follows the stored section order, as the overview does; the score is no section, so it comes last (QA W3-4, Q28)
  const tabs: RecordTab[] = [
    { id: "overview", label: "Overview", sections: ["about", "credential"] },
    ...placed.sort(([a], [b]) => rank(a) - rank(b)).map(([, t]) => t),
    ...(r.score ? [{ id: "score", label: "Trust Score", sections: ["score", "raise-h"] }] : []),
  ];
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      {seenAs && <p role="note" className="rounded-[16px] bg-brand-soft text-brand-ink px-4 py-3 text-[13px] leading-[1.45]">{seenAs}</p>}
      {mine && (self || previewAs) && (
        <div className="flex gap-2 flex-wrap items-center text-[12.5px]">
          <Label>Seeing it as {previewAs ?? "yourself"}</Label>
          {/* the lens in use is the dark chip, like every other filter (26 V-44) */}
          {(["public", "member", "counterparty"] as const).map((k) => <Chip key={k} href={`/record/${c.handle}?as=${k}`} active={previewAs === k}>{k === "public" ? "A stranger" : k === "member" ? "A member" : "A counterparty"}</Chip>)}
          <Chip href={`/record/${c.handle}`} active={!previewAs}>Yourself</Chip>
          <ButtonLink href="/settings#record" tone="line" size="sm">Change what shows</ButtonLink>
        </div>
      )}
      <Sides r={r} />
      {solo && soloLook ? (<>
        <ProfileCard badges={badges} actions={<>{doors}{acts}</>} f={{
          name: solo.name ?? c.name, initials: initialsFor(solo.name ?? c.name, c.handle), picture: solo.picture ?? soloLook.picture, hue: soloLook.hue,
          headline: solo.headline ?? c.headline, where: { handle: c.handle },
          facts: [c.trade, c.location, available ? "Available for work" : null].filter((x): x is string => !!x),
          jobs: Math.max(r.deliveriesTotal, r.deliveries.length), mutuals: mutuals ? mutuals.named.length + mutuals.unlisted : null, since: new Date(c.created_at).getFullYear(),
        }} />
        {self && r.views && <div className="max-w-[440px]"><Viewers v={r.views} tz={tz} /></div>}
      </>) : <Hero r={r} tz={tz} acts={acts} available={available} plan={plan} badges={badges} own={own} views={self && r.views ? <Viewers v={r.views} tz={tz} /> : null} />}
      <RecordTabs tabs={tabs} bar={!!actor}>
        <RecordPanel tab="overview">
          <Tiles r={r} x={x} peek={peek} />
          {own && <OwnerDoors x={x} />}
          {mutuals && <Mutuals m={mutuals} name={c.name} peek={peek} />}
          {drawn.map((k) => part[k] ? <Reveal key={k} className="grid gap-10 min-w-0">{part[k]}</Reveal> : null)}
        </RecordPanel>
        {/* computed: never hidden by a section toggle; only the score's own audience (in recordFor) decides who reads it (SPEC §How a record looks · 5, 11) */}
        {r.score && <RecordPanel tab="score"><ScoreExplained r={r} tz={tz} own={own} live={live} /></RecordPanel>}
        {tabs.some((t) => t.id === "people") && <RecordPanel tab="people"><People r={r} /></RecordPanel>}
      </RecordTabs>
    </div>
  );
}
