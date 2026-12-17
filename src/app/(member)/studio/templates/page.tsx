// Templates as a page (client call 2026-11-24, 21:07 and 01:10:15): every platform template with what a cut of it costs and takes, a search
// by the member's goal, and filters by category. View all templates opens it; a template starts its conversation in the Studio.
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { templateCards, templateWords, aiCuts } from "@/modules/studio/template-queries";
import { starterCards } from "@/modules/agent/starters";
import { quote } from "@/modules/assistant/queries";
import { TemplateGallery } from "@/modules/agent/ui/TemplateCards";
import { businessMemoryOf } from "@/modules/agent/queries";

export const metadata = { title: "Templates" };

export default async function Templates() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio/templates");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Templates" />;
  const [templates, words, ai, starters, q, memory] = await Promise.all([templateCards(actor.settings.currency, actor.companyId), templateWords(), aiCuts(), starterCards(actor.companyId), quote(actor.companyId), businessMemoryOf(actor)]);
  const gate = allowed(actor, "company.act", null);
  return (
    <div className="grid w-full pt-2">
      <TemplateGallery templates={templates} starters={starters} words={words} price={q.cut + q.credits} ai={ai} why={gate.ok ? null : gate.why} as={actor.companyId} known={memory.facts} />
    </div>
  );
}
