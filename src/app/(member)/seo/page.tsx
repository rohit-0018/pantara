import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { seoBoard } from "@/modules/seo/seo-queries";
import { premiumOf } from "@/modules/premium/queries";
import { SeoDesk } from "@/modules/seo/ui/SeoDesk";

export const metadata = { title: "SEO & GEO" };

export default async function Seo() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="SEO" />;
  const [b, me] = await Promise.all([seoBoard(actor.companyId), premiumOf(actor.companyId)]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return <SeoDesk b={b} plan={{ name: me.plan.name, included: !!me.plan.features.seo_scan }} fmt={actor.settings} gate={sayOnce(canAct)} />;
}
