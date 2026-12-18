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
import { Hero, RecordScore, isVerified } from "@/modules/records/ui/record/Hero";
import { Tiles, OwnerDoors, Mutuals, Sides } from "@/modules/records/ui/record/Strips";
import { FollowButton } from "@/modules/records/ui/record/FollowButton";
import type { Peeks } from "@/modules/records/ui/record/peeks";
import { mutualsWith } from "@/modules/network/queries";
import { linksWith, connectionWith } from "@/modules/synergy/queries";
import { Together } from "@/modules/synergy/ui/Together";
import { ScoreModal } from "@/modules/records/ui/record/ScoreModal";
import { RecordTabs, RecordPanel } from "@/modules/records/ui/record/RecordTabs";
import { EmptyState } from "@/ui/EmptyState";
import { ScoreExplained } from "@/modules/records/ui/record/Score";
import { Viewers } from "@/modules/records/ui/record/Viewers";
import { Wall } from "@/modules/records/ui/record/Wall";
import { About, Projects, Attached, Vouches, People, Voices, AcceptedFromOthers } from "@/modules/records/ui/record/Sections";
import { RaceBadge } from "@/modules/records/ui/record/RaceBadge";
import { Gallery } from "@/modules/records/ui/record/Gallery";
import { BadgePills } from "@/modules/feed/ui/wire/Badges";
import { WirePost } from "@/modules/feed/ui/wire/WirePost";
import { postsBy, followsOf } from "@/modules/feed/queries";
import { wireExtras } from "@/modules/feed/wire-queries";
import { Label, Chip, PRoom, H } from "@/ui/proto";
import { ButtonLink, Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { MenuRow } from "@/modules/jobs/ui/market/MenuRow";
import { Reveal } from "@/ui/Fx";
import { ClaimList, ConfirmClaim, ReportClaim, Recommend } from "@/modules/vouches/ui/Claims";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { reportCompanyAction } from "@/app/_actions/moderation";
import { fieldCatalogue } from "@/modules/public/queries";
import { vouchesBy, claimsOn, canRecommend } from "@/modules/vouches/queries";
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
/** The head's one secondary look, the same as a line button (ui/prim ButtonLink tone="line"): Write to them, Vouch and Shared page all wear
 *  it; Follow is the one filled button and Report a small word (the client 2026-12-04: "the buttons and display variants could do with more
 *  cleanup"). */
const SECOND = "btn-depth inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)]";
const MENU = `${SECOND} list-none cursor-pointer [&::-webkit-details-marker]:hidden group-open:bg-[color:var(--tint-brand)]`;
// on a phone the panel hangs from the row, not a wrapped button, so it never runs off screen (QA 18 Dec G2)
const PANEL = "absolute z-30 left-0 top-full mt-2 w-[min(340px,calc(100vw-2.5rem))] rounded-[14px] bg-surface border border-line p-3.5 grid gap-3 text-[13.5px] leading-[1.45]";
/** The vouch's field and year side by side, Offer a vouch under them the panel's width. */
const CHEV = <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"><path d="m6 9 6 6 6-6" /></svg>;

import { soldByCompany } from "@/modules/jobs/sold-queries";
import { SoldHere } from "@/modules/jobs/ui/SoldHere";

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
  const [given, x, fields, creds, available, link, mutuals, plan, follow, claims] = await Promise.all([
    visible(r.viewerKind, "vouches", r.map) ? vouchesBy(c.id) : [], // the same rule as the vouches received; the offerer sees their open offers and may withdraw
    recordExtras(c.id, r.viewerKind, r.deliveries.map((d) => d.id)),
    fieldCatalogue(),
    own ? credentialsOf(c.id) : null,
    availabilityShown(c.id),
    other ? canRecommend(actor!.personId, actor!.companyId!, c.id) : null, // a recommendation needs a confirmed link (Checklist 86)
    other ? mutualsWith(actor!.companyId!, c.id) : null,
    planBadgeOf(c.id),
    followOf(c.id, other ? actor!.companyId! : null),
    claimsOn(c.id, null, previewAs ? null : actor?.personId ?? null), // every line on the company page, with how it is known (Checklist 84)
  ]);
  // how you're connected, and how you could help each other (Checklist 93.2): Synergy's links both ways, for another company's reader
  const [together, tie] = other ? await Promise.all([linksWith(actor, c.id), connectionWith(actor, c.id)]) : [[], null];
  // every other company named on the page gets its card on a resting pointer: its score as it shows it to this viewer, in one read
  const named = [...new Set([...r.deliveries.map((d) => d.poster_handle), ...x.voices.map((v) => v.handle), ...x.accepted.map((a) => a.handle), ...r.vouches.map((v) => v.from_handle), ...given.map((g) => g.to_handle), ...(mutuals?.named.map((m) => m.handle) ?? [])])].filter((h) => h !== c.handle);
  const scores = await posterScores(previewAs ? null : actor, named);
  const jobs: Record<string, number> = {};
  for (const d of r.deliveries) jobs[d.poster_handle] = (jobs[d.poster_handle] ?? 0) + 1;
  const peek: Peeks = { scores: Object.fromEntries(scores), jobs, of: c.name };
  // eslint-disable-next-line react-hooks/purity -- a credential's validity at the moment the page was drawn
  const now = Date.now();
  // the company's own posts for the Posts tab, read as the Wire reads them, by whoever is looking (a preview reads as a stranger)
  const reader = previewAs ? null : actor;
  const [posts, readerFollows] = await Promise.all([postsBy(c.id, reader), reader?.companyId ? followsOf(reader.companyId) : Promise.resolve([] as string[])]);
  const postExtras = await wireExtras(posts, reader);
  const validCreds = creds ? creds.filter((k) => !k.revoked_at && (!k.expires_at || new Date(k.expires_at).getTime() > now)).length : null;
  const more = (k: keyof Sp) => { const q = new URLSearchParams(); if (sp.as) q.set("as", sp.as); for (const o of ["wall", "voices", "accepted"] as const) if (sp[o]) q.set(o, sp[o]!); q.set(k, "all"); return `/record/${c.handle}?${q}`; };
  // the badges it wears, as the Wire names them (client call 2026-11-26: "their badges. Accredited investor, they've won a race badge"):
  // verified where the score's detail is shown, its plan, the accredited raiser, the investor's silver or gold, and its Race face
  // the badges it chose to hide are not drawn here (0111, client call 2026-11-26 41:14); the investor badge has its own switch
  const off = new Set(c.hiddenBadges);
  const wears = { verified: !off.has("verified") && isVerified(r), plan: off.has("plan") ? null : plan, raiser: !off.has("raiser") && r.badges.accreditedRaiser, investor: r.badges.investor };
  const face = off.has("race") ? null : c.face;
  const badges = wears.verified || wears.plan || wears.raiser || wears.investor || face ? <><BadgePills b={wears} />{face && <RaceBadge face={face} />}</> : null;
  const acts = other ? (
    <MenuRow className="relative flex gap-2 flex-wrap items-center text-ink">
      <FollowButton name={c.name} companyId={c.id} on={follow.on} followers={follow.followers} gate={actGate} count={false} />
      <ButtonLink href={`/inbox?with=${c.handle}`} tone="line">Write to them</ButtonLink>
      <details data-menu className="group sm:relative">
        <summary className={MENU}>Vouch{CHEV}</summary>
        <div className={PANEL}>
          <p className="text-ink-2">{claims.length ? <>To confirm one fact, use Confirm this on <a className="underline" href="#claims">the line itself</a>, with how you know it.</> : "To confirm one fact, use Confirm this on a line of theirs, with how you know it."}</p>
          {link ? <div className="grid gap-2"><Recommend toCompanyId={c.id} name={c.name} fields={fields} theirs={r.fields.filter((f) => f.kind !== "wanted").map((f) => f.id)} /></div>
            : <p className="text-ink-2">A recommendation needs a link Pantara can check: a job together, or both of you checked at the same company.</p>}
        </div>
      </details>
      <PairLink handle={c.handle} label="Shared page" className={SECOND} />
      {/* Report in the same button as the doors beside it (the owner 2026-12-04: "same button style for report as well"), last in the row;
          its form floats under it */}
      <details data-menu className="group sm:relative">
        <summary className={MENU}>Report</summary>
        <div className={PANEL}>
          <ActForm gate={actGate} action={reportCompanyAction} submit="Report" tone="line" follow={false} className="grid gap-2 [&>div]:mt-1"><input type="hidden" name="companyId" value={c.id} /><Field label="Report this company: why"><Input name="reason" minLength={10} maxLength={2000} required className="py-1.5" /></Field><Field label="Evidence, if any" hint="A link, an invoice number or a job code."><Input name="evidence" maxLength={2000} className="py-1.5" /></Field></ActForm>
        </div>
      </details>
    </MenuRow>
  ) : !actor && !previewAs ? (
    // a stranger at a record is told what an account would let them do here (SPEC §Signed out · 6; verify B-C25)
    <p className="text-[13.5px] text-ink-2"><Link className="underline font-semibold text-ink" href={`/enter?to=${encodeURIComponent(`/record/${c.handle}`)}`}>Sign in</Link> or <Link className="underline font-semibold text-ink" href={`/join?to=${encodeURIComponent(`/record/${c.handle}`)}`}>join</Link> to follow {c.name}, confirm what they say, write to them or report them.</p>
  ) : null;
  // a section the company switched off is left out for others; the company still sees it, to switch it back on
  const drawn = drawnSections(r.sections, self);
  const show = (k: Section) => drawn.includes(k);
  const attached = show("documents") && (self || r.documents.length + r.licences.length > 0);
  const vouched = show("vouches") && (self || r.vouches.length > 0 || given.some((g) => g.state === "confirmed"));
  const docs = (attached ? r.documents.length + r.licences.length : 0) + (vouched ? r.vouches.length + given.filter((g) => g.state === "confirmed").length : 0); // only what is drawn (QA W3-4)
  const docsAt = drawn.find((k) => (k === "documents" && attached) || (k === "vouches" && vouched)); // the Documents tab jumps to whichever of the two comes first
  const part: Record<Section, ReactNode> = {
    about: <>
      <About r={r} />
      {(claims.length > 0 || own) && (
        <section id="claims" className="grid gap-2.5 scroll-mt-24" aria-labelledby="claims-h">
          <H level={3}><span id="claims-h">What they say, and how it&apos;s known</span></H>
          <ClaimList claims={claims} empty={<p className="text-[13px] text-ink-2">No lines on the company page yet. <Link className="underline" href="/vouches#lines">Add one</Link>; it shows as said by you until something checks it.</p>}
            actions={(cl) => own ? null : actor && !previewAs ? <><ConfirmClaim c={cl} /><ReportClaim c={cl} /></> : null} />
          {own && claims.length > 0 && <Link className="text-[13px] font-semibold underline w-fit" href="/vouches#lines">Manage these lines</Link>}
        </section>
      )}
    </>,
    deliveries: <>
      <div id="work" className="grid scroll-mt-28">
        <div id="wall" className="scroll-mt-28"><Wall r={r} x={x} tz={tz} gate={editOnce} all={sp.wall === "all"} moreHref={more("wall")} fields={fields} credentials={validCreds} showScore={!!r.score} scores={scores} own={own} peek={peek} /></div>
        {self && <div className="px-4 py-5 border-b border-line"><Projects x={x} /></div>}
      </div>
      {x.voices.length > 0 && <div id="voices" className="rec-wall-more px-4 py-5 border-b border-line scroll-mt-28"><Voices x={x} tz={tz} all={sp.voices === "all"} moreHref={more("voices")} peek={peek} /></div>}
      {x.accepted.length > 0 && <div id="accepted" className="rec-wall-more px-4 py-5 border-b border-line scroll-mt-28"><AcceptedFromOthers x={x} tz={tz} all={sp.accepted === "all"} moreHref={more("accepted")} peek={peek} /></div>}
    </>,
    documents: attached && <div id={docsAt === "documents" ? "documents" : undefined} className="scroll-mt-16"><Attached r={r} tz={tz} own={own} /></div>,
    vouches: vouched && <div id={docsAt === "vouches" ? "documents" : undefined} className="scroll-mt-16"><Vouches r={r} given={given} gate={editOnce} own={own} peek={peek} /></div>,
    people: null, // a tab of its own
  };
  const worked = r.fields.filter((f) => f.kind !== "wanted"), wanted = r.fields.filter((f) => f.kind === "wanted");
  return (
    // three columns under the head, as X and the Wire lay out (the owner 2026-12-04): the overview on the left, the posts and the wall in the
    // middle under two tabs ("put a tab, one for posts and one for wall"), score, documents and the rest on the right; the score's workings
    // open in a modal
    <div className="rec-x relative isolate pt-2 min-w-0">
      <div className="rec-x-head grid gap-8 min-w-0">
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
      {/* the record keeps its own head for every company, a one-person one too: its state, checks, licences, summary and Trust Score are
          said there (PR #48 review 2026-12-03); the person's card is in People and on their profile page */}
      <Hero r={r} tz={tz} acts={acts} available={available} plan={plan} badges={badges} own={own} stats={{ posts: follow.posts, followers: follow.followers, following: follow.following }} views={self && r.views ? <Viewers v={r.views} tz={tz} /> : null} />
      </div>
      {/* left: the overview: the figures, the owner's doors, pictures, about and the people */}
      <div className="rec-x-left grid gap-8 content-start min-w-0">
        <Tiles r={r} x={x} peek={peek} />
        {own && <OwnerDoors x={x} />}
        {own && <SoldHere sold={await soldByCompany(c.id)} />}
        {/* pictures, as a social page has them (2026-12-03); samples until a company can add its own */}
        <Gallery />
        {show("about") && <Reveal className="grid gap-10 min-w-0">{part.about}</Reveal>}
        {show("people") && (self || r.profiles.length > 0) && <div id="people" className="scroll-mt-16"><People r={r} /></div>}
      </div>
      {/* the middle: their posts, drawn as the Wire's own column draws them, and the wall a tab away; a #wall, #work or #credential address
          opens the wall */}
      <section aria-label="Posts and wall" className="rec-x-main min-w-0 max-sm:-mx-4 sm:border-x border-line pb-10">
        <RecordTabs bar={!!actor} className="px-4 py-2.5 border-b border-line" tabs={[{ id: "posts", label: "Posts", count: follow.posts }, ...(show("deliveries") ? [{ id: "wall", label: "Wall", count: r.deliveriesTotal, sections: ["work", "voices", "accepted", "credential"] }] : [])]}>
          <RecordPanel tab="posts">
            <div aria-label="Posts" role="region" className="min-w-0">
              {posts.length === 0 ? <div className="p-4"><EmptyState title="No posts yet" what={`What ${c.name} says on the Wire shows here.`} /></div> : posts.map((p, i) => (
                <div key={p.id} className="arrive" style={{ "--delay": `${80 + Math.min(i, 10) * 45}ms` } as React.CSSProperties}>
                  <WirePost quiet p={p} actor={reader} job={p.job_id ? postExtras.jobs.get(p.job_id) : undefined} replies={postExtras.replies.get(p.id)} served={now} follows={readerFollows} />
                </div>
              ))}
            </div>
          </RecordPanel>
          {show("deliveries") && <RecordPanel tab="wall"><div className="grid min-w-0">{part.deliveries}</div></RecordPanel>}
        </RecordTabs>
      </section>
      {/* right: the score, the documents and vouches, the companies you both worked with, what they do, and when they are free */}
      <div className="rec-x-side">
        <RecordScore r={r} />
        {(attached || vouched) && (
          <section className="rec-side-card" aria-label="Documents and vouches" data-docs={docs}>
            <h2 className="rec-side-h">Documents and vouches <span className="text-ink-3 font-semibold tabular-nums">{docs}</span></h2>
            {drawn.filter((k) => (k === "documents" && attached) || (k === "vouches" && vouched)).map((k, i) => <div key={k} className={`grid min-w-0 ${i > 0 ? "pt-4 border-t border-line" : ""}`}>{part[k]}</div>)}
          </section>
        )}
        {mutuals && <Mutuals m={mutuals} name={c.name} peek={peek} />}
        {other && <section className="rec-side-card" aria-label="How you're connected"><Together compact other={{ id: c.id, name: c.name, handle: c.handle }} connection={tie} links={together} gate={actGate} tz={tz} /></section>}
        {worked.length + wanted.length > 0 && (
          <section className="rec-side-card" aria-labelledby="rec-side-fields">
            <h2 id="rec-side-fields" className="rec-side-h">What they do</h2>
            {worked.length > 0 && <div className="flex gap-1.5 flex-wrap">{worked.map((f) => <Chip key={f.id} hue={{ solid: f.hue_deep, room: f.hue_room, deep: f.hue_deep }}>{f.name}</Chip>)}</div>}
            {wanted.length > 0 && <><span className="text-[12.5px] font-semibold text-ink-2">Looking for</span><div className="flex gap-1.5 flex-wrap">{wanted.map((f) => <Chip key={f.id} tone="quiet">{f.name}</Chip>)}</div></>}
          </section>
        )}
        {/* the societies it is in, moved here from beside the wall (2026-12-04) */}
        {x.rooms.length > 0 && (
          <section className="rec-side-card" aria-labelledby="rec-side-rooms">
            <h2 id="rec-side-rooms" className="rec-side-h">Rooms</h2>
            <div className="flex gap-1.5 flex-wrap">{x.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`} hue={{ solid: "var(--color-d-gr)", room: "var(--color-d-gr-room)", deep: "var(--color-d-gr-deep)" }}>{s.name}</Chip>)}</div>
          </section>
        )}
        {available?.note && (
          <section className="rec-side-card" aria-labelledby="rec-side-free">
            <h2 id="rec-side-free" className="rec-side-h">Available for work</h2>
            <p className="text-[14px] leading-[1.5] text-ink-2">{available.note}</p>
          </section>
        )}
      </div>
      {/* the score's workings in a modal that "How this score is made" opens (the owner 2026-12-04: "just a modal opens and shows data").
          Computed: never hidden by a section toggle; only the score's own audience (in recordFor) decides who reads it (SPEC §How a record
          looks · 5, 11) */}
      {r.score && <ScoreModal title="Trust Score"><ScoreExplained r={r} tz={tz} own={own} live={live} /></ScoreModal>}
    </div>
  );
}
