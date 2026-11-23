// SEO & GEO (/seo/site, under Business analytics since the 2026-11-07 call): our desk (seo/ui/SeoDesk), with a site carried from a
// project's page (?site=) already in the guided check's box.
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { seoBoard } from "@/modules/seo/seo-queries";
import { premiumOf } from "@/modules/premium/queries";
import { SeoDesk } from "@/modules/seo/ui/SeoDesk";
import { SetUp } from "@/ui/UpLink";

export const metadata = { title: "SEO & GEO" };

export default async function Seo({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/site");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { site } = await searchParams;
  const [b, me] = await Promise.all([seoBoard(actor.companyId), premiumOf(actor.companyId)]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <>
      <SetUp label="Business analytics" href="/seo" />
      <SeoDesk b={b} plan={{ name: me.plan.name, included: !!me.plan.features.seo_scan }} fmt={actor.settings} gate={sayOnce(canAct)} site={site && /^https?:\/\//.test(site) ? site.slice(0, 300) : undefined} />
    </>
  );
}
