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
import { analyticsHome } from "@/modules/studio/analytics-queries";
import { ForProject } from "@/modules/seo/ui/ForProject";

export const metadata = { title: "SEO & GEO" };

export default async function Seo({ searchParams }: { searchParams: Promise<{ site?: string; project?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo/site");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const { site, project } = await searchParams;
  // opened for a project from Business analytics (?project=): that project, named above the desk, one of the company's own
  const [b, me, home] = await Promise.all([seoBoard(actor.companyId), premiumOf(actor.companyId), project ? analyticsHome(actor) : null]);
  const pick = project ? home?.projects.find((x) => x.id === project || x.code === project) : undefined;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <>
      <SetUp label="Business analytics" href={pick ? `/seo?project=${pick.id}` : "/seo"} />
      {pick && <div className="pt-2"><ForProject p={pick} /></div>}
      <SeoDesk b={b} plan={{ name: me.plan.name, included: !!me.plan.features.seo_scan }} fmt={actor.settings} gate={sayOnce(canAct)} site={site && /^https?:\/\//.test(site) ? site.slice(0, 300) : undefined} />
    </>
  );
}
