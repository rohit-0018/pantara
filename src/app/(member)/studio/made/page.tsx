// Everything Pantara AI made for the company (call 2026-11-26, 18:27 to 18:40: "there needs to be navigation towards all the Pantara done
// tasks"): the newest version of every piece across the company's Studio plans, as small cards that open the piece, change it or keep its
// file. Read through the Studio's own queries, the company's rows only (plansOf, resultsOf, aiWorkById filter by company). The newest
// pieces show their face (the drawing, the picture); a page and a text show their kind's mark. A static segment, so it wins over /studio/[id].
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { EmptyState } from "@/ui/EmptyState";
import { plansOf } from "@/modules/studio/queries";
import { resultsOf, aiWorkById } from "@/modules/studio/ai-queries";
import { madeCard, type Shown } from "@/modules/studio/ui/made/shape";
import { MadeShelf } from "@/modules/studio/ui/made/MadeShelf";

export const metadata = { title: "Made by Pantara AI" };
/** pieces read whole for their face, newest first: a drawing travels in the page, so the rest show their kind's mark */
const FACES = 24;

export default async function Made() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio/made");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const companyId = actor.companyId;
  const plans = await plansOf(companyId);
  const results = await resultsOf(plans.map((p) => p.id), companyId);
  const objective = new Map(plans.map((p) => [p.id, p.objective]));
  const faced = new Set(results.filter((r) => r.state === "done").slice(0, FACES).map((r) => r.workId));
  const shown = new Map<string, Shown>(await Promise.all([...faced].map(async (id) => {
    const w = await aiWorkById(id, companyId);
    return [id, w ? { svg: w.svg, picture_id: w.picture_id } : null] as const;
  })));
  const cards = results.map((r) => madeCard(r, objective.get(r.planId) ?? "", shown.get(r.workId) ?? null));
  return (
    <div className="grid gap-6 pt-2">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[0.95] tracking-[-0.04em] text-ink">Made by Pantara AI</h1>
      </header>
      {cards.length
        ? <MadeShelf cards={cards} />
        : <EmptyState title="Nothing made yet" what="Ask the Studio for a plan, then let Pantara AI make the pieces it can." next={{ label: "Open the Studio", href: "/studio" }} />}
    </div>
  );
}
