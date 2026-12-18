// Pantara Life (Checklist 78-79, 82-83, design/58): the social card, for things beyond a single job. The first time someone opens it, six
// questions, one at a time, each skippable (never at sign-up); then their card with each line's who-sees-it, the "Open to co-founding"
// switch and posting, and the people on Pantara Life. Looking at someone never tells them; only a match or an introduction request does.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { readParams } from "@/core/params";
import { personTrustOf } from "@/core/person-trust";
import { myLife, lifePeople } from "@/modules/accounts/life-queries";
import { LOOKING, type LookingKey } from "@/modules/accounts/cards";
import { LifeQuestions, MyCard, LifePeopleList } from "@/modules/accounts/ui/life/Life";
import { allowed } from "@/core/authz";
import { lifeMatches } from "@/modules/synergy/queries";
import { LinkCard } from "@/modules/synergy/ui/LinkCard";

export const metadata = { title: "Pantara Life" };

export default async function Life({ searchParams }: { searchParams: Promise<{ looking?: string; cofounding?: string; after?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/life");
  const life = await myLife(actor.personId);
  const head = <div className="grid gap-2.5"><h1 className="text-[28px] font-[750] tracking-[-0.03em] text-ink">Pantara Life</h1><p className="text-[14px] text-ink-2 max-w-[640px]">For more than a single job: a co-founder, a mentor, investors, collaborators and people worth knowing. Your work card stays where it is, for hiring and being hired.</p></div>;
  if (!life?.askedAt) return <div className="grid gap-5 pt-2">{head}<LifeQuestions life={life} /></div>;
  const looking = LOOKING.some((l) => l.key === sp.looking) ? (sp.looking as LookingKey) : undefined;
  const cofounding = sp.cofounding === "1";
  const [trust, people, matches] = await Promise.all([personTrustOf(actor.personId, actor), lifePeople(actor, { looking, cofounding, after: typeof sp.after === "string" ? sp.after : null }), lifeMatches(actor)]);
  const filter = looking ? `looking=${looking}` : cofounding ? "cofounding=1" : "";
  return (
    <div className="grid gap-6 pt-2">
      {head}
      <MyCard life={life} name={actor.personName ?? actor.email.split("@")[0]!} trust={trust} workHref={trust.company ? `/record/${trust.company.handle}/people/${actor.personId}` : null} />
      {/* matches (Checklist 93.7): co-founders, mentors and collaborators Synergy found for your card, each with its reasons */}
      <section id="matches" aria-labelledby="lm-h" className="grid gap-3 max-w-[860px] scroll-mt-20">
        <h2 id="lm-h" className="text-[17px] font-semibold text-ink">Matched to what you are looking for{matches.length ? ` · ${matches.length}` : ""}</h2>
        {matches.length === 0 ? <p className="text-[13.5px] text-ink-2">No matches yet. Say on your card what you are looking for, and what you offer; matches appear here as people who fit fill in theirs.</p>
          : <div className="grid gap-3 md:grid-cols-2 items-start">{matches.map((l) => <LinkCard key={l.id} link={l} gate={allowed(actor, "company.act", null)} />)}</div>}
      </section>
      <section aria-labelledby="lp-h" className="grid gap-3 max-w-[860px]">
        <h2 id="lp-h" className="text-[17px] font-semibold text-ink">People on Pantara Life</h2>
        <nav aria-label="Show" className="flex flex-wrap gap-2 text-[12.5px]">
          <Link href="/life" aria-current={!filter ? "page" : undefined} className="rounded-full border border-line px-3 py-1 aria-[current=page]:border-ink aria-[current=page]:font-semibold">Everyone</Link>
          <Link href="/life?cofounding=1" aria-current={cofounding ? "page" : undefined} className="rounded-full border border-line px-3 py-1 aria-[current=page]:border-ink aria-[current=page]:font-semibold">Open to co-founding</Link>
          {LOOKING.filter((l) => l.key !== "intro").map((l) => <Link key={l.key} href={`/life?looking=${l.key}`} aria-current={looking === l.key ? "page" : undefined} className="rounded-full border border-line px-3 py-1 aria-[current=page]:border-ink aria-[current=page]:font-semibold">Looking for {l.label.replace(/^(A|An) /, (m) => m.toLowerCase())}</Link>)}
        </nav>
        <LifePeopleList people={people.people} next={people.next} filter={filter} />
      </section>
    </div>
  );
}
