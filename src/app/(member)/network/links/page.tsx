import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { readParams } from "@/core/params";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { companyByHandle } from "@/modules/companies/queries";
import { handleOf } from "@/modules/network/schema";
import { linksList, linksWith, connectionWith, addedPeople, addMeCode, actionTargets, privateLinks, outsideOptions } from "@/modules/synergy/queries";
import { LINK_KINDS, KIND_WORDS, type LinkKind } from "@/modules/synergy/factors";
import { LinkCard } from "@/modules/synergy/ui/LinkCard";
import { Together } from "@/modules/synergy/ui/Together";
import { AddSomeone } from "@/modules/synergy/ui/AddSomeone";
import { KindTiles } from "@/modules/synergy/ui/KindTiles";
import { Added } from "@/modules/synergy/ui/Added";
import { fieldCatalogue } from "@/modules/public/queries";
import { industryTree } from "@/core/industry-reads";
import type { LinkView } from "@/modules/synergy/queries";

export const metadata = { title: "Links" };

const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
const GRID = "grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] items-start";

// The Links list (Checklist 95, "quiet"): every link Synergy found for your company, strongest first, by kind; only strong ones ever send a
// notification. The links come first (2026-12-19): adding someone (93.1) and your add-me code open from the head, the people you added sit
// beside them, and after an add what you could do together, both ways, stands on top.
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

  const links = list.links.filter((l) => !hidden.some((h) => h.id === l.id)); // a private link stands in its own section, not twice
  const cards = (rows: LinkView[]) => <div className={GRID}>{rows.map((l, i) => <LinkCard key={l.id} link={l} at={i} me={actor.companyHandle} targets={targets} gate={gate} outside={outside(l)} />)}</div>;

  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <AddSomeone gate={gate} code={code} start={total === 0 && added.length === 0} />

      {other && otherId && <Together other={{ id: otherId, name: other.company.name, handle: other.company.handle }} connection={connection} links={together} targets={targets} gate={gate}
        me={actor.companyHandle} title={`You and ${other.company.name}`} addedId={added.find((a) => a.added_company_id === otherId)?.id ?? null} tz={tz} />}

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px] items-start min-w-0">
        <div className="grid gap-10 min-w-0">
          {hidden.length > 0 && (
            <section id="private" aria-labelledby="private-h" className="grid gap-4 scroll-mt-20 min-w-0">
              <h2 id="private-h" className={H2}>Only you see these <span className="text-ink-3 tabular-nums">{hidden.length}</span></h2>
              {cards(hidden)}
            </section>
          )}
          <section id="links" aria-label="Your links" className="grid gap-4 scroll-mt-20 min-w-0">
            <KindTiles counts={list.counts} total={total} kind={kind} />
            {links.length === 0
              ? <EmptyState title={kind ? `No ${KIND_WORDS[kind].title.toLowerCase()} links yet` : "No links yet"} next={{ label: "Fill in your work card", href: "/settings" }} />
              : <div key={kind ?? "all"}>{cards(links)}</div>}
            {list.next && <ButtonLink tone="line" className="justify-self-center" href={`/network/links?${kind ? `kind=${kind}&` : ""}after=${list.next}#links`}>More links</ButtonLink>}
          </section>
        </div>
        <Added rows={added} gate={gate} tz={tz} />
      </div>
    </div>
  );
}
