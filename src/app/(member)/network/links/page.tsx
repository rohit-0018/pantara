import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { readParams } from "@/core/params";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { H, Chip, Label } from "@/ui/proto";
import { EmptyState } from "@/ui/EmptyState";
import { ActForm } from "@/ui/ActForm";
import { companyByHandle } from "@/modules/companies/queries";
import { handleOf } from "@/modules/network/schema";
import { linksList, linksWith, connectionWith, addedPeople, addMeCode, actionTargets, privateLinks, outsideOptions } from "@/modules/synergy/queries";
import { LINK_KINDS, KIND_WORDS, type LinkKind } from "@/modules/synergy/factors";
import { LinkCard } from "@/modules/synergy/ui/LinkCard";
import { Together } from "@/modules/synergy/ui/Together";
import { AddSomeone } from "@/modules/synergy/ui/AddSomeone";
import { removeAddedAction } from "@/app/_actions/synergy";
import { fieldCatalogue } from "@/modules/public/queries";
import { industryTree } from "@/core/industry-reads";
import type { LinkView } from "@/modules/synergy/queries";

export const metadata = { title: "Links" };

// The Links list (Checklist 95, "quiet"): every link Synergy found for your company, strongest first, by kind; only strong ones ever send a
// notification. Above it, adding someone (93.1) with your add-me code, and after an add, what you could do together, both ways.
export default async function Links({ searchParams }: { searchParams: Promise<{ kind?: string; after?: string; with?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/network/links");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Links" />;
  const kind = (LINK_KINDS as readonly string[]).includes(sp.kind ?? "") && sp.kind !== "money" ? (sp.kind as LinkKind) : undefined;
  const withHandle = sp.with ? handleOf(sp.with) : "";
  const other = withHandle ? await companyByHandle(withHandle) : null;
  const otherId = other && other.company.id !== actor.companyId ? other.company.id : null;
  const [list, added, targets, hidden, together, connection, fields, tree] = await Promise.all([
    linksList(actor, { kind, after: sp.after ?? null }), addedPeople(actor), actionTargets(actor), privateLinks(actor),
    otherId ? linksWith(actor, otherId) : Promise.resolve([]), otherId ? connectionWith(actor, otherId) : Promise.resolve(null), fieldCatalogue(), industryTree(),
  ]);
  const names = new Map<string, string>([...fields.map((f) => [f.id, f.name] as const), ...tree.flatMap((b) => [[b.id, b.name] as const, ...b.subs.map((x) => [x.id, x.name] as const)])]);
  // options outside Pantara search for the work or the trade a link is about, never for the member (95.7)
  const outside = (l: LinkView) => { const what = (l.fieldId && names.get(l.fieldId)) || (l.industryId && names.get(l.industryId)); return what ? outsideOptions(what, place) : undefined; };
  const gate = allowed(actor, "company.act", null);
  const code = addMeCode(actor);
  const place = actor.settings.timezone?.split("/")[1]?.replace(/_/g, " ") ?? null;
  const total = Object.values(list.counts).reduce((a, b) => a + b, 0);
  const tz = actor.settings;

  return (
    <div className="grid gap-8 pt-2">
      <header className="grid gap-2.5">
        <Label><Link className="underline" href="/network">Network</Link> · Links</Label>
        <h1 className="font-display font-[800] text-[30px] tracking-[-0.03em] leading-tight">Who you could work with, and why</h1>
        <p className="text-[14px] text-ink-2 max-w-[70ch]">Worked out from what you and others show on Pantara: what you sell and need, your plans and open jobs, who you know and the work you have proven. Each link says why. Only strong ones send you a notification; the rest wait here.</p>
      </header>

      {other && otherId && <Together other={{ id: otherId, name: other.company.name, handle: other.company.handle }} connection={connection} links={together} targets={targets} gate={gate}
        title={`What you could do together with ${other.company.name}`} addedId={added.find((a) => a.added_company_id === otherId)?.id ?? null} tz={tz} />}

      <AddSomeone gate={gate} code={code} />

      {hidden.length > 0 && (
        <section id="private" className="grid gap-3 scroll-mt-20">
          <H level={2} sub="Found from your private plans. Nobody else sees them until you show one.">Only you see these</H>
          <div className="grid gap-3 md:grid-cols-2 items-start">{hidden.map((l) => <LinkCard key={l.id} link={l} targets={targets} gate={gate} outside={outside(l)} />)}</div>
        </section>
      )}

      <section id="links" className="grid gap-3 scroll-mt-20">
        <H level={2} sub="Strongest first. Mark a link useful or not and the ones like it move up or down for you.">Your links · {total}</H>
        <nav className="flex gap-2 flex-wrap" aria-label="Kinds of link">
          <Chip href="/network/links#links" active={!kind} count={total} scroll={false}>All</Chip>
          {LINK_KINDS.filter((k) => k !== "money").map((k) => <Chip key={k} href={`/network/links?kind=${k}#links`} active={kind === k} count={list.counts[k] ?? 0} scroll={false}>{KIND_WORDS[k].title}</Chip>)}
        </nav>
        {list.links.length === 0
          ? <EmptyState title={kind ? `No ${KIND_WORDS[kind].title.toLowerCase()} links yet` : "No links yet"} what="Links appear as you and others fill in what you sell, post work and plans, and add the people you know." next={{ label: "Fill in your work card", href: "/settings" }} />
          : <div className="grid gap-3 md:grid-cols-2 items-start">{list.links.map((l) => <LinkCard key={l.id} link={l} targets={targets} gate={gate} outside={outside(l)} />)}</div>}
        {list.next && <Link className="underline text-[13px] justify-self-start" href={`/network/links?${kind ? `kind=${kind}&` : ""}after=${list.next}#links`}>More links</Link>}
      </section>

      <section id="added" className="grid gap-3 scroll-mt-20">
        <H level={2} sub="People you added. Your notes on where you met are yours alone.">People you added · {added.length}</H>
        {added.length === 0 ? <EmptyState title="Nobody added yet" /> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {added.map((a) => (
              <li key={a.id} className="rounded-[16px] bg-surface px-4 py-3 grid gap-1 text-[13px]">
                <div className="flex gap-2 justify-between items-start flex-wrap">
                  {a.handle ? <Link className="font-semibold underline" href={`/network/links?with=${a.handle}#together`}>{a.person_name ? `${a.person_name}, ` : ""}{a.company_name}</Link>
                    : <span className="font-semibold">{a.name ?? a.email ?? a.link}</span>}
                  <span className="text-ink-3 text-[12px]">{fmtDate(a.created_at, tz)}</span>
                </div>
                {a.met_at && <span className="text-ink-2">Met at {a.met_at}</span>}
                {!a.added_company_id && <span className="text-ink-3 text-[12px]">{a.invited_at ? "Not on Pantara yet. We sent them an invitation; they join your list as soon as they sign up." : a.link ? <>Not on Pantara. <a className="underline" href={a.link} rel="noopener noreferrer" target="_blank">Their link</a></> : "Not on Pantara."}</span>}
                <ActForm gate={gate} action={removeAddedAction} submit="Take off your list" tone="quiet" confirm="Only your note and their place on your list go."><input type="hidden" name="id" value={a.id} /></ActForm>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
