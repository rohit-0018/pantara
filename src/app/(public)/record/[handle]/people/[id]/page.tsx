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
import { TrackRecord, PastWork, Synergies, MutualsBlock } from "@/modules/records/ui/person/ProfileSections";
import { synergiesOf } from "@/modules/records/ui/person/synergy";
import { SAMPLE_PAST, SAMPLE_PEOPLE, SAMPLE_WORK } from "@/modules/records/ui/person/sample";
import { personLook } from "@/modules/records/ui/person/look";
import { fitsWith } from "@/modules/crm/today";
import { Fits } from "@/modules/crm/ui/Fits";
import { ActForm } from "@/ui/ActForm";
import { addContactAction } from "@/app/_actions/crm";
import { isHidden } from "@/ui/nav-places";
import { Gallery } from "@/modules/records/ui/record/Gallery";

// A person's profile (Kirill, 2026-12-03: "redesign the user profiles ... clean and animated with info displayed in consumable manners ...
// past track record like LinkedIn ... images and bio and trust score ... a work card and a social card; social card is Pantara Life, put it
// as coming soon ... mutuals ... business synergies ... past work inside the platform"). One person on a company's record, read through the
// record itself, so the record's own rules decide who may see them (a person whose card the viewer may not read is not found), and opening
// it counts against the same hourly limit as opening the record. What Pantara does not store yet is drawn from samples, each said to be one
// (the user: "for now instead of backend just put static data"): roles before Pantara, people you both know, and work or synergies when
// there is none of the company's own.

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
  const [mutuals, mine, fit] = await Promise.all([
    other ? mutualsWith(actor!.companyId!, c.id) : null,
    other && actor!.companyHandle ? recordFor(actor!.companyHandle, actor) : null,
    other && !isHidden("/contacts") ? fitsWith(actor!.companyId, c.id, c.name) : null, // where you fit (design/42 C9): read from both companies and who they worked with
  ]);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const name = p.name ?? "A member";
  const look = personLook(p.id);
  const companyHref = `/record/${c.handle}`;
  const role = c.kind === "individual" ? null : stateWord("role", p.role);
  const syn = synergiesOf(r.fields, mine ? mine.fields : null);
  const rows = r.deliveries.slice(0, 5).map((d) => ({
    id: d.id, title: d.title, field: d.field_name, client: d.poster_name, clientHref: d.poster_handle ? `/record/${d.poster_handle}` : null,
    minor: d.price, currency: d.currency, when: fmtMonth(d.paid_at ?? d.confirmed_at, tz),
  }));
  return (
    <div className="relative isolate grid gap-6 pt-2 max-w-[1180px] w-full mx-auto min-w-0">
      <Link href={`${companyHref}#people`} className="justify-self-start inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink">← {c.name}</Link>
      <ProfileCard f={{
        name, initials: initialsFor(p.name, c.handle), picture: p.picture ?? look.picture, hue: look.hue, headline: p.headline, where: { role, company: { name: c.name, href: companyHref } },
        facts: [c.location, c.trade].filter((x): x is string => !!x),
        jobs: Math.max(r.deliveriesTotal, r.deliveries.length), mutuals: mutuals ? mutuals.named.length + mutuals.unlisted : null, since: new Date(c.created_at).getFullYear(),
      }} actions={<ProfileActions message={other ? `/inbox?with=${c.handle}` : null} record={companyHref} />} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="grid gap-5 min-w-0">
          {p.bio ? (
            <section className="pf-block grid gap-2">
              <h2 className="font-display font-[800] text-[20px] tracking-[-0.03em] leading-none">About</h2>
              <p className="text-[14.5px] leading-[1.6] text-ink-2 whitespace-pre-wrap">{p.bio}</p>
            </section>
          ) : r.viewerKind === "self" && (
            // their own profile with no biography yet: where to write one, in one line
            <Link href="/settings#account" className="pf-block flex items-center justify-between gap-3 text-[14.5px] font-semibold hover:shadow-[0_0_0_1.5px_var(--color-ink-3)]">Add a short biography<span aria-hidden>→</span></Link>
          )}
          <Gallery />
          <TrackRecord now={{ role, company: c.name, href: companyHref, since: String(new Date(c.created_at).getFullYear()), hue: look.hue, line: c.headline ?? null }} past={SAMPLE_PAST} />
          <PastWork rows={rows} sample={rows.length ? null : SAMPLE_WORK} total={r.deliveriesTotal} company={{ name: c.name, href: companyHref }} />
        </div>
        <div className="grid gap-5 min-w-0 lg:sticky lg:top-[88px]">
          {fit && fit.fits.length > 0 ? <Fits fits={fit.fits} name={c.name} empty="" /> : <Synergies items={syn.items} sample={syn.sample} name={c.name} />}
          {other && p.name && !isHidden("/contacts") && ( // a member with no name is not saved as "A member"
            <ActForm action={addContactAction} submit={`Add ${name} to your contacts`} tone="line" className="[&>div]:mt-0">
              <input type="hidden" name="name" value={name} /><input type="hidden" name="linkedCompanyId" value={c.id} /><input type="hidden" name="linkedPersonId" value={p.id} />
              {p.headline && <input type="hidden" name="headline" value={p.headline.slice(0, 200)} />}<input type="hidden" name="org" value={c.name} />
            </ActForm>
          )}
          <MutualsBlock companies={mutuals ? mutuals.named : null} unlisted={mutuals?.unlisted ?? 0} people={SAMPLE_PEOPLE} />
        </div>
      </div>
    </div>
  );
}
