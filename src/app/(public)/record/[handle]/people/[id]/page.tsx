import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { viewer, deviceFromRequest } from "@/core/session";
import { admitRecordView, noteRecordView, VIEW_LIMIT } from "@/core/views";
import { fmtMonth, DEFAULT_FMT } from "@/core/when";
import { stateWord } from "@/ui/labels";
import { PRoom, H } from "@/ui/proto";
import { recordFor } from "@/modules/records/queries";
import { mutualsWith } from "@/modules/network/queries";
import { initialsFor } from "@/modules/records/ui/record/initials";
import { ProfileCard, ProfileActions } from "@/modules/records/ui/person/ProfileCard";
import { About, TrackRecord, PastWork, Skills, WorkedWith, Vouches, Synergies, MutualsBlock } from "@/modules/records/ui/person/ProfileSections";
import { synergiesOf } from "@/modules/records/ui/person/synergy";
import { clientsOf, fieldMix } from "@/modules/records/ui/person/work";
import { SAMPLE_PAST, SAMPLE_PEOPLE, SAMPLE_SKILLS, SAMPLE_WORK } from "@/modules/records/ui/person/sample";
import { personLook } from "@/modules/records/ui/person/look";
import { fitsWith } from "@/modules/crm/today";
import { Fits } from "@/modules/crm/ui/Fits";
import { ActForm } from "@/ui/ActForm";
import { addContactAction } from "@/app/_actions/crm";
import { isHidden } from "@/ui/nav-places";
import { Gallery } from "@/modules/records/ui/record/Gallery";
import { workCardFor } from "@/modules/records/work-card";
import { WorkCard } from "@/modules/records/ui/WorkCard";
import { claimsOn, claimsOf, canRecommend } from "@/modules/vouches/queries";
import { ClaimList, ClaimMark, ConfirmClaim, ReportClaim, Recommend, AskPerson } from "@/modules/vouches/ui/Claims";
import { fieldCatalogue } from "@/modules/public/queries";
import { PRoom as Box } from "@/ui/proto";
import { linksWith, connectionWith, actionTargets } from "@/modules/synergy/queries";
import { Together } from "@/modules/synergy/ui/Together";
import { allowed } from "@/core/authz";

// A person's profile (Kirill, 2026-12-03: "redesign the user profiles ... clean and animated with info displayed in consumable manners ...
// past track record like LinkedIn ... images and bio and trust score ... a work card and a social card; social card is Pantara Life, put it
// as coming soon ... mutuals ... business synergies ... past work inside the platform"). One person on a company's record, read through the
// record itself, so the record's own rules decide who may see them (a person whose card the viewer may not read is not found), and opening
// it counts against the same hourly limit as opening the record. What Pantara does not store yet is drawn from samples, each said to be one
// (the user: "for now instead of backend just put static data"): roles before Pantara, their own skills, a gallery, people you both know,
// and work or synergies when there is none of the company's own. 2026-12-08 (Kirill: "finish up the profile front end"): the head carries
// where they are and the record's links, four figures (jobs, clients, vouches, since); the work comes first with its fields as a bar; the
// side holds the fields and skills, the companies worked with and the vouches, and, for another company's reader, synergies and mutuals.

type P = { params: Promise<{ handle: string; id: string }> };
const HANDLE = /^[a-z0-9][a-z0-9-]{0,38}$/i, ID = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle, id } = await params;
  if (!HANDLE.test(handle) || !ID.test(id)) return { title: "Profile" };
  const r = await recordFor(handle.toLowerCase(), await viewer());
  const p = r?.profiles.find((x) => x.id === id);
  // a person is not something a search engine lists: their page is for people on Pantara and those they share it with
  return { title: p ? `${p.name ?? "A member"} · ${r!.company.name}` : "Profile", robots: { index: false } };
}

export default async function PersonProfile({ params }: P) {
  const { handle, id } = await params;
  if (!HANDLE.test(handle) || !ID.test(id)) notFound();
  const actor = await viewer();
  const r = await recordFor(handle.toLowerCase(), actor);
  if (!r) notFound();
  if (r.redirectedFrom) permanentRedirect(`/record/${r.company.handle}/people/${id}`);
  const p = r.profiles.find((x) => x.id === id);
  if (!p) notFound();
  const c = r.company;
  const counted = r.viewerKind !== "self" && r.viewerKind !== "operator";
  const country = counted ? (await deviceFromRequest()).country : null;
  if (counted && actor && !(await admitRecordView(c.id, r.viewerKind, country, actor))) return (
    <PRoom className="grid gap-3 max-w-[640px]"><H level={2}>Slow down</H>
      <p className="text-[14px]">You have opened more than {VIEW_LIMIT} records in the last hour. Try this one again in an hour.</p>
    </PRoom>
  );
  if (counted && !actor) void noteRecordView(c.id, r.viewerKind, country);
  // another company's viewer: what both of you worked with, and your own fields to match theirs against
  const other = !!actor?.companyId && actor.companyId !== c.id;
  const [mutuals, mine, fit, claims, link, myLines, fields] = await Promise.all([
    other ? mutualsWith(actor!.companyId!, c.id) : null,
    other && actor!.companyHandle ? recordFor(actor!.companyHandle, actor) : null,
    other && !isHidden("/contacts") ? fitsWith(actor!.companyId, c.id, c.name) : null, // where you fit (design/42 C9): read from both companies and who they worked with
    claimsOn(c.id, p.id, actor?.personId ?? null), // every line on their card, with how it is known (Checklist 84)
    other ? canRecommend(actor!.personId, actor!.companyId!, c.id) : null, // a recommendation needs a confirmed link (Checklist 86)
    other && actor?.personId !== p.id ? claimsOf(actor!.personId, actor!.companyId!) : null, // your own lines, to ask them to confirm one (Checklist 87)
    other ? fieldCatalogue() : [],
  ]);
  // how you're connected, and how you could help each other (Checklist 93.2): Synergy's links both ways, read for this reader
  const [together, tie, targets] = other ? await Promise.all([linksWith(actor, c.id), connectionWith(actor, c.id), actionTargets(actor)]) : [[], null, undefined];
  const tz = actor?.settings ?? DEFAULT_FMT;
  const work = await workCardFor(p.id, actor ?? null); // the same identity check and trust score as their Pantara Life card
  const name = p.name ?? "A member";
  const look = personLook(p.id);
  const companyHref = `/record/${c.handle}`;
  const role = c.kind === "individual" ? null : stateWord("role", p.role);
  const mineToo = actor?.personId === p.id; // the person reading their own profile: the way to edit it, and where a missing bio goes
  // their recommendations: to this person, or to the company as a whole; they count in Synergy, never in the score (Checklist 86)
  const recs = r.vouches.filter((v) => !v.to_person_id || v.to_person_id === p.id);
  const recommended = new Map<string, number>(); for (const v of recs) recommended.set(v.field_name, (recommended.get(v.field_name) ?? 0) + 1);
  const syn = synergiesOf(r.fields, mine ? mine.fields : null, 4, recommended);
  const doors = (cl: (typeof claims)[number]) => (mineToo ? null : actor && other ? <><ConfirmClaim c={cl} /><ReportClaim c={cl} /></> : null);
  const track = claims.filter((cl) => cl.kind === "role" || cl.kind === "education");
  const others = claims.filter((cl) => cl.kind !== "role" && cl.kind !== "education");
  const clients = clientsOf(r.deliveries);
  // the jobs the reader can see, never fewer than the record counts (a demo job shows on the wall but is not counted)
  const jobs = Math.max(r.deliveriesTotal, r.deliveries.length);
  const rows = r.deliveries.slice(0, 5).map((d) => ({
    id: d.id, title: d.title, field: d.field_name, room: d.hue_room, deep: d.hue_deep, client: d.poster_name, clientHref: d.poster_handle ? `/record/${d.poster_handle}` : null,
    minor: d.price, currency: d.currency, when: fmtMonth(d.paid_at ?? d.confirmed_at, tz),
  }));
  return (
    <div className="relative isolate grid gap-6 pt-2 max-w-[1180px] w-full mx-auto min-w-0">
      <Link href={`${companyHref}#people`} className="justify-self-start inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink">← {c.name}</Link>
      <ProfileCard f={{
        name, initials: initialsFor(p.name, c.handle), picture: p.picture ?? look.picture, hue: look.hue, headline: p.headline, headlineFrom: p.headline ? p.headline_said_by : null, where: { role, company: { name: c.name, href: companyHref } },
        location: c.location, trade: c.trade,
        // PLACEHOLDER (backend): the record reads the company's links, not the person's own (social_links.person_id has no visibility rule on
        // the record yet), so the head shows the company's links
        links: r.social.map((l) => ({ kind: l.kind, url: l.url })),
        jobs, clients: clients.length, vouches: r.vouches.length, since: new Date(c.created_at).getFullYear(),
      }} actions={<ProfileActions message={other ? `/inbox?with=${c.handle}` : null} record={companyHref} edit={mineToo ? "/settings#account" : null} />} life={work?.lifeHref ?? null} />
      {/* the work card (Checklist 78): each line as its owner lets this reader see it, within what the record shows */}
      {work && <WorkCard card={work} tz={tz} />}
      {other && <Box><Together other={{ id: c.id, name: c.name, handle: c.handle }} person={actor?.personId !== p.id && p.name ? { id: p.id, name } : null} connection={tie} links={together} targets={targets} gate={allowed(actor, "company.act", null)} tz={tz} /></Box>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="grid gap-5 min-w-0">
          {p.bio ? <About bio={p.bio} /> : mineToo && (
            // their own profile with no biography yet: where to write one
            <Link href="/settings#account" className="pf-block flex items-center justify-between gap-3 text-[14.5px] font-semibold hover:bg-[color:var(--tint-brand)]">Add a bio<span aria-hidden>→</span></Link>
          )}
          <PastWork rows={rows} mix={fieldMix(r.deliveries)} sample={rows.length ? null : SAMPLE_WORK} total={jobs} company={{ name: c.name, href: companyHref }} />
          {/* their roles before Pantara are claims, each marked with how it is known; with none written, the samples, said to be samples */}
          <TrackRecord now={{ role, company: c.name, href: companyHref, since: String(new Date(c.created_at).getFullYear()), hue: look.hue, line: c.headline ?? null }} past={claims.length ? [] : SAMPLE_PAST}
            lines={track.map((cl) => ({ id: cl.id, line: cl.line, org: cl.orgName, years: cl.fromYear || cl.toYear ? `${cl.fromYear ?? "?"} to ${cl.toYear ?? "now"}` : null, said: cl.mark === "said", mark: <ClaimMark mark={cl.mark} />, by: cl.mark === "said" ? (cl.source === "imported" ? cl.by : null) : cl.by, doors: doors(cl) }))} />
          {(others.length > 0 || mineToo) && (
            <Box className="grid gap-3" id="lines">
              <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">What they say, and how it&apos;s known</h2>
              <ClaimList claims={others} actions={doors} empty={mineToo ? <p className="text-[13.5px] text-ink-2">No other lines yet.</p> : null} />
              {mineToo && <Link href="/vouches#lines" className="text-[13.5px] font-semibold underline w-fit">Add or manage your lines</Link>}
            </Box>
          )}
          {/* PLACEHOLDER (backend): a person's pictures are not stored; the gallery shows the house's own photographs with a Sample chip */}
          <Gallery title="Gallery" />
        </div>
        <div className="grid gap-5 min-w-0">
          <Skills fields={r.fields} skills={SAMPLE_SKILLS} />
          <WorkedWith clients={clients} />
          <Vouches vouches={recs}>
            {link && <details className="pt-1"><summary className="cursor-pointer text-[13.5px] font-semibold">Recommend {name}</summary><div className="pt-2"><Recommend toCompanyId={c.id} toPersonId={p.id} name={name} fields={fields} theirs={r.fields.filter((f) => f.kind !== "wanted").map((f) => f.id)} /></div></details>}
          </Vouches>
          {myLines && <AskPerson toPersonId={p.id} name={name} claims={myLines.mine.filter((l) => !l.registerOnly)} />}
          {/* what you could do together and who you both know: only for another company's reader; where you fit (design/42 C9) when it is found */}
          {other && (fit && fit.fits.length > 0 ? <Fits fits={fit.fits} name={c.name} empty="" /> : together.length === 0 && !syn.sample && <Synergies items={syn.items} sample={false} />)}
          {other && p.name && !isHidden("/contacts") && ( // a member with no name is not saved as "A member"
            <ActForm action={addContactAction} submit={`Add ${name} to your contacts`} tone="line" className="[&>div]:mt-0">
              <input type="hidden" name="name" value={name} /><input type="hidden" name="linkedCompanyId" value={c.id} /><input type="hidden" name="linkedPersonId" value={p.id} />
              {p.headline && <input type="hidden" name="headline" value={p.headline.slice(0, 200)} />}<input type="hidden" name="org" value={c.name} />
            </ActForm>
          )}
          {mutuals && <MutualsBlock companies={mutuals.named} unlisted={mutuals.unlisted} people={SAMPLE_PEOPLE} />}
        </div>
      </div>
    </div>
  );
}
